import Link from "next/link";
import { Lock } from "lucide-react";

import { currencyForCountry, getPlan, monthlyPrice } from "@/config/pricing";
import { routes } from "@/config/site";
import { planFor, type GatedFeature } from "@/features/billing/entitlement";
import type { Messages } from "@/lib/i18n/messages";

/** Shown in place of a feature the clinic's plan doesn't include. */
export function UpgradeNotice({ feature, t, country }: { feature: GatedFeature; t: Messages; country: string }) {
  const planId = planFor(feature);
  const name = t.billing.planNames[planId];
  const ca = country === "CA";
  const amount = monthlyPrice(getPlan(planId), currencyForCountry(country));
  const price = ca ? t.billing.moneyCa(amount) : t.billing.money(amount);
  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-8 shadow-sm sm:p-10">
      <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-sky-700 uppercase">
        <Lock className="size-3.5" />
        {t.upgrade.eyebrow(name)}
      </p>
      <h2 className="mt-2 font-heading text-2xl font-semibold tracking-tight text-slate-900">{t.upgrade.title[feature]}</h2>
      <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-slate-600">{t.upgrade.body(name, price)}</p>
      <Link
        href={routes.billing}
        className="mt-6 inline-flex h-11 items-center rounded-md btn-glow bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover"
      >
        {t.upgrade.cta(name)}
      </Link>
    </div>
  );
}
