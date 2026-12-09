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
 * Secondary-container labels.
 * US: 29 CFR 1910.1200(f)(6)(ii): product identifier plus words and symbols
 * giving the hazards, with the full SDS one scan away.
 * Canada (WHMIS workplace label): the product identifier as on the SDS,
 * information for safe handling, and a statement that the SDS is available
 * (Ont. Reg. 860 s. 1(1); BC OHS Reg. s. 5.1; Québec: product name as on the
 * SDS, the precautionary statements and the SDS notice, CQLR c S-2.1, r 8.1,
 * s. 7, in French, s. 62.4 of the Act).
 * Two labels per row on Letter; each label avoids page breaks.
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
          <Suspense fallback={<p className="mt-1 h-12 max-w-2xl" aria-hidden="true" />}>
            <Intro />
          </Suspense>
        </div>
        <PrintButton track={false} label="Print labels" />
      </div>
      <Suspense fallback={<div className="h-[60vh] animate-pulse rounded-2xl bg-slate-100" />}>
        <Labels />
      </Suspense>
    </div>
  );
}

const CA_CITATION: Record<string, string> = {
  ON: "O. Reg. 860, s. 1(1)",
  BC: "BC OHS Regulation, s. 5.1",
  QC: "CQLR c S-2.1, r 8.1, s. 7",
};

async function Intro() {
  const { clinic } = await requirePlan();
  if (clinic.country === "CA") {
    if (clinic.state === "QC")
      return (
        <p className="mt-1 max-w-2xl text-[15px] text-slate-600" lang="fr">
          Pour les vaporisateurs, bacs de trempage, nettoyeurs à ultrasons et tout contenant rempli à partir de l&apos;original.
          Chaque étiquette porte le nom du produit tel qu&apos;il figure sur la fiche, les conseils de prudence et la mention
          que la fiche est disponible ({CA_CITATION.QC}). Les conseils de prudence sont repris de la fiche telle qu&apos;elle a
          été balayée : balayez la version française de chaque fiche pour obtenir des étiquettes en français.
        </p>
      );
    return (
      <p className="mt-1 max-w-2xl text-[15px] text-slate-600">
        For spray bottles, soaking trays, ultrasonic cleaners and any container you fill from the original. Each WHMIS
        workplace label carries the product identifier as on the SDS, safe handling information and a statement that the
        SDS is available ({CA_CITATION[clinic.state] ?? "WHMIS"}). Print on adhesive paper, or laminate and tape.
      </p>
    );
  }
  return (
    <p className="mt-1 max-w-2xl text-[15px] text-slate-600">
      For spray bottles, soaking trays, ultrasonic cleaners and any container you fill from the original. Each label
      carries the product identifier and its hazards, as 1910.1200(f)(6)(ii) allows. Print on adhesive paper, or
      laminate and tape.
    </p>
  );
}

type LabelItem = Awaited<ReturnType<typeof listLabelData>>[number];

/** WHMIS workplace label: identifier, safe handling (precautions, PPE), SDS availability. */
function WhmisLabel({ it, fr }: { it: LabelItem; fr: boolean }) {
  const t = fr
    ? { danger: "Danger", warning: "Attention", handling: "Conseils de prudence", wear: "Porter", sds: "Fiche de données de sécurité disponible : balayez l'affiche QR de l'équipe.", noP: "Consultez la fiche de données de sécurité pour les conseils de prudence.", unnamed: "Produit sans nom" }
    : { danger: "Danger", warning: "Warning", handling: "Safe handling", wear: "Wear", sds: "Safety data sheet available: scan the team QR poster.", noP: "See the safety data sheet for safe handling.", unnamed: "Unnamed product" };
  return (
    <li className="break-inside-avoid rounded-xl border-2 border-slate-900 bg-white p-4 text-slate-900 print:rounded-none" lang={fr ? "fr" : "en"}>
      <p className="text-lg leading-tight font-bold">{it.product_name ?? t.unnamed}</p>
      {(it.signal_word || it.pictograms.length > 0) && (
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          {(it.pictograms as GhsCode[]).map((g) => (
            <GhsDiamond key={g} code={g} className="size-7" />
          ))}
          {it.signal_word ? (
            <span className={it.signal_word === "Danger" ? "text-base font-extrabold tracking-wide text-[#c8102e] uppercase" : "text-base font-extrabold tracking-wide uppercase"}>
              {it.signal_word === "Danger" ? t.danger : t.warning}
            </span>
          ) : null}
        </div>
      )}
      <p className="mt-2 text-[11px] font-bold tracking-wide uppercase">{t.handling}</p>
      {it.precautionary_statements.length ? (
        <ul className="mt-0.5 space-y-0.5 text-[11px] leading-snug">
          {it.precautionary_statements.map((h, i) => (
            <li key={`${h.code}-${i}`}>
              {h.code ? <span className="font-semibold">{h.code} </span> : null}
              {h.text}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-0.5 text-[11px]">{t.noP}</p>
      )}
      {it.ppe.length > 0 && (
        <p className="mt-1.5 text-[11px]">
          <span className="font-semibold">{t.wear}: </span>
          {it.ppe.join(", ")}
        </p>
      )}
      <p className="mt-2 border-t border-slate-300 pt-2 text-[11px] font-semibold">{t.sds}</p>
      <p className="mt-0.5 text-[10px] leading-snug text-slate-600">
        {it.manufacturer ?? ""}
        {it.manufacturer_phone ? ` · ${it.manufacturer_phone}` : ""}
      </p>
    </li>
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

  if (clinic.country === "CA") {
    return (
      <ul className="grid gap-4 sm:grid-cols-2 print:grid-cols-2 print:gap-3">
        {items.map((it) => (
          <WhmisLabel key={it.id} it={it} fr={clinic.state === "QC"} />
        ))}
      </ul>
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
