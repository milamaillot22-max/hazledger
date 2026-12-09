import { test } from "node:test";
import assert from "node:assert/strict";

import {
  EMERGENCY_TEXT,
  EmergencyGuideSchema,
  guideProblems,
  needsEyewash,
  rankProducts,
  SITUATION_SECTION,
  SITUATIONS,
  situationSteps,
  type EmergencyGuide,
} from "../src/features/emergency/guide.ts";

function guide(over: Partial<Record<"en" | "es", Partial<EmergencyGuide["en"]>>> = {}): EmergencyGuide {
  const lang = (word: string) =>
    Object.fromEntries(SITUATIONS.map((s) => [s, { steps: [`${word} ${s} 1`, `${word} ${s} 2`], medical: "doctor_if_symptoms" }])) as EmergencyGuide["en"];
  return { en: { ...lang("Do"), ...over.en }, es: { ...lang("Haga"), ...over.es } };
}

test("a well-formed guide passes the schema and the checks", () => {
  const g = guide();
  assert.ok(EmergencyGuideSchema.safeParse(g).success);
  assert.deepEqual(guideProblems(g), []);
});

test("English and Spanish must match in steps and medical follow-up", () => {
  const g = guide({ es: { eyes: { steps: ["Enjuague"], medical: "doctor_if_symptoms" } } });
  assert.ok(guideProblems(g).some((p) => p.startsWith("eyes")));
  const h = guide({ es: { fire: { steps: ["a b c", "d e f"], medical: "call_911" } } });
  assert.ok(guideProblems(h).some((p) => p.startsWith("fire")));
});

test("situations map to the SDS section they come from (1910.1200(g)(2))", () => {
  assert.equal(SITUATION_SECTION.eyes, 4);
  assert.equal(SITUATION_SECTION.swallowed, 4);
  assert.equal(SITUATION_SECTION.fire, 5);
  assert.equal(SITUATION_SECTION.spill, 6);
});

test("empty steps mean no specific instruction, never invented ones", () => {
  const g = guide({ en: { swallowed: { steps: [], medical: "none_stated" } } });
  assert.equal(situationSteps(g, "swallowed", "en"), null);
  assert.equal(situationSteps(null, "eyes", "en"), null);
  assert.equal(situationSteps(g, "eyes", "es")?.steps[0], "Haga eyes 1");
});

test("products with specific steps come first, then by name", () => {
  const none = guide({ en: { eyes: { steps: [], medical: "none_stated" } } });
  const docs = [
    { product_name: "Zeta", emergency_guide: guide() },
    { product_name: "Alpha", emergency_guide: none },
    { product_name: "Beta", emergency_guide: null },
    { product_name: "Gamma", emergency_guide: guide() },
  ];
  assert.deepEqual(rankProducts(docs, "eyes").map((d) => d.product_name), ["Gamma", "Zeta", "Alpha", "Beta"]);
});

test("corrosive products trigger the eyewash reminder (1910.151(c))", () => {
  assert.equal(needsEyewash(["GHS05", "GHS07"]), true);
  assert.equal(needsEyewash(["GHS02"]), false);
});

test("both languages have every label, and medical lines quote the SDS", () => {
  const keys = Object.keys(EMERGENCY_TEXT.en).sort();
  assert.deepEqual(Object.keys(EMERGENCY_TEXT.es).sort(), keys);
  for (const s of SITUATIONS) assert.ok(EMERGENCY_TEXT.en[s] && EMERGENCY_TEXT.es[s]);
  for (const k of ["call_911", "poison_center", "doctor", "doctor_if_symptoms"]) {
    assert.match(EMERGENCY_TEXT.en[k], /^The SDS says/);
    assert.match(EMERGENCY_TEXT.es[k], /^La hoja de datos indica/);
  }
});
