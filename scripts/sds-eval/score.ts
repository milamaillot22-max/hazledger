/**
 * Scores one scanner extraction against the text of the PDF it came from.
 * There is no hand-written answer key: every value the scanner reports must be
 * printed in the document (a value that is not is a hallucination), and every
 * CAS number printed in Section 3 should be reported (recall). Pure functions,
 * unit-tested in tests/sds-eval.test.ts.
 */
import type { SdsExtraction } from "../../src/features/sds/schema.ts";
import { isValidCas } from "../../src/features/sds/normalize.ts";

export type Fixture = {
  id: string;
  url: string;
  country: "US" | "CA";
  language: "en" | "fr";
  /** CAS numbers this product is known to contain; each must be reported. */
  expectCas?: string[];
  expectSignal?: "Danger" | "Warning";
};

export type Severity = "critical" | "major";
export type Check = { name: string; ok: boolean; severity: Severity; detail?: string };
/** grounded = false when the PDF is a scan with no text layer: values cannot be checked against its text. */
export type Score = { checks: Check[]; passed: boolean; casRecall: number | null; sections: number; grounded: boolean };

/** Below this many non-blank characters the PDF is treated as a scan (no usable text layer). */
export const MIN_TEXT_CHARS = 1500;

const CAS_IN_TEXT = /(?<![\d-])(\d{2,7})-(\d{2})-(\d)(?![\d-])/g;

/** Same text, with every dash variant turned into "-" and spaces around dashes removed. */
export function flatten(text: string): string {
  return text
    .replace(/[‐-―−﹣－]/g, "-")
    .replace(/\s*-\s*/g, "-")
    .replace(/[ \t ]+/g, " ");
}

const digitsOnly = (s: string) => s.replace(/\D/g, "");

const SECTION3_START = [
  /(?:section|rubrique)\s*(?:3|III)\b/i,
  /^\s*3\s*[.:)-]?\s*(?:composition|information on ingredients|informations? sur les)/im,
  /composition\s*\/\s*informations?\s+(?:on|sur)/i,
];
const SECTION3_END = [
  /(?:section|rubrique)\s*(?:4|IV)\b/i,
  /^\s*4\s*[.:)-]?\s*(?:first|premiers)/im,
  /first[- ]aid measures|premiers (?:soins|secours)/i,
];

/** The part of the text between the Section 3 and Section 4 headings, when both are found. */
export function section3(text: string): string | null {
  const starts = SECTION3_START.map((re) => re.exec(text)).filter((m): m is RegExpExecArray => !!m);
  if (starts.length === 0) return null;
  const start = starts.reduce((a, b) => (b.index < a.index ? b : a));
  const rest = text.slice(start.index + start[0].length);
  const ends = SECTION3_END.map((re) => re.exec(rest)).filter((m): m is RegExpExecArray => !!m);
  if (ends.length === 0) return null;
  return rest.slice(0, Math.min(...ends.map((m) => m.index)));
}

export function casNumbersIn(text: string): string[] {
  const found = new Set<string>();
  for (const m of flatten(text).matchAll(CAS_IN_TEXT)) {
    const cas = `${m[1]}-${m[2]}-${m[3]}`;
    if (isValidCas(cas)) found.add(cas);
  }
  return [...found];
}

/** "H302+H332" and "H302 + H332" count as two codes. */
export function codes(list: { code: string | null }[]): string[] {
  return list.flatMap((s) => (s.code ?? "").toUpperCase().match(/[HP]\d{3}[A-Za-z]{0,2}/g) ?? []);
}

const FRENCH = /\b(le|la|les|des|du|et|une|pour|avec|dans)\b/gi;
const ENGLISH = /\b(the|and|with|for|of|to|in|wear)\b/gi;

