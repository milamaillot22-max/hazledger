import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";

import { routes, siteConfig } from "@/config/site";
import { requirePlan } from "@/features/billing/server";
import { requireUsClinic } from "@/lib/auth/dal";
import { HBV_STATUSES, TRAINING_ELEMENTS, usDate } from "@/features/bloodborne/check";
import { getBbpOverview } from "@/features/bloodborne/queries";
import { PrintButton } from "@/features/team-access/components/print-button";

export const metadata: Metadata = { title: "Exposure Control Plan" };

function Blank({ w = "w-56" }: { w?: string }) {
  return <span className={`inline-block border-b border-slate-400 align-bottom ${w}`}>&nbsp;</span>;
}

function H({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <h2 className="mt-8 text-lg font-semibold text-slate-900 print:mt-6 print:text-base">
      {n}. {children}
    </h2>
  );
}

function Filled({ value }: { value: string | null | undefined }) {
  return value?.trim() ? <p className="mt-2 whitespace-pre-line">{value.trim()}</p> : <p className="mt-2"><Blank w="w-full" /></p>;
}

/**
 * Exposure Control Plan, 29 CFR 1910.1030(c)(1): exposure determination,
 * schedule and methods of compliance, vaccination, post-exposure follow-up,
 * training and recordkeeping, pre-filled from the clinic's records.
 */
export default function PlanPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 print:max-w-none print:p-0">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4 print:hidden">
        <div>
          <Link href={routes.bloodborne} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-primary">
            <ArrowLeft className="size-4" />
            Bloodborne pathogens
          </Link>
          <p className="mt-3 max-w-2xl text-[15px] text-slate-600">
            Your Exposure Control Plan, pre-filled from what you entered. Read it, complete any blank, sign it and keep it where
            employees can get a copy. Reprint it after each annual review.
          </p>
        </div>
        <PrintButton track={false} label="Print / save as PDF" />
      </div>
      <Suspense fallback={<div className="h-[60vh] animate-pulse rounded-2xl bg-slate-100" />}>
        <Plan />
      </Suspense>
    </div>
  );
}

