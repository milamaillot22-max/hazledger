import { test } from "node:test";
import assert from "node:assert/strict";

import { casNumbersIn, codes, flatten, scoreExtraction, section3, type Fixture } from "../scripts/sds-eval/score.ts";
import type { SdsExtraction } from "../src/features/sds/schema.ts";

const pdfText = `SAFETY DATA SHEET
SECTION 1: Identification
Product name: CaviWipe Surface Disinfectant
Emergency telephone: 1-800-424-9300
Revision date: 03/15/2025
SECTION 2: Hazards identification
Signal word: Warning
H319 Causes serious eye irritation.   H336 May cause drowsiness or dizziness.
P280 Wear eye protection.
SECTION 3: Composition/information on ingredients
Isopropanol            67 – 63 - 0      10-20 %
2-Butoxyethanol        111-76-2         1-5 %
SECTION 4: First-aid measures
SECTION 8: Exposure controls  (OEL for ethanol 64-17-5)
SECTION 9: Physical and chemical properties
${"Appearance: clear liquid. Odour: alcohol-like. pH: 7.\n".repeat(40)}SECTION 16: Other information`;

const fixture: Fixture = { id: "t", url: "https://example.org/t.pdf", country: "US", language: "en", expectCas: ["67-63-0"] };

const good: SdsExtraction = {
  document_type: "sds",
  product_name: "CaviWipe Surface Disinfectant",
  product_identifiers: [],
  manufacturer: { name: "Acme", phone: null, emergency_phone: "1-800-424-9300" },
  recommended_use: null,
  revision_date: "2025-03-15",
  signal_word: "Warning",
  pictograms: ["GHS07"],
  hazard_statements: [{ code: "H319", text: "Causes serious eye irritation." }, { code: "H336", text: "May cause drowsiness or dizziness." }],
  precautionary_statements: [{ code: "P280", text: "Wear eye protection." }],
  ingredients: [
    { name: "Isopropanol", cas_number: "67-63-0", concentration: "10-20 %" },
    { name: "2-Butoxyethanol", cas_number: "111-76-2", concentration: "1-5 %" },
  ],
  ppe: ["Safety glasses"],
  sections: Array.from({ length: 16 }, (_, i) => ({
    number: i + 1,
    title: `Section ${i + 1}`,
    summary: "Wear gloves and eye protection when you handle the product, and store it in a cool place with the cap closed.",
  })),
  confidence: { product_name: 1, manufacturer: 1, revision_date: 1, hazards: 1, ingredients: 1 },
  notes: [],
};

test("flatten joins CAS numbers split by spaces or typographic dashes", () => {
  assert.ok(flatten(pdfText).includes("67-63-0"));
});

test("section3 keeps only the composition table", () => {
  const s3 = section3(pdfText)!;
  assert.deepEqual(casNumbersIn(s3).sort(), ["111-76-2", "67-63-0"]);
  assert.ok(!s3.includes("64-17-5"));
});

test("codes splits combined statements", () => {
  assert.deepEqual(codes([{ code: "H302+H332" }, { code: null }, { code: "P305 + P351 + P338" }]), ["H302", "H332", "P305", "P351", "P338"]);
});

test("a faithful extraction passes every check", () => {
  const score = scoreExtraction(good, pdfText, fixture);
  assert.deepEqual(score.checks.filter((c) => !c.ok), []);
  assert.equal(score.passed, true);
  assert.equal(score.casRecall, 1);
  assert.equal(score.sections, 16);
});

test("an invented CAS number or H code is a critical failure", () => {
  const bad = {
    ...good,
    ingredients: [...good.ingredients, { name: "Ethanol", cas_number: "64-17-6", concentration: null }],
    hazard_statements: [...good.hazard_statements, { code: "H225", text: "Highly flammable liquid and vapour." }],
  };
  const failed = scoreExtraction(bad, pdfText, fixture).checks.filter((c) => !c.ok);
  assert.deepEqual(failed.map((c) => c.severity), ["critical", "critical"]);
  assert.match(failed[0].detail!, /64-17-6/);
  assert.match(failed[1].detail!, /H225/);
});

test("a missed ingredient lowers recall and a missed known ingredient is critical", () => {
  const bad = { ...good, ingredients: [good.ingredients[1]] };
  const score = scoreExtraction(bad, pdfText, fixture);
  assert.equal(score.casRecall, 0.5);
  assert.ok(score.checks.some((c) => !c.ok && c.severity === "critical" && c.name.includes("67-63-0")));
});

test("a wrong signal word, missing sections and English summaries for a French clinic fail", () => {
  const bad = { ...good, signal_word: "Danger" as const, sections: good.sections.slice(0, 9) };
  const failed = scoreExtraction(bad, pdfText, { ...fixture, language: "fr" }).checks.filter((c) => !c.ok).map((c) => c.name);
  assert.ok(failed.includes("Signal word is printed in the document"));
  assert.ok(failed.includes("All 16 sections are summarised"));
  assert.ok(failed.includes("Summaries are written in French"));
});

test("an expected CAS that this edition does not print is not held against the scanner", () => {
  const score = scoreExtraction(good, pdfText, { ...fixture, expectCas: ["7722-84-1"] });
  assert.equal(score.passed, true);
});

test("section3 finds numbered and French headings without the word Section", () => {
  const en = "2. HAZARDS\n3. COMPOSITION/INFORMATION ON INGREDIENTS\nEthanol 64-17-5\n4. FIRST-AID MEASURES\nWater 7732-18-5";
  assert.deepEqual(casNumbersIn(section3(en)!), ["64-17-5"]);
  const fr = "RUBRIQUE 2\nCOMPOSITION/INFORMATIONS SUR LES COMPOSANTS\nPeroxyde d'hydrogène 7722-84-1\nPREMIERS SOINS\nEau 7732-18-5";
  assert.deepEqual(casNumbersIn(section3(fr)!), ["7722-84-1"]);
});

test("a scanned PDF with no text layer is not scored as invented values", () => {
  const score = scoreExtraction(good, "   \n  ", fixture);
  assert.equal(score.grounded, false);
  assert.equal(score.passed, true);
});
