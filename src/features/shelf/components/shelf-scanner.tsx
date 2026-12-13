"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { AlertCircle, AlertTriangle, Camera, CheckCircle2, Clock, HelpCircle, ImagePlus, Loader2, ScanLine, Search, Tag, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { sdsFinderHref } from "@/features/orders/match";
import { analyzeShelf, type ShelfResult } from "@/features/shelf/actions";
import { shelfSummary, type ShelfRow, type ShelfState } from "@/features/shelf/match";
import { MAX_SHELF_PHOTOS, SHELF_FOLDER } from "@/features/shelf/schema";
import { MAX_UPLOAD_BYTES } from "@/features/sds/schema";
import { messagesFor, type UiLocale } from "@/lib/i18n/messages";
import { createClient } from "@/lib/supabase/client";

const TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;
type ImageType = keyof typeof TYPES;

const ICON: Record<ShelfState, React.ReactNode> = {
  unlabeled: <AlertTriangle className="size-4 text-red-600" />,
  missing: <XCircle className="size-4 text-red-600" />,
  unreadable: <HelpCircle className="size-4 text-amber-600" />,
  in_review: <Clock className="size-4 text-amber-600" />,
  covered: <CheckCircle2 className="size-4 text-emerald-600" />,
  not_chemical: <CheckCircle2 className="size-4 text-slate-400" />,
};

const LINK = "inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline";

function Row({ row, locale }: { row: ShelfRow; locale: UiLocale }) {
  const m = messagesFor(locale).shelf;
  const p = row.product;
  const name = p.product_name ?? p.visible_text ?? "—";
  return (
    <li className="flex flex-col gap-2 rounded-xl border border-slate-200/80 bg-white p-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-[15px] font-medium text-slate-900">
          {ICON[row.state]}
          <span className="truncate">{name}</span>
        </p>
        <p className="mt-0.5 pl-6 text-sm text-slate-600">
          {[m.state[row.state], p.manufacturer, m.seen(p.count, p.photo)].filter(Boolean).join(" · ")}
        </p>
        {row.state === "unlabeled" ? <p className="mt-1 pl-6 text-sm text-red-700">{m.unlabeledHelp}</p> : null}
        {row.state === "unreadable" ? <p className="mt-1 pl-6 text-sm text-amber-800">{m.unreadableHelp}</p> : null}
      </div>
      <div className="flex shrink-0 flex-wrap gap-x-4 gap-y-1 pl-6 sm:pl-0">
        {row.state === "missing" ? (
          <>
            <Link href={sdsFinderHref(routes.sdsScan, { product_name: p.product_name, description: name, manufacturer: p.manufacturer })} className={LINK}>
              <Search className="size-4" /> {m.findSds}
            </Link>
            <Link href={routes.sdsScan} className={LINK}>
              <ScanLine className="size-4" /> {m.scanIt}
            </Link>
          </>
        ) : null}
        {row.state === "unreadable" ? (
          <Link href={routes.sdsScan} className={LINK}>
            <ScanLine className="size-4" /> {m.scanIt}
          </Link>
        ) : null}
        {row.state === "unlabeled" ? (
          <Link href={routes.sdsLabels} className={LINK}>
            <Tag className="size-4" /> {m.printLabel}
          </Link>
        ) : null}
        {row.sds ? (
          <Link href={`${routes.sdsLibrary}/${row.sds.id}`} className={LINK}>
            {row.state === "covered" ? m.openSds : m.reviewSds}
          </Link>
        ) : null}
      </div>
    </li>
  );
}

