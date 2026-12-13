import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

import { ScannerError } from "@/features/sds/extract";
import { trainingSource, type Jurisdiction } from "@/features/readiness/jurisdiction";
import { ModuleContentSchema, ModuleContentSchemaCa, moduleProblems, type ModuleContent } from "@/features/training/module";
import { recordAiUsage } from "@/lib/ai-usage";
import { getServerEnv } from "@/lib/env";

export const MODULE_MODEL = "claude-opus-5-5";

const SOURCE_RULES = `Use only facts present in the SDS data you are given. Never add a hazard, a protective measure, a first-aid step or a symptom that the SDS does not state, and never give medical advice beyond the SDS. When the SDS is silent on a topic, keep that list short or empty rather than filling it from general knowledge.`;

const QUIZ_RULES = `Quiz: 3 questions that check what an employee must do or know (a hazard, the protective equipment, an emergency step). Each has 3 plausible options and exactly one correct answer taken from the SDS. Vary the position of the correct answer.`;

const US_PROMPT = `You write a short HazCom training for employees of a US dental, veterinary or medical practice, about ONE product, from its safety data sheet (SDS) data. It supports training under OSHA 29 CFR 1910.1200(h)(3): the product's hazards, how to notice it, how to protect yourself, and what to do in an emergency. The practice manager reviews it before any employee sees it.

${SOURCE_RULES}

Write for a busy clinic employee: short sentences, everyday words, no jargon (explain any term you must use). Write the English version, then the same training in neutral Latin American Spanish with the same facts, the same order and the same quiz (same correct answer positions). Use the GHS signal words "Peligro" (Danger) and "Atención" (Warning) in Spanish.

${QUIZ_RULES}`;

function canadaPrompt(cite: string) {
  return `You write a short WHMIS training for workers of a Canadian dental, veterinary or medical practice, about ONE hazardous product, from its safety data sheet (SDS) data. It supports the workplace-specific worker education and training the province requires (${cite}): the product's hazards, how to notice it, how to protect yourself, and what to do in an emergency. The practice manager reviews it before any worker sees it.

${SOURCE_RULES}

Write for a busy clinic worker: short sentences, everyday words, no jargon (explain any term you must use). Write the English version in Canadian English, then the same training in Canadian French as written in Québec workplaces, addressing the worker as "vous", with the same facts, the same order and the same quiz (same correct answer positions). In French, use the WHMIS terms: "fiche de données de sécurité (FDS)", "étiquette", "équipement de protection individuelle (EPI)", "mention d'avertissement", and the signal words "Danger" (Danger) and "Attention" (Warning).

${QUIZ_RULES}`;
}

export type SdsForTraining = {
  product_name: string;
  manufacturer: string | null;
  signal_word: string | null;
  pictograms: string[];
  hazard_statements: unknown;
  ppe: string[];
  sections: unknown;
  ingredients: unknown;
  recommended_use: string | null;
};

/** Writes the module in English plus Spanish (US) or French (Canada). */
export async function generateModuleContent(sds: SdsForTraining, jurisdiction: Jurisdiction): Promise<{ content: ModuleContent; model: string }> {
  const ca = jurisdiction.kind === "whmis";
  const { ANTHROPIC_API_KEY } = getServerEnv();
  if (!ANTHROPIC_API_KEY) throw new ScannerError("Training generation is not configured (missing ANTHROPIC_API_KEY).", "not_configured");
  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY, timeout: 110_000, maxRetries: 1 });

  let response;
  try {
    response = await client.beta.messages.parse({
      model: MODULE_MODEL,
      max_tokens: 12000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: ca ? betaZodOutputFormat(ModuleContentSchemaCa) : betaZodOutputFormat(ModuleContentSchema) },
      system: ca ? canadaPrompt(trainingSource(jurisdiction).cite) : US_PROMPT,
      messages: [
        {
          role: "user",
          content: `<sds_data>\n${JSON.stringify(sds, null, 1)}\n</sds_data>\n\nWrite the training for this product in the required format.`,
        },
      ],
    });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) throw new ScannerError("The training writer's API key was rejected.", "not_configured");
    if (error instanceof Anthropic.RateLimitError) throw new ScannerError("The training writer is busy. Please try again in a minute.", "api_error");
    if (error instanceof Anthropic.APIError) throw new ScannerError(`The training writer is temporarily unavailable (${error.status ?? "network"}).`, "api_error");
    throw error;
  }
  await recordAiUsage("training", response);
  if (response.stop_reason === "refusal") throw new ScannerError("The training writer declined this product.", "refused");
  if (!response.parsed_output) throw new ScannerError("The training could not be written. Please try again.", "incomplete");

  const problems = moduleProblems(response.parsed_output);
  if (problems.length > 0) {
    console.error("[training] generated module rejected", problems);
    throw new ScannerError("The generated training did not pass our checks. Please try again.", "incomplete");
  }
  return { content: response.parsed_output, model: response.model };
}
