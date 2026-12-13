import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, CircleAlert, Share2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { requirePlan } from "@/features/billing/server";
import { UpgradeNotice } from "@/features/billing/components/upgrade-notice";
import { hasFeature } from "@/features/billing/entitlement";
import { requireUsClinic } from "@/lib/auth/dal";
import { getMessages } from "@/lib/i18n/locale";
import { nextActions } from "@/features/readiness/evaluate";
import {
  documentStatus,
  INSPECTION_DOCUMENTS,
  INSPECTION_STEPS,
  type DocumentPage,
} from "@/features/readiness/inspection-day";
import { getReadiness } from "@/features/readiness/queries";
import type { Citation } from "@/features/readiness/rules";
import { PrintButton } from "@/features/team-access/components/print-button";

export const metadata: Metadata = { title: "Inspection day" };

const PAGES: Record<DocumentPage, string> = {
  program: routes.hazcomProgram,
  report: routes.sdsReport,
  teamAccess: routes.teamAccess,
  training: routes.training,
  labels: routes.sdsLabels,
};

export default function InspectionDayPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 print:max-w-none print:p-0">
      <Link href={routes.readiness} className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-primary print:hidden">
        <ArrowLeft className="size-4" /> Inspection check
      </Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">Inspection day</h1>
          <p className="mt-1 max-w-2xl text-[15px] text-slate-600">
            An OSHA compliance officer is at the front desk. Everything to show, in the order it is asked for, and how the
            visit runs under 29 CFR Part 1903.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <Button asChild variant="outline">
            <Link href={routes.shareFile}>
              <Share2 /> Share the file
            </Link>
          </Button>
          <PrintButton track={false} label="Print this page" />
        </div>
      </div>
      <Suspense fallback={<div aria-hidden="true" className="mt-6 h-96 animate-pulse rounded-2xl bg-slate-100" />}>
        <InspectionDay />
      </Suspense>
    </div>
  );
}

async function InspectionDay() {
  const [{ clinic, billing }, { t }] = await Promise.all([requirePlan(), getMessages()]);
  requireUsClinic(clinic);
  if (!hasFeature(billing.entitlement, "inspectionDay")) {
    return (
      <div className="mt-6">
        <UpgradeNotice feature="inspectionDay" t={t} country={clinic.country} />
      </div>
    );
  }
  const r = await getReadiness(clinic.id);
  const todo = nextActions(r);

  return (
    <>
      <section className="mt-6 flex flex-wrap items-center gap-6 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-lg shadow-slate-200/50 sm:p-8 print:shadow-none">
        <div>
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Readiness today</p>
          <p className="font-heading text-5xl font-semibold tracking-tight text-slate-900 tabular">{r.score.percent}%</p>
        </div>
        <p className="min-w-0 flex-1 text-[15px] text-slate-700">
          <strong className="font-semibold text-slate-900">{clinic.name}</strong>: {r.score.met} of {r.score.applicable} HazCom
          points in order.{" "}
          {todo.length > 0 && (
            <Link href={routes.readiness} className="font-medium text-primary hover:underline print:hidden">
              See the {todo.length} open point{todo.length === 1 ? "" : "s"}
            </Link>
          )}
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-slate-900">1. The documents to show</h2>
        <ol className="mt-3 space-y-3">
          {INSPECTION_DOCUMENTS.map((doc, i) => {
            const s = documentStatus(doc, r.checks);
            return (
              <li key={doc.id} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm print:break-inside-avoid print:shadow-none">
                <div className="flex items-start gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-700">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <h3 className="text-[15px] font-semibold text-slate-900">{doc.title}</h3>
                      {s.ready ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                          <CheckCircle2 className="size-4" /> Ready
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                          <CircleAlert className="size-4" /> {s.open.length} point{s.open.length === 1 ? "" : "s"} to finish
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      {doc.shows} <Cites items={doc.citations} />
                    </p>
                    {!s.ready && (
                      <ul className="mt-2 space-y-1 text-sm text-amber-800">
                        {s.open.map((c) => (
                          <li key={c.rule.id}>
                            <Link href={`${routes.readiness}#${c.rule.id}`} className="hover:underline">
                              {c.rule.title}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                    <Link
                      href={PAGES[doc.page]}
                      className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline print:hidden"
                    >
                      {doc.action}
                      <ArrowRight className="size-4" />
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-slate-900">2. How the visit runs</h2>
        <ol className="mt-3 grid gap-3 sm:grid-cols-2">
          {INSPECTION_STEPS.map((step) => (
            <li key={step.title} className="rounded-2xl border border-slate-200/80 bg-slate-50 p-5 print:break-inside-avoid">
              <h3 className="text-[15px] font-semibold text-slate-900">{step.title}</h3>
              <p className="mt-1 text-sm text-slate-600">
                {step.body} <Cites items={step.citations} />
              </p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

function Cites({ items }: { items: Citation[] }) {
  return (
    <>
      {items.map((c, i) => (
        <span key={c.ref}>
          {i > 0 && " · "}
          <a href={c.url} target="_blank" rel="noopener noreferrer" className="font-medium whitespace-nowrap text-sky-700 hover:underline">
            {c.ref}
          </a>
        </span>
      ))}
    </>
  );
}
