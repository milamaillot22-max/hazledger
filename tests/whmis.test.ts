import { test } from "node:test";
import assert from "node:assert/strict";

import { evaluateReadiness, type ReadinessInput } from "../src/features/readiness/evaluate.ts";
import { jurisdictionOf, rulesFor } from "../src/features/readiness/jurisdiction.ts";
import { RULES } from "../src/features/readiness/rules.ts";
import {
  WHMIS_NOTES,
  WHMIS_PROVINCES,
  WHMIS_REVIEWED_ON,
  WHMIS_RULES,
  WHMIS_SOURCES,
  type WhmisProvince,
} from "../src/features/readiness/whmis-rules.ts";
import { CA_PROVINCE_CODES } from "../src/features/clinics/constants.ts";

const today = "2026-12-09";
const AUTO_IDS = new Set([...RULES.filter((r) => r.kind === "auto").map((r) => r.id), "sds_three_years"]);
const OFFICIAL =
  /^https:\/\/(www\.(ontario\.ca|worksafebc\.com|legisquebec\.gouv\.qc\.ca|princeedwardisland\.ca)|search-ohs-laws\.alberta\.ca|web2\.gov\.mb\.ca|novascotia\.ca|www2\.gnb\.ca|assembly\.nl\.ca|laws\.yukon\.ca)\//;

const sds = (over: Partial<ReadinessInput["docs"][number]> = {}) => ({
  status: "current",
  document_type: "sds",
  product_name: "Cavicide",
  revision_date: "2025-06-01",
  archived_at: null,
  ...over,
});
const yes = (rule_id: string, answered_at = "2026-12-01T10:00:00Z") => ({ rule_id, answer: "yes" as const, rule_version: 1, answered_at });

function ready(province: WhmisProvince): ReadinessInput {
  const rules = WHMIS_RULES[province];
  return {
    docs: [
      sds({ hazard_statements: [{ code: "H319", text: "Causes serious eye irritation." }] }),
      sds({ product_name: "Opti-Cide3" }),
      sds({ product_name: "Etch-Rite 38% phosphoric acid", pictograms: ["GHS05"], hazard_statements: [{ code: "H314", text: "Causes severe skin burns and eye damage." }] }),
    ],
    teamAccess: { enabled: true, posterPrintedAt: "2026-11-15T09:00:00Z" },
    staff: [{ id: "a", left_on: null, full_name: "Ana" }],
    records: [{ staff_member_id: "a", topic: "initial", trained_on: "2026-11-20" }],
    productsAddedOn: ["2026-11-10"],
    answers: rules.filter((r) => r.kind === "manual").map((r) => yes(r.id)),
    orders: { total: 3, toReview: 0, sdsInReview: 0, sdsMissing: [] },
    today,
    rules,
  };
}
const check = (input: ReadinessInput, id: string) => evaluateReadiness(input).checks.find((c) => c.rule.id === id)!;

test("each province rule cites its provincial text with an official link", () => {
  for (const p of WHMIS_PROVINCES) {
    const ids = new Set<string>();
    for (const r of WHMIS_RULES[p]) {
      assert.ok(!ids.has(r.id), `${p}: duplicate rule id ${r.id}`);
      ids.add(r.id);
      assert.ok(r.citations.length > 0, `${p}/${r.id} has no citation`);
      for (const c of r.citations) assert.match(c.url, OFFICIAL, `${p}/${r.id}: ${c.url}`);
      if (r.kind === "manual") assert.ok(r.id.startsWith(`${p.toLowerCase()}_`), `${p}/${r.id}: manual ids carry the province prefix`);
      else assert.ok(AUTO_IDS.has(r.id), `${p}/${r.id}: unknown auto rule`);
    }
    for (const s of WHMIS_SOURCES[p]) assert.match(s.url, OFFICIAL);
    assert.match(WHMIS_NOTES[p].citation.url, OFFICIAL);
  }
});

test("the WHMIS rules were reviewed against the provincial texts within the last 12 months", () => {
  const age = (Date.now() - Date.parse(`${WHMIS_REVIEWED_ON}T00:00:00Z`)) / 86_400_000;
  assert.ok(age <= 366, `WHMIS rules last reviewed ${WHMIS_REVIEWED_ON}. Re-check each province's text, bump changed versions, then update WHMIS_REVIEWED_ON.`);
});

test("sign-up provinces are exactly the provinces with a verified rule set", () => {
  assert.deepEqual([...CA_PROVINCE_CODES].sort(), [...WHMIS_PROVINCES].sort());
});

test("the 3-year SDS rule applies exactly where the text sets it: BC, Nova Scotia, Newfoundland and Labrador, Yukon", () => {
  const withRule = WHMIS_PROVINCES.filter((p) => WHMIS_RULES[p].some((r) => r.id === "sds_three_years"));
  assert.deepEqual([...withRule].sort(), ["BC", "NL", "NS", "YT"]);
  assert.ok(!RULES.some((r) => (r.id as string) === "sds_three_years"));
});

