import "server-only";

import type Stripe from "stripe";

import { GROUP_LOCATIONS, getPlan, PLANS, priceFor, type Currency, type PlanKey } from "@/config/pricing";
import {
  asPlan,
  lookupKeyFor,
  resolveEntitlement,
  type BillingCycle,
  type BillingRow,
  type Entitlement,
  type PlanId,
} from "@/features/billing/entitlement";
import { redirect } from "next/navigation";

import { routes } from "@/config/site";
import { requireClinic } from "@/lib/auth/dal";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type BillingState = {
  entitlement: Entitlement;
  row: (BillingRow & { stripe_customer_id: string | null; stripe_subscription_id: string | null; covered_by: string | null }) | null;
  usage: { sdsCount: number; scansThisMonth: number };
};

/** Read with the member's session (RLS): billing row and usage. */
export async function getBillingState(clinicId: string): Promise<BillingState> {
  const supabase = await createClient();
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);

  const [billing, total, month] = await Promise.all([
    supabase
      .from("clinic_billing")
      .select("plan, billing_cycle, status, trial_ends_at, current_period_end, cancel_at_period_end, ended_at, trial_used, stripe_customer_id, stripe_subscription_id, covered_by")
      .eq("clinic_id", clinicId)
      .maybeSingle(),
    supabase.from("sds_documents").select("id", { count: "exact", head: true }).eq("clinic_id", clinicId).neq("status", "failed"),
    supabase
      .from("sds_documents")
      .select("id", { count: "exact", head: true })
      .eq("clinic_id", clinicId)
      .gte("created_at", monthStart.toISOString()),
  ]);
  if (billing.error) throw new Error(`Failed to load billing: ${billing.error.message}`);

  return {
    entitlement: resolveEntitlement(billing.data ?? null),
    row: billing.data ?? null,
    usage: { sdsCount: total.count ?? 0, scansThisMonth: month.count ?? 0 },
  };
}

/**
 * For app pages: a clinic that never started its (card-required) trial is sent
 * to Billing to choose a plan first.
 */
export async function requirePlan() {
  const ctx = await requireClinic();
  const billing = await getBillingState(ctx.clinic.id);
  if (billing.entitlement.kind === "none") redirect(`${routes.billing}?start=1`);
  return { ...ctx, billing };
}

/** Finds the active price for a plan by lookup key; creates it if this Stripe account has none (fresh/test accounts). */
export async function ensurePrice(stripe: Stripe, plan: PlanKey, cycle: BillingCycle, currency: Currency = "USD"): Promise<string> {
  const lookupKey = lookupKeyFor(plan, cycle, currency);
  const existing = await stripe.prices.list({ lookup_keys: [lookupKey], active: true, limit: 1 });
  if (existing.data[0]) return existing.data[0].id;

  const config = getPlan(plan);
  const products = await stripe.products.list({ active: true, limit: 100 });
  const product =
    products.data.find((p) => p.metadata?.plan_id === plan) ??
    (await stripe.products.create({
      name: plan === "pro" ? "HazLedger Clinic" : `HazLedger ${config.name}`,
      description: config.tagline,
      tax_code: "txcd_10103001",
      metadata: { plan_id: plan },
    }));

  const price = await stripe.prices.create({
    product: product.id,
    currency: currency.toLowerCase(),
    unit_amount: priceFor(config, cycle, currency).billedAmount * 100,
    recurring: { interval: cycle === "monthly" ? "month" : "year" },
    tax_behavior: "exclusive",
    lookup_key: lookupKey,
    metadata: { plan_id: plan, billing: cycle, currency },
  });
  return price.id;
}

/** Bump when the plans or prices change, so a new portal configuration is created. */
const PORTAL_VERSION = "three-plans-v1";

/**
 * Customer-portal configuration that lets a customer switch between the three
 * plans (monthly or annual) in their own currency. Created once per currency
 * and Stripe account, then reused (found by metadata). Prorated changes.
 */
