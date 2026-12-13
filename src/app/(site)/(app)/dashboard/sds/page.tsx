import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Archive, Camera, CheckCircle2, ChevronRight, ClipboardList, FileSearch, FileText, ScanLine, Search, Tags, MapPinned, RefreshCw, X } from "lucide-react";

import { GhsDiamond } from "@/components/marketing/ghs-pictogram";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { SdsStatusBadge } from "@/features/sds/components/status-badge";
import { filterSds, parseQuery, parseStatusFilter, type SdsStatusFilter } from "@/features/sds/filter";
import { countArchivedSds, listSdsDocuments, type SdsListItem } from "@/features/sds/queries";
import type { GhsCode } from "@/features/sds/schema";
import { requirePlan } from "@/features/billing/server";
import { formatDay } from "@/lib/i18n/format";
import { getMessages } from "@/lib/i18n/locale";
import type { Messages } from "@/lib/i18n/messages/en";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.library.title };
}

export default function SdsLibraryPage({ searchParams }: PageProps<"/dashboard/sds">) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<LibrarySkeleton />}>
        <Library searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const OUTLINE = "border-slate-200 bg-white text-slate-800";

async function Library({ searchParams }: { searchParams: PageProps<"/dashboard/sds">["searchParams"] }) {
  const [{ clinic }, params, { t: m }] = await Promise.all([requirePlan(), searchParams, getMessages()]);
  const t = m.library;
  const date = (iso: string | null) => formatDay(iso, clinic.country);
  const [docs, archivedCount] = await Promise.all([listSdsDocuments(clinic.id), countArchivedSds(clinic.id)]);
  const saved = params.saved === "1";
  const archived = params.archived === "1";
  const counts = {
    current: docs.filter((d) => d.status === "current").length,
    review: docs.filter((d) => d.status === "needs_review").length,
    failed: docs.filter((d) => d.status === "failed").length,
  };
  // Revision watch: a newer SDS was found on the supplier's website.
  const newer = docs.filter((d) => d.status === "current" && d.newer_version);
  const query = parseQuery(params.q);
  const status = parseStatusFilter(params.status);
  const shown = filterSds(docs, query, status);
  const filtered = Boolean(query || status);
  // Builds a library URL that keeps the other filter.
  const libraryHref = (next: { q?: string; status?: SdsStatusFilter | null }) => {
    const qs = new URLSearchParams();
    const q = next.q ?? query;
    const s = next.status === undefined ? status : next.status;
    if (q) qs.set("q", q);
    if (s) qs.set("status", s);
    const str = qs.toString();
    return str ? `${routes.sdsLibrary}?${str}` : routes.sdsLibrary;
  };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">{t.title}</h1>
          <p className="mt-1 text-[15px] text-slate-600">{t.intro}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild size="xl" variant="outline" className={OUTLINE}>
            <Link href={routes.sdsShelf}>
              <Camera data-icon="inline-start" />
              {m.shelf.libraryButton}
            </Link>
          </Button>
          <Button asChild size="xl" variant="outline" className={OUTLINE}>
            <Link href={routes.sdsRooms}>
              <MapPinned data-icon="inline-start" />
              {t.roomMap}
            </Link>
          </Button>
          <Button asChild size="xl" variant="outline" className={OUTLINE}>
            <Link href={routes.sdsLabels}>
              <Tags data-icon="inline-start" />
              {t.labels}
            </Link>
          </Button>
          {/* The written HazCom program is an OSHA document (29 CFR 1910.1200(e)). */}
          {clinic.country === "US" && (
            <Button asChild size="xl" variant="outline" className={OUTLINE}>
              <Link href={routes.hazcomProgram}>
                <FileText data-icon="inline-start" />
                {t.program}
              </Link>
            </Button>
          )}
          <Button asChild size="xl" variant="outline" className={OUTLINE}>
            <Link href={routes.sdsReport}>
              <ClipboardList data-icon="inline-start" />
              {t.report}
            </Link>
          </Button>
          <Button asChild size="xl">
            <Link href={routes.sdsScan}>
              <ScanLine data-icon="inline-start" />
              {t.scan}
            </Link>
          </Button>
        </div>
      </div>
      {saved ? (
        <div
          role="status"
          className="mt-6 flex items-center gap-2 rounded-xl border border-emerald-100 bg-success-soft px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2 className="size-4" />
          {t.saved}
        </div>
      ) : null}
      {archived ? (
        <div
          role="status"
          className="mt-6 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700"
        >
          <Archive className="size-4" />
          {t.archived}
        </div>
      ) : null}

      {newer.length > 0 ? (
        <div className="mt-6 rounded-xl border border-sky-200 bg-brand-soft px-4 py-3 text-sm text-sky-900">
          <p className="flex items-center gap-2 font-semibold">
            <RefreshCw className="size-4" />
            {m.finder.libraryNewer(newer.length)}
          </p>
          <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 pl-6">
            {newer.map((d) => (
              <li key={d.id}>
                <Link href={`${routes.sdsLibrary}/${d.id}`} className="font-medium underline-offset-2 hover:underline">
                  {d.product_name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
        <div className="grid grow grid-cols-3 gap-3 sm:max-w-xl">
          {(
            [
              { key: "current", label: t.counts.current, value: counts.current, tone: "text-emerald-700" },
              { key: "needs_review", label: t.counts.review, value: counts.review, tone: "text-amber-700" },
              { key: "failed", label: t.counts.failed, value: counts.failed, tone: "text-red-700" },
            ] as const
          ).map((s) => {
            const active = status === s.key;
            return (
              // Each count is also a filter: click to show only those SDSs, click again to show all.
              <Link
                key={s.key}
                href={libraryHref({ status: active ? null : s.key })}
                aria-current={active ? "true" : undefined}
                className={`rounded-2xl border bg-white px-4 py-3 transition hover:border-sky-300 ${active ? "border-primary ring-2 ring-sky-100" : "border-slate-200/80"}`}
              >
                <span className="block text-xs text-slate-500">{s.label}</span>
                <span className={`block font-heading text-2xl font-semibold tabular ${s.tone}`}>{s.value}</span>
              </Link>
            );
          })}
        </div>
        <Link
          href={routes.sdsArchive}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 underline-offset-4 hover:text-primary hover:underline"
        >
          <Archive className="size-4" />
          {t.archive(archivedCount ?? 0)}
        </Link>
      </div>

      {docs.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-sky-200 bg-white px-6 py-16 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-soft text-primary">
            <FileSearch className="size-6" />
          </span>
          <h2 className="mt-5 text-lg font-semibold text-slate-900">{t.emptyTitle}</h2>
          <p className="mt-1.5 max-w-sm text-sm text-slate-600">
            {t.emptyBody}
          </p>
          <Button asChild size="xl" className="mt-6">
            <Link href={routes.sdsScan}>
              <ScanLine data-icon="inline-start" />
              {t.scanFirst}
            </Link>
          </Button>
        </div>
      ) : (
        <>
          <form action={routes.sdsLibrary} role="search" className="mt-6 flex flex-wrap items-center gap-2">
            {status ? <input type="hidden" name="status" value={status} /> : null}
            <label htmlFor="sds-search" className="sr-only">
              {t.searchLabel}
            </label>
            <div className="relative min-w-0 grow sm:max-w-md">
              <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <input
                id="sds-search"
                name="q"
                type="search"
                defaultValue={query}
                maxLength={100}
                placeholder={t.searchPlaceholder}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-sky-100 focus:outline-none"
              />
            </div>
            <Button type="submit" size="xl" variant="outline" className={OUTLINE}>
              {t.searchButton}
            </Button>
            {filtered ? (
              <Link
                href={routes.sdsLibrary}
                className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 underline-offset-4 hover:text-primary hover:underline"
              >
                <X className="size-4" />
                {t.clearFilters}
              </Link>
            ) : null}
            {filtered ? (
              <p role="status" className="basis-full text-xs text-slate-500">
                {t.showing(shown.length, docs.length)}
              </p>
            ) : null}
          </form>
          {shown.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-10 text-center text-sm text-slate-600">
              {t.noMatch}
            </p>
          ) : null}
          <ul className={`mt-6 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-lg shadow-slate-200/50 sm:hidden ${shown.length ? "" : "hidden"}`}>
            {shown.map((d) => (
              <LibraryCard key={d.id} doc={d} m={m} date={date} />
            ))}
          </ul>
          <div className={`mt-6 hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-lg shadow-slate-200/50 ${shown.length ? "sm:block" : ""}`}>
            <div className="relative overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs text-slate-500">
                    <th className="px-5 py-3 font-medium">{t.cols.product}</th>
                    <th className="px-3 py-3 font-medium">{t.cols.hazards}</th>
                    <th className="px-3 py-3 font-medium">{t.cols.cas}</th>
                    <th className="px-3 py-3 font-medium">{t.cols.revised}</th>
                    <th className="px-3 py-3 font-medium">{t.cols.status}</th>
                    <th className="w-10 px-3 py-3">
                      <span className="sr-only">{t.cols.open}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((d) => (
                    <LibraryRow key={d.id} doc={d} m={m} date={date} />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </>
  );
}

type RowProps = { doc: SdsListItem; m: Messages; date: (iso: string | null) => string };

function LibraryRow({ doc, m, date }: RowProps) {
  const t = m.library;
  const href = `${routes.sdsLibrary}/${doc.id}`;
  return (
    <tr className="group border-b border-slate-100 last:border-0 hover:bg-slate-50/70">
      <td className="px-5 py-3.5">
        <Link href={href} className="font-medium text-slate-900 group-hover:text-primary">
          {doc.product_name ?? t.untitled}
        </Link>
        <p className="text-xs text-slate-500">
          {doc.manufacturer ?? "—"}
          {doc.document_type === "label" ? t.labelOnly : ""}
        </p>
      </td>
      <td className="px-3 py-3.5">
        <div className="flex items-center gap-0.5">
          {doc.pictograms.length ? (
            doc.pictograms.map((p) => <GhsDiamond key={p} code={p as GhsCode} />)
          ) : (
            <span className="text-xs text-slate-400">—</span>
          )}
          {doc.signal_word ? (
            <span
              className={`ml-2 text-[11px] font-bold uppercase ${doc.signal_word === "Danger" ? "text-red-600" : "text-amber-600"}`}
            >
              {m.signalWord[doc.signal_word] ?? doc.signal_word}
            </span>
          ) : null}
        </div>
      </td>
      <td className="px-3 py-3.5 text-xs text-slate-600 tabular">{doc.cas_numbers.slice(0, 2).join(", ") || "—"}</td>
      <td className="px-3 py-3.5 text-xs text-slate-600 tabular">{date(doc.revision_date)}</td>
      <td className="px-3 py-3.5">
        <SdsStatusBadge status={doc.status} label={m.sdsStatus[doc.status]} />
      </td>
      <td className="px-3 py-3.5">
        <Link href={href} aria-label={t.openItem(doc.product_name ?? t.untitled)}>
          <ChevronRight className="size-4 text-slate-400 group-hover:text-primary" />
        </Link>
      </td>
    </tr>
  );
}

/** Phone layout: one tappable row per SDS, no sideways scrolling. */
function LibraryCard({ doc, m, date }: RowProps) {
  const t = m.library;
  return (
    <li>
      <Link href={`${routes.sdsLibrary}/${doc.id}`} className="flex items-center gap-3 px-4 py-3.5 active:bg-slate-50">
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-slate-900">{doc.product_name ?? t.untitled}</p>
          <p className="truncate text-xs text-slate-500">
            {doc.manufacturer ?? "—"}
            {doc.revision_date ? t.rev(date(doc.revision_date)) : ""}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <SdsStatusBadge status={doc.status} label={m.sdsStatus[doc.status]} />
            {doc.pictograms.slice(0, 4).map((p) => (
              <GhsDiamond key={p} code={p as GhsCode} />
            ))}
          </div>
        </div>
        <ChevronRight className="size-4 shrink-0 text-slate-400" />
      </Link>
    </li>
  );
}

function LibrarySkeleton() {
  return (
    <div aria-hidden="true" className="mt-6 animate-pulse space-y-3">
      <div className="h-20 max-w-xl rounded-2xl bg-slate-100" />
      <div className="h-72 rounded-2xl bg-slate-100" />
    </div>
  );
}
