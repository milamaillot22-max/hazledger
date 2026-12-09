import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AlertCircle, CheckCircle2, FileText, Info } from "lucide-react";

import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { requirePlan } from "@/features/billing/server";
import { requireUsClinic } from "@/lib/auth/dal";
import { BBP_REVIEWED_ON, HBV_STATUSES, isVeterinary, TRAINING_KINDS, usDate, VET_NOTE, type BbpPoint } from "@/features/bloodborne/check";
import {
  DeviceReviewForm,
  ExposureToggle,
  HbvForm,
  ProgramForm,
  ReviewedButton,
  SharpsForm,
  TrainingForm,
} from "@/features/bloodborne/components/forms";
import { getBbpOverview } from "@/features/bloodborne/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Bloodborne pathogens" };

export default function BloodbornePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">Bloodborne pathogens</h1>
          <p className="mt-1 max-w-2xl text-[15px] text-slate-600">
            Your Exposure Control Plan, hepatitis B vaccination, annual training, safer devices and the sharps injury log, checked
            point by point against 29 CFR 1910.1030.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href={routes.bloodbornePlan}>
            <FileText /> Print the Exposure Control Plan
          </Link>
        </Button>
      </div>
      <Suspense fallback={<div aria-hidden="true" className="mt-6 h-96 animate-pulse rounded-2xl bg-slate-100" />}>
        <Bloodborne />
      </Suspense>
    </div>
  );
}

const STATUS = {
  met: { label: "In order", icon: CheckCircle2, className: "text-emerald-600" },
  action: { label: "To do", icon: AlertCircle, className: "text-amber-600" },
  info: { label: "Good to know", icon: Info, className: "text-slate-400" },
} as const;

