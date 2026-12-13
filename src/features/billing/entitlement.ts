/**
 * What a clinic may do, derived from its Stripe mirror row.
 * Pure (no framework imports) — unit-tested in tests/billing.test.ts.
 *
 * Model: the free trial is a Stripe subscription in "trialing" status, started
 * with a card. A clinic that never started one has no plan ("none"). After a
 * subscription ends, the team QR view keeps working for QR_GRACE_DAYS (the same
 * rule is enforced in SQL by private.clinic_qr_live).
 */

import { en, type Messages } from "../../lib/i18n/messages/en.ts";

export type PlanId = "starter" | "essential" | "pro" | "group";
export type BillingCycle = "monthly" | "annual";

export const TRIAL_DAYS = 14;
/** SDS cap while the subscription is trialing (prevents "scan everything, then cancel"). */
export const TRIAL_MAX_SDS = 15;
/** Days the team QR view keeps working after a subscription ends. */
export const QR_GRACE_DAYS = 14;
const DAY_MS = 86_400_000;

type Limits = { maxSds: number | null; scansPerMonth: number | null };

/**
 * Commercial limits per plan. `null` = unlimited (fair use).
 * Essential caps protect the margin: AI costs about US$0.45 per SDS scan, so
 * 20 scans a month is at most about US$9 on a US$79 plan.
 */
export const PLAN_LIMITS: Record<PlanId, Limits> = {
  starter: { maxSds: 150, scansPerMonth: 25 },
  essential: { maxSds: 75, scansPerMonth: 20 },
  pro: { maxSds: null, scansPerMonth: null },
  group: { maxSds: null, scansPerMonth: null },
};

/** Features held back from the cheaper plans. Everything not listed here is in every plan. */
export type GatedFeature =
  | "weeklyDigest"
  | "inspectionDay"
  | "sdsFinder"
  | "revisionWatch"
  | "shelfScan"
  | "assistant"
  | "locationsOverview"
  | "complianceShare";

const CLINIC_FEATURES: GatedFeature[] = ["weeklyDigest", "inspectionDay", "sdsFinder", "revisionWatch", "shelfScan", "assistant"];

export const PLAN_FEATURES: Record<PlanId, readonly GatedFeature[]> = {
  starter: [],
  essential: [],
  pro: CLINIC_FEATURES,
  group: [...CLINIC_FEATURES, "locationsOverview", "complianceShare"],
};

/** The cheapest plan that includes a feature (for the upgrade prompt). */
export const planFor = (feature: GatedFeature): "pro" | "group" => (PLAN_FEATURES.pro.includes(feature) ? "pro" : "group");

/** True when the clinic's current plan (trial included) includes the feature. */
export function hasFeature(e: Entitlement, feature: GatedFeature) {
  if (e.kind !== "trialing" && e.kind !== "subscribed" && e.kind !== "past_due") return false;
  return PLAN_FEATURES[e.plan].includes(feature);
}
/** AI scans are capped too during the trial so failed/retried scans can't run unbounded. */
export const TRIAL_LIMITS: Limits = { maxSds: TRIAL_MAX_SDS, scansPerMonth: 30 };

export type BillingRow = {
  plan: string | null;
  billing_cycle: string | null;
  status: string | null;
  trial_ends_at: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  ended_at?: string | null;
  trial_used?: boolean;
  /** Set on a location covered by another location's Group subscription. */
  covered_by?: string | null;
};

export type Entitlement =
  | { kind: "trialing"; plan: PlanId; cycle: BillingCycle | null; trialEndsAt: Date | null; daysLeft: number | null; cancelAtPeriodEnd: boolean }
  | { kind: "subscribed"; plan: PlanId; cycle: BillingCycle | null; renewsAt: Date | null; cancelAtPeriodEnd: boolean }
  | { kind: "past_due"; plan: PlanId; cycle: BillingCycle | null; renewsAt: Date | null }
  | { kind: "ended"; endedAt: Date | null; qrUntil: Date | null; qrLive: boolean }
  | { kind: "none" };

const GRACE = new Set(["past_due", "unpaid"]);

