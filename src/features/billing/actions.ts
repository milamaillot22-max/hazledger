"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { currencyForCountry } from "@/config/pricing";
import { routes } from "@/config/site";
import { TRIAL_DAYS, trialEligible } from "@/features/billing/entitlement";
import { coverWithGroup, ensurePortalConfiguration, ensurePrice, findOwnedGroup, getBillingState, saveCustomer } from "@/features/billing/server";
import { listMyClinics, requireClinic } from "@/lib/auth/dal";
import { getUiLocale } from "@/lib/i18n/locale";
import { getServerEnv } from "@/lib/env";
import { getStripe } from "@/lib/stripe";
import { hasAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const BILLING_ROLES = new Set(["owner", "admin"]);

/** Absolute origin of the current request (works on preview, vercel.app and the custom domain). */
async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${host}`;
}

function fail(code: string): never {
  redirect(`${routes.billing}?error=${code}`);
}

async function requireBillingAdmin() {
  const ctx = await requireClinic();
  if (!BILLING_ROLES.has(ctx.clinic.role)) fail("forbidden");
  return ctx;
}

const checkoutSchema = z.object({
  plan: z.enum(["essential", "pro", "group"]),
  billing: z.enum(["monthly", "annual"]),
});

/** Sends the owner to Stripe Checkout. First subscription: card required, 14-day free trial. */
export async function startCheckout(formData: FormData) {
  const { user, clinic } = await requireBillingAdmin();
  const parsed = checkoutSchema.safeParse({ plan: formData.get("plan"), billing: formData.get("billing") });
  if (!parsed.success) fail("invalid_plan");
  const { plan, billing } = parsed.data;

  const stripe = getStripe();
  if (!stripe || !hasAdminClient()) fail("not_configured");

  const state = await getBillingState(clinic.id);
  // Already paying: plan changes and cancellations go through the customer portal.
  const k = state.entitlement.kind;
  if (k === "trialing" || k === "subscribed" || k === "past_due") {
    return openBillingPortal();
  }

  const fr = (await getUiLocale()) === "fr";
  // Québec clinics: invoices and receipts in French whatever the interface
  // language (Charter of the French language, s. 57), and the French terms are
  // the ones accepted at checkout (s. 55: an adhesion contract is delivered in
  // French first; English binds only at the clinic's express wish).
  const quebec = clinic.country === "CA" && clinic.state === "QC";
  const preferredLocales = fr || quebec ? ["fr-CA"] : ["en"];

  let customerId = state.row?.stripe_customer_id ?? null;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email ?? undefined,
      name: clinic.name,
      metadata: { clinic_id: clinic.id },
      preferred_locales: preferredLocales,
    });
    customerId = customer.id;
    await saveCustomer(clinic.id, customerId);
  } else {
    await stripe.customers.update(customerId, { preferred_locales: preferredLocales });
  }

  // One free trial per account: an added location starts paid.
  const withTrial = trialEligible(state.row) && !(await otherLocationHadPlan(clinic.id));

  const price = await ensurePrice(stripe, plan, billing, currencyForCountry(clinic.country));
  const base = await origin();
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    locale: fr ? "fr-CA" : "auto",
    customer: customerId,
    client_reference_id: clinic.id,
    line_items: [{ price, quantity: 1 }],
    // Card is always collected, even when nothing is due today.
    payment_method_collection: "always",
    subscription_data: {
      metadata: { clinic_id: clinic.id },
      ...(withTrial
        ? { trial_period_days: TRIAL_DAYS, trial_settings: { end_behavior: { missing_payment_method: "cancel" as const } } }
        : {}),
    },
    allow_promotion_codes: true,
    billing_address_collection: "required",
    customer_update: { address: "auto", name: "auto" },
    automatic_tax: { enabled: getServerEnv().STRIPE_AUTOMATIC_TAX === "true" },
    // A clinic registered for GST/HST or QST
    // enters its number here: under Canada's simplified GST/HST and QST
    // systems, tax is charged only to recipients who give no registration
    // number (Excise Tax Act, s. 211.1, "specified Canadian recipient").
    tax_id_collection: { enabled: true },
    custom_text: {
      submit: {
        message: quebec && !fr
          ? withTrial
            ? `Gratuit pendant ${TRIAL_DAYS} jours, puis facturé automatiquement sauf annulation avant la fin de l'essai. Vous acceptez les conditions d'utilisation (${base}${routes.termsFr}). Free for ${TRIAL_DAYS} days, then billed automatically unless you cancel before the trial ends. You agree to the Terms of Service in French above; an English version is available at ${base}${routes.terms} and binds you only if you expressly choose it by writing to us.`
            : `Facturé automatiquement à chaque période jusqu'à annulation. Vous acceptez les conditions d'utilisation (${base}${routes.termsFr}). Billed automatically each period until you cancel. You agree to the Terms of Service in French above; an English version is available at ${base}${routes.terms} and binds you only if you expressly choose it by writing to us.`
          : fr
          ? withTrial
            ? `Gratuit pendant ${TRIAL_DAYS} jours, puis facturé automatiquement, sauf si vous annulez avant la fin de l'essai (Facturation → Gérer l'abonnement). En commençant votre essai, vous acceptez les conditions d'utilisation de HazLedger (${base}${routes.termsFr}).`
            : `Facturé automatiquement à chaque période jusqu'à ce que vous annuliez (Facturation → Gérer l'abonnement). En vous abonnant, vous acceptez les conditions d'utilisation de HazLedger (${base}${routes.termsFr}).`
          : withTrial
          ? `Free for ${TRIAL_DAYS} days, then billed automatically unless you cancel before the trial ends (Billing → Manage subscription). By starting your trial you agree to the HazLedger Terms of Service (${base}${routes.terms}).`
          : `Billed automatically each period until you cancel (Billing → Manage subscription). By subscribing you agree to the HazLedger Terms of Service (${base}${routes.terms}).`,
      },
    },
    success_url: `${base}${routes.billing}?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}${routes.billing}?checkout=canceled`,
  });
  if (!session.url) fail("checkout_failed");
  redirect(session.url);
}

