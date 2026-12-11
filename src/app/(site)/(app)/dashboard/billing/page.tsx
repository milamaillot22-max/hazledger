import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AlertTriangle, Check, CheckCircle2, CreditCard, Download, ShieldCheck } from "lucide-react";

import { ANNUAL_DISCOUNT_PERCENT, currencyForCountry, getPlan, monthlyPrice, PLANS, priceFor } from "@/config/pricing";
import { routes } from "@/config/site";
import { openBillingPortal, startCheckout } from "@/features/billing/actions";
import { limitsFor, QR_GRACE_DAYS, TRIAL_DAYS, TRIAL_MAX_SDS, type Entitlement } from "@/features/billing/entitlement";
import { confirmCheckoutSession, getBillingState } from "@/features/billing/server";
import { requireClinic } from "@/lib/auth/dal";
import { getStripe, isStripeConfigured } from "@/lib/stripe";
import { getMessages } from "@/lib/i18n/locale";
import type { Messages } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.billing.metaTitle };
}

const DAY_MS = 86_400_000;
/** First charge date if a trial starts now (request time; this page is dynamic). */
const trialEndFromNow = () => new Date(Date.now() + TRIAL_DAYS * DAY_MS);
/** Long date in the clinic's convention: "March 4, 2027" (US, English Canada) or "4 mars 2027" (French). */
function longDate(d: Date, country: string, fr: boolean) {
  return d.toLocaleDateString(country === "CA" ? (fr ? "fr-CA" : "en-CA") : "en-US", { month: "long", day: "numeric", year: "numeric" });
}

