import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, ExternalLink, Eye } from "lucide-react";

import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { requirePlan } from "@/features/billing/server";
import { UpgradeNotice } from "@/features/billing/components/upgrade-notice";
import { hasFeature } from "@/features/billing/entitlement";
import { revokeShare } from "@/features/shares/actions";
import { CopyShareLink, ShareForm } from "@/features/shares/components/share-form";
import { listShares } from "@/features/shares/queries";
import { SHARE_DAYS, sharePath, shareState } from "@/features/shares/share";
import { env } from "@/lib/env";
import { getMessages } from "@/lib/i18n/locale";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.share.metaTitle };
}

export default async function ShareFilePage() {
  const { t } = await getMessages();
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <Link href={routes.readiness} className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-primary">
        <ArrowLeft className="size-4" /> {t.readiness.title}
      </Link>
      <h1 className="mt-3 text-2xl font-semibold text-slate-900 sm:text-3xl">{t.share.title}</h1>
      <p className="mt-2 max-w-2xl text-[15px] text-slate-600">{t.share.intro}</p>
      <Suspense fallback={<div className="mt-8 h-64 animate-pulse rounded-2xl bg-slate-100" />}>
        <Shares />
      </Suspense>
    </div>
  );
}

const STATE_STYLE = {
  active: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  expired: "bg-slate-100 text-slate-600 ring-slate-200",
  revoked: "bg-red-50 text-red-700 ring-red-200",
} as const;

async function Shares() {
  const [{ clinic, billing }, { locale, t }] = await Promise.all([requirePlan(), getMessages()]);
  if (!hasFeature(billing.entitlement, "complianceShare")) {
    return (
      <div className="mt-8">
        <UpgradeNotice feature="complianceShare" t={t} country={clinic.country} />
      </div>
    );
  }
  const m = t.share;
  const editor = clinic.role === "owner" || clinic.role === "admin";
  if (!editor) return <p className="mt-8 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">{m.editorsOnly}</p>;
  const shares = await listShares(clinic.id);
  const now = new Date();
  const site = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const date = (iso: string) =>
    new Date(iso).toLocaleDateString(clinic.country === "CA" ? (locale === "fr" ? "fr-CA" : "en-CA") : "en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });

  return (
    <div className="mt-8 space-y-8">
      <section className="card-soft rounded-2xl p-5">
        <ShareForm
          m={{ labelField: m.labelField, labelPlaceholder: m.labelPlaceholder, daysField: m.daysField, create: m.create, days: SHARE_DAYS.map((d) => m.days(d)) }}
        />
      </section>
      <section>
        <h2 className="text-lg font-semibold text-slate-900">{m.listTitle}</h2>
        {shares.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">{m.empty}</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {shares.map((s) => {
              const state = shareState(s, now);
              const url = `${site}${sharePath(s.token)}`;
              return (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 font-medium text-slate-900">
                      <span className="truncate">{s.label}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${STATE_STYLE[state]}`}>{m.state[state]}</span>
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-slate-500">
                      <span>{m.expires(date(s.expires_at))}</span>
                      <span className="inline-flex items-center gap-1">
                        <Eye className="size-3.5" /> {m.views(s.view_count)}
                      </span>
                    </p>
                  </div>
                  {state === "active" ? (
                    <div className="flex flex-wrap gap-2">
                      <CopyShareLink url={url} label={m.copy} copiedLabel={m.copied} />
                      <Button asChild variant="outline" size="sm">
                        <a href={sharePath(s.token)} target="_blank" rel="noopener noreferrer">
                          <ExternalLink data-icon="inline-start" /> {m.open}
                        </a>
                      </Button>
                      <form action={revokeShare}>
                        <input type="hidden" name="id" value={s.id} />
                        <Button type="submit" variant="ghost" size="sm" className="text-red-700 hover:bg-red-50 hover:text-red-800">
                          {m.revoke}
                        </Button>
                      </form>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
