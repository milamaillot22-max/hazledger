import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AlertCircle, CheckCircle2, CircleDashed, MinusCircle, Share2, Siren } from "lucide-react";

import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { requirePlan } from "@/features/billing/server";
import { AnswerButtons } from "@/features/readiness/components/answer-buttons";
import { nextActions, type CheckResult, type CheckStatus } from "@/features/readiness/evaluate";
import { getReadiness } from "@/features/readiness/queries";
import { jurisdictionOf, reviewedOn } from "@/features/readiness/jurisdiction";
import { AREA_LABELS, NOTES, type RuleArea } from "@/features/readiness/rules";
import { STATE_PLANS_REVIEWED_ON, statePlanOf } from "@/features/readiness/state-plans";
import { stateName } from "@/features/clinics/constants";
import { citationFr, WHMIS_NOTES_FR, WHMIS_SOURCES_FR } from "@/features/readiness/whmis-rules-fr";
import { WHMIS_NOTES, WHMIS_SOURCES } from "@/features/readiness/whmis-rules";
import { PrintButton } from "@/features/team-access/components/print-button";
import { formatDay } from "@/lib/i18n/format";
import { getMessages } from "@/lib/i18n/locale";
import type { Messages } from "@/lib/i18n/messages";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.readiness.metaTitle };
}

export default async function ReadinessPage() {
  const { t } = await getMessages();
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 print:max-w-none print:p-0">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">{t.readiness.title}</h1>
          <Suspense fallback={<p className="mt-1 h-12 max-w-2xl" aria-hidden="true" />}>
            <Intro />
          </Suspense>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <Suspense fallback={null}>
            <InspectionDayButton />
            <ShareButton />
          </Suspense>
          <PrintButton track={false} label={t.readiness.print} />
        </div>
      </div>
      <Suspense fallback={<div aria-hidden="true" className="mt-6 h-96 animate-pulse rounded-2xl bg-slate-100" />}>
        <Readiness />
      </Suspense>
    </div>
  );
}

async function Intro() {
  const [{ clinic }, { t }] = await Promise.all([requirePlan(), getMessages()]);
  const m = t.readiness;
  const j = jurisdictionOf(clinic.country, clinic.state);
  return (
    <p className="mt-1 max-w-2xl text-[15px] text-slate-600">
      {j.kind === "whmis" ? m.introCa(t.provinces[j.province] ?? j.province) : m.introUs} {m.introEnd}
    </p>
  );
}

/** Owners and admins send a read-only copy of this check to an inspector, insurer or head office. */
async function ShareButton() {
  const [{ clinic }, { t }] = await Promise.all([requirePlan(), getMessages()]);
  if (clinic.role !== "owner" && clinic.role !== "admin") return null;
  return (
    <Button asChild variant="outline">
      <Link href={routes.shareFile}>
        <Share2 /> {t.share.button}
      </Link>
    </Button>
  );
}

/** The inspection-day guide follows OSHA's inspection procedure (29 CFR 1903). */
async function InspectionDayButton() {
  const [{ clinic }, { t }] = await Promise.all([requirePlan(), getMessages()]);
  if (clinic.country !== "US") return null;
  return (
    <Button asChild>
      <Link href={routes.inspectionDay}>
        <Siren /> {t.readiness.inspectionDay}
      </Link>
    </Button>
  );
}

const STATUS: Record<CheckStatus, { icon: typeof CheckCircle2; className: string }> = {
  met: { icon: CheckCircle2, className: "text-emerald-600" },
  action: { icon: AlertCircle, className: "text-amber-600" },
  unanswered: { icon: CircleDashed, className: "text-sky-600" },
  not_applicable: { icon: MinusCircle, className: "text-slate-400" },
};

type FixKey = keyof Messages["readiness"]["fix"];