export default async function BillingPage({ searchParams }: PageProps<"/dashboard/billing">) {
  const { t } = await getMessages();
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">{t.billing.title}</h1>
      <p className="mt-1 text-[15px] text-slate-600">{t.billing.intro}</p>
      <Suspense fallback={<div className="mt-8 h-72 animate-pulse rounded-2xl bg-slate-100" />}>
        <BillingContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function BillingContent({ searchParams }: { searchParams: PageProps<"/dashboard/billing">["searchParams"] }) {
  const [{ clinic }, params, { locale, t }] = await Promise.all([requireClinic(), searchParams, getMessages()]);
  const m = t.billing;
  const ca = clinic.country === "CA";
  const date = (d: Date) => longDate(d, clinic.country, locale === "fr");
  const money = (n: number) => (ca ? m.moneyCa(n) : m.money(n));
  const currency = currencyForCountry(clinic.country);
  let { entitlement, usage } = await getBillingState(clinic.id);
  const canManage = clinic.role === "owner" || clinic.role === "admin";
  const error = typeof params.error === "string" ? m.errors[params.error] : undefined;
  const success = params.checkout === "success";

  // Back from Checkout: activate now (don't wait for the webhook), then go print the team poster.
  const sessionId = typeof params.session_id === "string" ? params.session_id : null;
  if (success && sessionId && entitlement.kind === "none") {
    const stripe = getStripe();
    const confirmed = stripe ? await confirmCheckoutSession(stripe, clinic.id, sessionId).catch(() => false) : false;
    if (confirmed) ({ entitlement, usage } = await getBillingState(clinic.id));
  }
  if (success && entitlement.kind !== "none") redirect(`${routes.teamAccess}?welcome=1`);

  const paying = entitlement.kind === "trialing" || entitlement.kind === "subscribed" || entitlement.kind === "past_due";
  const firstTime = entitlement.kind === "none";
  const limits = limitsFor(entitlement);
  const firstChargeOn = trialEndFromNow();
  const plan = getPlan();

  return (
    <div className="mt-8 space-y-6">
      {success ? (
        <Notice tone="success">{m.thanks}</Notice>
      ) : null}
      {error ? <Notice tone="warning">{error}</Notice> : null}
      {!isStripeConfigured() && canManage ? (
        <Notice tone="warning">{m.notConfigured}</Notice>
      ) : null}

      <section className="grid gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] sm:p-8">
        <div>
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">{m.currentPlan}</p>
          <StatusLine entitlement={entitlement} t={t} date={date} />
        </div>
        {paying ? (
          <dl className="grid grid-cols-2 gap-3">
            <Usage label={m.sdsInLibrary} value={usage.sdsCount} max={limits.maxSds} unlimited={m.unlimited} />
            <Usage label={m.scansThisMonth} value={usage.scansThisMonth} max={limits.scansPerMonth} unlimited={m.unlimited} />
          </dl>
        ) : null}
        {paying && canManage ? (
          <form action={openBillingPortal} className="sm:col-span-2">
            <button className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50">
              <CreditCard className="size-4" />
              {m.manage}
            </button>
          </form>
        ) : null}
      </section>

      {!paying ? (
        <section>
          <h2 className="font-heading text-lg font-semibold text-slate-900">
            {firstTime ? m.startTrial(TRIAL_DAYS) : m.restart}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {firstTime ? m.trialBody(date(firstChargeOn), TRIAL_MAX_SDS) : m.restartBody}
          </p>
          <div className="mt-5 grid gap-6 rounded-3xl bg-white p-6 shadow-lg shadow-sky-900/5 ring-2 ring-sky-300 sm:p-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="flex flex-col">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-semibold text-slate-900">{plan.name}</h3>
                <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 ring-1 ring-sky-100">
                  {m.everything}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-600">{ca ? m.planCa.tagline : plan.tagline}</p>
              <p className="mt-4">
                <span className="font-heading text-4xl font-semibold text-slate-900 tabular">{money(monthlyPrice(plan, currency))}</span>
                <span className="text-sm text-slate-500">{m.perMonth}</span>
              </p>
              {ca ? <p className="mt-1 text-xs text-slate-500">{m.currencyNoteCa}</p> : null}
              {canManage ? (
                <div className="mt-auto grid gap-2 pt-6">
                  <form action={startCheckout}>
                    <input type="hidden" name="plan" value={plan.id} />
                    <input type="hidden" name="billing" value="monthly" />
                    <button className="h-11 w-full rounded-md btn-glow bg-primary text-sm font-semibold text-white hover:bg-primary-hover">
                      {firstTime ? m.startCta(money(monthlyPrice(plan, currency))) : m.restartCta(money(monthlyPrice(plan, currency)))}
                    </button>
                  </form>
                  <form action={startCheckout}>
                    <input type="hidden" name="plan" value={plan.id} />
                    <input type="hidden" name="billing" value="annual" />
                    <button className="h-11 w-full rounded-xl bg-white text-sm font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50">
                      {(firstTime ? m.yearlyAfterTrial : m.yearly)(money(priceFor(plan, "annual", currency).billedAmount), ANNUAL_DISCOUNT_PERCENT)}
                    </button>
                  </form>
                </div>
              ) : (
                <p className="mt-auto pt-6 text-sm text-slate-500">{m.askOwner}</p>
              )}
            </div>
            <ul className="space-y-2 border-t border-slate-100 pt-6 md:border-t-0 md:border-l md:pt-0 md:pl-8">
              {(ca ? [...m.planCa.limits, ...m.planCa.features] : [...plan.limits, ...plan.features.map((f) => f.label)]).map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm text-slate-700">
                  <Check className="mt-0.5 size-4 shrink-0 text-success" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {canManage ? (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
          <div className="max-w-xl">
            <h2 className="font-heading text-lg font-semibold text-slate-900">{m.exportTitle}</h2>
            <p className="mt-1 text-sm text-slate-600">{m.exportBody(ca)}</p>
          </div>
          <a
            href={routes.dataExport}
            download
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50"
          >
            <Download className="size-4" />
            {m.exportCta}
          </a>
        </section>
      ) : null}

      <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-500">
        <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-success" />
        {m.cancelNote(QR_GRACE_DAYS)}
      </p>
    </div>
  );
}

function StatusLine({ entitlement: e, t, date }: { entitlement: Entitlement; t: Messages; date: (d: Date) => string }) {
  const m = t.billing;
  const planName = (id: string) => PLANS.find((p) => p.id === id)?.name ?? id;
  if (e.kind === "trialing" || e.kind === "subscribed") {
    return (
      <>
        <p className="mt-2 flex items-center gap-2 font-heading text-2xl font-semibold text-slate-900">
          {planName(e.plan)}
          <span className="rounded-full bg-success-soft px-2 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100">
            {e.kind === "trialing" ? m.freeTrial : m.active}
          </span>
        </p>
        <p className="mt-1 text-sm text-slate-600">
          {e.cycle === "annual" ? m.billedYearly : m.billedMonthly}
          {e.kind === "trialing" && e.trialEndsAt
            ? e.cancelAtPeriodEnd
              ? m.trialEndsNoCharge(date(e.trialEndsAt))
              : m.firstPayment(date(e.trialEndsAt))
            : null}
          {e.kind === "trialing" ? m.trialCap(TRIAL_MAX_SDS) : null}
          {e.kind === "subscribed" && e.renewsAt
            ? e.cancelAtPeriodEnd
              ? m.endsOn(date(e.renewsAt))
              : m.renewsOn(date(e.renewsAt))
            : null}
        </p>
      </>
    );
  }
  if (e.kind === "past_due") {
    return (
      <>
        <p className="mt-2 font-heading text-2xl font-semibold text-slate-900">{planName(e.plan)}</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-amber-700">
          <AlertTriangle className="size-4" />
          {m.pastDue}
        </p>
      </>
    );
  }
  if (e.kind === "ended") {
    return (
      <>
        <p className="mt-2 font-heading text-2xl font-semibold text-slate-900">{m.ended}</p>
        <p className="mt-1 text-sm text-slate-600">
          {e.qrLive && e.qrUntil
            ? m.qrUntil(date(e.qrUntil))
            : m.qrPaused}
        </p>
      </>
    );
  }
  return (
    <>
      <p className="mt-2 font-heading text-2xl font-semibold text-slate-900">{m.noPlan}</p>
      <p className="mt-1 text-sm text-slate-600">
        {m.noPlanBody(TRIAL_DAYS)}
      </p>
    </>
  );
}

function Usage({ label, value, max, unlimited }: { label: string; value: number; max: number | null; unlimited: string }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 px-4 py-3">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="font-heading text-xl font-semibold text-slate-900 tabular">
        {value}
        <span className="text-sm font-normal text-slate-500">{max === null ? unlimited : ` / ${max}`}</span>
      </dd>
    </div>
  );
}

function Notice({ tone, children }: { tone: "success" | "warning"; children: React.ReactNode }) {
  return (
    <div
      role="status"
      className={cn(
        "flex items-start gap-2 rounded-xl border px-4 py-3 text-sm font-medium",
        tone === "success" ? "border-emerald-100 bg-success-soft text-emerald-800" : "border-amber-200 bg-amber-50 text-amber-900"
      )}
    >
      {tone === "success" ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : <AlertTriangle className="mt-0.5 size-4 shrink-0" />}
      {children}
    </div>
  );
}
