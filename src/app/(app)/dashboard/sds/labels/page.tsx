import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";

import { GhsDiamond, GHS_LABELS } from "@/components/marketing/ghs-pictogram";
import { routes } from "@/config/site";
import { requirePlan } from "@/features/billing/server";
import type { GhsCode } from "@/features/sds/schema";
import { listLabelData } from "@/features/sds/queries";
import { PrintButton } from "@/features/team-access/components/print-button";

export const metadata: Metadata = { title: "Workplace labels" };

/**
 * Secondary-container labels, 29 CFR 1910.1200(f)(6)(ii): product identifier plus
 * words and symbols giving the hazards, with the full SDS one scan away.
 * Two labels per row on US Letter; each label avoids page breaks.
 */
export default function LabelsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 print:max-w-none print:p-0">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4 print:hidden">
        <div>
          <Link href={routes.sdsLibrary} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-primary">
            <ArrowLeft className="size-4" />
            SDS library
          </Link>
          <h1 className="mt-3 text-2xl font-semibold text-slate-900 sm:text-3xl">Workplace labels</h1>
          <p className="mt-1 max-w-2xl text-[15px] text-slate-600">
            For spray bottles, soaking trays, ultrasonic cleaners and any container you fill from the original. Each label
            carries the product identifier and its hazards, as 1910.1200(f)(6)(ii) allows. Print on adhesive paper, or
            laminate and tape.
          </p>
        </div>
        <PrintButton track={false} label="Print labels" />
      </div>
      <Suspense fallback={<div className="h-[60vh] animate-pulse rounded-2xl bg-slate-100" />}>
        <Labels />
      </Suspense>
    </div>
  );
}

async function Labels() {
  const { clinic } = await requirePlan();
  const items = await listLabelData(clinic.id);

  if (items.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center text-sm text-slate-600">
        Labels are generated from confirmed SDSs. <Link href={routes.sdsScan} className="font-semibold text-primary hover:underline">Scan your first SDS</Link>, confirm it, and its label appears here.
      </p>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 print:grid-cols-2 print:gap-3">
      {items.map((it) => {
        const hazards = it.hazard_statements.slice(0, 4);
        const more = it.hazard_statements.length - hazards.length;
        return (
          <li
            key={it.id}
            className="break-inside-avoid rounded-xl border-2 border-slate-900 bg-white p-4 text-slate-900 print:rounded-none"
          >
            <p className="text-lg leading-tight font-bold">{it.product_name ?? "Unnamed product"}</p>
            {it.signal_word ? (
              <p className={it.signal_word === "Danger" ? "mt-1 text-base font-extrabold tracking-wide text-[#c8102e] uppercase" : "mt-1 text-base font-extrabold tracking-wide uppercase"}>
                {it.signal_word}
              </p>
            ) : null}
            {it.pictograms.length ? (
              <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5">
                {(it.pictograms as GhsCode[]).map((g) => (
                  <li key={g} className="flex items-center gap-1.5 text-[11px] font-medium">
                    <GhsDiamond code={g} className="size-7" />
                    {GHS_LABELS[g]}
                  </li>
                ))}
              </ul>
            ) : null}
            {hazards.length ? (
              <ul className="mt-2 space-y-0.5 text-[12px] leading-snug">
                {hazards.map((h, i) => (
                  <li key={`${h.code}-${i}`}>
                    {h.code ? <span className="font-semibold">{h.code} </span> : null}
                    {h.text}
                  </li>
                ))}
                {more > 0 ? <li className="text-slate-600">+ {more} more on the SDS</li> : null}
              </ul>
            ) : (
              <p className="mt-2 text-[12px] text-slate-600">See the SDS for hazard information.</p>
            )}
            <p className="mt-3 border-t border-slate-300 pt-2 text-[10.5px] leading-snug text-slate-600">
              {it.manufacturer ?? "Manufacturer on SDS"}
              {it.manufacturer_phone ? ` · ${it.manufacturer_phone}` : ""} · Full SDS: scan the team QR poster · {clinic.name}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