export function asPlan(v: string | null | undefined): PlanId | null {
  return v === "starter" || v === "essential" || v === "pro" || v === "group" ? v : null;
}
function asCycle(v: string | null): BillingCycle | null {
  return v === "monthly" || v === "annual" ? v : null;
}
const toDate = (v: string | null | undefined) => (v ? new Date(v) : null);

export function resolveEntitlement(billing: BillingRow | null, now: Date = new Date()): Entitlement {
  const plan = asPlan(billing?.plan ?? null);
  const status = billing?.status ?? null;
  if (!billing || !status) return { kind: "none" };
  const cycle = asCycle(billing.billing_cycle);

  if (plan && status === "trialing") {
    const trialEndsAt = toDate(billing.trial_ends_at);
    const daysLeft = trialEndsAt ? Math.max(1, Math.ceil((trialEndsAt.getTime() - now.getTime()) / DAY_MS)) : null;
    return { kind: "trialing", plan, cycle, trialEndsAt, daysLeft, cancelAtPeriodEnd: billing.cancel_at_period_end };
  }
  if (plan && status === "active") {
    return { kind: "subscribed", plan, cycle, renewsAt: toDate(billing.current_period_end), cancelAtPeriodEnd: billing.cancel_at_period_end };
  }
  if (plan && GRACE.has(status)) {
    return { kind: "past_due", plan, cycle, renewsAt: toDate(billing.current_period_end) };
  }
  // incomplete: the first payment never went through — same as no plan.
  if (status === "incomplete") return { kind: "none" };

  const endedAt = toDate(billing.ended_at) ?? toDate(billing.current_period_end);
  const qrUntil = endedAt ? new Date(endedAt.getTime() + QR_GRACE_DAYS * DAY_MS) : null;
  return { kind: "ended", endedAt, qrUntil, qrLive: !!qrUntil && now < qrUntil };
}

/** True when the clinic may start a free trial (one trial per clinic). */
export function trialEligible(billing: BillingRow | null) {
  return !billing?.trial_used && !billing?.status;
}

/** Limits that apply right now. */
export function limitsFor(e: Entitlement): Limits {
  if (e.kind === "trialing") return TRIAL_LIMITS;
  if (e.kind === "subscribed" || e.kind === "past_due") return PLAN_LIMITS[e.plan];
  return { maxSds: 0, scansPerMonth: 0 };
}

export type ScanCheck =
  | { allowed: true }
  | { allowed: false; reason: "no_plan" | "ended" | "sds_limit" | "scan_limit"; message: string };

/** Gate for adding a new SDS. */
export function canAddSds(
  e: Entitlement,
  usage: { sdsCount: number; scansThisMonth: number },
  m: Messages["entitlement"] = en.entitlement
): ScanCheck {
  if (e.kind === "none") {
    return { allowed: false, reason: "no_plan", message: m.noPlan(TRIAL_DAYS) };
  }
  if (e.kind === "ended") {
    return { allowed: false, reason: "ended", message: m.ended };
  }
  const { maxSds, scansPerMonth } = limitsFor(e);
  if (maxSds !== null && usage.sdsCount >= maxSds) {
    return {
      allowed: false,
      reason: "sds_limit",
      message:
        e.kind === "trialing"
          ? m.sdsLimitTrial(maxSds)
          : m.sdsLimitPlan(maxSds),
    };
  }
  if (scansPerMonth !== null && usage.scansThisMonth >= scansPerMonth) {
    return {
      allowed: false,
      reason: "scan_limit",
      message:
        e.kind === "trialing"
          ? m.scanLimitTrial(scansPerMonth)
          : m.scanLimitPlan(scansPerMonth),
    };
  }
  return { allowed: true };
}

/** Stripe price lookup key (also used to create missing prices in a fresh/test account). US-dollar keys keep their original form so existing prices stay valid. */
export const lookupKeyFor = (plan: PlanId, cycle: BillingCycle, currency: "USD" | "CAD" = "USD") =>
  `hazledger_${plan}_${cycle}${currency === "CAD" ? "_cad" : ""}`;
