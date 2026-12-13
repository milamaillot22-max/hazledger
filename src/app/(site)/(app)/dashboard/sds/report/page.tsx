import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";

import { LogoMark } from "@/components/brand/logo";
import { routes, siteConfig } from "@/config/site";
import { listArchivedSds, listSdsDocuments } from "@/features/sds/queries";
import { getTrainingOverview } from "@/features/training/queries";
import { summarizeTraining } from "@/features/training/status";
import { buildInspectionReport } from "@/features/sds/report";
import { PrintButton } from "@/features/team-access/components/print-button";
import { requirePlan } from "@/features/billing/server";
import { formatDay } from "@/lib/i18n/format";
import { getMessages } from "@/lib/i18n/locale";
import type { WhmisProvince } from "@/features/readiness/whmis-rules";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.report.metaTitle };
}

export default async function InspectionReportPage() {
  const { t } = await getMessages();
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 print:max-w-none print:p-0">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={routes.sdsLibrary} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-primary">
          <ArrowLeft className="size-4" />
          {t.report.back}
        </Link>
        <div className="flex items-center gap-3">
          <p className="hidden text-xs text-slate-500 sm:block">{t.report.printHint}</p>
          <PrintButton track={false} label={t.report.print} />
        </div>
      </div>
      <Suspense fallback={<div className="h-[60vh] animate-pulse rounded-2xl bg-slate-100" />}>
        <Report />
      </Suspense>
    </div>
  );
}