function Section({ id, title, children, note }: { id: string; title: string; note?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-6 scroll-mt-24 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {note && <div className="mt-1 text-sm text-slate-600">{note}</div>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Point({ p }: { p: BbpPoint }) {
  const s = STATUS[p.status];
  return (
    <li className="flex gap-3 py-3">
      <s.icon className={cn("mt-0.5 size-5 shrink-0", s.className)} aria-label={s.label} />
      <div className="min-w-0">
        <p className="font-medium text-slate-900">{p.title}</p>
        <p className="text-sm text-slate-700">{p.detail}</p>
        <p className="mt-1 text-xs text-slate-500">
          {p.requirement}{" "}
          {p.citations.map((c, i) => (
            <span key={c.ref}>
              {i > 0 && " · "}
              <a href={c.url} target="_blank" rel="noreferrer" className="underline decoration-slate-300 underline-offset-2">
                {c.ref}
              </a>
            </span>
          ))}
        </p>
      </div>
    </li>
  );
}

async function Bloodborne() {
  const { clinic } = await requirePlan();
  requireUsClinic(clinic);
  const o = await getBbpOverview(clinic.id, clinic.practiceType);
  const canEdit = clinic.role === "owner" || clinic.role === "admin";
  const vet = isVeterinary(clinic.practiceType);
  const active = o.staff.filter((s) => !s.left_on || s.left_on > o.today);
  const { check } = o;

  return (
    <>
      <div className="mt-6 grid gap-4 md:grid-cols-[14rem_1fr]">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Bloodborne check</p>
          {check.applies ? (
            <>
              <p className="mt-1 text-4xl font-semibold text-slate-900 tabular">{check.score.percent}%</p>
              <p className="text-sm text-slate-600">
                {check.score.met} of {check.score.applicable} points in order
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-slate-600">Not applicable to your practice as set up.</p>
          )}
        </div>
        <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white px-5 shadow-sm">
          {check.points.map((p) => (
            <Point key={p.id} p={p} />
          ))}
        </ul>
      </div>

      {vet && (
        <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
          {VET_NOTE.text}{" "}
          <a href={VET_NOTE.citation.url} target="_blank" rel="noreferrer" className="underline">
            {VET_NOTE.citation.ref}
          </a>
        </p>
      )}

      <Section
        id="plan"
        title="Exposure Control Plan"
        note={
          o.program?.reviewed_on ? `Last reviewed ${usDate(o.program.reviewed_on)}. Review it at least once a year (c)(1)(iv).` : "Fill in your plan, save it, then record your review."
        }
      >
        {canEdit ? (
          <div className="space-y-5">
            <ProgramForm program={o.program} isVet={vet} />
            <div className="border-t border-slate-100 pt-4">
              <ReviewedButton disabled={!o.program} />
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-600">Ask an owner or admin to update the plan. You can print it from the button above.</p>
        )}
      </Section>

      <Section
        id="employees"
        title="Employees"
        note="Exposure per employee (c)(2) and hepatitis B vaccination status (f)(2). Vaccination status is part of the confidential medical record: only owners and admins see it (h)(1)."
      >
        {active.length === 0 ? (
          <p className="text-sm text-slate-600">
            Add your employees on the <Link href={routes.training} className="font-medium text-primary underline">Training page</Link> first.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {active.map((s) => {
              const hbv = o.hbvRows.find((h) => h.staff_member_id === s.id) ?? null;
              const last = o.lastTraining.get(s.id);
              return (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-40">
                    <p className="font-medium text-slate-900">{s.full_name}</p>
                    <p className="text-xs text-slate-500">
                      {s.job_title ?? "—"} · {last ? `BBP training ${usDate(last)}` : "No BBP training on record"}
                    </p>
                  </div>
                  {canEdit ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <ExposureToggle staffId={s.id} value={s.bbp_exposure} />
                      {s.bbp_exposure && <HbvForm staffId={s.id} current={hbv} />}
                    </div>
                  ) : (
                    <span className="text-sm text-slate-600">{s.bbp_exposure === null ? "Not determined" : s.bbp_exposure ? "Exposed" : "Not exposed"}</span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {canEdit && o.hbvRows.length > 0 && (
          <p className="mt-3 text-xs text-slate-500">
            Statuses: {Object.values(HBV_STATUSES).join(" · ")}. Keep the signed declination statements (Appendix A) and the vaccination
            records in each employee&apos;s confidential medical file, for the duration of employment plus 30 years (h)(1)(iv).
          </p>
        )}
      </Section>

      <Section
        id="training"
        title="Training"
        note="At initial assignment and at least once a year, during working hours and at no cost (g)(2). Records are kept 3 years (h)(2)(ii)."
      >
        {canEdit && (
          <TrainingForm staff={active.map((s) => ({ id: s.id, full_name: s.full_name, exposed: s.bbp_exposure === true }))} today={o.today} />
        )}
        {o.sessions.length > 0 && (
          <ul className="mt-5 divide-y divide-slate-100 border-t border-slate-100">
            {o.sessions.map((s) => (
              <li key={s.id} className="py-3 text-sm">
                <p className="font-medium text-slate-900">
                  {usDate(s.trained_on)} · {TRAINING_KINDS[s.kind as keyof typeof TRAINING_KINDS] ?? s.kind}
                </p>
                <p className="text-slate-600">
                  Trainer: {s.trainer_name} ({s.trainer_qualifications})
                </p>
                <p className="text-slate-600">
                  Attended: {s.attendees.map((a) => (a.job_title ? `${a.full_name} (${a.job_title})` : a.full_name)).join(", ")}
                </p>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500">{s.content_summary}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section
        id="devices"
        title="Safer medical devices"
        note="Each year, record which safer devices you considered and the input of front-line employees (c)(1)(iv)(B), (c)(1)(v)."
      >
        {canEdit && <DeviceReviewForm today={o.today} />}
        {o.devices.length > 0 && (
          <ul className="mt-5 divide-y divide-slate-100 border-t border-slate-100">
            {o.devices.map((d) => (
              <li key={d.id} className="py-3 text-sm">
                <p className="font-medium text-slate-900">{usDate(d.reviewed_on)}</p>
                <p className="text-slate-600">Considered: {d.devices_considered}</p>
                {d.devices_selected && <p className="text-slate-600">Chosen: {d.devices_selected}</p>}
                <p className="text-slate-600">Employee input: {d.employee_input}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {canEdit && (
        <Section id="sharps" title="Sharps injury log" note={check.points.find((p) => p.id === "sharps_log")?.detail}>
          <SharpsForm today={o.today} />
          {o.sharps.length > 0 && (
            <ul className="mt-5 divide-y divide-slate-100 border-t border-slate-100">
              {o.sharps.map((x) => (
                <li key={x.id} className="py-3 text-sm">
                  <p className="font-medium text-slate-900">
                    {usDate(x.occurred_on)} · {x.device_type}
                    {x.device_brand ? ` (${x.device_brand})` : ""} · {x.work_area}
                  </p>
                  <p className="text-slate-600">{x.description}</p>
                </li>
              ))}
            </ul>
          )}
        </Section>
      )}

      <p className="mt-6 text-xs text-slate-500">
        Points checked against the text of 29 CFR 1910.1030 on {usDate(BBP_REVIEWED_ON)}. HazLedger checks what your records show; the
        plan&apos;s content is yours to keep accurate.
      </p>
    </>
  );
}
