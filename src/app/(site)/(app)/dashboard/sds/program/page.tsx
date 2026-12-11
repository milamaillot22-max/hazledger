import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";

import { routes, siteConfig } from "@/config/site";
import { requirePlan } from "@/features/billing/server";
import { requireUsClinic } from "@/lib/auth/dal";
import { listSdsDocuments } from "@/features/sds/queries";
import { buildInspectionReport } from "@/features/sds/report";
import { getTeamAccess } from "@/features/team-access/queries";
import { PrintButton } from "@/features/team-access/components/print-button";
import { statePlanOf } from "@/features/readiness/state-plans";

export const metadata: Metadata = { title: "Written hazard communication program" };


/** A blank the practice fills in by hand (prints as a line). */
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

/**
 * Pre-filled written program, 29 CFR 1910.1200(e)(1): how labels, SDSs and
 * training are handled, the chemical list, and non-routine tasks. The practice
 * reviews, completes the blanks and signs it.
 */
export default function ProgramPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 print:max-w-none print:p-0">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4 print:hidden">
        <div>
          <Link href={routes.sdsLibrary} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-primary">
            <ArrowLeft className="size-4" />
            SDS library
          </Link>
          <p className="mt-3 max-w-2xl text-[15px] text-slate-600">
            A draft of your written program, pre-filled with your practice and your current chemical list. Read it, fill in
            the blanks, sign it, and keep it where employees can see it. Reprint whenever your chemical list changes.
          </p>
        </div>
        <PrintButton track={false} label="Print / save as PDF" />
      </div>
      <Suspense fallback={<div className="h-[60vh] animate-pulse rounded-2xl bg-slate-100" />}>
        <Program />
      </Suspense>
    </div>
  );
}

