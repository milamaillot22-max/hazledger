import Link from "next/link";
import { ArrowRight, BadgeCheck, ExternalLink, UserCheck } from "lucide-react";

import { FinalBand } from "@/components/canada/hub";
import { signupHref } from "@/components/canada/shell";
import { SectionHeading } from "@/components/marketing/section-heading";
import { CANADA_TEXT, PROVINCE_ORDER, canadaPath, type CanadaLocale } from "@/features/canada/content";
import { trainingAnswers, trainingHeading } from "@/features/canada/training-answers";
import type { RuleArea } from "@/features/readiness/rules";
import { WHMIS_NOTES, WHMIS_RULES, WHMIS_REVIEWED_ON, WHMIS_SOURCES, type WhmisProvince } from "@/features/readiness/whmis-rules";
import { WHMIS_NOTES_FR, WHMIS_SOURCES_FR, citationFr, rulesInFrench } from "@/features/readiness/whmis-rules-fr";

const AREA_ORDER: RuleArea[] = ["chemicals", "sds", "labels", "training", "emergency", "program"];

/** The province's rules in the page language, grouped by area. Same source as the inspection check. */
export function provinceRules(locale: CanadaLocale, province: WhmisProvince) {
  const rules = locale === "fr" ? rulesInFrench(WHMIS_RULES[province], province) : [...WHMIS_RULES[province]];
  return AREA_ORDER.map((area) => ({ area, rules: rules.filter((r) => r.area === area) })).filter((g) => g.rules.length > 0);
}

export function CanadaProvince({ locale, province }: { locale: CanadaLocale; province: WhmisProvince }) {
  const t = CANADA_TEXT[locale];
  const p = t.provinces[province];
  const groups = provinceRules(locale, province);
  const note = locale === "fr" ? WHMIS_NOTES_FR[province] : WHMIS_NOTES[province].text;
  const noteCite = locale === "fr" ? citationFr(WHMIS_NOTES[province].citation) : WHMIS_NOTES[province].citation;
  const sources = locale === "fr" ? WHMIS_SOURCES_FR[province] : WHMIS_SOURCES[province];
  const colon = locale === "fr" ? " : " : ": ";

  return (
    <>
      <section className="hero-wash">
        <div className="mx-auto max-w-4xl px-4 pt-10 pb-16 sm:px-6 sm:pt-14 sm:pb-20">
          <nav aria-label={locale === "fr" ? "Fil d'Ariane" : "Breadcrumb"} className="text-sm text-slate-500">
            <ol className="flex items-center gap-2">
              <li>
                <Link href={canadaPath(locale)} className="hover:text-slate-900">
                  {t.province.breadcrumb}
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="font-medium text-slate-700">
                {p.name}
              </li>
            </ol>
          </nav>
          <p className="mt-8 inline-block border-b-[1.5px] border-current pb-0.5 text-[15px] font-semibold text-primary">{p.law}</p>
          <h1 className="mt-6 text-[2.4rem] leading-[1.06] font-bold tracking-[-0.025em] text-balance text-slate-950 sm:text-[3.2rem]">{p.h1}</h1>
          <p className="mt-6 text-lg leading-relaxed text-slate-600 sm:text-xl">{p.intro}</p>
          <p className="mt-4 text-lg leading-relaxed font-medium text-slate-900 sm:text-xl">{p.highlight}</p>
          <Link
            href={signupHref(locale)}
            className="btn-glow mt-9 inline-flex h-14 items-center justify-center gap-3 rounded-md px-7 text-[17px] font-semibold"
          >
            {t.hub.ctaPrimary}
            <ArrowRight aria-hidden="true" className="size-[18px]" />
          </Link>
        </div>
      </section>

      <section id="training" className="scroll-mt-20 border-t border-slate-200/70 bg-white pt-16 sm:pt-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <SectionHeading eyebrow={t.province.areas.training} title={trainingHeading(locale, province)} />
          <dl className="mt-10 grid gap-x-12 gap-y-10 sm:grid-cols-2">
            {trainingAnswers(locale, province).map((item) => (
              <div key={item.q}>
                <dt className="text-[17px] font-semibold text-slate-950">{item.q}</dt>
                <dd className="mt-2 text-[15px] leading-relaxed text-slate-600">
                  {item.a}
                  <span className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm">
                    {item.citations.map((c) => (
                      <a key={c.ref} href={c.url} rel="noopener" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                        {c.ref}
                        <ExternalLink aria-hidden="true" className="size-3" />
                      </a>
                    ))}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <SectionHeading eyebrow={t.province.rulesEyebrow} title={t.province.rulesTitle} description={t.province.rulesDescription} />
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <BadgeCheck aria-hidden="true" className="size-4 text-success" />
              {t.province.automatic}{colon}{t.province.automaticHint}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <UserCheck aria-hidden="true" className="size-4 text-primary" />
              {t.province.confirmed}{colon}{t.province.confirmedHint}
            </span>
          </div>

          {groups.map((g) => (
            <div key={g.area} className="mt-12">
              <h2 className="text-sm font-semibold tracking-[0.08em] text-slate-500 uppercase">{t.province.areas[g.area]}</h2>
              <ul className="mt-4 divide-y divide-slate-100 rounded-2xl ring-1 ring-slate-200/80">
                {g.rules.map((r) => (
                  <li key={r.id} className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <h3 className="text-[17px] font-semibold text-slate-950">{r.title}</h3>
                      <span
                        className={
                          r.kind === "auto"
                            ? "shrink-0 rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100"
                            : "shrink-0 rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-sky-700 ring-1 ring-sky-100"
                        }
                      >
                        {r.kind === "auto" ? t.province.automatic : t.province.confirmed}
                      </span>
                    </div>
                    <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{r.requirement}</p>
                    <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm">
                      <span className="text-slate-500">{t.province.citation}</span>
                      {r.citations.map((c) => (
                        <a
                          key={c.ref}
                          href={c.url}
                          rel="noopener"
                          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                        >
                          {c.ref}
                          <ExternalLink aria-hidden="true" className="size-3" />
                        </a>
                      ))}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="mt-12 rounded-2xl bg-slate-50 p-6 text-[15px] leading-relaxed text-slate-700 ring-1 ring-slate-200/70">
            {note}{" "}
            <a href={noteCite.url} rel="noopener" className="font-medium text-primary hover:underline">
              {noteCite.ref}
            </a>
          </div>

          <div className="mt-10 grid gap-8 sm:grid-cols-2">
            <div>
              <h2 className="text-base font-semibold text-slate-950">{t.province.sources}</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {sources.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} rel="noopener" className="inline-flex items-start gap-1.5 text-primary hover:underline">
                      {s.label}
                      <ExternalLink aria-hidden="true" className="mt-0.5 size-3 shrink-0" />
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm text-slate-500">{t.province.checkedOn(WHMIS_REVIEWED_ON)}</p>
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-950">{t.province.otherProvinces}</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {PROVINCE_ORDER.filter((o) => o !== province).map((o) => (
                  <li key={o}>
                    <Link href={canadaPath(locale, o)} className="inline-flex items-center gap-1.5 font-medium text-slate-900 hover:text-primary">
                      {t.provinces[o].name}
                      <ArrowRight aria-hidden="true" className="size-3.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <FinalBand locale={locale} />
    </>
  );
}
