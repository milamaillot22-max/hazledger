import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

import { EmergencyGuideSchema, EmergencyGuideSchemaCa, guideProblems, type EmergencyGuide } from "@/features/emergency/guide";
import { ScannerError } from "@/features/sds/extract";
import { recordAiUsage } from "@/lib/ai-usage";
import { noteAiError } from "@/lib/ai-alert";
import { getServerEnv } from "@/lib/env";

export const GUIDE_MODEL = "claude-opus-5-5";

const SYSTEM_PROMPT = `You prepare the emergency steps that employees of a dental, veterinary or medical practice see on their phone when something goes wrong with ONE product. You work from that product's safety data sheet (SDS) data: Section 4 (first-aid measures) for eyes, skin, breathed in (inhalation) and swallowed (ingestion); Section 6 (accidental release measures) for a spill or leak, with Section 8 protective equipment where the SDS calls for it; Section 5 (fire-fighting measures) for a fire.

Rules:
- Use only instructions present in the SDS data. Never add a first-aid step, an antidote, a neutralizer, a time, a piece of equipment or a medical instruction that the SDS does not state. Keep any duration exactly as written (for example "at least 15 minutes").
- When the SDS gives nothing for a situation, return an empty steps list and medical "none_stated".
- Steps are ordered, short imperative sentences in everyday words, one action each, at most 6. Explain any technical word in a few words, without adding examples, materials or products the SDS does not name (for "inert material", say "a material that does not react", not "such as sand").
- "medical" is the strongest follow-up the SDS states for that situation: call_911 (emergency services), poison_center (poison center or doctor), doctor (get medical attention), doctor_if_symptoms (only if symptoms appear or persist), none_stated.
- For fire, give only what an employee may do according to the SDS (suitable extinguishing media, what to avoid). Do not tell anyone to fight a large fire.
- Write English, then the same content in the second language you are given: same number of steps, same order, same medical value.`;

const SECOND_LANGUAGE = {
  US: "neutral Latin American Spanish (field \"es\")",
  CA: "Canadian French as written in Québec, with the usual WHMIS terms (fiche de données de sécurité, centre antipoison) (field \"fr\")",
} as const;

export type SdsForGuide = {
  product_name: string | null;
  signal_word: string | null;
  pictograms: string[];
  hazard_statements: unknown;
  ppe: string[];
  sections: unknown;
};

export async function generateEmergencyGuide(
  sds: SdsForGuide,
  country: "US" | "CA" = "US"
): Promise<{ guide: EmergencyGuide; model: string }> {
  const { ANTHROPIC_API_KEY } = getServerEnv();
  if (!ANTHROPIC_API_KEY) throw new ScannerError("Emergency guide generation is not configured (missing ANTHROPIC_API_KEY).", "not_configured");
  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY, timeout: 110_000, maxRetries: 1 });

  const sections = Array.isArray(sds.sections)
    ? (sds.sections as { number?: number }[]).filter((s) => [4, 5, 6, 8].includes(Number(s.number)))
    : [];

  let response;
  try {
    response = await client.beta.messages.parse({
      model: GUIDE_MODEL,
      max_tokens: 8000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: {
        effort: "low",
        format: betaZodOutputFormat(country === "CA" ? EmergencyGuideSchemaCa : EmergencyGuideSchema),
      },
      system: `${SYSTEM_PROMPT}\n- Second language: ${SECOND_LANGUAGE[country]}.`,
      messages: [
        {
          role: "user",
          content: `<sds_data>\n${JSON.stringify({ ...sds, sections }, null, 1)}\n</sds_data>\n\nPrepare the emergency steps for this product in the required format.`,
        },
      ],
    });
  } catch (error) {
    if (noteAiError("emergency", error)) throw new ScannerError("The guide writer is temporarily unavailable.", "api_error");
    if (error instanceof Anthropic.AuthenticationError) throw new ScannerError("The guide writer's API key was rejected.", "not_configured");
    if (error instanceof Anthropic.RateLimitError) throw new ScannerError("The guide writer is busy.", "api_error");
    if (error instanceof Anthropic.APIError) throw new ScannerError(`The guide writer is unavailable (${error.status ?? "network"}).`, "api_error");
    throw error;
  }
  await recordAiUsage("emergency", response);
  if (response.stop_reason === "refusal") throw new ScannerError("The guide writer declined this product.", "refused");
  if (!response.parsed_output) throw new ScannerError("The guide could not be written.", "incomplete");

  const guide = response.parsed_output as EmergencyGuide;
  const problems = guideProblems(guide);
  if (problems.length > 0) {
    console.error("[emergency] generated guide rejected", problems);
    throw new ScannerError("The generated guide did not pass our checks.", "incomplete");
  }
  return { guide, model: response.model };
}