test("OSHA-only requirements are not part of any Canadian rule set", () => {
  for (const p of WHMIS_PROVINCES) {
    const ids = WHMIS_RULES[p].map((r) => r.id);
    for (const usOnly of ["chemical_list", "written_program", "hcs_2024_update", "original_labels"]) assert.ok(!ids.includes(usOnly as never), `${p} has ${usOnly}`);
  }
});

test("a clinic with everything in order scores 100% in each province", () => {
  for (const p of WHMIS_PROVINCES) {
    const r = evaluateReadiness(ready(p));
    assert.equal(r.score.percent, 100, `${p}: ${r.checks.filter((c) => c.status !== "met").map((c) => c.rule.id).join(", ")}`);
    assert.equal(r.score.applicable, WHMIS_RULES[p].length);
  }
});

test("BC: an SDS 3 years from its revision date needs an update", () => {
  const input = ready("BC");
  input.docs = [sds(), sds({ product_name: "Old Etch", revision_date: "2023-12-01" })];
  const c = check(input, "sds_three_years");
  assert.equal(c.status, "action");
  assert.match(c.detail, /Old Etch/);
  assert.equal(c.canConfirmSupplierUnchanged, true);
});

test("BC: the supplier's written confirmation covers the SDSs old at that date, not later ones", () => {
  const input = ready("BC");
  input.docs = [sds({ product_name: "Old Etch", revision_date: "2023-11-01" })];
  input.answers.push(yes("sds_three_years", "2026-12-02T10:00:00Z"));
  assert.equal(check(input, "sds_three_years").status, "met");

  input.docs.push(sds({ product_name: "Bonding Agent", revision_date: "2023-12-06" })); // reaches 3 years after the answer
  const c = check(input, "sds_three_years");
  assert.equal(c.status, "action");
  assert.match(c.detail, /Bonding Agent/);
  assert.doesNotMatch(c.detail, /Old Etch/);
});

test("BC: an SDS with no revision date cannot be checked and asks for the date", () => {
  const input = ready("BC");
  input.docs = [sds({ revision_date: null })];
  const c = check(input, "sds_three_years");
  assert.equal(c.status, "action");
  assert.match(c.detail, /no revision date/);
  assert.equal(c.canConfirmSupplierUnchanged, false);
});

test("answers do not cross jurisdictions: an OSHA answer does not count in Ontario", () => {
  const input = ready("ON");
  input.answers = RULES.filter((r) => r.kind === "manual").map((r) => yes(r.id));
  const r = evaluateReadiness(input);
  for (const c of r.checks.filter((x) => x.rule.kind === "manual")) assert.equal(c.status, "unanswered", c.rule.id);
});

test("jurisdiction: US clinics keep OSHA HazCom, Canadian clinics get their province, unknown provinces are refused", () => {
  // California, not Canada: the federal rules plus Cal/OSHA's own.
  assert.deepEqual(jurisdictionOf("US", "CA"), { kind: "osha", state: "CA" });
  assert.deepEqual(rulesFor(jurisdictionOf("US", "CA")).slice(0, RULES.length), [...RULES]);
  assert.equal(rulesFor(jurisdictionOf("US", "TX")), RULES);
  assert.equal(rulesFor(jurisdictionOf("CA", "QC")), WHMIS_RULES.QC);
  assert.throws(() => jurisdictionOf("CA", "SK"));
});

test("Québec: a new product needs training before use, no confirmation can replace it (r 8.1, s. 32)", () => {
  const input = ready("QC");
  input.productsAddedOn = ["2026-12-05"];
  input.answers.push(yes("new_hazard_training", "2026-12-06T10:00:00Z"));
  const c = check(input, "new_hazard_training");
  assert.equal(c.status, "action");
  assert.ok(!c.canConfirmNoNewHazard);
  assert.match(c.detail, /before they use them/);
});

test("Ontario and BC: workers informed of a new product's hazards can be confirmed", () => {
  for (const p of ["ON", "BC"] as const) {
    const input = ready(p);
    input.productsAddedOn = ["2026-12-05"];
    const before = check(input, "new_hazard_training");
    assert.equal(before.status, "action");
    assert.equal(before.canConfirmNoNewHazard, true);
    assert.match(before.detail, /informed/);
    input.answers.push(yes("new_hazard_training", "2026-12-06T10:00:00Z"));
    assert.equal(check(input, "new_hazard_training").status, "met");
  }
});

test("Canadian details show dates as YYYY-MM-DD", () => {
  const input = { ...ready("ON"), dateStyle: "iso" as const };
  assert.match(check(input, "team_access").detail, /2026-11-15/);
  assert.match(check(input, "on_updated_sds").detail, /2026-12-01/);
});

