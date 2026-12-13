import "server-only";

import Anthropic from "@anthropic-ai/sdk";

import { noteAiError } from "@/lib/ai-alert";
import { recordAiUsage } from "@/lib/ai-usage";
import { getServerEnv } from "@/lib/env";

import { parseFinderReply, type FoundSds } from "./parse";

/** Same model as the scanner. */
export const SDS_FINDER_MODEL = "claude-opus-5-5";

export type FinderQuery = {
  product: string;
  manufacturer?: string | null;
  /** US: an OSHA HazCom (GHS) SDS in English. CA: a WHMIS SDS (English or French). */
  country: "US" | "CA";
  language: "en" | "fr";
};

export class FinderError extends Error {
  readonly code: "not_configured" | "refused" | "api_error";
  constructor(message: string, code: FinderError["code"]) {
    super(message);
    this.name = "FinderError";
    this.code = code;
  }
}

function systemPrompt({ country, language }: FinderQuery) {
  const target =
    country === "US"
      ? "a US Safety Data Sheet (OSHA HazCom 2012 or 2024, 16 GHS sections) in English"
      : `a Canadian WHMIS Safety Data Sheet (16 sections, Hazardous Products Regulations), preferably ${language === "fr" ? "in French or bilingual" : "in English or bilingual"}`;
  return `You find the official Safety Data Sheet (SDS) for a product used in a healthcare practice (dental, veterinary or medical clinic). The practice will review the document before relying on it.

Goal: ${target}, as a PDF, for exactly the product named.

How to work:
1. Search the web. Prefer the manufacturer's own website, then a major healthcare distributor (Henry Schein, Patterson, Benco, Darby, Covetrus, McKesson, Medline, Cardinal Health, Midwest Vet Supply, MWI) or the distributor's SDS portal.
2. Open (web_fetch) the PDF itself to confirm it is the SDS for this exact product — same name and variant, not a sister product (for example "CaviWipes" is not "CaviWipes 1") — and read its revision date.
3. Only report a URL you opened with web_fetch and that returned the PDF. Never write a URL from memory or guess one.

Do not report product brochures, technical data sheets, labels, EU/UK SDSs (REACH format), or SDSs for a different country when the right one exists. If you cannot confirm a PDF, report no candidate: an empty answer is better than a wrong document.

Finish your answer with one JSON object and nothing after it, in this shape:
{"candidates":[{"url":"https://…","product_name":"as printed on the SDS","manufacturer":"as printed","publisher":"who hosts the file","source":"manufacturer|distributor|other","revision_date":"YYYY-MM-DD or null","language":"en|fr|en-fr"}]}
List at most 3 candidates, best first.`;
}

function openedUrls(content: Anthropic.Beta.BetaContentBlock[]): string[] {
  const urls: string[] = [];
  for (const block of content) {
    if (block.type === "web_fetch_tool_result" && block.content.type === "web_fetch_result") {
      urls.push(block.content.url);
    }
  }
  return urls;
}

/**
 * Searches the web for the product's official SDS. Returns up to 3 PDF links
 * that the search opened and confirmed, best first (manufacturer, then
 * distributor). Nothing is downloaded here.
 */
export async function findSdsOnline(query: FinderQuery): Promise<FoundSds[]> {
  const { ANTHROPIC_API_KEY } = getServerEnv();
  if (!ANTHROPIC_API_KEY) throw new FinderError("The SDS finder is not configured (missing ANTHROPIC_API_KEY).", "not_configured");

  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY, timeout: 110_000, maxRetries: 1 });
  const ask = [
    `Product: ${query.product.trim().slice(0, 200)}`,
    query.manufacturer ? `Manufacturer or brand: ${query.manufacturer.trim().slice(0, 200)}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: ask }];
  const opened: string[] = [];
  let text = "";

  try {
    // A server-tool turn can pause (pause_turn); continue it a few times at most.
    for (let turn = 0; turn < 4; turn++) {
      const response = await client.beta.messages.create({
        model: SDS_FINDER_MODEL,
        max_tokens: 16000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "medium" },
        system: systemPrompt(query),
        tools: [
          { type: "web_search_20260318", name: "web_search", max_uses: 5 },
          { type: "web_fetch_20260318", name: "web_fetch", max_uses: 6, max_content_tokens: 30000 },
        ],
        messages,
      });
      await recordAiUsage("finder", response);
      opened.push(...openedUrls(response.content));
      if (response.stop_reason === "refusal") throw new FinderError("The finder declined this request.", "refused");
      text = response.content
        .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
        .map((b) => b.text)
        .join("\n");
      if (response.stop_reason !== "pause_turn") break;
      messages.push({ role: "assistant", content: response.content });
    }
  } catch (error) {
    if (noteAiError("finder", error)) throw new FinderError("The finder is temporarily unavailable. Please try again later.", "api_error");
    if (error instanceof FinderError) throw error;
    if (error instanceof Anthropic.AuthenticationError) throw new FinderError("The finder's API key was rejected.", "not_configured");
    if (error instanceof Anthropic.APIError) throw new FinderError(`The finder is temporarily unavailable (${error.status ?? "network"}).`, "api_error");
    throw error;
  }

  return parseFinderReply(text, opened);
}
