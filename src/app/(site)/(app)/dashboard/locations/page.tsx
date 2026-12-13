import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Building2, CheckCircle2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { UpgradeNotice } from "@/features/billing/components/upgrade-notice";
import { hasFeature } from "@/features/billing/entitlement";
import { regionName } from "@/features/clinics/constants";
import { getLocationsOverview } from "@/features/locations/queries";
import { totals } from "@/features/locations/overview";
import { switchClinic } from "@/features/team/actions";
import { requirePlan } from "@/features/billing/server";
import { getMessages } from "@/lib/i18n/locale";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.locations.metaTitle };
}

export default async function LocationsPage() {
  const { t } = await getMessages();
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">{t.locations.title}</h1>
      <p className="mt-2 max-w-2xl text-[15px] text-slate-600">{t.locations.intro}</p>
      <Suspense fallback={<div className="mt-8 h-64 animate-pulse rounded-2xl bg-slate-100" />}>
        <Overview />
      </Suspense>
    </div>
  );
}

function bar(percent: number) {
  return percent >= 90 ? "bg-emerald-500" : percent >= 60 ? "bg-amber-500" : "bg-red-500";
}

async function Overview() {
  const [{ clinic, billing }, { locale, t }] = await Promise.all([requirePlan(), getMessages()]);
  if (!hasFeature(billing.entitlement, "locationsOverview")) {
    return (
      <div className="mt-8">
        <UpgradeNotice feature="locationsOverview" t={t} country={clinic.country} />
      </div>
    );
  }
  const m = t.locations;
  const { lines, more } = await getLocationsOverview(locale);
  const sum = totals(lines);

  return (
    <div className="mt-8 space-y-4">
      {lines.length < 2 ? <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">{m.single}</p> : null}
      <p className="text-sm font-semibold text-slate-900">{m.summary(sum.locations, sum.averagePercent)}</p>
      <ul className="grid gap-4 md:grid-cols-2">
        {lines.map((l) => (
          <li key={l.id} className="card-soft flex flex-col rounded-2xl p-5">
            <div className="flex items-start justify-between gap-3">
              <p className="flex min-w-0 items-center gap-2 font-medium text-slate-900">
                <Building2 className="size-5 shrink-0 text-slate-400" />
                <span className="truncate">{l.name}</span>
                <span className="shrink-0 text-sm font-normal text-slate-500">· {regionName(l.country, l.state)}</span>
              </p>
              <span className="text-2xl font-semibold text-slate-900 tabular-nums">{l.percent}%</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden>
              <div className={`h-full rounded-full ${bar(l.percent)}`} style={{ width: `${l.percent}%` }} />
            </div>
            <ul className="mt-3 space-y-1 text-sm text-slate-700">
              {l.toFix === 0 && l.toAnswer === 0 ? (
                <li className="flex items-center gap-1.5 text-emerald-700">
                  <CheckCircle2 className="size-4" /> {m.allGood}
                </li>
              ) : null}
              {l.toFix > 0 ? <li className="font-medium text-red-700">{m.toFix(l.toFix)}</li> : null}
              {l.toAnswer > 0 ? <li>{m.toAnswer(l.toAnswer)}</li> : null}
              {l.sdsInReview > 0 ? <li>{m.inReview(l.sdsInReview)}</li> : null}
              {l.sdsMissing > 0 ? <li>{m.missing(l.sdsMissing)}</li> : null}
              {l.newerVersions > 0 ? <li>{m.newer(l.newerVersions)}</li> : null}
            </ul>
            {l.nextStep ? (
              <p className="mt-3 text-sm text-slate-600">
                <span className="font-medium text-slate-800">{m.next}{locale === "fr" ? " : " : ": "}</span>
                {l.nextStep}
              </p>
            ) : null}
            <div className="mt-auto pt-4">
              {l.id === clinic.id ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={routes.readiness}>
                    {m.current} <ArrowRight data-icon="inline-end" />
                  </Link>
                </Button>
              ) : (
                <form action={switchClinic}>
                  <input type="hidden" name="clinic_id" value={l.id} />
                  <input type="hidden" name="next" value={routes.readiness} />
                  <Button type="submit" variant="outline" size="sm">
                    {m.open} <ArrowRight data-icon="inline-end" />
                  </Button>
                </form>
              )}
            </div>
          </li>
        ))}
      </ul>
      {more > 0 ? <p className="text-sm text-slate-500">{m.more(more)}</p> : null}
    </div>
  );
}
