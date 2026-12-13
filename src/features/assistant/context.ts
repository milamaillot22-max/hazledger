/**
 * "Ask HazLedger": the clinic's confirmed SDSs as the only source of answers.
 * Pure (no I/O), tested in tests/assistant.test.ts.
 */
import { z } from "zod";

/** Confirmed SDSs sent with each question (the library rarely exceeds a few hundred). */
export const MAX_DOCS = 400;
export const MAX_QUESTION = 500;

export type LibrarySds = {
  id: string;
  product_name: string | null;
  manufacturer: string | null;
  revision_date: string | null;
  signal_word: string | null;
  pictograms: string[];
  hazard_statements: unknown;
  ppe: string[];
  sections: unknown;
  document_type: string | null;
};

const sectionList = z.array(z.object({ number: z.number(), title: z.string().nullish(), summary: z.string().nullish() }).passthrough()).catch([]);
const statementList = z.array(z.object({ code: z.string().nullish(), text: z.string().nullish() }).passthrough()).catch([]);

const clean = (s: string | null | undefined) => (s ?? "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim();

/**
 * One <sds> block per confirmed document, numbered S1, S2… The numbers are what
 * the model cites; the ids never leave the server.
 */
export function libraryContext(docs: LibrarySds[]): { text: string; keys: Map<string, LibrarySds> } {
  const keys = new Map<string, LibrarySds>();
  const blocks = docs.slice(0, MAX_DOCS).map((d, i) => {
    const key = `S${i + 1}`;
    keys.set(key, d);
    const hazards = statementList.parse(d.hazard_statements).map((h) => clean([h.code, h.text].filter(Boolean).join(" "))).filter(Boolean);
    const sections = sectionList.parse(d.sections).map((s) => `  [Section ${s.number}${s.title ? ` ${clean(s.title)}` : ""}] ${clean(s.summary)}`);
    return [
      `<sds key="${key}">`,
      `Product: ${clean(d.product_name) || "(no name)"}${d.manufacturer ? ` · Manufacturer: ${clean(d.manufacturer)}` : ""}${d.document_type === "label" ? " · (label only, not a full SDS)" : ""}`,
      d.revision_date ? `Revision date: ${d.revision_date}` : null,
      d.signal_word ? `Signal word: ${d.signal_word}` : null,
      d.pictograms.length ? `Pictograms: ${d.pictograms.join(", ")}` : null,
      hazards.length ? `Hazard statements: ${hazards.join("; ")}` : null,
      d.ppe.length ? `PPE: ${d.ppe.map(clean).join("; ")}` : null,
      ...sections,
      `</sds>`,
    ]
      .filter(Boolean)
      .join("\n");
  });
  return { text: blocks.join("\n\n"), keys };
}

export const AnswerSchema = z.object({
  status: z
    .enum(["answered", "partial", "not_in_sds", "emergency", "off_topic"])
    .describe(
      "answered: the SDSs fully answer it. partial: they answer part of it. not_in_sds: the SDSs do not say. emergency: someone is exposed or hurt right now. off_topic: not about the practice's chemicals."
    ),
  answer: z.string().describe("The answer in plain words for a practice manager, 1-6 short sentences or a short list. Only what the SDSs state."),
  products: z
    .array(
      z.object({
        key: z.string().describe("The <sds key> of a document used, e.g. S3."),
        sections: z.array(z.number().int()).describe("Section numbers used from that SDS (empty if only the header fields were used)."),
      })
    )
    .describe("Every SDS the answer relies on. For a list across products, only the products listed in the answer."),
  gaps: z.string().nullable().describe("What the SDSs do not cover, and who can answer (manufacturer, supervisor). Null if nothing is missing."),
});
export type Answer = z.infer<typeof AnswerSchema>;

export type Source = { id: string; product_name: string | null; sections: number[] };

/** The SDSs an answer cites, resolved to real documents (unknown keys are dropped, duplicates merged). */
export function resolveSources(answer: Answer, keys: Map<string, LibrarySds>): Source[] {
  const out = new Map<string, Source>();
  for (const p of answer.products) {
    const doc = keys.get(p.key.trim().toUpperCase());
    if (!doc) continue;
    const prev = out.get(doc.id);
    const sections = [...new Set([...(prev?.sections ?? []), ...p.sections.filter((n) => n >= 1 && n <= 16)])].sort((a, b) => a - b);
    out.set(doc.id, { id: doc.id, product_name: doc.product_name, sections });
  }
  return [...out.values()];
}

/** An answer that claims to rely on the SDSs must cite at least one real SDS; otherwise it is downgraded. */
export function checkedAnswer(answer: Answer, sources: Source[]): Answer {
  if ((answer.status === "answered" || answer.status === "partial") && sources.length === 0) {
    return { ...answer, status: "not_in_sds" };
  }
  return answer;
}