test("Alberta: rules come from OHS Code Part 29 and s. 24, with no annual review and no 3-year SDS limit", () => {
  const rules = WHMIS_RULES.AB;
  const ids = rules.map((r) => r.id);
  assert.ok(!ids.includes("sds_three_years"));
  assert.ok(!ids.some((id) => /_review$|_update$/.test(id)));
  for (const r of rules) {
    for (const c of r.citations) assert.match(c.ref, /^Alberta OHS Code s\. (24|39[4-9]|40\d)/, `${r.id}: ${c.ref}`);
  }
  assert.equal(rules.find((r) => r.id === "new_hazard_training")?.newProduct, "training_required");
  assert.deepEqual(jurisdictionOf("CA", "AB"), { kind: "whmis", province: "AB" });
});

const MORE_SET = ["MB", "NS", "NB", "NL", "PE", "YT"] as const;

test("Manitoba, the Atlantic provinces and Yukon: each citation names its own regulation", () => {
  const prefix: Record<(typeof MORE_SET)[number], RegExp> = {
    MB: /^Man\. Reg\. 217\/2006, s\. 35\.\d/,
    NS: /^N\.S\. Reg\. 52\/2013, s\. 3\.\d/,
    NB: /^N\.B\. Reg\. 2016-6, s\. \d/,
    NL: /^NLR 34\/18, s\. \d/,
    PE: /^P\.E\.I\. WHMIS Regs, s\. \d/,
    YT: /^Y\.O\.I\.C\. 2015\/151, s\. \d/,
  };
  for (const p of MORE_SET) {
    for (const r of WHMIS_RULES[p]) for (const c of r.citations) assert.match(c.ref, prefix[p], `${p}/${r.id}: ${c.ref}`);
    assert.deepEqual(jurisdictionOf("CA", p), { kind: "whmis", province: p });
    // Only the WHMIS regulations were reviewed: no emergency washing rule is claimed.
    assert.ok(!WHMIS_RULES[p].some((r) => r.area === "emergency"), `${p} has an eyewash rule`);
    assert.ok(WHMIS_RULES[p].some((r) => r.id === `${p.toLowerCase()}_training_review`), `${p}: annual review`);
  }
});

test("Manitoba requires training on each product; the others let the manager confirm workers were informed", () => {
  const np = (p: WhmisProvince) => WHMIS_RULES[p].find((r) => r.id === "new_hazard_training")?.newProduct;
  assert.equal(np("MB"), "training_required");
  for (const p of ["NS", "NB", "NL", "PE", "YT"] as const) assert.equal(np(p), "informed", p);
});

test("Yukon's 3-year rule has no supplier-unchanged exception; Nova Scotia's and Newfoundland's do", () => {
  const rule = (p: WhmisProvince) => WHMIS_RULES[p].find((r) => r.id === "sds_three_years")!;
  assert.equal(rule("YT").staleConfirm, "unobtainable");
  assert.doesNotMatch(rule("YT").requirement, /unchanged/);
  for (const p of ["NS", "NL", "BC"] as const) {
    assert.notEqual(rule(p).staleConfirm, "unobtainable", p);
  }
  const input = ready("YT");
  input.docs = [sds({ product_name: "Old Etch", revision_date: "2023-11-01" })];
  const c = check(input, "sds_three_years");
  assert.equal(c.status, "action");
  assert.match(c.detail, /add any significant new data/);
});

test("Manitoba and Yukon do not claim a duty to consult the committee on SDS access", () => {
  for (const p of ["MB", "YT"] as const) {
    const r = WHMIS_RULES[p].find((x) => x.id === `${p.toLowerCase()}_sds_committee`)!;
    assert.doesNotMatch(r.requirement, /consult/);
  }
  for (const p of ["NS", "NB", "NL", "PE"] as const) {
    const r = WHMIS_RULES[p].find((x) => x.id === `${p.toLowerCase()}_sds_committee`)!;
    assert.match(r.requirement, /consult/);
  }
});

test("every rule of the new provinces has French text, with French citations", async () => {
  const { WHMIS_RULES_FR, rulesInFrench } = await import("../src/features/readiness/whmis-rules-fr.ts");
  for (const p of MORE_SET) {
    for (const r of WHMIS_RULES[p]) {
      const fr = WHMIS_RULES_FR[p][r.id];
      assert.ok(fr, `${p}/${r.id} has no French text`);
      if (r.kind === "manual") assert.ok(fr.question && fr.fix, `${p}/${r.id}: French question and fix`);
    }
    for (const r of rulesInFrench(WHMIS_RULES[p], p)) for (const c of r.citations) assert.match(c.ref, /^(Règl\.|Décret).* art\. /, `${p}/${r.id}: ${c.ref}`);
  }
});