/** Where to fix an automatic check. */
const FIX_LINKS: Record<string, { href: string; label: FixKey }> = {
  chemical_list: { href: routes.sdsLibrary, label: "library" },
  full_sds_each_product: { href: routes.sdsScan, label: "scan" },
  ordered_chemicals_have_sds: { href: routes.orders, label: "orders" },
  sds_reviewed: { href: routes.sdsLibrary, label: "review" },
  team_access: { href: routes.teamAccess, label: "teamQr" },
  initial_training: { href: routes.training, label: "training" },
  new_hazard_training: { href: routes.training, label: "recordTraining" },
  secondary_labels: { href: routes.sdsLabels, label: "labels" },
  original_labels: { href: routes.sdsLabels, label: "labels" },
  written_program: { href: routes.hazcomProgram, label: "program" },
  hcs_2024_update: { href: routes.hazcomProgram, label: "program" },
  training_content: { href: routes.training, label: "training" },
  access_without_barriers: { href: routes.sdsReport, label: "binder" },
  sds_three_years: { href: routes.sdsLibrary, label: "library" },
  qc_paper_copy: { href: routes.sdsReport, label: "sdsBinder" },
  on_workplace_labels: { href: routes.sdsLabels, label: "labels" },
  bc_workplace_labels: { href: routes.sdsLabels, label: "labels" },
  qc_workplace_labels: { href: routes.sdsLabels, label: "labels" },
  on_supplier_labels: { href: routes.sdsLabels, label: "labels" },
  bc_supplier_labels: { href: routes.sdsLabels, label: "labels" },
  qc_labels_intact: { href: routes.sdsLabels, label: "labels" },
  on_training_content: { href: routes.training, label: "training" },
  bc_training_content: { href: routes.training, label: "training" },
  qc_training_content: { href: routes.training, label: "training" },
  ca_missing_sds_inquiry: { href: routes.sdsLibrary, label: "library" },
  ca_revised_sds_30_days: { href: routes.training, label: "recordTraining" },
  mn_annual_training: { href: routes.training, label: "recordTraining" },
};

async function Readiness() {
  const [{ clinic }, { locale, t }] = await Promise.all([requirePlan(), getMessages()]);
  const m = t.readiness;
  const fr = locale === "fr";
  const canEdit = clinic.role === "owner" || clinic.role === "admin";
  const r = await getReadiness(clinic.id, locale);
  const todo = nextActions(r);
  const j = jurisdictionOf(clinic.country, clinic.state);
  const areas = Object.keys(AREA_LABELS) as RuleArea[];

  return (
    <>
      <section className="mt-6 grid gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-lg shadow-slate-200/50 sm:grid-cols-[auto_1fr] sm:items-center sm:p-8 print:shadow-none">
        <div className="text-center sm:pr-8 sm:text-left">
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">{m.score}</p>
          <p className="font-heading text-5xl font-semibold tracking-tight text-slate-900 tabular">{r.score.percent}%</p>
          <p className="mt-1 text-sm text-slate-600">
            {m.pointsInOrder(r.score.met, r.score.applicable)}
          </p>
        </div>
        <div>
          {todo.length === 0 ? (
            <p className="flex items-center gap-2 text-[15px] font-medium text-emerald-700">
              <CheckCircle2 className="size-5" /> {m.allInOrder(j.kind === "whmis" ? (fr ? "SIMDUT" : "WHMIS") : "HazCom")}
            </p>
          ) : (
            <>
              <p className="text-sm font-semibold text-slate-900">{m.nextSteps}</p>
              <ol className="mt-2 space-y-1.5 text-[15px] text-slate-700">
                {todo.slice(0, 5).map((c) => (
                  <li key={c.rule.id} className="flex gap-2">
                    <span className={STATUS[c.status].className}>•</span>
                    <a href={`#${c.rule.id}`} className="hover:text-primary hover:underline">
                      {c.rule.title}
                    </a>
                  </li>
                ))}
                {todo.length > 5 && <li className="text-sm text-slate-500">{m.more(todo.length - 5)}</li>}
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
              {j.kind === "whmis" && area === "program" ? m.programReview : (m.areas[area] ?? AREA_LABELS[area])}
            </h2>
            <ul className="mt-3 space-y-3">
              {checks.map((c) => (
                <CheckCard key={c.rule.id} check={c} canEdit={canEdit} t={t} />
              ))}
            </ul>
          </section>
        );
      })}

      <section className="mt-10 rounded-2xl border border-slate-200/80 bg-slate-50 p-5 text-sm text-slate-600">
        <p className="font-semibold text-slate-900">{m.goodToKnow}</p>
        {j.kind === "whmis" ? (
          <>
            <p className="mt-2">
              {fr ? WHMIS_NOTES_FR[j.province] : WHMIS_NOTES[j.province].text}{" "}
              <Cite {...citeOf(WHMIS_NOTES[j.province].citation, fr)} />
            </p>
            <p className="mt-4 text-xs text-slate-500">
              {m.checkedAgainst}{" "}
              {(fr ? WHMIS_SOURCES_FR : WHMIS_SOURCES)[j.province].map((src, i) => (
                <span key={src.url}>
                  {i > 0 && m.and}
                  <Cite label={src.label} url={src.url} />
                </span>
              ))}
              {m.checkedOn(formatDay(reviewedOn(j), clinic.country))}
            </p>
          </>
        ) : (
          <>
            <ul className="mt-2 space-y-2">
              <li>
                {r.info.olderThan5Years > 0 && (
                  <strong className="text-slate-800">
                    {m.olderThan5(r.info.olderThan5Years)}
                  </strong>
                )}
                {NOTES.sdsAge.text}{" "}
                <Cite label={NOTES.sdsAge.citation.ref} url={NOTES.sdsAge.citation.url} />
              </li>
              <li>
                {r.info.archived > 0 && (
                  <strong className="text-slate-800">
                    {m.archivedCount(r.info.archived)}
                  </strong>
                )}
                {NOTES.archive.text} <Cite label={NOTES.archive.citation.ref} url={NOTES.archive.citation.url} />
              </li>
              <StatePlanNote state={clinic.state} m={m} />
            </ul>
            <p className="mt-4 text-xs text-slate-500">
              {m.checkedUs(formatDay(reviewedOn(j), clinic.country))}
            </p>
          </>
        )}
      </section>
    </>
  );
}