export async function ensurePortalConfiguration(stripe: Stripe, currency: Currency): Promise<string> {
  const key = `${PORTAL_VERSION}-${currency}`;
  const configs = await stripe.billingPortal.configurations.list({ active: true, limit: 100 });
  const existing = configs.data.find((c) => c.metadata?.hazledger === key);
  if (existing) return existing.id;

  const products: { product: string; prices: string[] }[] = [];
  for (const plan of PLANS) {
    const prices = [await ensurePrice(stripe, plan.id, "monthly", currency), await ensurePrice(stripe, plan.id, "annual", currency)];
    const price = await stripe.prices.retrieve(prices[0]);
    const product = typeof price.product === "string" ? price.product : price.product.id;
    products.push({ product, prices });
  }

  const config = await stripe.billingPortal.configurations.create({
    name: `HazLedger plans (${currency})`,
    metadata: { hazledger: key },
    features: {
      customer_update: { enabled: true, allowed_updates: ["address", "name", "email", "tax_id"] },
      invoice_history: { enabled: true },
      payment_method_update: { enabled: true },
      subscription_cancel: { enabled: true, mode: "at_period_end" },
      subscription_update: {
        enabled: true,
        default_allowed_updates: ["price"],
        proration_behavior: "create_prorations",
        products,
      },
    },
  });
  return config.id;
}

function planFromPrice(price: Stripe.Price | null | undefined): { plan: PlanId | null; cycle: BillingCycle | null } {
  const plan = price?.metadata?.plan_id ?? price?.lookup_key?.split("_")[1] ?? null;
  const interval = price?.recurring?.interval;
  return {
    plan: asPlan(plan),
    cycle: interval === "year" ? "annual" : interval === "month" ? "monthly" : null,
  };
}

const iso = (unix: number | null | undefined) => (unix ? new Date(unix * 1000).toISOString() : null);

/**
 * Mirrors a Stripe subscription into clinic_billing (service role).
 * The clinic is resolved from subscription metadata, then from the customer.
 */
export async function syncSubscription(subscription: Stripe.Subscription, clinicIdHint?: string | null) {
  const admin = createAdminClient();
  if (!admin) throw new Error("SUPABASE_SERVICE_ROLE_KEY is required to sync billing.");

  const customerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
  let clinicId: string | null = clinicIdHint || subscription.metadata?.clinic_id || null;
  if (!clinicId) {
    const { data } = await admin.from("clinic_billing").select("clinic_id").eq("stripe_customer_id", customerId).maybeSingle();
    clinicId = data?.clinic_id ?? null;
  }
  if (!clinicId) throw new Error(`No clinic found for Stripe customer ${customerId}.`);
  const resolvedClinicId: string = clinicId;

  const item = subscription.items.data[0];
  const { plan, cycle } = planFromPrice(item?.price);

  const { error } = await admin.from("clinic_billing").upsert(
    {
      clinic_id: resolvedClinicId,
      stripe_customer_id: customerId,
      stripe_subscription_id: subscription.id,
      plan,
      billing_cycle: cycle,
      status: subscription.status,
      trial_ends_at: iso(subscription.trial_end),
      current_period_end: iso(item?.current_period_end),
      // Flexible billing mode cancels via `cancel_at` (e.g. at trial end) and leaves cancel_at_period_end false.
      cancel_at_period_end: subscription.cancel_at_period_end || subscription.cancel_at != null,
      ended_at: iso(subscription.ended_at),
      // Once a subscription has had a trial (or any subscription exists), no new trial.
      trial_used: true,
    },
    { onConflict: "clinic_id" }
  );
  if (error) throw new Error(`Failed to save billing: ${error.message}`);
  await syncCoveredLocations(resolvedClinicId, plan === "group" ? subscription : null, cycle);
}

/**
 * Locations covered by a Group subscription mirror the paying location's status,
 * so the entitlement and the SQL QR gate (private.clinic_qr_live) need no special case.
 * When the subscription stops being Group, the covered locations end.
 */
