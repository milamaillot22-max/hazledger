"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, Droplets, Eye, ExternalLink, Flame, Hand, Phone, Search, ShieldAlert, Utensils, Wind } from "lucide-react";

import { GhsDiamond } from "@/components/marketing/ghs-pictogram";
import { POISON_HELP_LINE } from "@/config/site";
import {
  EMERGENCY_TEXT,
  needsEyewash,
  rankProducts,
  SITUATION_SECTION,
  SITUATIONS,
  situationSteps,
  type GuideLanguage,
  type Situation,
} from "@/features/emergency/guide";
import type { GhsCode } from "@/features/sds/schema";
import type { PublicSdsDocument } from "@/features/team-access/queries";
import { cn } from "@/lib/utils";

const ICONS: Record<Situation, typeof Eye> = {
  eyes: Eye,
  skin: Hand,
  inhaled: Wind,
  swallowed: Utensils,
  spill: Droplets,
  fire: Flame,
};

type Pick = { situation: Situation; doc: PublicSdsDocument | "unknown" };

/** "What happened?" on the team QR page: situation → product → the SDS steps, in English or Spanish. */
export function EmergencyAssistant({
  token,
  documents,
  canOpenFiles,
  initialLang = "en",
}: {
  token: string;
  documents: PublicSdsDocument[];
  canOpenFiles: boolean;
  /** From the phone's Accept-Language header. */
  initialLang?: GuideLanguage;
}) {
  const [lang, setLang] = useState<GuideLanguage>(initialLang);
  const [situation, setSituation] = useState<Situation | null>(null);
  const [pick, setPick] = useState<Pick | null>(null);
  const [query, setQuery] = useState("");
  const t = EMERGENCY_TEXT[lang];

  const products = useMemo(() => {
    if (!situation) return [];
    const q = query.trim().toLowerCase();
    const ranked = rankProducts(documents, situation);
    return q ? ranked.filter((d) => [d.product_name, d.manufacturer].some((v) => v?.toLowerCase().includes(q))) : ranked;
  }, [documents, situation, query]);

  const reset = () => {
    setSituation(null);
    setPick(null);
    setQuery("");
  };

  return (
    <section
      aria-labelledby="what-happened"
      lang={lang}
      className="rounded-2xl border border-red-200 bg-white p-4 shadow-sm shadow-red-100"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="what-happened" className="flex items-center gap-2 text-lg font-semibold text-red-800">
            <ShieldAlert className="size-5" />
            {t.title}
          </h2>
          {!situation && <p className="mt-0.5 text-sm text-slate-600">{t.subtitle}</p>}
        </div>
        <div className="flex shrink-0 rounded-full bg-slate-100 p-0.5 text-xs font-semibold" role="group" aria-label="Language">
          {(["en", "es"] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLang(l)}
              aria-pressed={lang === l}
              className={cn("rounded-full px-2.5 py-1", lang === l ? "bg-white text-slate-900 shadow-sm" : "text-slate-500")}
            >
              {l === "en" ? "EN" : "ES"}
            </button>
          ))}
        </div>
      </div>

      {!situation && (
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {SITUATIONS.map((s) => {
            const Icon = ICONS[s];
            return (
              <button
                key={s}
                type="button"
                onClick={() => setSituation(s)}
                className="flex min-h-16 items-center gap-2.5 rounded-xl border border-red-100 bg-red-50 px-3 py-3 text-left text-[15px] font-semibold text-red-900 active:bg-red-100"
              >
                <Icon className="size-5 shrink-0 text-red-700" />
                {t[s]}
              </button>
            );
          })}
        </div>
      )}

      {situation && !pick && (
        <div className="mt-3">
          <button type="button" onClick={reset} className="inline-flex items-center gap-1 text-sm font-medium text-slate-600">
            <ArrowLeft className="size-4" />
            {t.back}
          </button>
          <p className="mt-2 text-[15px] font-semibold text-slate-900">
            {t[situation]} · {t.whichProduct}
          </p>
          {documents.length > 6 && (
            <label className="relative mt-2 block">
              <span className="sr-only">{t.search}</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.search}
                className="h-11 w-full rounded-xl border border-slate-200 pr-3 pl-9 text-base outline-none focus:border-primary"
              />
            </label>
          )}
          <ul className="mt-2 max-h-[55vh] space-y-1.5 overflow-y-auto">
            {products.map((d) => (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => setPick({ situation, doc: d })}
                  className="flex w-full items-center gap-3 rounded-xl border border-slate-200 px-3 py-2.5 text-left active:bg-slate-50"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-slate-900">{d.product_name ?? "—"}</span>
                    <span className="block truncate text-xs text-slate-500">{d.manufacturer ?? ""}</span>
                  </span>
                  <span className="flex shrink-0 gap-0.5">
                    {d.pictograms.slice(0, 3).map((p) => (
                      <GhsDiamond key={p} code={p as GhsCode} className="size-5" />
                    ))}
                  </span>
                </button>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={() => setPick({ situation, doc: "unknown" })}
                className="w-full rounded-xl border border-dashed border-slate-300 px-3 py-2.5 text-left text-sm font-medium text-slate-600"
              >
                {t.other}
              </button>
            </li>
          </ul>
        </div>
      )}

      {pick && <Steps pick={pick} lang={lang} token={token} canOpenFiles={canOpenFiles} onReset={reset} onBack={() => setPick(null)} />}
    </section>
  );
}

