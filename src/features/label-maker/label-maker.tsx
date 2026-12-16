"use client";

import { useId, useState } from "react";
import { Printer } from "lucide-react";

import { GhsDiamond, GHS_LABELS } from "@/components/marketing/ghs-pictogram";
import { Button } from "@/components/ui/button";
import type { GhsPictogram } from "@/features/sds/types";
import { cn } from "@/lib/utils";

/**
 * Free secondary-container label maker (no account, nothing leaves the browser).
 * Workplace labels under 29 CFR 1910.1200(f)(6)(ii): the product identifier plus
 * words and pictograms that convey the hazards, with the SDS immediately available.
 */

const PICTOGRAMS = Object.keys(GHS_LABELS) as GhsPictogram[];

const LAYOUTS = {
  4: { label: "4 per page (bottles)", grid: "grid-cols-2", height: "h-[4.6in]" },
  6: { label: "6 per page", grid: "grid-cols-2", height: "h-[3.05in]" },
  10: { label: "10 per page (small jars)", grid: "grid-cols-2", height: "h-[1.8in]" },
} as const;
type Layout = keyof typeof LAYOUTS;

type Label = {
  product: string;
  signal: "" | "Warning" | "Danger";
  pictograms: GhsPictogram[];
  hazards: string;
  precautions: string;
  manufacturer: string;
  sdsNote: string;
};

const EXAMPLE: Label = {
  product: "Sodium hypochlorite 0.5% (diluted bleach)",
  signal: "Danger",
  pictograms: ["GHS05"],
  hazards: "Causes severe skin burns and eye damage.",
  precautions: "Wear nitrile gloves and eye protection. Do not mix with ammonia or acids.",
  manufacturer: "",
  sdsNote: "SDS available: see the SDS binder or scan the QR poster.",
};

const EMPTY: Label = { product: "", signal: "", pictograms: [], hazards: "", precautions: "", manufacturer: "", sdsNote: EXAMPLE.sdsNote };

function LabelCard({ l, className }: { l: Label; className?: string }) {
  const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
  return (
    <div className={cn("flex flex-col overflow-hidden border-2 border-slate-900 bg-white p-4 text-slate-900", className)}>
      <p className="text-lg leading-tight font-bold break-words">{l.product || "Product name, exactly as on the SDS"}</p>
      {(l.signal || l.pictograms.length > 0) && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {l.pictograms.map((g) => (
            <GhsDiamond key={g} code={g} className="size-10" />
          ))}
          {l.signal ? (
            <span className={cn("text-base font-extrabold tracking-wide uppercase", l.signal === "Danger" && "text-[#c8102e]")}>{l.signal}</span>
          ) : null}
        </div>
      )}
      {lines(l.hazards).length > 0 && (
        <ul className="mt-2 space-y-0.5 text-[12px] leading-snug font-semibold">
          {lines(l.hazards).map((h, i) => (
            <li key={i}>{h}</li>
          ))}
        </ul>
      )}
      {lines(l.precautions).length > 0 && (
        <ul className="mt-1.5 space-y-0.5 text-[11px] leading-snug">
          {lines(l.precautions).map((h, i) => (
            <li key={i}>{h}</li>
          ))}
        </ul>
      )}
      <div className="mt-auto pt-2">
        {l.sdsNote ? <p className="border-t border-slate-300 pt-1.5 text-[11px] font-semibold">{l.sdsNote}</p> : null}
        {l.manufacturer ? <p className="mt-0.5 text-[10px] text-slate-600">{l.manufacturer}</p> : null}
      </div>
    </div>
  );
}

