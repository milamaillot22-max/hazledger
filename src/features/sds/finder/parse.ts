/**
 * Reading the SDS finder's answer. Pure, tested in tests/sds-finder.test.ts.
 *
 * The AI ends its answer with a JSON object. A candidate is kept only if its
 * URL is one the search actually opened (web fetch), is safe to download, and
 * is not a duplicate: a link the model wrote from memory is never trusted.
 */
import { z } from "zod";

import { safeHttpsUrl, sameUrl } from "./url-safety.ts";

const CandidateSchema = z.object({
  url: z.string(),
  product_name: z.string().nullish(),
  manufacturer: z.string().nullish(),
  publisher: z.string().nullish(),
  source: z.enum(["manufacturer", "distributor", "other"]).catch("other"),
  revision_date: z.string().nullish(),
  language: z.string().nullish(),
});

const ReplySchema = z.object({
  candidates: z.array(z.unknown()).default([]),
});

export type FoundSds = {
  url: string;
  product_name: string | null;
  manufacturer: string | null;
  publisher: string | null;
  source: "manufacturer" | "distributor" | "other";
  revision_date: string | null;
  language: string | null;
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function realDate(v: string | null | undefined): string | null {
  if (!v || !ISO_DATE.test(v)) return null;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v ? v : null;
}

/** The last JSON object in a text (a ```json fence first, then the last {...} span). */
export function lastJsonObject(text: string): unknown {
  const fences = [...text.matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].map((m) => m[1]);
  for (const body of fences.reverse()) {
    try {
      return JSON.parse(body);
    } catch {
      /* try the next one */
    }
  }
  const end = text.lastIndexOf("}");
  for (let start = text.lastIndexOf("{", end); start >= 0; start = text.lastIndexOf("{", start - 1)) {
    try {
      return JSON.parse(text.slice(start, end + 1));
    } catch {
      /* widen */
    }
  }
  return null;
}

const clip = (v: string | null | undefined, n: number) => (v ? v.trim().slice(0, n) || null : null);

export function parseFinderReply(text: string, openedUrls: string[], max = 3): FoundSds[] {
  const reply = ReplySchema.safeParse(lastJsonObject(text));
  if (!reply.success) return [];
  const out: FoundSds[] = [];
  for (const raw of reply.data.candidates) {
    const c = CandidateSchema.safeParse(raw);
    if (!c.success) continue;
    const safe = safeHttpsUrl(c.data.url);
    if (!safe) continue;
    const url = safe.toString();
    if (!openedUrls.some((u) => sameUrl(u, url))) continue;
    if (out.some((o) => sameUrl(o.url, url))) continue;
    out.push({
      url,
      product_name: clip(c.data.product_name, 200),
      manufacturer: clip(c.data.manufacturer, 200),
      publisher: clip(c.data.publisher, 200),
      source: c.data.source,
      revision_date: realDate(c.data.revision_date),
      language: clip(c.data.language, 20),
    });
    if (out.length >= max) break;
  }
  // The manufacturer's own copy first, then a distributor's.
  const rank = { manufacturer: 0, distributor: 1, other: 2 } as const;
  return out.sort((a, b) => rank[a.source] - rank[b.source]);
}

/** A newer revision is worth flagging only when both dates are known and the product is the same. */
export function isNewerRevision(current: string | null, found: string | null): boolean {
  const a = realDate(current);
  const b = realDate(found);
  return a !== null && b !== null && b > a;
}
