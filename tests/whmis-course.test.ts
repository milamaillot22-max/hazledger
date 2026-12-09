import { test } from "node:test";
import assert from "node:assert/strict";

import { courseProblems, WHMIS_PICTOGRAMS, whmisCourse } from "../src/features/training/whmis-course.ts";
import { WHMIS_PROVINCES } from "../src/features/readiness/whmis-rules.ts";

test("the course is complete and consistent in both languages, for every province", () => {
  for (const p of WHMIS_PROVINCES) {
    assert.deepEqual(courseProblems(whmisCourse("en", p), whmisCourse("fr", p)), [], p);
  }
});

test("SDS headings follow Schedule 1 of the Hazardous Products Regulations", () => {
  const en = whmisCourse("en", "ON").sds.sections.map((s) => s.title);
  const fr = whmisCourse("fr", "QC").sds.sections.map((s) => s.title);
  assert.equal(en[3], "First-aid measures");
  assert.equal(en[7], "Exposure controls/Personal protection");
  assert.equal(fr[5], "Mesures à prendre en cas de déversement accidentel");
  assert.equal(fr[12], "Données sur l'élimination");
});

test("signal words are those of the regulations, and the decanting exception follows the province", () => {
  assert.match(whmisCourse("fr", "QC").signalWords.warning, /Attention/);
  assert.match(whmisCourse("en", "BC").signalWords.warning, /Warning/);
  assert.match(whmisCourse("fr", "QC").workplaceLabel.exception, /nom du produit/);
  assert.match(whmisCourse("en", "ON").workplaceLabel.exception, /exclusive control/);
  assert.equal(WHMIS_PICTOGRAMS.length, 9);
});