async function syncCoveredLocations(payingClinicId: string, group: Stripe.Subscription | null, cycle: BillingCycle | null) {
  const admin = createAdminClient();
  if (!admin) return;
  const item = group?.items.data[0];
  const update = group
    ? {
        plan: "group",
        billing_cycle: cycle,
        status: group.status,
        trial_ends_at: iso(group.trial_end),
        current_period_end: iso(item?.current_period_end),
        cancel_at_period_end: group.cancel_at_period_end || group.cancel_at != null,
        ended_at: iso(group.ended_at),
      }
    : { status: "canceled", ended_at: new Date().toISOString(), cancel_at_period_end: false };
  const { error } = await admin.from("clinic_billing").update(update).eq("covered_by", payingClinicId).neq("status", "canceled");
  if (error) throw new Error(`Failed to update covered locations: ${error.message}`);
}

export type GroupSlot = { payingClinicId: string; payingClinicName: string; used: number; max: number };

/**
 * The live Group plan this user owns on another location, if any, with how many
 * of its GROUP_LOCATIONS slots are used (the paying location counts as one).
 */
export async function findOwnedGroup(userId: string, clinicId: string): Promise<GroupSlot | null> {
  const admin = createAdminClient();
  if (!admin) return null;
  const { data: owned } = await admin.from("clinic_members").select("clinic_id, clinics ( name )").eq("user_id", userId).eq("role", "owner");
  const others = (owned ?? []).filter((o) => o.clinic_id !== clinicId);
  if (others.length === 0) return null;
  const { data: rows } = await admin
    .from("clinic_billing")
    .select("clinic_id, status")
    .in("clinic_id", others.map((o) => o.clinic_id))
    .eq("plan", "group")
    .is("covered_by", null)
    .in("status", ["trialing", "active", "past_due"]);
  const paying = rows?.[0];
  if (!paying) return null;
  const { count } = await admin
    .from("clinic_billing")
    .select("clinic_id", { count: "exact", head: true })
    .eq("covered_by", paying.clinic_id)
    .neq("status", "canceled");
  const name = others.find((o) => o.clinic_id === paying.clinic_id)?.clinics?.name ?? "";
  return { payingClinicId: paying.clinic_id, payingClinicName: name, used: 1 + (count ?? 0), max: GROUP_LOCATIONS };
}

/** Puts a location under the owner's Group plan (service role). Returns false when the plan is full. */
export async function coverWithGroup(clinicId: string, slot: GroupSlot) {
  if (slot.used >= slot.max) return false;
  const admin = createAdminClient();
  if (!admin) throw new Error("SUPABASE_SERVICE_ROLE_KEY is required to cover a location.");
  const { data: paying, error: readError } = await admin
    .from("clinic_billing")
    .select("billing_cycle, status, trial_ends_at, current_period_end, cancel_at_period_end")
    .eq("clinic_id", slot.payingClinicId)
    .single();
  if (readError) throw new Error(`Failed to read the Group plan: ${readError.message}`);
  const { error } = await admin.from("clinic_billing").upsert(
    { clinic_id: clinicId, plan: "group", covered_by: slot.payingClinicId, trial_used: true, ended_at: null, ...paying },
    { onConflict: "clinic_id" }
  );
  if (error) throw new Error(`Failed to cover the location: ${error.message}`);
  return true;
}

/** Stores the Stripe customer for a clinic before checkout, so webhooks can resolve it. */
export async function saveCustomer(clinicId: string, customerId: string) {
  const admin = createAdminClient();
  if (!admin) throw new Error("SUPABASE_SERVICE_ROLE_KEY is required to start checkout.");
  const { error } = await admin
    .from("clinic_billing")
    .upsert({ clinic_id: clinicId, stripe_customer_id: customerId }, { onConflict: "clinic_id" });
  if (error) throw new Error(`Failed to save Stripe customer: ${error.message}`);
}

/**
 * Called on the Checkout success page so the plan is active immediately,
 * without waiting for the webhook. Only accepts a session for this clinic.
 */
export async function confirmCheckoutSession(stripe: Stripe, clinicId: string, sessionId: string) {
  if (!/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return false;
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  if (session.client_reference_id !== clinicId || !session.subscription) return false;
  const subscription =
    typeof session.subscription === "string" ? await stripe.subscriptions.retrieve(session.subscription) : session.subscription;
  await syncSubscription(subscription, clinicId);
  return true;
}
