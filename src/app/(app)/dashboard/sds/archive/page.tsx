import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Archive, ArrowLeft, ChevronRight } from "lucide-react";

import { routes } from "@/config/site";
import { requirePlan } from "@/features/billing/server";
import { listArchivedSds, type ArchivedSds } from "@/features/sds/queries";
import { RETENTION_YEARS } from "@/features/sds/schema";
import { PrintButton } from "@/features/team-access/components/print-button";
import { formatDay } from "@/lib/i18n/format";
import { getMessages } from "@/lib/i18n/locale";
import type { Messages } from "@/lib/i18n/messages";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.sdsArchive.metaTitle };
}

export default async function SdsArchivePage() {
  const { t } = await getMessages();
  const m = t.sdsArchive;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 print:max-w-none print:p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={routes.sdsLibrary}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-primary"
        >
          <ArrowLeft className="size-4" />
          {m.back}
        </Link>
        <PrintButton track={false} label={m.print} />
      </div>
      <h1 className="mt-4 text-2xl font-semibold text-slate-900 sm:text-3xl">{m.title}</h1>
      <Suspense fallback={<div aria-hidden="true" className="mt-6 h-72 animate-pulse rounded-2xl bg-slate-100" />}>
        <ArchiveList />
      </Suspense>
    </div>
  );
}

function keepUntil(archivedAt: string | null, country: string) {
  if (!archivedAt) return "—";
  const d = new Date(archivedAt);
  d.setFullYear(d.getFullYear() + RETENTION_YEARS);
  return formatDay(d.toISOString(), country);
}

async function ArchiveList() {
  const [{ clinic }, { t }] = await Promise.all([requirePlan(), getMessages()]);
  const m = t.sdsArchive;
  const rows = await listArchivedSds(clinic.id);
  const day = (iso: string | null) => formatDay(iso, clinic.country);
  const intro = (
    <p className="mt-1 max-w-2xl text-[15px] text-slate-600">
      {clinic.country === "CA" ? m.introCa(RETENTION_YEARS) : m.introUs(RETENTION_YEARS)}
    </p>
  );

  if (rows.length === 0) {
    return (
      <>
        {intro}
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <Archive className="size-5" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">{m.emptyTitle}</h2>
          <p className="mt-1.5 max-w-md text-sm text-slate-600">{m.emptyBody}</p>
        </div>
      </>
    );
  }

  return (
    <>
      {intro}
      <p className="mt-6 text-sm text-slate-500 print:mt-4">
        {m.summary(clinic.name, rows.length, day(new Date().toISOString()))}
      </p>

      <ul className="mt-3 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white sm:hidden print:hidden">
        {rows.map((r) => (
          <li key={r.id}>
            <Link
              href={`${routes.sdsLibrary}/${r.id}`}
              className="flex items-center gap-3 px-4 py-3.5 active:bg-slate-50"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-slate-900">{r.product_name ?? m.unnamed}</p>
                <p className="truncate text-xs text-slate-500">
                  {m.mobileLine(day(r.last_used_on), keepUntil(r.archived_at, clinic.country))}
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
              <th className="px-5 py-3 font-medium">{m.cols.product}</th>
              <th className="px-3 py-3 font-medium">{m.cols.cas}</th>
              <th className="px-3 py-3 font-medium">{m.cols.period}</th>
              <th className="px-3 py-3 font-medium">{m.cols.reason}</th>
              <th className="px-3 py-3 font-medium">{m.cols.keptUntil}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <ArchiveRow key={r.id} row={r} country={clinic.country} t={t} />
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function ArchiveRow({ row, country, t }: { row: ArchivedSds; country: string; t: Messages }) {
  return (
    <tr className="border-b border-slate-100 align-top last:border-0">
      <td className="px-5 py-3">
        <Link href={`${routes.sdsLibrary}/${row.id}`} className="font-medium text-slate-900 hover:text-primary">
          {row.product_name ?? t.sdsArchive.unnamed}
        </Link>
        <p className="text-xs text-slate-500">{row.manufacturer ?? "—"}</p>
        {row.archive_note ? <p className="mt-1 text-xs text-slate-500">{row.archive_note}</p> : null}
      </td>
      <td className="px-3 py-3 text-xs text-slate-600 tabular">{row.cas_numbers.join(", ") || "—"}</td>
      <td className="px-3 py-3 text-xs whitespace-nowrap text-slate-600 tabular">
        {formatDay(row.reviewed_at, country)} – {formatDay(row.last_used_on, country)}
      </td>
      <td className="px-3 py-3 text-xs text-slate-600">
        {row.archive_reason ? (t.archiveReasons[row.archive_reason] ?? "—") : "—"}
      </td>
      <td className="px-3 py-3 text-xs whitespace-nowrap text-slate-600 tabular">{keepUntil(row.archived_at, country)}</td>
    </tr>
  );
}
