import Link from "next/link";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";

import { signupHref } from "@/components/canada/shell";
import { PictogramImage } from "@/components/marketing/ghs-pictogram";
import { CANADA_TEXT, canadaPath, type CanadaLocale } from "@/features/canada/content";
import { PICTOGRAMS_TEXT, pictogramContent } from "@/features/canada/pictograms";

/** "2026-12-09" → "9 décembre 2026" / "December 9, 2026", in the Canadian format of the page. */
function longDate(iso: string, locale: CanadaLocale) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale === "fr" ? "fr-CA" : "en-CA", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** The WHMIS pictograms guide. Server-rendered, no client JavaScript. */
export function PictogramsGuide({ locale }: { locale: CanadaLocale }) {
  const t = PICTOGRAMS_TEXT[locale];
  const c = pictogramContent(locale);
  return (
    <article className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-20">
      <nav aria-label={locale === "fr" ? "Fil d'Ariane" : "Breadcrumb"} className="text-sm text-slate-500">
        <Link href={canadaPath(locale)} className="hover:text-slate-900">
          {CANADA_TEXT[locale].nav.home}
        </Link>
        <span aria-hidden="true"> / </span>
        <span>{t.breadcrumb}</span>
      </nav>

      <p className="mt-8 text-[15px] font-semibold text-primary">{t.eyebrow}</p>
      <h1 className="mt-3 text-[2.3rem] leading-[1.1] font-bold tracking-[-0.02em] text-balance text-slate-950 sm:text-5xl">{t.h1}</h1>
      <p className="mt-6 text-lg leading-relaxed text-slate-600">{t.lead}</p>
      <p className="mt-4 text-lg leading-relaxed text-slate-600">{c.howToRead}</p>

      <h2 className="mt-14 text-2xl font-bold text-slate-950">{t.listHeading}</h2>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {c.items.map((p) => (
          <li key={p.code} className="card-soft flex gap-4 rounded-2xl p-5">
            <PictogramImage code={p.code} label={p.name} className="size-16" />
            <div>
              <h3 className="text-[17px] font-semibold text-slate-950">{p.name}</h3>
              <p className="mt-1 text-[15px] leading-relaxed text-slate-600">{p.meaning}</p>
            </div>
          </li>
        ))}
      </ul>

      <h2 className="mt-14 text-2xl font-bold text-slate-950">{t.signalHeading}</h2>
      <p className="mt-4 text-lg text-slate-600">{t.signalText}</p>
      <ul className="mt-3 list-disc space-y-1.5 pl-6 text-lg text-slate-600">
        {c.signal.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>

      <h2 className="mt-14 text-2xl font-bold text-slate-950">{t.limitsHeading}</h2>
      {c.limits.map((s) => (
        <p key={s} className="mt-4 text-lg leading-relaxed text-slate-600">
          {s}
        </p>
      ))}

      <section className="card-soft mt-14 rounded-2xl p-6 sm:p-8">
        <h2 className="text-2xl font-bold text-slate-950">{t.clinicHeading}</h2>
        <ul className="mt-5 space-y-3">
          {t.clinic.map((s) => (
            <li key={s} className="flex gap-3 text-[16px] leading-relaxed text-slate-700">
              <CheckCircle2 aria-hidden="true" className="mt-1 size-[18px] shrink-0 text-success" />
              {s}
            </li>
          ))}
        </ul>
        <Link
          href={signupHref(locale)}
          className="btn-glow mt-7 inline-flex h-12 items-center gap-2.5 rounded-md px-6 text-[16px] font-semibold"
        >
          {t.cta}
          <ArrowUpRight aria-hidden="true" className="size-[17px]" />
        </Link>
      </section>

      <footer className="mt-14 border-t border-slate-200 pt-6 text-sm text-slate-500">
        <p className="font-semibold text-slate-700">{t.sourcesHeading}</p>
        <ul className="mt-2 space-y-1">
          {t.sources.map((s) => (
            <li key={s.href}>
              <a href={s.href} rel="noopener" className="underline underline-offset-2 hover:text-slate-900">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-3">
          {t.reviewed} {longDate(c.reviewedOn, locale)}.
        </p>
      </footer>
    </article>
  );
}
