import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AlertTriangle, Archive, ArrowLeft, CheckCircle2, ExternalLink, Phone, RefreshCw, ScanLine, XCircle } from "lucide-react";

import { GhsDiamond } from "@/components/marketing/ghs-pictogram";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { ArchiveSdsButton, RestoreSdsButton } from "@/features/sds/components/archive-button";
import { DeleteSdsButton } from "@/features/sds/components/delete-button";
import { NewerVersionActions } from "@/features/sds/components/newer-version";
import { readNewerVersion } from "@/features/sds/finder/newer";
import { formatDay } from "@/lib/i18n/format";
import { SdsReviewForm } from "@/features/sds/components/review-form";
import { SdsStatusBadge } from "@/features/sds/components/status-badge";
import { getSdsDocument, getSourceUrl, type SdsDetail } from "@/features/sds/queries";
import { ARCHIVE_REASONS, RETENTION_YEARS, type ArchiveReason, type GhsCode } from "@/features/sds/schema";
import { requirePlan } from "@/features/billing/server";
import { getMessages } from "@/lib/i18n/locale";
import type { Messages, UiLocale } from "@/lib/i18n/messages";

// Confirming a review also prepares the team QR emergency steps in the background (after()).
export const maxDuration = 300;
export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.review.metaTitle };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function SdsDetailPage({ params, searchParams }: PageProps<"/dashboard/sds/[id]">) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<DetailSkeleton />}>
        <Detail params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Detail({
  params,
  searchParams,
}: {
  params: PageProps<"/dashboard/sds/[id]">["params"];
  searchParams: PageProps<"/dashboard/sds/[id]">["searchParams"];
}) {
  const [{ id }, { clinic }, query, { locale, t: m }] = await Promise.all([params, requirePlan(), searchParams, getMessages()]);
  const t = m.sdsDetail;
  const day = (iso: string | null) => formatLongDay(iso, locale);
  if (!UUID.test(id)) notFound();
  const doc = await getSdsDocument(id, clinic.id);
  if (!doc) notFound();
  const sourceUrl = await getSourceUrl(doc.source_path);
  const canEdit = clinic.role === "owner" || clinic.role === "admin";
  // An archived SDS stays "current" (it was confirmed) and carries archived_at.
  const status = doc.archived_at ? "archived" : doc.status;
  const newer = readNewerVersion(doc.newer_version);

  return (
    <>
      <Link href={routes.sdsLibrary} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-primary">
        <ArrowLeft className="size-4" />
        {t.back}
      </Link>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <SdsStatusBadge status={status} label={m.sdsStatus[status]} />
            {doc.document_type === "label" ? (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                {t.labelOnly}
              </span>
            ) : null}
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900 sm:text-3xl">
            {doc.product_name ?? t.reviewScan}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {doc.manufacturer ?? t.unknownMaker} · {doc.source_name ?? t.uploadedFile}
          </p>
        </div>
        {canEdit ? (
          status === "current" ? (
            <ArchiveSdsButton
              id={doc.id}
              productName={doc.product_name}
              today={new Date().toISOString().slice(0, 10)}
              locale={locale}
              country={clinic.country}
            />
          ) : status === "archived" ? (
            <RestoreSdsButton id={doc.id} locale={locale} />
          ) : (
            <DeleteSdsButton id={doc.id} productName={doc.product_name} locale={locale} />
          )
        ) : null}
      </div>

      {query.restored === "1" ? (
        <p
          role="status"
          className="mt-6 flex items-center gap-2 rounded-xl border border-sky-100 bg-brand-soft px-4 py-3 text-sm font-medium text-sky-800"
        >
          <CheckCircle2 className="size-4" />
          {t.restored}
        </p>
      ) : null}
      {status === "archived" ? <ArchivedPanel doc={doc} m={m} day={day} /> : null}
      {status === "current" && newer ? (
        <div className="mt-6 rounded-2xl border border-sky-200 bg-brand-soft p-5">
          <p className="flex items-center gap-2 text-sm font-semibold text-sky-900">
            <RefreshCw className="size-4" />
            {m.finder.newerTitle}
          </p>
          <p className="mt-1 text-sm text-sky-900/80">
            {m.finder.newerBody(formatDay(newer.revision_date, clinic.country), new URL(newer.url).hostname.replace(/^www\./, ""))}
          </p>
          {canEdit ? (
            <NewerVersionActions id={doc.id} url={newer.url} product={doc.product_name ?? ""} locale={locale} />
          ) : null}
        </div>
      ) : null}
      {status === "current" && !newer && doc.revision_checked_at ? (
        <p className="mt-4 text-xs text-slate-500">{m.finder.lastChecked(formatDay(doc.revision_checked_at, clinic.country))}</p>
      ) : null}


      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <SourcePreview url={sourceUrl} mime={doc.source_mime} name={doc.source_name} t={t} />

        <div className="space-y-6">
          {doc.status === "failed" || doc.status === "processing" ? (
            <FailedPanel doc={doc} t={t} />
          ) : status === "archived" ? (
            <ExtractedDetails doc={doc} t={t} />
          ) : (
            <>
              {doc.review_flags.length > 0 ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
                  <p className="flex items-center gap-2 text-sm font-semibold text-amber-800">
                    <AlertTriangle className="size-4" />
                    {t.checkFirst}
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-900/90">
                    {doc.review_flags.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-lg shadow-slate-200/50">
                <h2 className="text-base font-semibold text-slate-900">
                  {doc.status === "current" ? t.recordDetails : t.reviewFields}
                </h2>
                {doc.reviewed_at ? (
                  <p className="mt-0.5 text-xs text-slate-500">
                    {t.confirmedOn(day(doc.reviewed_at))}
                  </p>
                ) : (
                  <p className="mt-0.5 text-xs text-slate-500">
                    {t.compare}
                  </p>
                )}
                <div className="mt-5">
                  {canEdit ? (
                    <SdsReviewForm
                      defaults={{
                        id: doc.id,
                        product_name: doc.product_name,
                        manufacturer: doc.manufacturer,
                        emergency_phone: doc.emergency_phone,
                        revision_date: doc.revision_date,
                        signal_word: doc.signal_word,
                        pictograms: doc.pictograms,
                        cas_numbers: doc.cas_numbers,
                        confidence: doc.confidence,
                        isCurrent: doc.status === "current",
                      }}
                      locale={locale}
                    />
                  ) : (
                    <p className="text-sm text-slate-600">{t.readOnly}</p>
                  )}
                </div>
              </section>

              <ExtractedDetails doc={doc} t={t} />
            </>
          )}
        </div>
      </div>
    </>
  );
}

function formatLongDay(iso: string | null, locale: UiLocale) {
  if (!iso) return "—";
  return new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString(locale === "fr" ? "fr-CA" : "en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

type DetailText = Messages["sdsDetail"];

function ArchivedPanel({ doc, m, day }: { doc: SdsDetail; m: Messages; day: (iso: string | null) => string }) {
  const t = m.sdsDetail;
  const archived = doc.archived_at ? new Date(doc.archived_at) : null;
  const keepUntil = archived ? new Date(archived) : null;
  keepUntil?.setFullYear(keepUntil.getFullYear() + RETENTION_YEARS);
  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">
      <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        <Archive className="size-4 text-slate-500" />
        {t.archivedTitle}
      </p>
      <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-slate-500">{t.archivedOn}</dt>
          <dd className="font-medium text-slate-800">{day(doc.archived_at)}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">{t.lastUsed}</dt>
          <dd className="font-medium text-slate-800">{day(doc.last_used_on)}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">{t.reason}</dt>
          <dd className="font-medium text-slate-800">
            {doc.archive_reason ? (m.archiveReasons[doc.archive_reason] ?? ARCHIVE_REASONS[doc.archive_reason as ArchiveReason]) : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">{t.keptUntil}</dt>
          <dd className="font-medium text-slate-800">{keepUntil ? day(keepUntil.toISOString()) : "—"}</dd>
        </div>
      </dl>
      {doc.archive_note ? <p className="mt-3 text-sm text-slate-600">{doc.archive_note}</p> : null}
    </section>
  );
}

function SourcePreview({ url, mime, name, t }: { url: string | null; mime: string; name: string | null; t: DetailText }) {
  return (
    <div className="lg:sticky lg:top-6 lg:self-start">
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-lg shadow-slate-200/50">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
          <p className="truncate text-xs font-medium text-slate-600">{name ?? t.sourceDoc}</p>
          {url ? (
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              {t.open}
              <ExternalLink className="size-3" />
            </a>
          ) : null}
        </div>
        {!url ? (
          <p className="p-8 text-center text-sm text-slate-500">{t.noPreview}</p>
        ) : mime === "application/pdf" ? (
          <iframe src={url} title={t.docTitle} className="h-[70vh] w-full bg-slate-50" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL, not optimizable
          <img src={url} alt={t.imgAlt} className="max-h-[70vh] w-full bg-slate-50 object-contain" />
        )}
      </div>
    </div>
  );
}

function FailedPanel({ doc, t }: { doc: SdsDetail; t: DetailText }) {
  const failed = doc.status === "failed";
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-lg shadow-slate-200/50">
      <p className="flex items-center gap-2 text-base font-semibold text-slate-900">
        <XCircle className={failed ? "size-5 text-red-600" : "size-5 text-sky-600"} />
        {failed ? t.failedTitle : t.processingTitle}
      </p>
      <p className="mt-2 text-sm text-slate-600">
        {failed
          ? (doc.error ?? t.failedFallback)
          : t.processingBody}
      </p>
      <Button asChild size="xl" className="mt-5">
        <Link href={routes.sdsScan}>
          <ScanLine data-icon="inline-start" />
          {t.scanAgain}
        </Link>
      </Button>
    </div>
  );
}

function ExtractedDetails({ doc, t }: { doc: SdsDetail; t: DetailText }) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-6">
      <h2 className="text-base font-semibold text-slate-900">{t.fromDoc}</h2>

      {doc.emergency_phone ? (
        <p className="mt-3 inline-flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-800">
          <Phone className="size-4" />
          {t.emergency(doc.emergency_phone)}
        </p>
      ) : null}

      {doc.pictograms.length > 0 || doc.hazard_statements.length > 0 ? (
        <div className="mt-5">
          <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{t.hazards}</h3>
          <div className="mt-2 flex gap-1">
            {doc.pictograms.map((p) => (
              <GhsDiamond key={p} code={p as GhsCode} className="size-8" />
            ))}
          </div>
          <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
            {doc.hazard_statements.map((h, i) => (
              <li key={i} className="flex gap-2">
                {h.code ? <span className="shrink-0 font-semibold text-slate-900 tabular">{h.code}</span> : null}
                <span>{h.text}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {doc.ingredients.length > 0 ? (
        <div className="mt-6">
          <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{t.composition}</h3>
          <div className="relative mt-2 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <tbody>
                {doc.ingredients.map((ing, i) => (
                  <tr key={i} className="border-b border-slate-100 last:border-0">
                    <td className="py-2 pr-3 text-slate-800">{ing.name}</td>
                    <td className="py-2 pr-3 text-slate-600 tabular">{ing.cas_number ?? "—"}</td>
                    <td className="py-2 text-right text-slate-600">{ing.concentration ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {doc.ppe.length > 0 ? (
        <div className="mt-6">
          <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{t.ppe}</h3>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {doc.ppe.map((p) => (
              <li
                key={p}
                className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-medium text-sky-800 ring-1 ring-sky-100"
              >
                {p}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {doc.sections.length > 0 ? (
        <div className="mt-6">
          <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            {t.sections(doc.sections.length)}
          </h3>
          <Accordion type="multiple" className="mt-1">
            {doc.sections.map((s) => (
              <AccordionItem key={s.number} value={String(s.number)} className="border-b border-slate-100">
                <AccordionTrigger className="py-3 text-left text-sm font-medium text-slate-800 hover:no-underline">
                  <span>
                    <span className="mr-2 text-slate-400 tabular">{s.number}.</span>
                    {s.title}
                  </span>
                </AccordionTrigger>
                <AccordionContent className="pb-3 text-sm leading-relaxed text-slate-600">{s.summary}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      ) : null}
    </section>
  );
}

function DetailSkeleton() {
  return (
    <div aria-hidden="true" className="mt-6 animate-pulse">
      <div className="h-8 w-72 rounded-md bg-slate-200/70" />
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="h-[60vh] rounded-2xl bg-slate-100" />
        <div className="h-[60vh] rounded-2xl bg-slate-100" />
      </div>
    </div>
  );
}