export function scoreExtraction(extraction: SdsExtraction, text: string, fixture: Fixture): Score {
  const flat = flatten(text);
  const lower = flat.toLowerCase();
  const compact = lower.replace(/\s+/g, "");
  const checks: Check[] = [];
  const add = (name: string, ok: boolean, severity: Severity, detail?: string) =>
    checks.push({ name, ok, severity, detail: ok ? undefined : detail });

  add("Recognised as an SDS", extraction.document_type === "sds", "critical", `document_type = ${extraction.document_type}`);

  const grounded = text.replace(/\s/g, "").length >= MIN_TEXT_CHARS;
  if (!grounded) {
    const sections = new Set(extraction.sections.map((s) => s.number)).size;
    add("Product name found", !!extraction.product_name, "major", "none reported");
    add("Ingredients found", extraction.ingredients.length > 0, "major", "none reported");
    for (const cas of extraction.ingredients.map((i) => i.cas_number).filter((c): c is string => !!c)) {
      add(`CAS ${cas} passes its check digit`, isValidCas(cas), "major", "invalid check digit");
    }
    return { checks, passed: checks.every((c) => c.ok), casRecall: null, sections, grounded };
  }

  // Hallucination checks: everything reported must be printed in the document.
  const reportedCas = extraction.ingredients.map((i) => i.cas_number?.trim()).filter((c): c is string => !!c);
  const inventedCas = reportedCas.filter((c) => !flat.includes(flatten(c)));
  add("Every CAS number reported is printed in the document", inventedCas.length === 0, "critical", `not in the PDF: ${inventedCas.join(", ")}`);

  const hCodes = codes(extraction.hazard_statements);
  const inventedH = hCodes.filter((c) => !compact.includes(c.toLowerCase()));
  add("Every H code reported is printed in the document", inventedH.length === 0, "critical", `not in the PDF: ${inventedH.join(", ")}`);

  const pCodes = codes(extraction.precautionary_statements);
  const inventedP = pCodes.filter((c) => !compact.includes(c.toLowerCase()));
  add("Every P code reported is printed in the document", inventedP.length === 0, "major", `not in the PDF: ${inventedP.join(", ")}`);

  if (extraction.signal_word) {
    const words = extraction.signal_word === "Danger" ? ["danger"] : ["warning", "attention", "avertissement"];
    add("Signal word is printed in the document", words.some((w) => lower.includes(w)), "critical", `"${extraction.signal_word}" not found`);
  }
  if (fixture.expectSignal) {
    add(`Signal word is ${fixture.expectSignal}`, extraction.signal_word === fixture.expectSignal, "critical", `got ${extraction.signal_word ?? "none"}`);
  }

  if (extraction.revision_date) {
    const year = extraction.revision_date.slice(0, 4);
    add("Revision year is printed in the document", flat.includes(year), "major", `${extraction.revision_date} (year ${year} not found)`);
  }

  if (extraction.product_name) {
    const words = extraction.product_name.toLowerCase().match(/[\p{L}\d]{3,}/gu) ?? [];
    const found = words.filter((w) => lower.includes(w)).length;
    add("Product name is printed in the document", words.length === 0 || found / words.length >= 0.6, "major", `"${extraction.product_name}"`);
  } else {
    add("Product name found", false, "major", "none reported");
  }

  const phone = extraction.manufacturer.emergency_phone;
  if (phone && digitsOnly(phone).length >= 7) {
    const tail = digitsOnly(phone).slice(-7);
    add("Emergency phone is printed in the document", digitsOnly(flat).includes(tail), "major", phone);
  }

  // Recall: every valid CAS printed in Section 3 is reported.
  let casRecall: number | null = null;
  const s3 = section3(text);
  if (s3) {
    const printed = casNumbersIn(s3);
    if (printed.length > 0) {
      const reported = new Set(reportedCas.map((c) => flatten(c)));
      const missing = printed.filter((c) => !reported.has(c));
      casRecall = (printed.length - missing.length) / printed.length;
      add("Every CAS number in Section 3 is reported", missing.length === 0, "major", `missed: ${missing.join(", ")}`);
    }
  }
  // A known ingredient counts only when this edition of the SDS prints its CAS number.
  for (const cas of (fixture.expectCas ?? []).filter((c) => flat.includes(c))) {
    add(`Known ingredient ${cas} is reported`, reportedCas.some((c) => flatten(c) === cas), "critical", "missing");
  }

  // Completeness: a 16-section SDS yields 16 sections.
  const sections = new Set(extraction.sections.map((s) => s.number)).size;
  if (/(?:section|rubrique)\s*16\b/i.test(flat)) {
    add("All 16 sections are summarised", sections === 16, "major", `${sections} of 16`);
  }

  // Language of the summaries written for the reviewer.
  const summaries = extraction.sections.map((s) => s.summary).join(" ");
  if (summaries.length > 200) {
    const fr = (summaries.match(FRENCH) ?? []).length;
    const en = (summaries.match(ENGLISH) ?? []).length;
    const ok = fixture.language === "fr" ? fr > en : en > fr;
    add(`Summaries are written in ${fixture.language === "fr" ? "French" : "English"}`, ok, "major", `fr words ${fr}, en words ${en}`);
  }

  const passed = checks.every((c) => c.ok);
  return { checks, passed, casRecall, sections, grounded };
}