/** Who inspects a US practice: a State Plan agency or federal OSHA (osha.gov/stateplans). */
function StatePlanNote({ state, m }: { state: string; m: Messages["readiness"] }) {
  const plan = statePlanOf(state);
  const name = stateName(state);
  if (!plan) return <li>{m.federalOsha(name)}</li>;
  return (
    <li>
      {m.statePlan(name, plan.agency)} <Cite label={m.statePlanLink} url={plan.url} />
      {plan.hazcomRule && (
        <>
          {" "}
          {m.stateHazcomRule(plan.agency)} <Cite label={plan.hazcomRule.ref} url={plan.hazcomRule.url} />
        </>
      )}
      <span className="text-slate-500"> {m.statePlanChecked(formatDay(STATE_PLANS_REVIEWED_ON, "US"))}</span>
    </li>
  );
}

function citeOf(c: { ref: string; url: string }, fr: boolean) {
  const x = fr ? citationFr(c) : c;
  return { label: x.ref, url: x.url };
}

function Cite({ label, url }: { label: string; url: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="font-medium whitespace-nowrap text-sky-700 hover:underline">
      {label}
    </a>
  );
}

function CheckCard({
  check: c,
  canEdit,
  t,
}: {
  check: CheckResult;
  canEdit: boolean;
  t: Messages;
}) {
  const m = t.readiness;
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
              {m.status[c.status]}
              <span className="ml-2 font-normal text-slate-400">{rule.kind === "auto" ? m.verified : m.confirmedByYou}</span>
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
            {/* No question to answer while no product triggers the rule (eyewash without a corrosive). */}
            {rule.kind === "manual" && !(c.status === "not_applicable" && !c.answer) && (
              <AnswerButtons
                ruleId={rule.id}
                current={c.answer?.answer ?? null}
                disabled={!canEdit}
                options={[
                  { value: "yes", label: m.yes },
                  { value: "no", label: m.no },
                  ...(rule.allowNotApplicable ? [{ value: "na" as const, label: m.na }] : []),
                ]}
              />
            )}
            {c.canConfirmNoNewHazard && canEdit && (
              <AnswerButtons
                ruleId={rule.id}
                current={null}
                options={[{ value: "yes", label: rule.newProduct === "informed" ? m.workersInformed : m.noNewHazard }]}
              />
            )}
            {c.canConfirmSupplierUnchanged && canEdit && (
              <AnswerButtons
                ruleId={rule.id}
                current={null}
                options={[{ value: "yes", label: rule.staleConfirm === "unobtainable" ? m.updateUnobtainable : m.supplierConfirmed }]}
              />
            )}
            {link && c.status !== "met" && c.status !== "not_applicable" && (
              <Link href={link.href} className="text-sm font-medium text-primary hover:underline print:hidden">
                {m.fix[link.label]} →
              </Link>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
