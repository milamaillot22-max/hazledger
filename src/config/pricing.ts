/**
 * Published price list — the single source for the pricing section, the ROI
 * calculator and schema.org offers. No framework imports (unit-tested).
 *
 * Plan limits are commercial terms; they are enforced once billing ships.
 * Plans list shipped features only — never a "coming soon" item
 * (see tests/pricing.test.ts).
 */

export type BillingCycle = "monthly" | "annual";

export type PlanFeature = { label: string; comingSoon?: boolean };

export type PlanKey = "essential" | "pro" | "group";

export type Plan = {
  /** "pro" is the plan every existing customer is on (shown as "Clinic"); its id and Stripe prices are unchanged. */
  id: PlanKey;
  name: string;
  /** List price in US dollars, billed monthly. Per location, except Group (up to GROUP_LOCATIONS locations). */
  monthly: number;
  /**
   * List price in Canadian dollars for locations in Canada. Fixed in CAD, not
   * converted. Clinic: CA$199 (set 2026-12-10) sits under the US price at the
   * Bank of Canada rate of 1.4288 (US$149 = CA$212.89) and under the main
   * Canadian full-service competitor (SDS RiskAssist, CA$2,990/yr). The other
   * plans keep the same ratio (about 1.34).
   */
  monthlyCad: number;
  /** The recommended plan, highlighted in the middle (decoy pricing: most clinics pick the middle option). */
  featured: boolean;
  /** Locations covered by one subscription. */
  locations: number;
  tagline: string;
  limits: string[];
  /** Features added on top of the plan before it ("Everything in …, plus"). */
  features: PlanFeature[];
};

export const CURRENCY = "USD";

export type Currency = "USD" | "CAD";

/** Canadian locations are billed in Canadian dollars; every other location in US dollars. */
export const currencyForCountry = (country: string | null | undefined): Currency => (country === "CA" ? "CAD" : "USD");

/** Monthly list price of a plan in the given currency. */
export const monthlyPrice = (plan: Plan, currency: Currency = "USD") => (currency === "CAD" ? plan.monthlyCad : plan.monthly);

/** Annual billing = 12 months for the price of (12 − this). */
export const ANNUAL_FREE_MONTHS = 2;

/** Locations covered by one Group subscription. */
export const GROUP_LOCATIONS = 3;

/**
 * Three plans, cheapest first. Each plan lists only what it adds to the one
 * before it; allFeatures() gives the cumulative list.
 * (Starter was retired; its legacy id stays valid in billing.)
 */
export const PLANS: Plan[] = [
  {
    id: "essential",
    name: "Essential",
    monthly: 79,
    monthlyCad: 109,
    featured: false,
    locations: 1,
    tagline: "A complete, current SDS library and the HazCom documents an inspector asks for.",
    limits: ["1 location", "Up to 75 SDSs", "20 AI scans per month"],
    features: [
      { label: "Inspection check: a readiness score, every point cited to the OSHA or State Plan text" },
      { label: "AI SDS scanner — PDFs and label photos" },
      { label: "Human review with CAS-number validation" },
      { label: "Team QR poster & login-free staff view, readable offline" },
      { label: "Emergency-first view: first aid, spills, PPE" },
      { label: "Inspection-ready SDS report — print or PDF" },
      { label: "Written HazCom program, drafted from your library" },
      { label: "Printable workplace labels for secondary containers" },
      { label: "Staff HazCom training log, flagged when new products arrive" },
      { label: "3-minute trainings per product, English and Spanish, signed on a phone" },
      { label: "Bloodborne pathogens: exposure control plan and sharps injury log" },
      { label: "Eyewash check for the corrosive products in your library" },
      { label: "30-year SDS archive: retired products are kept, never deleted" },
      { label: "Invite colleagues" },
      { label: "One-click export of all your records and SDS files" },
      { label: "Email support" },
    ],
  },
  {
    id: "pro",
    name: "Clinic",
    monthly: 149,
    monthlyCad: 199,
    featured: true,
    locations: 1,
    tagline: "Your HazCom records kept current, checked point by point against the OSHA text, with a progress report every Monday.",
    limits: ["1 location", "Unlimited SDSs", "Unlimited AI scans (fair use)"],
    features: [
      { label: "Monday email: what changed this week and what's left to do" },
      { label: "Inspection day mode: the documents to show, in the order an inspector asks" },
      { label: "Find any SDS by name: the official PDF, fetched and scanned for you" },
      { label: "Supplier revision alerts when a manufacturer publishes a newer SDS" },
      { label: "Shelf scan: photograph a shelf, see which products have no SDS" },
      { label: "Ask HazLedger: answers from your own SDSs, with the section cited" },
    ],
  },
  {
    id: "group",
    name: "Group",
    monthly: 299,
    monthlyCad: 399,
    featured: false,
    locations: GROUP_LOCATIONS,
    tagline: "For practices with several addresses: every location covered, and all of them on one screen.",
    limits: [`Up to ${GROUP_LOCATIONS} locations`, "Unlimited SDSs", "Unlimited AI scans (fair use)"],
    features: [
      { label: `${GROUP_LOCATIONS} locations on one subscription, each with its own library and QR poster` },
      { label: "Every location's inspection check on one screen, worst first" },
      { label: "Share a read-only compliance file with an inspector, insurer or auditor, with an expiring link" },
    ],
  },
];

export const isPlanKey = (v: unknown): v is PlanKey => v === "essential" || v === "pro" || v === "group";

/** Every feature of a plan, including the ones of the plans before it. */
export function allFeatures(plan: Plan): PlanFeature[] {
  const i = PLANS.findIndex((p) => p.id === plan.id);
  return PLANS.slice(0, i + 1).flatMap((p) => p.features);
}

/** The plan just below (for "Everything in Clinic, plus"). */
export const previousPlan = (plan: Plan) => PLANS[PLANS.findIndex((p) => p.id === plan.id) - 1] ?? null;

export function getPlan(id: Plan["id"] = "pro") {
  const plan = PLANS.find((p) => p.id === id);
  if (!plan) throw new Error(`Unknown plan: ${id}`);
  return plan;
}

/** What a customer pays, for display. Annual shows the monthly equivalent. */
export function priceFor(plan: Plan, cycle: BillingCycle, currency: Currency = "USD") {
  const monthly = monthlyPrice(plan, currency);
  if (cycle === "monthly") {
    return { perMonth: monthly, billedAmount: monthly, billedEvery: "month" as const, savings: 0 };
  }
  const yearly = monthly * (12 - ANNUAL_FREE_MONTHS);
  return {
    perMonth: Math.round(yearly / 12),
    billedAmount: yearly,
    billedEvery: "year" as const,
    savings: monthly * ANNUAL_FREE_MONTHS,
  };
}

export const ANNUAL_DISCOUNT_PERCENT = Math.round((ANNUAL_FREE_MONTHS / 12) * 100);
