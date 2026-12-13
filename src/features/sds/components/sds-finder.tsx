"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, ExternalLink, FileSearch, Loader2, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { importFoundSdsAction, searchSdsAction, type FinderState, type ImportState } from "@/features/sds/finder/actions";
import type { FoundSds } from "@/features/sds/finder/parse";
import { formatDay } from "@/lib/i18n/format";
import { messagesFor, type UiLocale } from "@/lib/i18n/messages";

const FIELD =
  "h-11 rounded-xl border-slate-200 bg-white px-3.5 text-[15px] shadow-xs focus-visible:border-primary focus-visible:ring-sky-100";

function Pending({ label, busy, icon }: { label: string; busy: string; icon: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <div className="flex flex-col gap-2">
      <Button type="submit" size="lg" disabled={pending} className="self-start">
        {pending ? <Loader2 data-icon="inline-start" className="animate-spin" /> : icon}
        {label}
      </Button>
      {pending ? <p className="text-sm text-slate-500" role="status">{busy}</p> : null}
    </div>
  );
}

function Candidate({ c, product, locale, country }: { c: FoundSds; product: string; locale: UiLocale; country: string }) {
  const m = messagesFor(locale).finder;
  const [state, action] = useActionState<ImportState, FormData>(importFoundSdsAction, { status: "idle" });
  const host = new URL(c.url).hostname.replace(/^www\./, "");
  return (
    <li className="rounded-xl border border-slate-200/80 bg-white p-4">
      <p className="text-[15px] font-medium text-slate-900">{c.product_name ?? product}</p>
      <p className="mt-0.5 text-sm text-slate-600">
        {[c.manufacturer, `${m.source[c.source]} · ${host}`, c.revision_date ? m.revised(formatDay(c.revision_date, country)) : null]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <form action={action} className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-4">
        <input type="hidden" name="url" value={c.url} />
        <input type="hidden" name="product" value={product} />
        <Pending label={m.import} busy={m.importing} icon={<FileSearch data-icon="inline-start" />} />
        <a href={c.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-1 text-sm font-medium text-slate-600 hover:text-primary">
          {m.open}
          <ExternalLink className="size-3.5" />
        </a>
      </form>
      {state.status === "error" ? (
        <p className="mt-2 flex items-center gap-1.5 text-sm text-red-700">
          <AlertCircle className="size-4" />
          {state.message}
        </p>
      ) : null}
    </li>
  );
}

/** Find the official SDS by product name (web search), then scan the chosen PDF for review. */
export function SdsFinder({ locale = "en", country = "US", product = "", manufacturer = "" }: { locale?: UiLocale; country?: string; product?: string; manufacturer?: string }) {
  const m = messagesFor(locale).finder;
  const [state, action] = useActionState<FinderState, FormData>(searchSdsAction, { status: "idle" });
  const values = state.status === "results" || state.status === "none" ? state : { product, manufacturer };

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-6" aria-labelledby="sds-finder-title">
      <h2 id="sds-finder-title" className="flex items-center gap-2 text-base font-semibold text-slate-900">
        <Search className="size-4 text-primary" />
        {m.title}
      </h2>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{m.intro}</p>
      <form action={action} className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="finder-product">{m.product}</Label>
          <Input id="finder-product" name="product" required minLength={2} maxLength={200} defaultValue={values.product} placeholder={m.productPlaceholder} className={FIELD} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="finder-manufacturer">{m.manufacturer}</Label>
          <Input id="finder-manufacturer" name="manufacturer" maxLength={200} defaultValue={values.manufacturer} placeholder={m.manufacturerPlaceholder} className={FIELD} />
        </div>
        <div className="sm:col-span-2">
          <Pending label={m.search} busy={m.searching} icon={<Search data-icon="inline-start" />} />
        </div>
      </form>

      {state.status === "error" ? (
        <p className="mt-4 flex items-center gap-1.5 text-sm text-red-700">
          <AlertCircle className="size-4" />
          {state.message}
        </p>
      ) : null}
      {state.status === "none" ? (
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
          <p className="text-sm font-semibold text-amber-900">{m.noneTitle}</p>
          <p className="mt-1 text-sm text-amber-900/80">{m.noneBody}</p>
        </div>
      ) : null}
      {state.status === "results" ? (
        <div className="mt-5">
          <h3 className="text-sm font-semibold text-slate-900">{m.resultsTitle}</h3>
          <ul className="mt-3 space-y-3">
            {state.candidates.map((c) => (
              <Candidate key={c.url} c={c} product={state.product} locale={locale} country={country} />
            ))}
          </ul>
        </div>
      ) : null}
      <p className="mt-4 text-xs text-slate-500">{m.review}</p>
    </section>
  );
}
