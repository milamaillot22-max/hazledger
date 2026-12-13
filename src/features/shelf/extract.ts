import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

import { prepare, ScannerError } from "@/features/sds/extract";
import type { AcceptedMimeType } from "@/features/sds/schema";
import { recordAiUsage } from "@/lib/ai-usage";
import { getServerEnv } from "@/lib/env";

import { ShelfExtractionSchema, type ShelfExtraction } from "./schema";
import { noteAiError } from "@/lib/ai-alert";

export const SHELF_MODEL = "claude-opus-5-5";

function systemPrompt(country: "US" | "CA") {
  const rules =
    country === "US"
      ? "OSHA Hazard Communication (29 CFR 1910.1200): the chemical inventory, an SDS for each hazardous chemical, and workplace labels on secondary containers"
      : "WHMIS (Hazardous Products Regulations and provincial OHS rules): the inventory of hazardous products, an SDS for each, and workplace labels on decanted products";
  return `You look at photos of a healthcare practice's shelves, cabinets, carts or sinks (dental, veterinary or medical clinic) and list the product containers you can see. The practice uses your list to check ${rules}. A person checks every line before acting on it.

Read names only from what is printed and readable on the container. Never identify a product from its shape, color or brand style alone: if the name cannot be read, set product_name to null and confidence low. An honest "not readable" is far more useful than a plausible guess.

Group identical containers into one entry with a count. Report one entry per distinct product across all photos (the same product seen in two photos is one entry).

Flag filled spray bottles, squeeze bottles, tubs or jars that carry no readable product name or hazard label as secondary_unlabeled: this is a common inspection finding.

Ignore people, patients, screens and paperwork. Do not describe anyone.`;
}

export async function extractShelf(
  photos: { bytes: Buffer; mime: AcceptedMimeType }[],
  country: "US" | "CA"
): Promise<{ extraction: ShelfExtraction; model: string }> {
  const { ANTHROPIC_API_KEY } = getServerEnv();
  if (!ANTHROPIC_API_KEY) throw new ScannerError("The shelf scan is not configured (missing ANTHROPIC_API_KEY).", "not_configured");

  const blocks: Anthropic.Beta.BetaContentBlockParam[] = [];
  for (const [i, p] of photos.entries()) {
    const input = await prepare(p.bytes, p.mime);
    if (input.kind !== "image") throw new ScannerError("Use photos (JPEG, PNG or WebP).", "unreadable");
    blocks.push({ type: "text", text: `Photo ${i + 1}:` });
    blocks.push({ type: "image", source: { type: "base64", media_type: input.mediaType, data: input.data } });
  }

  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY, timeout: 110_000, maxRetries: 1 });
  let response;
  try {
    response = await client.beta.messages.parse({
      model: SHELF_MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: betaZodOutputFormat(ShelfExtractionSchema) },
      system: systemPrompt(country),
      messages: [{ role: "user", content: [...blocks, { type: "text", text: "List the product containers in the required format." }] }],
    });
  } catch (error) {
    if (noteAiError("shelf", error)) throw new ScannerError("The shelf scan is temporarily unavailable. Please try again later.", "api_error");
    if (error instanceof Anthropic.AuthenticationError) throw new ScannerError("The shelf scan's API key was rejected.", "not_configured");
    if (error instanceof Anthropic.BadRequestError) throw new ScannerError("These photos couldn't be read. Try clearer photos.", "unreadable");
    if (error instanceof Anthropic.RateLimitError) throw new ScannerError("The shelf scan is busy. Please try again in a minute.", "api_error");
    if (error instanceof Anthropic.APIError) throw new ScannerError(`The shelf scan is temporarily unavailable (${error.status ?? "network"}).`, "api_error");
    throw error;
  }
  await recordAiUsage("shelf", response);
  if (response.stop_reason === "refusal") throw new ScannerError("The shelf scan declined these photos.", "refused");
  if (response.stop_reason === "max_tokens" || !response.parsed_output) {
    throw new ScannerError("Too many products to list at once. Use fewer photos.", "incomplete");
  }
  return { extraction: response.parsed_output, model: response.model };
}
