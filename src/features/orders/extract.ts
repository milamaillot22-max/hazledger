import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

import { OrderExtractionSchema, type OrderExtraction } from "@/features/orders/schema";
import { prepare, ScannerError } from "@/features/sds/extract";
import type { AcceptedMimeType } from "@/features/sds/schema";
import { recordAiUsage } from "@/lib/ai-usage";
import { getServerEnv } from "@/lib/env";
import { noteAiError } from "@/lib/ai-alert";

export const ORDER_EXTRACTION_MODEL = "claude-opus-5-5";

export type OrderContext = { country: "US" | "CA"; language: "en" | "fr" };

const COMMON = `List every purchased product line exactly as printed. Never invent a product, a manufacturer or a catalog number: when a field is not printed, return null.

A forwarded email may contain several messages, signatures and disclaimers: read only the order itself. If the document is not an order or invoice, set is_order_document to false, return no items and explain in notes.`;

function systemPrompt({ country, language }: OrderContext) {
  if (country === "US") {
    return `You read supply orders, invoices, packing slips and order confirmation emails for a US dental, veterinary or medical practice. The practice uses your output to find the chemical products it buys, because each hazardous chemical needs a safety data sheet on file under OSHA's Hazard Communication Standard (29 CFR 1910.1200). The practice manager confirms every line before anything is recorded.

${COMMON}

For each line, suggest whether it is a chemical product. When a line could be either, or you do not recognize the product, answer "unsure" so the manager decides: a chemical wrongly marked not_chemical would leave the practice without its SDS, so never guess not_chemical.`;
  }
  return `You read supply orders, invoices, packing slips and order confirmation emails for a Canadian dental, veterinary or medical practice. Documents may be in English or French. The practice uses your output to find the hazardous products it buys, because each hazardous product needs a safety data sheet on file under WHMIS. The practice manager confirms every line before anything is recorded.

${COMMON}

For each line, suggest whether it is a chemical product (a hazardous product under WHMIS) or a manufactured article such as gloves, syringes or instruments. When a line could be either, or you do not recognize the product, answer "unsure" so the manager decides: a hazardous product wrongly marked not_chemical would leave the practice without its SDS, so never guess not_chemical.${
    language === "fr"
      ? "\n\nWrite every suggestion reason and every note in Canadian French (use \"FDS\" for safety data sheet). Product names, descriptions and manufacturers stay exactly as printed."
      : ""
  }`;
}

export type OrderSource =
  | { kind: "file"; bytes: Buffer; mime: AcceptedMimeType }
  | { kind: "text"; text: string };

/** Longest email body sent to the model (order confirmations are short). */
const MAX_TEXT_CHARS = 60_000;

export async function extractOrder(
  source: OrderSource,
  context: OrderContext = { country: "US", language: "en" }
): Promise<{ extraction: OrderExtraction; model: string }> {
  const { ANTHROPIC_API_KEY } = getServerEnv();
  if (!ANTHROPIC_API_KEY) {
    throw new ScannerError("Order reading is not configured (missing ANTHROPIC_API_KEY).", "not_configured");
  }
  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY, timeout: 110_000, maxRetries: 1 });

  let block: Anthropic.Beta.BetaContentBlockParam;
  if (source.kind === "text") {
    block = { type: "text", text: `<order_email>\n${source.text.slice(0, MAX_TEXT_CHARS)}\n</order_email>` };
  } else {
    const input = await prepare(source.bytes, source.mime);
    block =
      input.kind === "pdf"
        ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: input.data } }
        : { type: "image", source: { type: "base64", media_type: input.mediaType, data: input.data } };
  }

  let response;
  try {
    response = await client.beta.messages.parse({
      model: ORDER_EXTRACTION_MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: betaZodOutputFormat(OrderExtractionSchema) },
      system: systemPrompt(context),
      messages: [{ role: "user", content: [block, { type: "text", text: "List the purchased products in the required format." }] }],
    });
  } catch (error) {
    if (noteAiError("orders", error)) throw new ScannerError("Order reading is temporarily unavailable. Please try again later.", "api_error");
    if (error instanceof Anthropic.AuthenticationError) throw new ScannerError("The order reader's API key was rejected.", "not_configured");
    if (error instanceof Anthropic.BadRequestError) throw new ScannerError("This file couldn't be read. Use a readable PDF or photo.", "unreadable");
    if (error instanceof Anthropic.RateLimitError) throw new ScannerError("The reader is busy. Please try again in a minute.", "api_error");
    if (error instanceof Anthropic.APIError) throw new ScannerError(`The reader is temporarily unavailable (${error.status ?? "network"}).`, "api_error");
    throw error;
  }
  await recordAiUsage("orders", response);

  if (response.stop_reason === "refusal") throw new ScannerError("The reader declined to process this document.", "refused");
  if (response.stop_reason === "max_tokens" || !response.parsed_output) {
    throw new ScannerError("The order was too long to read in one go. Upload it in parts.", "incomplete");
  }
  return { extraction: response.parsed_output, model: response.model };
}