async function Report() {
  const [{ clinic, billing }, { locale, t }] = await Promise.all([requirePlan(), getMessages()]);
  const m = t.report;
  const e = billing.entitlement;
  const hasPro = (e.kind === "trialing" || e.kind === "subscribed" || e.kind === "past_due") && e.plan !== "starter";
  if (!hasPro) {
    return (
      <div className="rounded-3xl border border-slate-200/80 bg-white p-8 shadow-sm sm:p-10">
        <p className="text-xs font-semibold tracking-wider text-sky-700 uppercase">{m.locked}</p>
        <h1 className="mt-2 font-heading text-2xl font-semibold tracking-tight text-slate-900">{m.lockedTitle}</h1>
        <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-slate-600">
          {m.lockedBody}
        </p>
        <Link
          href={routes.billing}
          className="mt-6 inline-flex h-11 items-center rounded-md btn-glow bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          {e.kind === "ended" ? m.choosePlan : m.upgrade}
        </Link>
      </div>
    );
  }
  const [docs, archived, training] = await Promise.all([
    listSdsDocuments(clinic.id),
    listArchivedSds(clinic.id),
    getTrainingOverview(clinic.id),
  ]);
  const { rows, totals } = buildInspectionReport(docs);
  const today = new Date().toISOString().slice(0, 10);
  const trainingTotals = summarizeTraining(training.staff, training.records, training.productsAddedOn, today).totals;
  const lastSession = training.records[0]?.trained_on ?? null;
  const ca = clinic.country === "CA";
  const cites = ca ? (m.cites[clinic.state as WhmisProvince] ?? m.cites.ON) : m.cites.US;
  const fmt = (iso: string | null) => formatDay(iso, clinic.country);
  const generated = ca
    ? new Date().toLocaleDateString(locale === "fr" ? "fr-CA" : "en-CA", { month: "long", day: "numeric", year: "numeric" })
    : new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  return (
    <article className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-lg shadow-slate-200/50 sm:p-10 print:rounded-none print:border-0 print:p-0 print:shadow-none">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">{cites.badge}</p>
          <h1 className="mt-1 font-heading text-2xl font-semibold tracking-tight text-slate-900">{m.title}</h1>
          <p className="mt-1 text-sm text-slate-600">{m.generated(clinic.name, clinic.state, generated)}</p>
        </div>
        <span className="flex items-center gap-2 text-slate-500">
          <LogoMark className="size-6" />
          <span className="text-xs font-medium">{siteConfig.name}</span>
        </span>
      </header>

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: m.stats.onFile, value: totals.onFile },
          { label: m.stats.current, value: totals.current },
          { label: m.stats.review, value: totals.needsReview },
          { label: m.stats.flags, value: totals.withFlags },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-slate-200/80 px-4 py-3">
            <dt className="text-xs text-slate-500">{s.label}</dt>
            <dd className="font-heading text-2xl font-semibold text-slate-900 tabular">{s.value}</dd>
          </div>
        ))}
      </dl>

      {rows.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-slate-300 px-6 py-10 text-center text-sm text-slate-600">
          {m.empty}
        </p>
      ) : (
        <div className="relative mt-8 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[13px] print:min-w-0 print:text-[11px]">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th scope="col" className="py-2 pr-3 font-medium">#</th>
                <th scope="col" className="py-2 pr-3 font-medium">{m.cols.product}</th>
                <th scope="col" className="py-2 pr-3 font-medium">{m.cols.maker}</th>
                <th scope="col" className="py-2 pr-3 font-medium">{m.cols.cas}</th>
                <th scope="col" className="py-2 pr-3 font-medium">{m.cols.signal}</th>
                <th scope="col" className="py-2 pr-3 font-medium">{m.cols.revision}</th>
                <th scope="col" className="py-2 font-medium">{m.cols.check}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.id} className="border-b border-slate-100 align-top break-inside-avoid">
                  <td className="py-2.5 pr-3 text-slate-400 tabular">{i + 1}</td>
                  <td className="py-2.5 pr-3 font-medium text-slate-900">{r.product_name ?? m.untitled}</td>
                  <td className="py-2.5 pr-3 text-slate-700">{r.manufacturer ?? "—"}</td>
                  <td className="py-2.5 pr-3 text-slate-600 tabular">{r.cas_numbers.join(", ") || "—"}</td>
                  <td className="py-2.5 pr-3 text-slate-700">{r.signal_word ? (t.signalWord[r.signal_word] ?? r.signal_word) : "—"}</td>
                  <td className="py-2.5 pr-3 text-slate-700 tabular">{fmt(r.revision_date)}</td>
                  <td className="py-2.5 text-amber-700">{r.flags.map((f) => m.flags[f]).join(" · ") || <span className="text-emerald-700">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <section className="mt-10 grid gap-4 sm:grid-cols-2 print:break-inside-avoid">
        <div className="rounded-xl border border-slate-200/80 px-4 py-3 text-[13px] text-slate-700">
          <p className="font-semibold text-slate-900">{cites.training}</p>
          <p className="mt-1">
            {trainingTotals.active === 0
              ? m.noStaff
              : m.trained(trainingTotals.active - trainingTotals.needsInitial, trainingTotals.active)}
            {lastSession ? m.lastSession(fmt(lastSession)) : ""}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200/80 px-4 py-3 text-[13px] text-slate-700">
          <p className="font-semibold text-slate-900">{ca ? m.archivedTitleCa : m.archivedTitleUs}</p>
          <p className="mt-1">
            {archived.length === 0 ? m.noneArchived : ca ? m.archivedCa(archived.length) : m.archivedUs(archived.length)}
          </p>
        </div>
      </section>

      <footer className="mt-10 grid gap-8 border-t border-slate-200 pt-6 text-xs text-slate-600 sm:grid-cols-2 print:break-inside-avoid">
        <div className="space-y-2 leading-relaxed">
          <p>
            <span className="font-semibold text-slate-800">{ca ? m.accessCa : m.accessUs}</span> {cites.access}
          </p>
          <p>{m.source(siteConfig.name)}</p>
        </div>
        <div className="space-y-6">
          <p className="border-b border-slate-300 pb-1">{m.reviewedBy}</p>
          <p className="border-b border-slate-300 pb-1">{m.date}</p>
        </div>
      </footer>
    </article>
  );
}
