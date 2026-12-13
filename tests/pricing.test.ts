import { test } from "node:test";
import assert from "node:assert/strict";

import { allFeatures, ANNUAL_DISCOUNT_PERCENT, currencyForCountry, getPlan, GROUP_LOCATIONS, monthlyPrice, PLANS, priceFor } from "../src/config/pricing.ts";
import { canAddSds, hasFeature, lookupKeyFor, PLAN_FEATURES, PLAN_LIMITS, planFor, resolveEntitlement } from "../src/features/billing/entitlement.ts";

test("three plans, the $149 Clinic plan (id pro, unchanged for existing customers) in the middle and featured", () => {
  assert.deepEqual(PLANS.map((p) => p.id), ["essential", "pro", "group"]);
  assert.deepEqual(PLANS.map((p) => p.monthly), [79, 149, 299]);
  assert.deepEqual(PLANS.map((p) => p.monthlyCad), [109, 199, 399]);
  assert.deepEqual(PLANS.filter((p) => p.featured).map((p) => p.id), ["pro"]);
  assert.equal(getPlan().monthly, 149);
  assert.equal(getPlan("group").locations, GROUP_LOCATIONS);
});

test("existing Stripe prices keep their lookup keys", () => {
  assert.equal(lookupKeyFor("pro", "monthly"), "hazledger_pro_monthly");
  assert.equal(lookupKeyFor("pro", "annual", "CAD"), "hazledger_pro_annual_cad");
  assert.equal(lookupKeyFor("essential", "monthly"), "hazledger_essential_monthly");
  assert.equal(lookupKeyFor("group", "annual", "CAD"), "hazledger_group_annual_cad");
});

const active = (plan: string) =>
  resolveEntitlement({ plan, billing_cycle: "monthly", status: "active", trial_ends_at: null, current_period_end: null, cancel_at_period_end: false });

test("Essential is capped at 75 SDSs and 20 scans a month; Clinic and Group are unlimited", () => {
  assert.deepEqual(PLAN_LIMITS.essential, { maxSds: 75, scansPerMonth: 20 });
  assert.equal(canAddSds(active("essential"), { sdsCount: 75, scansThisMonth: 0 }).allowed, false);
  assert.equal(canAddSds(active("essential"), { sdsCount: 10, scansThisMonth: 20 }).allowed, false);
  assert.equal(canAddSds(active("essential"), { sdsCount: 74, scansThisMonth: 19 }).allowed, true);
  assert.equal(canAddSds(active("pro"), { sdsCount: 5000, scansThisMonth: 500 }).allowed, true);
  assert.equal(canAddSds(active("group"), { sdsCount: 5000, scansThisMonth: 500 }).allowed, true);
});

test("AI-heavy features are Clinic and up; the all-locations view and sharing are Group", () => {
  for (const f of ["assistant", "sdsFinder", "revisionWatch", "shelfScan", "weeklyDigest", "inspectionDay"] as const) {
    assert.equal(hasFeature(active("essential"), f), false, f);
    assert.equal(hasFeature(active("pro"), f), true, f);
    assert.equal(hasFeature(active("group"), f), true, f);
    assert.equal(planFor(f), "pro");
  }
  for (const f of ["locationsOverview", "complianceShare"] as const) {
    assert.equal(hasFeature(active("pro"), f), false, f);
    assert.equal(hasFeature(active("group"), f), true, f);
    assert.equal(planFor(f), "group");
  }
  assert.equal(PLAN_FEATURES.starter.length, 0);
  assert.equal(hasFeature(resolveEntitlement(null), "assistant"), false);
});

test("each plan's cumulative feature list includes the plans before it", () => {
  assert.ok(allFeatures(getPlan("group")).length > allFeatures(getPlan("pro")).length);
  assert.ok(allFeatures(getPlan("pro")).length > allFeatures(getPlan("essential")).length);
  const essential = getPlan("essential").features.map((f) => f.label.toLowerCase()).join(" | ");
  for (const held of ["ask hazledger", "shelf scan", "revision alerts", "monday email", "inspection day mode"]) {
    assert.equal(essential.includes(held), false, `Essential must not list: ${held}`);
  }
});

test("annual billing is 2 months free", () => {
  assert.equal(ANNUAL_DISCOUNT_PERCENT, 17);
  assert.deepEqual(priceFor(getPlan(), "annual"), { perMonth: 124, billedAmount: 1490, billedEvery: "year", savings: 298 });
  assert.equal(priceFor(getPlan(), "monthly").billedAmount, 149);
});

test("the plan lists shipped features and no done-for-you service promises", () => {
  const pro = getPlan("pro");
  assert.equal(PLANS.some((p) => p.features.some((f) => f.comingSoon)), false);
  const labels = PLANS.flatMap((p) => [...p.limits, ...p.features.map((f) => f.label)]).join(" | ").toLowerCase();
  for (const promise of ["import your", "same business day", "priority support", "label printing"]) {
    assert.equal(labels.includes(promise), false, `must not promise: ${promise}`);
  }
  assert.ok(pro.limits.includes("Unlimited SDSs"));
  // Shipped with the SDS finder (src/features/sds/finder/revisions.ts), so the plan may say it.
  assert.ok(labels.includes("supplier revision alerts"));
});

test("Canadian locations pay CA$199 in Canadian dollars; others US$149", () => {
  const pro = getPlan("pro");
  assert.equal(currencyForCountry("CA"), "CAD");
  assert.equal(currencyForCountry("US"), "USD");
  assert.equal(currencyForCountry(null), "USD");
  assert.equal(monthlyPrice(pro, "CAD"), 199);
  assert.equal(monthlyPrice(pro, "USD"), 149);
  assert.deepEqual(priceFor(pro, "annual", "CAD"), { perMonth: 166, billedAmount: 1990, billedEvery: "year", savings: 398 });
});