/** Puts the active location under the owner's Group plan, when it has a free slot. */
export async function joinGroupPlan() {
  const { user, clinic } = await requireClinic();
  if (clinic.role !== "owner") fail("forbidden");
  if (!hasAdminClient()) fail("not_configured");
  const state = await getBillingState(clinic.id);
  const k = state.entitlement.kind;
  if (k === "trialing" || k === "subscribed" || k === "past_due") fail("already_paying");
  const slot = await findOwnedGroup(user.id, clinic.id);
  if (!slot) fail("no_group");
  if (!(await coverWithGroup(clinic.id, slot))) fail("group_full");
  redirect(`${routes.billing}?group=added`);
}

/** Stripe customer portal: change plan, update card, invoices, cancel. */
export async function openBillingPortal() {
  const { clinic } = await requireBillingAdmin();
  const stripe = getStripe();
  if (!stripe) fail("not_configured");

  const state = await getBillingState(clinic.id);
  const customerId = state.row?.stripe_customer_id;
  if (!customerId) fail("no_customer");

  // Plan switching between the three plans; fall back to the account's default portal if this fails.
  const configuration = await ensurePortalConfiguration(stripe, currencyForCountry(clinic.country)).catch((e) => {
    console.error("[billing] portal configuration failed", e instanceof Error ? e.message : e);
    return undefined;
  });
  const portal = await stripe.billingPortal.sessions.create({
    customer: customerId,
    ...(configuration ? { configuration } : {}),
    locale: (await getUiLocale()) === "fr" ? "fr-CA" : "auto",
    return_url: `${await origin()}${routes.billing}`,
  });
  redirect(portal.url);
}

/** Another clinic of this user already had a trial or a subscription. */
async function otherLocationHadPlan(clinicId: string) {
  const others = (await listMyClinics()).filter((c) => c.id !== clinicId && c.role === "owner").map((c) => c.id);
  if (others.length === 0) return false;
  const supabase = await createClient();
  const { data } = await supabase.from("clinic_billing").select("trial_used, status").in("clinic_id", others);
  return (data ?? []).some((b) => b.trial_used || b.status);
}