function Steps({
  pick,
  lang,
  token,
  canOpenFiles,
  onReset,
  onBack,
}: {
  pick: Pick;
  lang: GuideLanguage;
  token: string;
  canOpenFiles: boolean;
  onReset: () => void;
  onBack: () => void;
}) {
  const t = EMERGENCY_TEXT[lang];
  const { situation, doc } = pick;
  const known = doc !== "unknown" ? doc : null;
  const guide = known ? situationSteps(known.emergency_guide, situation, lang) : null;
  const sectionNumber = SITUATION_SECTION[situation];
  // Before the guide is prepared, fall back to the SDS section summary itself (English, as written).
  const fallback = known && !known.emergency_guide ? known.sections.find((s) => s.number === sectionNumber) : undefined;
  const eyewash = known && (situation === "eyes" || situation === "skin") && needsEyewash(known.pictograms);
  const isMedical = situation !== "spill" && situation !== "fire";

  return (
    <div className="mt-3">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-sm font-medium text-slate-600">
        <ArrowLeft className="size-4" />
        {t.back}
      </button>
      <p className="mt-2 text-xs font-semibold tracking-wide text-red-700 uppercase">{t[situation]}</p>
      <h3 className="text-lg font-semibold text-slate-900">{known?.product_name ?? t.other}</h3>

      {eyewash && <p className="mt-3 rounded-xl bg-red-600 px-3 py-2.5 text-sm font-semibold text-white">{t.eyewash}</p>}

      <div className="mt-3">
        <p className="text-sm font-semibold text-slate-900">{t.steps}</p>
        {guide ? (
          <ol className="mt-2 space-y-2">
            {guide.steps.map((step, i) => (
              <li key={i} className="flex gap-3 text-[16px] leading-snug text-slate-900">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-red-100 text-sm font-bold text-red-800">
                  {i + 1}
                </span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
        ) : fallback ? (
          <p className="mt-2 text-[15px] leading-relaxed text-slate-800" lang="en">
            {fallback.summary}
          </p>
        ) : (
          <p className="mt-2 text-[15px] leading-relaxed text-slate-800">{known ? t.noSteps : t.unknownProduct}</p>
        )}
        {guide && isMedical && <p className="mt-3 text-sm font-medium text-slate-800">{t[guide.medical]}</p>}
      </div>

      {situation === "spill" && known && known.ppe.length > 0 && (
        <div className="mt-3">
          <p className="text-sm font-semibold text-slate-900">{t.wear}</p>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {known.ppe.map((p) => (
              <li key={p} className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-medium text-sky-800 ring-1 ring-sky-100" lang="en">
                {p}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-2">
        <a href="tel:911" className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-3 py-3 text-sm font-semibold text-white">
          <Phone className="size-4" />
          {t.call911}
        </a>
        <a
          href={`tel:${POISON_HELP_LINE.tel}`}
          className="flex flex-col items-center justify-center rounded-xl bg-white px-3 py-2 text-red-800 ring-1 ring-red-200"
        >
          <span className="text-[11px] font-medium">{t.poisonHelp}</span>
          <span className="text-sm font-semibold tabular">{POISON_HELP_LINE.display}</span>
        </a>
        {known?.emergency_phone && (
          <a
            href={`tel:${known.emergency_phone.replace(/[^\d+]/g, "")}`}
            className="col-span-2 flex items-center justify-center gap-3 rounded-xl bg-red-50 px-3 py-2 text-red-800"
          >
            <Phone className="size-4 shrink-0" />
            <span className="flex flex-col text-left">
              <span className="text-[11px] font-medium">{t.manufacturer}</span>
              <span className="text-sm font-semibold whitespace-nowrap tabular">{known.emergency_phone}</span>
            </span>
          </a>
        )}
      </div>

      <p className="mt-3 text-sm text-slate-600">{t.tellManager}</p>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        {known ? (
          <p className="text-xs text-slate-500">
            {t.fromSds} · {t.section} {sectionNumber}
            {situation === "spill" ? `, 8` : ""}
          </p>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-3">
          {known && known.document_type !== "label" && canOpenFiles && (
            <a
              href={`/c/${token}/sds/${known.id}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary"
            >
              {t.openSds}
              <ExternalLink className="size-3.5" />
            </a>
          )}
          <button type="button" onClick={onReset} className="text-xs font-semibold text-slate-600">
            {t.startOver}
          </button>
        </div>
      </div>
    </div>
  );
}
