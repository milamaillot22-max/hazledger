import { test } from "node:test";
import assert from "node:assert/strict";

import { evaluateReadiness, nextActions, type ReadinessInput } from "../src/features/readiness/evaluate.ts";
import { ANSWER_VALID_DAYS, HCS_2024_EMPLOYER_DEADLINES, RULES, RULES_REVIEWED_ON } from "../src/features/readiness/rules.ts";

const today = "2026-12-09";
const sds = (over: Partial<ReadinessInput["docs"][number]> = {}) => ({
  status: "current",
  document_type: "sds",
  product_name: "Cavicide",
  revision_date: "2025-06-01",
  archived_at: null,
  ...over,
});
const yes = (rule_id: string, answered_at = "2026-12-01T10:00:00Z", answer: "yes" | "no" | "na" = "yes") => ({
  rule_id,
  answer,
  rule_version: 1,
  answered_at,
});

/** A clinic where everything is in order. */
function ready(): ReadinessInput {
  return {
    docs: [sds(), sds({ product_name: "Opti-Cide3" })],
    teamAccess: { enabled: true, posterPrintedAt: "2026-11-15T09:00:00Z" },
    staff: [{ id: "a", left_on: null, full_name: "Ana" }],
    records: [{ staff_member_id: "a", topic: "initial", trained_on: "2026-11-20" }],
    productsAddedOn: ["2026-11-10"],
    answers: RULES.filter((r) => r.kind === "manual").map((r) => yes(r.id)),
    orders: { total: 3, toReview: 0, sdsInReview: 0, sdsMissing: [] },
    today,
  };
}

const check = (input: ReadinessInput, id: string) => evaluateReadiness(input).checks.find((c) => c.rule.id === id)!;

