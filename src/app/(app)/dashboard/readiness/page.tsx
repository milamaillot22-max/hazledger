import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AlertCircle, CheckCircle2, CircleDashed, MinusCircle, Siren } from "lucide-react";

import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { requirePlan } from "@/features/billing/server";
import { AnswerButtons } from "@/features/readiness/components/answer-buttons";
import { nextActions, type CheckResult, type CheckStatus } from "@/features/readiness/evaluate";
import { getReadiness } from "@/features/readiness/queries";
import { regionName } from "@/features/clinics/constants";
import { jurisdictionOf, reviewedOn } from "@/features/readiness/jurisdiction";
import { AREA_LABELS, NOTES, type RuleArea } from "@/features/readiness/rules";
import { WHMIS_NOTES, WHMIS_SOURCES } from "@/features/readiness/whmis-rules";
import { PrintButton } from "@/features/team-access/components/print-button";

export const metadata: Metadata = { title: "Inspection check" };

export default function ReadinessPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 print:max-w-none print:p-0">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">Inspection check</h1>
          <Suspense fallback={<p className="mt-1 h-12 max-w-2xl" aria-hidden="true" />}>
            <Intro />
          </Suspense>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <Suspense fallback={null}>
            <InspectionDayButton />
          </Suspense>
          <PrintButton track={false} label="Print / save as PDF" />
        </div>
      </div>
      <Suspense fallback={<div aria-hidden="true" className="mt-6 h-96 animate-pulse rounded-2xl bg-slate-100" />}>
        <Readiness />
      </Suspense>
    </div>
  );
}

async function Intro() {
  const { clinic } = await requirePlan();
  const j = jurisdictionOf(clinic.country, clinic.state);
  return (
    <p className="mt-1 max-w-2xl text-[15px] text-slate-600">
      {j.kind === "whmis"
        ? `Every point a ${regionName("CA", j.province)} inspector checks under WHMIS, with the article of law it comes from.`
        : "Every point an OSHA inspector checks under the Hazard Communication Standard, with the paragraph it comes from."}{" "}
      HazLedger verifies what your records show; you confirm what only you can see.
    </p>
  );
}

/** The inspection-day guide follows OSHA's inspection procedure (29 CFR 1903). */
async function InspectionDayButton() {
  const { clinic } = await requirePlan();
  if (clinic.country !== "US") return null;
  return (
    <Button asChild>
      <Link href={routes.inspectionDay}>
        <Siren /> Inspection day
      </Link>
    </Button>
  );
}

const STATUS: Record<CheckStatus, { label: string; icon: typeof CheckCircle2; className: string }> = {
  met: { label: "In order", icon: CheckCircle2, className: "text-emerald-600" },
  action: { label: "To fix", icon: AlertCircle, className: "text-amber-600" },
  unanswered: { label: "To confirm", icon: CircleDashed, className: "text-sky-600" },
  not_applicable: { label: "Not applicable", icon: MinusCircle, className: "text-slate-400" },
};

/** Where to fix an automatic check. */
const FIX_LINKS: Record<string, { href: string; label: string }> = {
  chemical_list: { href: routes.sdsLibrary, label: "Open the SDS library" },
  full_sds_each_product: { href: routes.sdsScan, label: "Scan an SDS" },
  ordered_chemicals_have_sds: { href: routes.orders, label: "Open supply orders" },
  sds_reviewed: { href: routes.sdsLibrary, label: "Review SDSs" },
  team_access: { href: routes.teamAccess, label: "Open Team QR" },
  initial_training: { href: routes.training, label: "Open Training" },
  new_hazard_training: { href: routes.training, label: "Record a training" },
  secondary_labels: { href: routes.sdsLabels, label: "Print labels" },
  original_labels: { href: routes.sdsLabels, label: "Print labels" },
  written_program: { href: routes.hazcomProgram, label: "Open the written program" },
  hcs_2024_update: { href: routes.hazcomProgram, label: "Open the written program" },
  training_content: { href: routes.training, label: "Open Training" },
  access_without_barriers: { href: routes.sdsReport, label: "Print the backup binder" },
  sds_three_years: { href: routes.sdsLibrary, label: "Open the SDS library" },
  qc_paper_copy: { href: routes.sdsReport, label: "Print the SDS binder" },
  on_workplace_labels: { href: routes.sdsLabels, label: "Print labels" },
  bc_workplace_labels: { href: routes.sdsLabels, label: "Print labels" },
  qc_workplace_labels: { href: routes.sdsLabels, label: "Print labels" },
  on_supplier_labels: { href: routes.sdsLabels, label: "Print labels" },
  bc_supplier_labels: { href: routes.sdsLabels, label: "Print labels" },
  qc_labels_intact: { href: routes.sdsLabels, label: "Print labels" },
  on_training_content: { href: routes.training, label: "Open Training" },
  bc_training_content: { href: routes.training, label: "Open Training" },
  qc_training_content: { href: routes.training, label: "Open Training" },
};

function usDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${m}/${d}/${y}`;
}

async function Readiness() {
  const { clinic } = await requirePlan();
  const canEdit = clinic.role === "owner" || clinic.role === "admin";
  const r = await getReadiness(clinic.id);
  const todo = nextActions(r);
  const j = jurisdictionOf(clinic.country, clinic.state);
  const areas = Object.keys(AREA_LABELS) as RuleArea[];

  return (
    <>
      <section className="mt-6 grid gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-lg shadow-slate-200/50 sm:grid-cols-[auto_1fr] sm:items-center sm:p-8 print:shadow-none">
        <div className="text-center sm:pr-8 sm:text-left">
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Readiness</p>
          <p className="font-heading text-5xl font-semibold tracking-tight text-slate-900 tabular">{r.score.percent}%</p>
          <p className="mt-1 text-sm text-slate-600">
            {r.score.met} of {r.score.applicable} points in order
          </p>
        </div>
        <div>
          {todo.length === 0 ? (
            <p className="flex items-center gap-2 text-[15px] font-medium text-emerald-700">
              <CheckCircle2 className="size-5" /> Every {j.kind === "whmis" ? "WHMIS" : "HazCom"} point is in order.
            </p>
          ) : (
            <>
              <p className="text-sm font-semibold text-slate-900">Next steps</p>
              <ol className="mt-2 space-y-1.5 text-[15px] text-slate-700">
                {todo.slice(0, 5).map((c) => (
                  <li key={c.rule.id} className="flex gap-2">
                    <span className={STATUS[c.status].className}>•</span>
                    <a href={`#${c.rule.id}`} className="hover:text-primary hover:underline">
                      {c.rule.title}
                    </a>
                  </li>
                ))}
                {todo.length > 5 && <li className="text-sm text-slate-500">and {todo.length - 5} more below</li>}
              </ol>
            </>
          )}
        </div>
      </section>

      {areas.map((area) => {
        const checks = r.checks.filter((c) => c.rule.area === area);
        if (checks.length === 0) return null;
        return (
          <section key={area} className="mt-8">
            <h2 className="text-lg font-semibold text-slate-900">
              {j.kind === "whmis" && area === "program" ? "Program review" : AREA_LABELS[area]}
            </h2>
            <ul className="mt-3 space-y-3">
              {checks.map((c) => (
                <CheckCard key={c.rule.id} check={c} canEdit={canEdit} />
              ))}
            </ul>
          </section>
        );
      })}

      <section className="mt-10 rounded-2xl border border-slate-200/80 bg-slate-50 p-5 text-sm text-slate-600">
        <p className="font-semibold text-slate-900">Good to know</p>
        {j.kind === "whmis" ? (
          <>
            <p className="mt-2">
              {WHMIS_NOTES[j.province].text}{" "}
              <Cite label={WHMIS_NOTES[j.province].citation.ref} url={WHMIS_NOTES[j.province].citation.url} />
            </p>
            <p className="mt-4 text-xs text-slate-500">
              Rules checked against the text in force of{" "}
              {WHMIS_SOURCES[j.province].map((src, i) => (
                <span key={src.url}>
                  {i > 0 && " and "}
                  <Cite label={src.label} url={src.url} />
                </span>
              ))}{" "}
              on {reviewedOn(j)}. Your answers are renewed every year.
            </p>
          </>
        ) : (
          <>
            <ul className="mt-2 space-y-2">
              <li>
                {r.info.olderThan5Years > 0 && (
                  <strong className="text-slate-800">
                    {r.info.olderThan5Years} SDS{r.info.olderThan5Years === 1 ? "" : "s"} revised more than 5 years ago.{" "}
                  </strong>
                )}
                {NOTES.sdsAge.text}{" "}
                <Cite label={NOTES.sdsAge.citation.ref} url={NOTES.sdsAge.citation.url} />
              </li>
              <li>
                {r.info.archived > 0 && (
                  <strong className="text-slate-800">
                    {r.info.archived} archived product{r.info.archived === 1 ? "" : "s"}.{" "}
                  </strong>
                )}
                {NOTES.archive.text} <Cite label={NOTES.archive.citation.ref} url={NOTES.archive.citation.url} />
              </li>
            </ul>
            <p className="mt-4 text-xs text-slate-500">
              Rules checked against the text of 29 CFR 1910.1200 on {usDate(reviewedOn(j))}. Your answers are renewed every
              year. This check covers the Hazard Communication Standard.
            </p>
          </>
        )}
      </section>
    </>
  );
}

