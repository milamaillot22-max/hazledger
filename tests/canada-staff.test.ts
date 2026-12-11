import { test } from "node:test";
import assert from "node:assert/strict";

import { buildDigest } from "../src/features/digest/build.ts";
import { EMERGENCY_TEXT, guideProblems, SITUATIONS, staffLanguages, type EmergencyGuide } from "../src/features/emergency/guide.ts";
import { POISON_LINES, poisonRegion, withPoison } from "../src/features/emergency/poison.ts";
import { pickStaffLanguage, STAFF_TEXT } from "../src/features/team-access/staff-text.ts";

test("staff see the poison centre of their state or province", () => {
  assert.equal(poisonRegion("US", "CA"), "US"); // California
  assert.equal(poisonRegion(undefined, "TX"), "US");
  assert.equal(poisonRegion("CA", "ON"), "ON");
  assert.equal(poisonRegion("CA", "BC"), "BC");
  assert.equal(poisonRegion("CA", "QC"), "QC");
  assert.equal(poisonRegion("CA", "AB"), "AB");
  assert.equal(poisonRegion("CA", "SK"), "CA"); // never the US line in Canada
  assert.equal(POISON_LINES.AB.display, "1-800-332-1414");
  assert.equal(POISON_LINES.QC.display, "1-800-463-5060");
  assert.equal(POISON_LINES.ON.display, "1-800-268-9017");
  assert.equal(POISON_LINES.BC.display, "1-800-567-8911");
  for (const l of Object.values(POISON_LINES)) {
    assert.equal(l.tel, `+1${l.display.replace(/\D/g, "").slice(1)}`, l.name);
    assert.match(l.source, /^https:\/\//);
  }
});

test("emergency texts name the right centre in every language, with no placeholder left", () => {
  for (const lang of ["en", "es", "fr"] as const) {
    for (const [key, text] of Object.entries(EMERGENCY_TEXT[lang])) {
      const filled = withPoison(text, lang === "es" ? "US" : "QC", lang);
      assert.doesNotMatch(filled, /\{poison\}/, `${lang}.${key}`);
      if (lang === "fr") assert.doesNotMatch(filled, /Poison Help/, `${lang}.${key}`);
    }
  }
  assert.equal(withPoison(EMERGENCY_TEXT.fr.none_stated, "QC", "fr"), "Si la personne vous inquiète, appelez le Centre antipoison du Québec.");
  assert.equal(withPoison(EMERGENCY_TEXT.en.none_stated, "ON", "en"), "If you are worried about the person, call the Ontario Poison Centre.");
});

test("every language has the same emergency and staff-page keys", () => {
  const keys = (o: Record<string, string>) => Object.keys(o).sort();
  assert.deepEqual(keys(EMERGENCY_TEXT.fr), keys(EMERGENCY_TEXT.en));
  assert.deepEqual(keys(EMERGENCY_TEXT.es), keys(EMERGENCY_TEXT.en));
  assert.deepEqual(keys(STAFF_TEXT.fr), keys(STAFF_TEXT.en));
  assert.deepEqual(keys(STAFF_TEXT.es), keys(STAFF_TEXT.en));
});

test("staff languages: Spanish in the US, French in Canada; Québec opens in French", () => {
  assert.deepEqual(staffLanguages("US"), ["en", "es"]);
  assert.deepEqual(staffLanguages("CA"), ["en", "fr"]);
  assert.equal(pickStaffLanguage(["en", "fr"], { province: "QC", acceptLanguage: "en-CA,en" }), "fr");
  assert.equal(pickStaffLanguage(["en", "fr"], { province: "QC", requested: "en" }), "en");
  assert.equal(pickStaffLanguage(["en", "fr"], { province: "ON", acceptLanguage: "fr-CA,fr;q=0.9" }), "fr");
  assert.equal(pickStaffLanguage(["en", "fr"], { province: "ON", acceptLanguage: "es-MX" }), "en");
  assert.equal(pickStaffLanguage(["en", "es"], { acceptLanguage: "es-US,es" }), "es");
  assert.equal(pickStaffLanguage(["en", "es"], { requested: "fr" }), "en");
});

const situation = (steps: string[]) => ({ steps, medical: "doctor" as const });
const lang = (steps: string[]) => Object.fromEntries(SITUATIONS.map((s) => [s, situation(steps)])) as EmergencyGuide["en"];

test("a Canadian guide (English and French) passes the same checks as a US one", () => {
  assert.deepEqual(guideProblems({ en: lang(["Rinse with water."]), fr: lang(["Rincer à l'eau."]) }), []);
  assert.notDeepEqual(guideProblems({ en: lang(["Rinse.", "Call."]), fr: lang(["Rincer."]) }), []);
  assert.deepEqual(guideProblems({ en: lang(["Rinse."]) }), ["the guide has English only"]);
});

test("the weekly email names WHMIS and uses Canadian dates for Canadian clinics", () => {
  const base = {
    clinicName: "Clinique Test",
    weekOf: "2026-12-07",
    score: { met: 10, applicable: 10, percent: 100 },
    previousPercent: null,
    nextSteps: [],
    activity: { sdsConfirmed: [], sdsArchived: [], trainingRecords: 0, staffAdded: 0 },
    appUrl: "https://example.com",
    readinessUrl: "https://example.com/r",
    unsubscribeUrl: "https://example.com/u",
  };
  const ca = buildDigest({ ...base, program: "WHMIS" });
  assert.equal(ca.subject, "Clinique Test: every WHMIS point in order");
  assert.match(ca.text, /week of 2026-12-07/);
  assert.equal(buildDigest(base).subject, "Clinique Test: every HazCom point in order");
});