async function Plan() {
  const { clinic } = await requirePlan();
  requireUsClinic(clinic);
  const o = await getBbpOverview(clinic.id, clinic.practiceType);
  const p = o.program;
  const jobs = p?.exposure_jobs ?? [];
  const today = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const lastDevice = o.devices[0];

  return (
    <article className="rounded-3xl border border-slate-200/80 bg-white p-6 text-[15px] leading-relaxed text-slate-700 shadow-sm sm:p-10 print:rounded-none print:border-0 print:p-0 print:text-[12px] print:shadow-none">
      <header className="border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">29 CFR 1910.1030(c)(1)</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">Bloodborne Pathogens Exposure Control Plan</h1>
        <p className="mt-1 text-sm text-slate-600">
          {clinic.name} · {clinic.state} · Printed {today}
          {p?.reviewed_on ? ` · Last reviewed ${usDate(p.reviewed_on)}` : ""}
        </p>
      </header>

      <H n={1}>Purpose</H>
      <p className="mt-2">
        This plan describes how {clinic.name} eliminates or minimizes employee exposure to blood and other potentially infectious
        materials (OPIM), as required by the OSHA Bloodborne Pathogens Standard, 29 CFR 1910.1030. A copy is available to every
        employee{p?.plan_location ? `: ${p.plan_location.trim()}` : ""} (c)(1)(iii).
      </p>

      <H n={2}>Exposure determination (c)(2)</H>
      <p className="mt-2">Made without regard to the use of personal protective equipment.</p>
      <table className="mt-3 w-full border-collapse text-left text-sm print:text-[11px]">
        <thead>
          <tr className="border-b border-slate-300">
            <th className="py-1.5 pr-3 font-semibold">Job classification</th>
            <th className="py-1.5 pr-3 font-semibold">Exposure</th>
            <th className="py-1.5 font-semibold">Tasks and procedures with exposure</th>
          </tr>
        </thead>
        <tbody>
          {jobs.length === 0 && (
            <tr>
              <td colSpan={3} className="py-2">
                <Blank w="w-full" />
              </td>
            </tr>
          )}
          {jobs.map((j, i) => (
            <tr key={i} className="border-b border-slate-100 align-top">
              <td className="py-1.5 pr-3">{j.title}</td>
              <td className="py-1.5 pr-3">{j.exposure === "all" ? "All employees" : "Some employees"}</td>
              <td className="py-1.5">{j.exposure === "some" ? j.tasks.filter((t) => t.trim()).join("; ") || "—" : "All tasks of the job"}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <H n={3}>Methods of compliance (d)</H>
      <p className="mt-2">
        Universal precautions are observed: all blood and OPIM are treated as infectious (d)(1). Engineering and work practice
        controls eliminate or minimize exposure; where exposure remains, personal protective equipment is also used (d)(2)(i).
      </p>
      <h3 className="mt-4 font-semibold text-slate-900">Engineering controls</h3>
      <Filled value={p?.engineering_controls} />
      <h3 className="mt-4 font-semibold text-slate-900">Work practices</h3>
      <Filled value={p?.work_practices} />
      <h3 className="mt-4 font-semibold text-slate-900">Personal protective equipment, at no cost to employees (d)(3)</h3>
      <Filled value={p?.ppe} />
      <h3 className="mt-4 font-semibold text-slate-900">Housekeeping, regulated waste and laundry (d)(4)</h3>
      <Filled value={p?.housekeeping} />
      <h3 className="mt-4 font-semibold text-slate-900">Safer medical devices (c)(1)(iv)(B), (c)(1)(v)</h3>
      {lastDevice ? (
        <p className="mt-2">
          Last annual review {usDate(lastDevice.reviewed_on)}. Considered: {lastDevice.devices_considered}.
          {lastDevice.devices_selected ? ` Chosen: ${lastDevice.devices_selected}.` : ""} Input from front-line employees:{" "}
          {lastDevice.employee_input}.
        </p>
      ) : (
        <p className="mt-2">
          Reviewed each year with input from non-managerial employees who do patient care: <Blank w="w-80" />
        </p>
      )}

      <H n={4}>Hepatitis B vaccination (f)(2)</H>
      <p className="mt-2">
        The hepatitis B vaccine series is offered at no cost, after training and within 10 working days of initial assignment, to
        every employee with occupational exposure, unless the employee has already received the series, antibody testing shows
        immunity, or the vaccine is contraindicated. An employee who declines signs the statement in Appendix A of the standard and
        may later receive the vaccine at no cost. Provider: {p?.hbv_provider?.trim() || <Blank />}.
      </p>
      <p className="mt-2 text-sm">Statuses recorded: {Object.values(HBV_STATUSES).join("; ")}.</p>

      <H n={5}>Post-exposure evaluation and follow-up (f)(3)</H>
      <p className="mt-2">
        An employee who has an exposure incident washes the area right away, reports it to <Blank w="w-48" /> and is offered a
        confidential medical evaluation and follow-up at no cost, by or under the supervision of a licensed healthcare professional:{" "}
        {p?.post_exposure_provider?.trim() || <Blank />}. The route of exposure and the circumstances are documented; the source
        individual is identified where feasible; the healthcare professional receives a copy of the standard, the job description,
        the incident details and available medical records (f)(3), (f)(4). The employee receives the professional&apos;s written
        opinion within 15 days (f)(5). Each incident is reviewed to prevent recurrence (c)(1)(ii)(C).
      </p>

      <H n={6}>Communication of hazards (g)</H>
      <p className="mt-2">
        Biohazard labels or red bags or containers are used on regulated waste, sharps containers and refrigerators or freezers
        holding blood or OPIM (g)(1). Employees with occupational exposure are trained at initial assignment and at least annually,
        during working hours and at no cost, by a person knowledgeable in the subject (g)(2). Training covers:
      </p>
      <ol className="mt-2 list-[upper-alpha] space-y-0.5 pl-6 text-sm">
        {TRAINING_ELEMENTS.map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ol>

      <H n={7}>Recordkeeping (h)</H>
      <p className="mt-2">
        Confidential medical records, including hepatitis B vaccination status, are kept for the duration of employment plus 30
        years (h)(1). Training records (dates, content, trainers and their qualifications, attendees and job titles) are kept for 3
        years (h)(2), in {siteConfig.name}. Where the practice keeps OSHA injury and illness records, a confidential sharps injury
        log is kept (h)(5).
      </p>

      <H n={8}>Annual review (c)(1)(iv)</H>
      <p className="mt-2">
        This plan is reviewed and updated at least once a year and whenever new or modified tasks, procedures or positions affect
        occupational exposure.
      </p>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 print:grid-cols-2">
        <p>
          Reviewed by: <Blank w="w-48" />
        </p>
        <p>
          Signature and date: <Blank w="w-44" />
        </p>
      </div>
    </article>
  );
}