/** Shelf scan: photos → containers read by AI → compared with the SDS library. Photos are deleted afterwards. */
export function ShelfScanner({ clinicId, locale = "en" }: { clinicId: string; locale?: UiLocale }) {
  const m = messagesFor(locale).shelf;
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Extract<ShelfResult, { ok: true }> | null>(null);
  const [pending, start] = useTransition();
  const pick = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);

  function add(list: FileList | null) {
    setError(null);
    setResult(null);
    const next = [...files, ...Array.from(list ?? [])];
    if (next.some((f) => !(f.type in TYPES) || f.size === 0 || f.size > MAX_UPLOAD_BYTES)) return setError(m.badPhotos);
    if (next.length > MAX_SHELF_PHOTOS) return setError(m.tooManyPhotos(MAX_SHELF_PHOTOS));
    setFiles(next);
  }

  function run() {
    setError(null);
    start(async () => {
      const supabase = createClient();
      const photos = [];
      for (const f of files) {
        const mime = f.type as ImageType;
        const path = `${clinicId}/${SHELF_FOLDER}/${crypto.randomUUID()}.${TYPES[mime]}`;
        const { error: up } = await supabase.storage.from("sds-files").upload(path, f, { contentType: mime, upsert: false });
        if (up) {
          if (photos.length) await supabase.storage.from("sds-files").remove(photos.map((p) => p.path));
          return setError(m.uploadFailed);
        }
        photos.push({ path, size: f.size, mime });
      }
      const r = await analyzeShelf({ photos });
      if (r.ok) {
        setResult(r);
        setFiles([]);
      } else setError(r.error);
    });
  }

  const rows = result?.rows ?? [];
  const chemicals = rows.filter((r) => r.state !== "not_chemical");
  const others = rows.filter((r) => r.state === "not_chemical");
  const sum = shelfSummary(rows);

  return (
    <div className="space-y-6" aria-live="polite">
      <div className="rounded-2xl border border-dashed border-sky-200 bg-brand-soft/40 p-6">
        <p className="text-sm text-slate-600">{m.photosHint(MAX_SHELF_PHOTOS)}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" disabled={pending || files.length >= MAX_SHELF_PHOTOS} onClick={() => pick.current?.click()}>
            <ImagePlus data-icon="inline-start" /> {m.choose}
          </Button>
          <Button type="button" variant="outline" disabled={pending || files.length >= MAX_SHELF_PHOTOS} onClick={() => camera.current?.click()}>
            <Camera data-icon="inline-start" /> {m.camera}
          </Button>
        </div>
        <input ref={pick} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
        <input ref={camera} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" hidden onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
        {files.length > 0 ? (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="text-sm font-medium text-slate-800">{m.selected(files.length)}</span>
            <Button type="button" size="lg" disabled={pending} onClick={run}>
              {pending ? <Loader2 data-icon="inline-start" className="animate-spin" /> : <ScanLine data-icon="inline-start" />}
              {m.analyze}
            </Button>
            <Button type="button" variant="ghost" disabled={pending} onClick={() => setFiles([])}>
              {m.clear}
            </Button>
          </div>
        ) : null}
        {pending ? <p className="mt-3 text-sm text-slate-600" role="status">{m.working}</p> : null}
        {error ? (
          <p role="alert" className="mt-3 flex items-center gap-1.5 text-sm text-red-700">
            <AlertCircle className="size-4" /> {error}
          </p>
        ) : null}
        <p className="mt-4 text-xs text-slate-500">{m.privacy}</p>
      </div>

      {result ? (
        <section className="space-y-3">
          {rows.length === 0 ? (
            <p className="text-sm text-slate-600">{m.empty}</p>
          ) : (
            <>
              <p className="text-sm font-semibold text-slate-900">{m.summary(sum.chemicals, sum.covered)}</p>
              <ul className="space-y-2">
                {chemicals.map((r, i) => (
                  <Row key={`${r.product.product_name}-${i}`} row={r} locale={locale} />
                ))}
              </ul>
              {others.length > 0 ? (
                <details className="rounded-xl border border-slate-200/80 bg-white p-4 text-sm text-slate-600">
                  <summary className="cursor-pointer font-medium text-slate-700">{m.notChemicalTitle(others.length)}</summary>
                  <ul className="mt-2 list-disc pl-5">
                    {others.map((r, i) => (
                      <li key={i}>{r.product.product_name ?? r.product.visible_text}</li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </>
          )}
          {result.notes ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900">
              <p className="font-semibold">{m.notes}</p>
              <p className="mt-1">{result.notes}</p>
            </div>
          ) : null}
          <p className="text-xs text-slate-500">{m.basis}</p>
        </section>
      ) : null}
    </div>
  );
}
