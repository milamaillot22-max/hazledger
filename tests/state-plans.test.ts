import { test } from "node:test";
import assert from "node:assert/strict";

import { evaluateReadiness, type ReadinessInput } from "../src/features/readiness/evaluate.ts";
import { jurisdictionOf, rulesFor } from "../src/features/readiness/jurisdiction.ts";
import { RULES } from "../src/features/readiness/rules.ts";
import { STATE_PLANS, STATE_PLANS_REVIEWED_ON, STATE_RULES, statePlanOf } from "../src/features/readiness/state-plans.ts";

const today = "2026-12-10";

test("the 22 State Plans covering private practices, as listed on osha.gov/stateplans", () => {
  assert.deepEqual(Object.keys(STATE_PLANS).sort(), [
    "AK", "AZ", "CA", "HI", "IA", "IN", "KY", "MD", "MI", "MN", "NC", "NM", "NV", "OR", "PR", "SC", "TN", "UT", "VA", "VT", "WA", "WY",
  ]);
  for (const [code, p] of Object.entries(STATE_PLANS)) assert.equal(p.url, `https://www.osha.gov/stateplans/${code.toLowerCase()}`);
  // Public-sector-only plans: federal OSHA inspects private practices there.
  for (const code of ["CT", "IL", "ME", "MA", "NJ", "NY", "TX", "FL"]) assert.equal(statePlanOf(code), null);
  const age = (Date.parse(today) - Date.parse(STATE_PLANS_REVIEWED_ON)) / 86_400_000;
  assert.ok(age <= 366, "Re-check osha.gov/stateplans and the state rules, then update STATE_PLANS_REVIEWED_ON.");
});

test("state rules carry the state prefix, an official citation, and join the federal set", () => {
  for (const [state, rules] of Object.entries(STATE_RULES)) {
    for (const r of rules) {
      assert.ok(r.id.startsWith(`${state.toLowerCase()}_`), r.id);
      for (const c of r.citations) assert.match(c.url, /^https:\/\/www\.(dir\.ca\.gov|revisor\.mn\.gov)\//);
    }
    const ids = rulesFor(jurisdictionOf("US", state)).map((r) => r.id);
    assert.equal(ids.length, RULES.length + rules.length);
    assert.equal(new Set(ids).size, ids.length);
  }
  assert.equal(rulesFor(jurisdictionOf("US", "TX")).length, RULES.length);
});

function mn(records: ReadinessInput["records"]): ReadinessInput {
  return {
    docs: [{ status: "current", document_type: "sds", product_name: "Cavicide", revision_date: "2025-06-01", archived_at: null }],
    teamAccess: { enabled: true, posterPrintedAt: "2026-11-15T09:00:00Z" },
    staff: [
      { id: "a", left_on: null, full_name: "Ana" },
      { id: "b", left_on: null, full_name: "Ben" },
      { id: "c", left_on: "2026-01-01", full_name: "Cleo" },
    ],
    records,
    productsAddedOn: [],
    answers: [],
    today,
    rules: rulesFor(jurisdictionOf("US", "MN")),
  };
}
const annual = (input: ReadinessInput) => evaluateReadiness(input).checks.find((c) => c.rule.id === "mn_annual_training")!;

test("Minnesota: training is repeated at least once a year", () => {
  const ok = annual(mn([
    { staff_member_id: "a", topic: "initial", trained_on: "2024-03-01" },
    { staff_member_id: "a", topic: "refresher", trained_on: "2026-02-01" },
    { staff_member_id: "b", topic: "initial", trained_on: "2026-06-01" },
    { staff_member_id: "c", topic: "initial", trained_on: "2020-01-01" },
  ]));
  assert.equal(ok.status, "met");

  const due = annual(mn([
    { staff_member_id: "a", topic: "initial", trained_on: "2025-12-09" },
    { staff_member_id: "b", topic: "initial", trained_on: "2025-12-10" },
  ]));
  assert.equal(due.status, "action");
  assert.match(due.detail, /Ana/);
  assert.doesNotMatch(due.detail, /Ben|Cleo/);
});