function Cite({ label, url }: { label: string; url: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="font-medium whitespace-nowrap text-sky-700 hover:underline">
      {label}
    </a>
  );
}

function CheckCard({ check: c, canEdit }: { check: CheckResult; canEdit: boolean }) {
  const s = STATUS[c.status];
  const Icon = s.icon;
  const rule = c.rule;
  const link = FIX_LINKS[rule.id];
  return (
    <li id={rule.id} className="scroll-mt-24 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm print:break-inside-avoid print:shadow-none">
      <div className="flex items-start gap-3">
        <Icon className={`mt-0.5 size-5 shrink-0 ${s.className}`} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h3 className="text-[15px] font-semibold text-slate-900">{rule.title}</h3>
            <span className={`text-xs font-semibold ${s.className}`}>
              {s.label}
              <span className="ml-2 font-normal text-slate-400">{rule.kind === "auto" ? "Verified by HazLedger" : "Confirmed by you"}</span>
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {rule.requirement}{" "}
            {rule.citations.map((ct, i) => (
              <span key={ct.ref}>
                {i > 0 && " · "}
                <Cite label={ct.ref} url={ct.url} />
              </span>
            ))}
          </p>
          {rule.kind === "manual" && c.status !== "met" && c.status !== "not_applicable" && (
            <p className="mt-3 text-[15px] font-medium text-slate-800">{rule.question}</p>
          )}
          <p className={`mt-2 text-sm ${c.status === "action" ? "text-amber-800" : "text-slate-500"}`}>{c.detail}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {rule.kind === "manual" && (
              <AnswerButtons
                ruleId={rule.id}
                current={c.answer?.answer ?? null}
                disabled={!canEdit}
                options={[
                  { value: "yes", label: "Yes" },
                  { value: "no", label: "No" },
                  ...(rule.allowNotApplicable ? [{ value: "na" as const, label: "Not applicable" }] : []),
                ]}
              />
            )}
            {c.canConfirmNoNewHazard && canEdit && (
              <AnswerButtons
                ruleId={rule.id}
                current={null}
                options={[{ value: "yes", label: rule.newProduct === "informed" ? "Workers informed: confirm" : "No new hazard: confirm" }]}
              />
            )}
            {c.canConfirmSupplierUnchanged && canEdit && (
              <AnswerButtons
                ruleId={rule.id}
                current={null}
                options={[{ value: "yes", label: "Supplier confirmed in writing: confirm" }]}
              />
            )}
            {link && c.status !== "met" && c.status !== "not_applicable" && (
              <Link href={link.href} className="text-sm font-medium text-primary hover:underline print:hidden">
                {link.label} →
              </Link>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