async function Program() {
  const { clinic } = await requirePlan();
  requireUsClinic(clinic);
  const [docs, access] = await Promise.all([listSdsDocuments(clinic.id), getTeamAccess(clinic.id)]);
  const { rows } = buildInspectionReport(docs);
  const today = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const statePlan = statePlanOf(clinic.state);

  return (
    <article className="rounded-3xl border border-slate-200/80 bg-white p-6 text-[15px] leading-relaxed text-slate-700 shadow-sm sm:p-10 print:rounded-none print:border-0 print:p-0 print:text-[12px] print:shadow-none">
      <header className="border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">29 CFR 1910.1200(e)(1)</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">Written Hazard Communication Program</h1>
        <p className="mt-1 text-sm text-slate-600">
          {clinic.name} · {clinic.state} · Draft generated {today}
        </p>
      </header>

      <H n={1}>Purpose and scope</H>
      <p className="mt-2">
        This program describes how {clinic.name} informs employees about the hazardous chemicals they may be exposed to, as
        required by OSHA&apos;s Hazard Communication Standard (29 CFR 1910.1200). It applies to every work area of this
        location and to every employee who may be exposed to hazardous chemicals under normal conditions of use or in a
        foreseeable emergency.
      </p>
      {statePlan ? (
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 print:bg-transparent print:px-0">
          {clinic.state} operates an OSHA-approved State Plan, enforced by {statePlan.agency}.{" "}
          {statePlan.hazcomRule
            ? `Its inspectors cite ${statePlan.hazcomRule.ref}; the state's additional requirements are written into sections 3 and 5.`
            : "Check its hazard communication rule for any additional requirements and reference it here."}
        </p>
      ) : null}
      <p className="mt-3">
        Program coordinator: <Blank /> &nbsp; Phone: <Blank w="w-40" />
      </p>

      <H n={2}>List of hazardous chemicals</H>
      <p className="mt-2">
        The hazardous chemicals known to be present at this location are listed below by the product identifier used on
        their Safety Data Sheets. The list is maintained in {siteConfig.name}; a product is added when it is first received,
        and removed only when it is no longer present.
      </p>
      {rows.length ? (
        <table className="mt-4 w-full text-left text-[13px] print:text-[10.5px]">
          <thead>
            <tr className="border-b border-slate-300 text-xs text-slate-500">
              <th scope="col" className="py-1.5 pr-3 font-medium">#</th>
              <th scope="col" className="py-1.5 pr-3 font-medium">Product identifier</th>
              <th scope="col" className="py-1.5 pr-3 font-medium">Manufacturer</th>
              <th scope="col" className="py-1.5 font-medium">Signal word</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id} className="border-b border-slate-100 break-inside-avoid">
                <td className="py-1.5 pr-3 text-slate-400">{i + 1}</td>
                <td className="py-1.5 pr-3 font-medium text-slate-900">{r.product_name ?? "Untitled"}</td>
                <td className="py-1.5 pr-3">{r.manufacturer ?? "—"}</td>
                <td className="py-1.5">{r.signal_word ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="mt-3 rounded-lg border border-dashed border-slate-300 px-4 py-6 text-center text-sm print:hidden">
          No SDSs on file yet. <Link href={routes.sdsScan} className="font-semibold text-primary hover:underline">Scan your products</Link> and this list fills itself.
        </p>
      )}

      <H n={3}>Safety Data Sheets</H>
      <ul className="mt-2 list-disc space-y-1.5 pl-5">
        <li>A current SDS is kept for every hazardous chemical on the list above.</li>
        <li>
          SDSs are kept electronically in {siteConfig.name}. Every employee can open them on every shift, in their work area,
          by scanning the team QR code posted in each work area with any phone camera. No account or password is needed.
          The code links to: <span className="break-all">{access.url}</span>
        </li>
        <li>
          Backup: if phones or the network are unavailable, a printed SDS index is kept at <Blank w="w-48" />, and the
          manufacturer phone numbers on it are used to obtain hazard information immediately.
        </li>
        <li>
          The program coordinator requests the current SDS from the supplier when a product arrives without one, or when an
          SDS on file is more than five years old.
        </li>
        {clinic.state === "CA" && (
          <li>
            When an SDS, or an item of it, is missing, the coordinator asks the manufacturer or importer for the complete
            SDS in writing within 7 working days, and sends Cal/OSHA a copy of the request if no response arrives within 25
            working days (8 CCR 5194(g)(12)).
          </li>
        )}
      </ul>

      <H n={4}>Labels and other forms of warning</H>
      <ul className="mt-2 list-disc space-y-1.5 pl-5">
        <li>Original containers keep the manufacturer&apos;s label. Labels are not removed or defaced.</li>
        <li>
          Every secondary container (spray bottles, soaking trays, ultrasonic cleaners, specimen jars) is labeled with the
          product identifier and its hazards, using workplace labels printed from {siteConfig.name}.
        </li>
        <li>
          Portable containers filled for the immediate use of the employee who fills them are exempt (1910.1200(f)(8)); if
          left unattended or passed on, they are labeled.
        </li>
        <li>Labels are checked by <Blank w="w-48" /> every <Blank w="w-24" />.</li>
      </ul>

      <H n={5}>Employee information and training</H>
      <p className="mt-2">
        Employees are trained at initial assignment and whenever a new chemical hazard is introduced into their work area.
        Training covers, at a minimum (1910.1200(h)(3)):
      </p>
      <ul className="mt-2 list-disc space-y-1.5 pl-5">
        <li>The requirements of the standard and where hazardous chemicals are present in their work area.</li>
        <li>How to detect the presence or release of a hazardous chemical.</li>
        <li>The physical and health hazards of the chemicals in the work area.</li>
        <li>Protective measures: work practices, emergency procedures and personal protective equipment.</li>
        <li>How to read labels and Safety Data Sheets, and how to open SDSs using the team QR code.</li>
        <li>The location and availability of this written program.</li>
      </ul>
      {clinic.state === "CA" && (
        <p className="mt-3">
          When a revised SDS shows significantly increased risks or new protective measures, the employees concerned are
          informed within 30 days of its receipt (8 CCR 5194(h)(3)).
        </p>
      )}
      {clinic.state === "MN" && (
        <p className="mt-3">
          Training updates are repeated at intervals of not more than one year (Minn. R. 5206.0700, subp. 1(G)).
        </p>
      )}
      <p className="mt-3">
        Training is delivered by <Blank /> and recorded (name, date, topics, trainer) in the HazLedger training log.
      </p>

      <H n={6}>Non-routine tasks</H>
      <p className="mt-2">
        Before a non-routine task involving hazardous chemicals, such as cleaning up a large spill or changing a high-level
        disinfectant or sterilant, the employee is briefed by <Blank w="w-48" /> on the specific hazards, protective
        measures and the SDS for each product involved.
      </p>

      <H n={7}>Contractors and other employers</H>
      <p className="mt-2">
        Contractors and other employers working at this location (for example, cleaning services) are told which hazardous
        chemicals they may be exposed to, how to open the SDSs, the labeling system used, and the precautions to take. They
        are asked to provide SDSs for any hazardous chemicals they bring on site.
      </p>

      <H n={8}>Review and approval</H>
      <p className="mt-2">This program is reviewed at least once a year and whenever products, processes or staff change.</p>
      <div className="mt-6 grid gap-6 sm:grid-cols-3 print:grid-cols-3">
        <p className="border-b border-slate-400 pb-1 text-sm">Name:</p>
        <p className="border-b border-slate-400 pb-1 text-sm">Signature:</p>
        <p className="border-b border-slate-400 pb-1 text-sm">Date:</p>
      </div>

      <p className="mt-10 text-xs text-slate-500 print:mt-6">
        Draft prepared with {siteConfig.name} from your SDS library. It is a starting point, not legal advice: review it
        against 29 CFR 1910.1200 and your State Plan, and adapt it to your practice before signing.
      </p>
    </article>
  );
}