export function LabelMaker() {
  const id = useId();
  const [l, setL] = useState<Label>(EXAMPLE);
  const [layout, setLayout] = useState<Layout>(4);
  const set = <K extends keyof Label>(k: K, v: Label[K]) => setL((p) => ({ ...p, [k]: v }));
  const toggle = (g: GhsPictogram) =>
    set("pictograms", l.pictograms.includes(g) ? l.pictograms.filter((x) => x !== g) : [...l.pictograms, g]);
  const field = "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[15px] text-slate-900 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none";
  const lbl = "text-sm font-semibold text-slate-800";

  return (
    <>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] print:hidden">
        <form className="space-y-5" onSubmit={(e) => e.preventDefault()} aria-label="Label details">
          <div>
            <label htmlFor={`${id}-product`} className={lbl}>Product identifier</label>
            <input id={`${id}-product`} className={field} value={l.product} onChange={(e) => set("product", e.target.value)} placeholder="Exactly as on the SDS, section 1" />
            <p className="mt-1 text-xs text-slate-500">Use the same name as the SDS so staff can match the label to the right sheet.</p>
          </div>

          <fieldset>
            <legend className={lbl}>Signal word</legend>
            <div className="mt-2 flex gap-2">
              {(["", "Warning", "Danger"] as const).map((s) => (
                <button
                  key={s || "none"}
                  type="button"
                  onClick={() => set("signal", s)}
                  aria-pressed={l.signal === s}
                  className={cn("rounded-lg border px-3 py-1.5 text-sm font-medium", l.signal === s ? "border-primary bg-primary/10 text-primary" : "border-slate-300 text-slate-700 hover:bg-slate-50")}
                >
                  {s || "None"}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className={lbl}>Pictograms (from SDS section 2)</legend>
            <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {PICTOGRAMS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => toggle(g)}
                  aria-pressed={l.pictograms.includes(g)}
                  className={cn("flex flex-col items-center gap-1 rounded-lg border p-2 text-[11px] leading-tight", l.pictograms.includes(g) ? "border-primary bg-primary/10 text-primary" : "border-slate-200 text-slate-600 hover:bg-slate-50")}
                >
                  <GhsDiamond code={g} className="size-9" />
                  {GHS_LABELS[g]}
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor={`${id}-hazards`} className={lbl}>Hazard statements</label>
            <textarea id={`${id}-hazards`} rows={3} className={field} value={l.hazards} onChange={(e) => set("hazards", e.target.value)} placeholder="One per line, copied from SDS section 2" />
          </div>
          <div>
            <label htmlFor={`${id}-prec`} className={lbl}>Precautions and PPE <span className="font-normal text-slate-500">(optional)</span></label>
            <textarea id={`${id}-prec`} rows={2} className={field} value={l.precautions} onChange={(e) => set("precautions", e.target.value)} />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor={`${id}-mfr`} className={lbl}>Manufacturer <span className="font-normal text-slate-500">(optional)</span></label>
              <input id={`${id}-mfr`} className={field} value={l.manufacturer} onChange={(e) => set("manufacturer", e.target.value)} placeholder="Name and phone" />
            </div>
            <div>
              <label htmlFor={`${id}-sds`} className={lbl}>Where the SDS is</label>
              <input id={`${id}-sds`} className={field} value={l.sdsNote} onChange={(e) => set("sdsNote", e.target.value)} />
            </div>
          </div>
          <button type="button" onClick={() => setL(EMPTY)} className="text-sm font-medium text-slate-500 underline-offset-4 hover:text-slate-900 hover:underline">
            Clear the example
          </button>
        </form>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <p className={lbl}>Preview</p>
          <LabelCard l={l} className="mt-2 min-h-[16rem] rounded-xl" />
          <div className="mt-5">
            <label htmlFor={`${id}-layout`} className={lbl}>Labels per sheet (US Letter)</label>
            <select id={`${id}-layout`} className={field} value={layout} onChange={(e) => setLayout(Number(e.target.value) as Layout)}>
              {(Object.keys(LAYOUTS) as unknown as Layout[]).map((k) => (
                <option key={k} value={k}>{LAYOUTS[k].label}</option>
              ))}
            </select>
          </div>
          <Button type="button" size="xl" className="mt-5 w-full" onClick={() => window.print()} disabled={!l.product.trim()}>
            <Printer data-icon="inline-start" />
            Print labels
          </Button>
          <p className="mt-2 text-xs text-slate-500">Free, no account. Nothing you type leaves your browser.</p>
        </div>
      </div>

      {/* Printed sheet only. */}
      <div aria-hidden="true" className={cn("hidden gap-[0.15in] print:grid", LAYOUTS[layout].grid)}>
        {Array.from({ length: layout }, (_, i) => (
          <LabelCard key={i} l={l} className={cn("break-inside-avoid", LAYOUTS[layout].height)} />
        ))}
      </div>
    </>
  );
}