test("every rule cites a paragraph of the regulation with an official link", () => {
  const ids = new Set<string>();
  for (const r of RULES) {
    assert.ok(!ids.has(r.id), `duplicate rule id ${r.id}`);
    ids.add(r.id);
    assert.ok(r.citations.length > 0, `${r.id} has no citation`);
    for (const c of r.citations) {
      assert.match(c.ref, /^29 CFR 1910\.(1200|1020)\(/, `${r.id}: ${c.ref}`);
      assert.match(c.url, /^https:\/\/www\.(osha\.gov|federalregister\.gov)\//, `${r.id}: ${c.url}`);
    }
    assert.ok(Number.isInteger(r.version) && r.version >= 1);
  }
});

test("the rules were reviewed against osha.gov within the last 12 months", () => {
  const age = (Date.now() - Date.parse(`${RULES_REVIEWED_ON}T00:00:00Z`)) / 86_400_000;
  assert.ok(
    age <= 366,
    `Rules last reviewed ${RULES_REVIEWED_ON}. Re-check each rule against osha.gov, bump versions that changed, then update RULES_REVIEWED_ON.`
  );
});

test("HazCom 2024 employer deadlines match 1910.1200(j) as amended on Jan 15, 2026", () => {
  assert.deepEqual(HCS_2024_EMPLOYER_DEADLINES, { substances: "2026-11-20", mixtures: "2028-05-19" });
});

test("a clinic with everything in order scores 100%", () => {
  const r = evaluateReadiness(ready());
  assert.equal(r.score.met, RULES.length);
  assert.equal(r.score.applicable, RULES.length);
  assert.equal(r.score.percent, 100);
  assert.equal(nextActions(r).length, 0);
});

test("an empty library is an action on the chemical list and the SDS rules", () => {
  const input = { ...ready(), docs: [] };
  for (const id of ["chemical_list", "full_sds_each_product", "sds_reviewed"]) {
    assert.equal(check(input, id).status, "action", id);
  }
});

test("a product with only a label on file needs its full SDS (g)(1)", () => {
  const c = check({ ...ready(), docs: [sds(), sds({ document_type: "label" })] }, "full_sds_each_product");
  assert.equal(c.status, "action");
  assert.match(c.detail, /1 product has only a label/);
});

test("an SDS awaiting review is not yet visible to staff (g)(8)", () => {
  assert.equal(check({ ...ready(), docs: [sds(), sds({ status: "needs_review" })] }, "sds_reviewed").status, "action");
});

test("archived and failed documents are outside the current library", () => {
  const input = {
    ...ready(),
    docs: [sds(), sds({ document_type: "label", archived_at: "2026-01-01T00:00:00Z" }), sds({ status: "failed", document_type: "label" })],
  };
  assert.equal(check(input, "full_sds_each_product").status, "met");
  assert.equal(evaluateReadiness(input).info.archived, 1);
});

test("a confirmed SDS without a product identifier breaks the chemical list (e)(1)(i)", () => {
  assert.equal(check({ ...ready(), docs: [sds({ product_name: " " })] }, "chemical_list").status, "action");
});

test("team access needs the QR on and the poster printed", () => {
  assert.equal(check({ ...ready(), teamAccess: { enabled: false, posterPrintedAt: "2026-11-15" } }, "team_access").status, "action");
  assert.equal(check({ ...ready(), teamAccess: { enabled: true, posterPrintedAt: null } }, "team_access").status, "action");
});

test("initial training: no staff listed, or someone untrained, is an action naming them", () => {
  assert.equal(check({ ...ready(), staff: [] }, "initial_training").status, "action");
  const c = check({ ...ready(), staff: [...ready().staff, { id: "b", left_on: null, full_name: "Ben" }] }, "initial_training");
  assert.equal(c.status, "action");
  assert.match(c.detail, /Ben/);
});

test("former employees are not counted", () => {
  const input = { ...ready(), staff: [...ready().staff, { id: "b", left_on: "2026-10-01", full_name: "Ben" }] };
  assert.equal(check(input, "initial_training").status, "met");
});

test("new product after the last training: action, cleared by training or by a dated confirmation", () => {
  const behind = { ...ready(), productsAddedOn: ["2026-11-10", "2026-12-05"] };
  const c = check(behind, "new_hazard_training");
  assert.equal(c.status, "action");
  assert.equal(c.canConfirmNoNewHazard, true);

  // Confirmation dated after the latest product clears it…
  const confirmed = { ...behind, answers: [...behind.answers, yes("new_hazard_training", "2026-12-06T08:00:00Z")] };
  assert.equal(check(confirmed, "new_hazard_training").status, "met");

  // …but a confirmation older than the latest product does not.
  const stale = { ...behind, answers: [...behind.answers, yes("new_hazard_training", "2026-12-01T08:00:00Z")] };
  assert.equal(check(stale, "new_hazard_training").status, "action");

  // Training recorded after the product clears it too.
  const trained = { ...behind, records: [...behind.records, { staff_member_id: "a", topic: "new_hazard", trained_on: "2026-12-07" }] };
  assert.equal(check(trained, "new_hazard_training").status, "met");
});

test("manual rules: no → action with the fix, missing → unanswered", () => {
  const no = { ...ready(), answers: ready().answers.map((a) => (a.rule_id === "secondary_labels" ? { ...a, answer: "no" as const } : a)) };
  const c = check(no, "secondary_labels");
  assert.equal(c.status, "action");
  assert.match(c.detail, /Labels page/);
  assert.equal(check({ ...ready(), answers: [] }, "written_program").status, "unanswered");
});

test("not applicable is accepted only where the rule allows it, and leaves the score", () => {
  const na = (id: string) => ({ ...ready(), answers: ready().answers.map((a) => (a.rule_id === id ? { ...a, answer: "na" as const } : a)) });
  const r = evaluateReadiness(na("secondary_labels"));
  assert.equal(r.checks.find((c) => c.rule.id === "secondary_labels")!.status, "not_applicable");
  assert.equal(r.score.applicable, RULES.length - 1);
  assert.equal(r.score.percent, 100);
  assert.equal(check(na("written_program"), "written_program").status, "unanswered");
});

test("answers expire after a year and when the rule's version changes", () => {
  const old = new Date(Date.parse(`${today}T00:00:00Z`) - (ANSWER_VALID_DAYS + 1) * 86_400_000).toISOString();
  const expired = { ...ready(), answers: ready().answers.map((a) => (a.rule_id === "written_program" ? { ...a, answered_at: old } : a)) };
  const c = check(expired, "written_program");
  assert.equal(c.status, "unanswered");
  assert.match(c.detail, /Confirm it again/);

  const versioned = { ...ready(), answers: ready().answers.map((a) => (a.rule_id === "written_program" ? { ...a, rule_version: 0 } : a)) };
  assert.equal(check(versioned, "written_program").status, "unanswered");
});

test("score rounds down and lists actions before questions", () => {
  const input = { ...ready(), teamAccess: { enabled: false, posterPrintedAt: null }, answers: [] };
  const r = evaluateReadiness(input);
  const manual = RULES.filter((x) => x.kind === "manual").length;
  assert.equal(r.score.met, RULES.length - manual - 1);
  assert.equal(r.score.percent, Math.floor((r.score.met / RULES.length) * 100));
  const order = nextActions(r).map((c) => c.status);
  assert.deepEqual(order, [...order].sort((a, b) => (a === b ? 0 : a === "action" ? -1 : 1)));
});

test("SDS age is reported as information, never scored", () => {
  const r = evaluateReadiness({ ...ready(), docs: [sds({ revision_date: "2018-01-01" }), sds()] });
  assert.equal(r.info.olderThan5Years, 1);
  assert.equal(r.score.percent, 100);
});
