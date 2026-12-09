import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, CheckCircle2 } from "lucide-react";

import { routes } from "@/config/site";
import { requirePlan } from "@/features/billing/server";
import { jurisdictionOf, trainingSource } from "@/features/readiness/jurisdiction";
import { ApproveModule, AssignModule, StartWhmisCourseButton, WithdrawLink } from "@/features/training/components/module-controls";
import { WhmisCourseFlow } from "@/features/training/components/whmis-course-flow";
import { assignmentOpen } from "@/features/training/module";
import { getWhmisCourse } from "@/features/training/module-queries";
import { WHMIS_COURSE_REVIEWED_ON, WHMIS_COURSE_VERSION, whmisCourse } from "@/features/training/whmis-course";
import { formatDay } from "@/lib/i18n/format";
import { getMessages } from "@/lib/i18n/locale";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.modules.course.metaTitle };
}

export default async function WhmisCoursePage() {
  const { t } = await getMessages();
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <Link href={routes.training} className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-primary">
        <ArrowLeft className="size-4" /> {t.modules.back}
      </Link>
      <Suspense fallback={<div aria-hidden="true" className="mt-6 h-96 animate-pulse rounded-2xl bg-slate-100" />}>
        <Course />
      </Suspense>
    </div>
  );
}

async function Course() {
  const [{ clinic }, { locale, t }] = await Promise.all([requirePlan(), getMessages()]);
  const m = t.modules;
  const c = m.course;
  const day = (iso: string) => formatDay(iso, clinic.country);
  const j = jurisdictionOf(clinic.country, clinic.state);
  if (j.kind !== "whmis") redirect(routes.training);
  const canEdit = clinic.role === "owner" || clinic.role === "admin";
  const { mod, staff, initialTrained, assignments } = await getWhmisCourse(clinic.id);
  const source = trainingSource(j);
  const today = new Date().toISOString().slice(0, 10);
  const active = staff.filter((s) => !s.left_on || s.left_on > today);
  const name = new Map(staff.map((s) => [s.id, s.full_name]));
  const approved = mod?.status === "approved";

  return (
    <>
      <h1 className="mt-3 text-2xl font-semibold text-slate-900 sm:text-3xl">{c.title}</h1>
      <p className="mt-1 max-w-3xl text-[15px] text-slate-600">
        {c.intro(whmisCourse("en", j.province).quiz.length)}{" "}
        <a href={source.url} target="_blank" rel="noopener noreferrer" className="font-medium whitespace-nowrap text-sky-700 hover:underline">
          {source.cite}
        </a>
      </p>
      <p className="mt-1 text-xs text-slate-500">
        {c.version(WHMIS_COURSE_VERSION, WHMIS_COURSE_REVIEWED_ON)}
      </p>

      {!mod ? (
        <div className="mt-6">
          <StartWhmisCourseButton disabled={!canEdit} locale={locale} />
        </div>
      ) : (
        <>
          <section className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5">
            <h2 className="text-lg font-semibold text-slate-900">{c.preview}</h2>
            <WhmisCourseFlow
              clinicName={clinic.name}
              practiceNotes={mod.practice_notes}
              province={j.province}
              initialLanguage={j.province === "QC" || locale === "fr" ? "fr" : "en"}
            />
          </section>

          <section className="mt-8 rounded-2xl border border-slate-200/80 bg-white p-5">
            <h2 className="text-lg font-semibold text-slate-900">{approved ? m.approved : m.approve}</h2>
            <p className="mt-1 text-sm text-slate-600">
              {c.approveBody(source.cite)}
              {j.province === "QC" && m.writeInFrench}
            </p>
            <div className="mt-4">
              <ApproveModule
                id={mod.id}
                notes={mod.practice_notes ?? ""}
                approved={approved}
                disabled={!canEdit}
                placeholder={c.placeholder}
                locale={locale}
              />
            </div>
          </section>

          {approved && (
            <section className="mt-8 rounded-2xl border border-slate-200/80 bg-white p-5">
              <h2 className="text-lg font-semibold text-slate-900">{c.assign}</h2>
              <p className="mt-1 text-sm text-slate-600">
                {c.assignBody}
              </p>
              <div className="mt-4">
                <AssignModule
                  moduleId={mod.id}
                  staff={active.map((s) => ({ id: s.id, name: s.full_name, suggested: !initialTrained.has(s.id) }))}
                  disabled={!canEdit}
                  locale={locale}
                />
              </div>
            </section>
          )}

          {assignments.length > 0 && (
            <section className="mt-8">
              <h2 className="text-lg font-semibold text-slate-900">{m.linksSent}</h2>
              <ul className="mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white text-sm">
                {assignments.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                    <span className="font-medium text-slate-800">{name.get(a.staff_member_id) ?? c.formerWorker}</span>
                    {a.completed_at ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="size-4" />{" "}
                        {m.completed(day(a.completed_at), m.languageNames[a.language ?? ""] ?? a.language ?? "", a.quiz_correct ?? 0, a.quiz_total ?? 0)}
                      </span>
                    ) : assignmentOpen(a) ? (
                      <span className="flex items-center gap-3 text-slate-500">
                        {m.openUntil(day(a.expires_at))} {canEdit && <WithdrawLink id={a.id} locale={locale} />}
                      </span>
                    ) : (
                      <span className="text-slate-400">{m.expired(day(a.expires_at))}</span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </>
  );
}
