import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Archive, ArrowLeft, ChevronRight } from "lucide-react";

import { routes } from "@/config/site";
import { requirePlan } from "@/features/billing/server";
import { listArchivedSds, type ArchivedSds } from "@/features/sds/queries";
import { ARCHIVE_REASONS, RETENTION_YEARS, type ArchiveReason } from "@/features/sds/schema";
import { PrintButton } from "@/features/team-access/components/print-button";

export const metadata: Metadata = { title: "SDS archive" };

export default function SdsArchivePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 print:max-w-none print:p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={routes.sdsLibrary}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-primary"
        >
          <ArrowLeft className="size-4" />
          SDS library
        </Link>
        <PrintButton track={false} label="Print / save as PDF" />
      </div>
      <h1 className="mt-4 text-2xl font-semibold text-slate-900 sm:text-3xl">SDS archive</h1>
      <p className="mt-1 max-w-2xl text-[15px] text-slate-600">
        Products your practice no longer uses. Each record keeps the chemical&apos;s identity and when it was used here,
        for {RETENTION_YEARS} years, as 29 CFR 1910.1020(d)(1)(ii)(B) allows in place of keeping every old SDS. Archived
        records are never shown on your team QR poster and cannot be deleted.
      </p>
      <Suspense fallback={<div aria-hidden="true" className="mt-6 h-72 animate-pulse rounded-2xl bg-slate-100" />}>
        <ArchiveList />
      </Suspense>
    </div>
  );
}

function usDate(iso: string | null) {
  if (!iso) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${m}/${d}/${y}`;
}

function keepUntil(archivedAt: string | null) {
  if (!archivedAt) return "—";
  const d = new Date(archivedAt);
  d.setFullYear(d.getFullYear() + RETENTION_YEARS);
  return usDate(d.toISOString());
}

async function ArchiveList() {
  const { clinic } = await requirePlan();
  const rows = await listArchivedSds(clinic.id);

  if (rows.length === 0) {
    return (
      <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
          <Archive className="size-5" />
        </span>
        <h2 className="mt-4 text-lg font-semibold text-slate-900">Nothing archived yet</h2>
        <p className="mt-1.5 max-w-md text-sm text-slate-600">
          When a product leaves your shelves, open its SDS and choose Archive. It moves here instead of being deleted.
        </p>
      </div>
    );
  }

  return (
    <>
      <p className="mt-6 text-sm text-slate-500 print:mt-4">
        {clinic.name} · {rows.length} archived {rows.length === 1 ? "product" : "products"} · printed{" "}
        {usDate(new Date().toISOString())}
      </p>

      <ul className="mt-3 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white sm:hidden print:hidden">
        {rows.map((r) => (
          <li key={r.id}>
            <Link
              href={`${routes.sdsLibrary}/${r.id}`}
              className="flex items-center gap-3 px-4 py-3.5 active:bg-slate-50"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-slate-900">{r.product_name ?? "Unnamed product"}</p>
                <p className="truncate text-xs text-slate-500">
                  Last used {usDate(r.last_used_on)} · kept until {keepUntil(r.archived_at)}
                </p>
              </div>
              <ChevronRight className="size-4 shrink-0 text-slate-400" />
            </Link>
          </li>
        ))}
      </ul>

      <div className="relative mt-3 hidden overflow-x-auto rounded-2xl border border-slate-200/80 bg-white sm:block print:block print:rounded-none print:border-0">
        <table className="w-full min-w-[760px] text-left text-sm print:min-w-0 print:text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-xs text-slate-500">
              <th className="px-5 py-3 font-medium">Product</th>
              <th className="px-3 py-3 font-medium">CAS</th>
              <th className="px-3 py-3 font-medium">Added – last used</th>
              <th className="px-3 py-3 font-medium">Reason</th>
              <th className="px-3 py-3 font-medium">Kept until</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <ArchiveRow key={r.id} row={r} />
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function ArchiveRow({ row }: { row: ArchivedSds }) {
  return (
    <tr className="border-b border-slate-100 align-top last:border-0">
      <td className="px-5 py-3">
        <Link href={`${routes.sdsLibrary}/${row.id}`} className="font-medium text-slate-900 hover:text-primary">
          {row.product_name ?? "Unnamed product"}
        </Link>
        <p className="text-xs text-slate-500">{row.manufacturer ?? "—"}</p>
        {row.archive_note ? <p className="mt-1 text-xs text-slate-500">{row.archive_note}</p> : null}
      </td>
      <td className="px-3 py-3 text-xs text-slate-600 tabular">{row.cas_numbers.join(", ") || "—"}</td>
      <td className="px-3 py-3 text-xs whitespace-nowrap text-slate-600 tabular">
        {usDate(row.reviewed_at)} – {usDate(row.last_used_on)}
      </td>
      <td className="px-3 py-3 text-xs text-slate-600">
        {row.archive_reason ? ARCHIVE_REASONS[row.archive_reason as ArchiveReason] : "—"}
      </td>
      <td className="px-3 py-3 text-xs whitespace-nowrap text-slate-600 tabular">{keepUntil(row.archived_at)}</td>
    </tr>
  );
}
