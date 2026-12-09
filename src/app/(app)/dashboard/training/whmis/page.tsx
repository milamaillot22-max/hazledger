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
import { assignmentOpen, LANGUAGE_NAMES, type Language } from "@/features/training/module";
import { getWhmisCourse } from "@/features/training/module-queries";
import { WHMIS_COURSE_REVIEWED_ON, WHMIS_COURSE_VERSION, whmisCourse } from "@/features/training/whmis-course";

export const metadata: Metadata = { title: "WHMIS course" };

export default function WhmisCoursePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <Link href={routes.training} className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-primary">
        <ArrowLeft className="size-4" /> Training
      </Link>
      <Suspense fallback={<div aria-hidden="true" className="mt-6 h-96 animate-pulse rounded-2xl bg-slate-100" />}>
        <Course />
      </Suspense>
    </div>
  );
}

async function Course() {
  const { clinic } = await requirePlan();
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
      <h1 className="mt-3 text-2xl font-semibold text-slate-900 sm:text-3xl">WHMIS course</h1>
      <p className="mt-1 max-w-3xl text-[15px] text-slate-600">
        The general WHMIS education every worker needs, in English and French: pictograms, signal words, supplier and workplace
        labels, and the 16 sections of a safety data sheet. Each worker completes it on a phone with {whmisCourse("en", j.province).quiz.length} questions and a
        signature, and it is recorded in your training log as their initial WHMIS training. Your own procedures (safe use,
        storage, disposal, emergencies) go below, and each product&apos;s micro-training covers its specific hazards.{" "}
        <a href={source.url} target="_blank" rel="noopener noreferrer" className="font-medium whitespace-nowrap text-sky-700 hover:underline">
          {source.cite}
        </a>
      </p>
      <p className="mt-1 text-xs text-slate-500">
        Course version {WHMIS_COURSE_VERSION}, checked against the federal Hazardous Products Regulations and CCOHS on {WHMIS_COURSE_REVIEWED_ON}.
      </p>

      {!mod ? (
        <div className="mt-6">
          <StartWhmisCourseButton disabled={!canEdit} />
        </div>
      ) : (
        <>
          <section className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5">
            <h2 className="text-lg font-semibold text-slate-900">What your workers will read</h2>
            <WhmisCourseFlow
              clinicName={clinic.name}
              practiceNotes={mod.practice_notes}
              province={j.province}
              initialLanguage={j.province === "QC" ? "fr" : "en"}
            />
          </section>

          <section className="mt-8 rounded-2xl border border-slate-200/80 bg-white p-5">
            <h2 className="text-lg font-semibold text-slate-900">{approved ? "Approved" : "Approve"}</h2>
            <p className="mt-1 text-sm text-slate-600">
              Add your clinic&apos;s procedures: they are the workplace-specific part of the training ({source.cite}).
              {j.province === "QC" &&
                " Write them in French: training documents produced for your staff are in French (Charter of the French language, CQLR c C-11, s. 41)."}
            </p>
            <div className="mt-4">
              <ApproveModule
                id={mod.id}
                notes={mod.practice_notes ?? ""}
                approved={approved}
                disabled={!canEdit}
                placeholder="Where products are stored, how to dispose of them, who to tell after a spill or an exposure, where the eyewash and the first-aid kit are."
              />
            </div>
          </section>

          {approved && (
            <section className="mt-8 rounded-2xl border border-slate-200/80 bg-white p-5">
              <h2 className="text-lg font-semibold text-slate-900">Assign to workers</h2>
              <p className="mt-1 text-sm text-slate-600">
                Each person gets a private link. Workers without an initial WHMIS training on record are selected.
              </p>
              <div className="mt-4">
                <AssignModule
                  moduleId={mod.id}
                  staff={active.map((s) => ({ id: s.id, name: s.full_name, suggested: !initialTrained.has(s.id) }))}
                  disabled={!canEdit}
                />
              </div>
            </section>
          )}

          {assignments.length > 0 && (
            <section className="mt-8">
              <h2 className="text-lg font-semibold text-slate-900">Links sent</h2>
              <ul className="mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white text-sm">
                {assignments.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                    <span className="font-medium text-slate-800">{name.get(a.staff_member_id) ?? "Former worker"}</span>
                    {a.completed_at ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="size-4" /> Completed {a.completed_at.slice(0, 10)} (
                        {LANGUAGE_NAMES[a.language as Language] ?? a.language}, quiz {a.quiz_correct}/{a.quiz_total})
                      </span>
                    ) : assignmentOpen(a) ? (
                      <span className="flex items-center gap-3 text-slate-500">
                        Open until {a.expires_at.slice(0, 10)} {canEdit && <WithdrawLink id={a.id} />}
                      </span>
                    ) : (
                      <span className="text-slate-400">Expired {a.expires_at.slice(0, 10)}</span>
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
