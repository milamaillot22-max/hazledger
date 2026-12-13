import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import sharp from "sharp";

import { SdsExtractionSchema, type AcceptedMimeType, type SdsExtraction } from "@/features/sds/schema";
import { recordAiUsage } from "@/lib/ai-usage";
import { getServerEnv } from "@/lib/env";
import { noteAiError } from "@/lib/ai-alert";

/** Default model for extraction. Opus 5.5: thinking is always on; effort controls depth. */
export const SDS_EXTRACTION_MODEL = "claude-opus-5-5";

/** Claude's per-image limit is 5 MB; we downscale photos well below it. */
const IMAGE_MAX_EDGE_PX = 2000;

export type ExtractContext = {
  /** Whose rules the records serve: OSHA HazCom (US) or WHMIS (Canada). */
  country: "US" | "CA";
  /** Language of the summaries and notes written for the reviewer. */
  language: "en" | "fr";
};

const COMMON_RULES = `Report only what the document shows. When a field is not present or not readable, return null (or an empty list) and lower the matching confidence score — an honest gap is far more useful to the reviewer than a plausible guess. In particular, copy CAS numbers, hazard codes, hazard and precautionary statements, phone numbers and dates exactly as printed; never fill them in from your own knowledge of the chemical.

Pictograms: report a GHS code only when its pictogram is printed or named in the document.

Sections: an SDS has 16 numbered sections. Add one entry per section that is actually present, with a short factual summary that a practice manager can act on (what to wear, what to do on exposure, how to store). Product labels have no sections — return an empty list.`;

function systemPrompt({ country, language }: ExtractContext) {
  if (country === "US") {
    return `You extract data from Safety Data Sheets (SDS) and chemical product labels for a US healthcare practice's OSHA Hazard Communication (29 CFR 1910.1200) records. The practice relies on your output to decide which hazards and protective measures apply to its staff, and a human reviews it before it is used.

${COMMON_RULES}

Dates: return YYYY-MM-DD. US documents usually write MM/DD/YYYY; if the order is ambiguous, say so in notes and lower revision_date confidence.

Use notes for anything the reviewer should double-check: illegible areas, missing pages, a non-English document, a label photographed at an angle, or a document that is not an SDS at all.`;
  }
  const french =
    language === "fr"
      ? `

Write every section summary and every note in Canadian French, with the WHMIS (SIMDUT) terms used in Québec: fiche de données de sécurité (FDS), mention d'avertissement, mention de danger, conseil de prudence, équipement de protection individuelle (EPI). Give each section the French title of the Hazardous Products Regulations, Schedule 1 (for example "Identification", "Identification des dangers", "Composition/information sur les ingrédients", "Premiers soins"). Everything copied from the document (product name, statements, ingredients) stays exactly as printed, in its own language.`
      : "";
  return `You extract data from Safety Data Sheets (SDS) and hazardous product labels for a Canadian healthcare practice's WHMIS records (Hazardous Products Regulations, SOR/2015-17, and the province's occupational health and safety rules). The practice relies on your output to decide which hazards and protective measures apply to its workers, and a human reviews it before it is used.

${COMMON_RULES}

Dates: return YYYY-MM-DD. Canadian documents write dates as YYYY-MM-DD, DD/MM/YYYY or MM/DD/YYYY. When the day and the month cannot be told apart (both 12 or less, with no month name), say so in notes and lower revision_date confidence.

Language: Canadian SDSs and labels are often in French, in English, or bilingual; that is normal. When the document is bilingual, copy hazard statements, precautionary statements, PPE and other text from the ${language === "fr" ? "French" : "English"} part, exactly as printed.

Use notes for anything the reviewer should double-check: illegible areas, missing pages, a document in a language other than English or French, a label photographed at an angle, or a document that is not an SDS at all.${french}`;
}

export type ScannerErrorCode = "not_configured" | "refused" | "incomplete" | "unreadable" | "api_error";

export class ScannerError extends Error {
  // Declared field rather than a parameter property, so plain Node can run this
  // file (scripts/sds-eval) without a TypeScript compiler.
  readonly code: ScannerErrorCode;

  constructor(message: string, code: ScannerErrorCode) {
    super(message);
    this.name = "ScannerError";
    this.code = code;
  }
}

type Prepared =
  | { kind: "pdf"; data: string }
  | { kind: "image"; data: string; mediaType: "image/jpeg" };

/** Base64-encode PDFs as-is; normalize photos (EXIF rotation, size, JPEG). */
export async function prepare(bytes: Buffer, mime: AcceptedMimeType): Promise<Prepared> {
  if (mime === "application/pdf") {
    return { kind: "pdf", data: bytes.toString("base64") };
  }
  try {
    const jpeg = await sharp(bytes)
      .rotate()
      .resize(IMAGE_MAX_EDGE_PX, IMAGE_MAX_EDGE_PX, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 85, mozjpeg: true })
      .toBuffer();
    return { kind: "image", data: jpeg.toString("base64"), mediaType: "image/jpeg" };
  } catch {
    throw new ScannerError("We couldn't open this image. Try a JPEG or PNG photo.", "unreadable");
  }
}

export async function extractSds(
  bytes: Buffer,
  mime: AcceptedMimeType,
  context: ExtractContext = { country: "US", language: "en" }
): Promise<{ extraction: SdsExtraction; model: string }> {
  const { ANTHROPIC_API_KEY } = getServerEnv();
  if (!ANTHROPIC_API_KEY) {
    throw new ScannerError("The SDS scanner is not configured (missing ANTHROPIC_API_KEY).", "not_configured");
  }

  const input = await prepare(bytes, mime);
  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY, timeout: 110_000, maxRetries: 1 });

  const source: Anthropic.Beta.BetaContentBlockParam =
    input.kind === "pdf"
      ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: input.data } }
      : { type: "image", source: { type: "base64", media_type: input.mediaType, data: input.data } };

  let response;
  try {
    response = await client.beta.messages.parse({
      model: SDS_EXTRACTION_MODEL,
      max_tokens: 16000,
      // Re-run on a fallback model if a safety classifier declines (chemical
      // hazard content can occasionally trip it).
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: {
        effort: "medium",
        format: betaZodOutputFormat(SdsExtractionSchema),
      },
      system: systemPrompt(context),
      messages: [
        {
          role: "user",
          content: [
            source,
            {
              type: "text",
              text: "Extract this document into the required format.",
            },
          ],
        },
      ],
    });
  } catch (error) {
    if (noteAiError("scanner", error)) throw new ScannerError("The scanner is temporarily unavailable. Please try again later.", "api_error");
    if (error instanceof Anthropic.AuthenticationError) {
      throw new ScannerError("The SDS scanner's API key was rejected.", "not_configured");
    }
    if (error instanceof Anthropic.BadRequestError) {
      throw new ScannerError("This file couldn't be processed. Make sure it is a readable PDF or photo.", "unreadable");
    }
    if (error instanceof Anthropic.RateLimitError) {
      throw new ScannerError("The scanner is busy. Please try again in a minute.", "api_error");
    }
    if (error instanceof Anthropic.APIError) {
      throw new ScannerError(`The scanner is temporarily unavailable (${error.status ?? "network"}).`, "api_error");
    }
    throw error;
  }
  await recordAiUsage("scanner", response);

  if (response.stop_reason === "refusal") {
    throw new ScannerError("The scanner declined to process this document.", "refused");
  }
  if (response.stop_reason === "max_tokens" || !response.parsed_output) {
    throw new ScannerError("The scan was incomplete. Try a shorter document or a clearer photo.", "incomplete");
  }

  return { extraction: response.parsed_output, model: response.model };
}
