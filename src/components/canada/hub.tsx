import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2, FileText, Languages, QrCode, ShieldCheck, Tag, GraduationCap, Receipt, ClipboardCheck } from "lucide-react";

import { signupHref } from "@/components/canada/shell";
import { PLANS } from "@/config/pricing";
import { AhaDemo } from "@/components/marketing/aha-demo";
import { ClinicGallery } from "@/components/marketing/clinic-gallery";
import { ProductVideo } from "@/components/marketing/product-video";
import { WaterCluster } from "@/components/marketing/water/water-cluster";
import { FaqList } from "@/components/marketing/faq-list";
import { PictogramImage } from "@/components/marketing/ghs-pictogram";
import { Eyebrow, SectionHeading } from "@/components/marketing/section-heading";
import { CANADA_TEXT, PROVINCE_ORDER, canadaPath, type CanadaLocale } from "@/features/canada/content";
import { WHMIS_RULES } from "@/features/readiness/whmis-rules";

const FEATURE_ICONS = [FileText, QrCode, Tag, GraduationCap, Receipt, ClipboardCheck];

/** Landing page of /ca (English) and /fr (French). Server-rendered, no client JavaScript. */
export function CanadaHub({ locale }: { locale: CanadaLocale }) {
  const t = CANADA_TEXT[locale];
  return (
    <>
      <section className="hero-wash relative">
        <div className="mx-auto grid max-w-6xl items-center px-4 sm:px-6 lg:min-h-[min(760px,calc(100svh-68px))] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="relative z-10 max-w-[640px] pt-4 pb-16 lg:py-16">
            <p className="inline-block border-b-[1.5px] border-current pb-0.5 text-[15px] font-semibold text-primary">{t.hub.eyebrow}</p>
            <h1 className="mt-7 text-[2.5rem] leading-[1.06] font-bold tracking-[-0.025em] text-balance text-slate-950 sm:text-[3.3rem] lg:text-[3.6rem]">
              {t.hub.h1}
            </h1>
            <p className="mt-6 max-w-[34em] text-lg leading-relaxed text-slate-600 sm:text-xl">{t.hub.lead}</p>
            <p className="mt-2.5 text-lg text-slate-600 sm:text-xl">{t.hub.sub}</p>
            <div className="mt-9 flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7">
              <Link
                href={signupHref(locale)}
                className="btn-glow inline-flex h-14 items-center justify-center gap-3 rounded-md px-7 text-[17px] font-semibold whitespace-nowrap"
              >
                {t.hub.ctaPrimary}
                <ArrowUpRight aria-hidden="true" className="size-[18px]" />
              </Link>
              <Link
                href="#provinces"
                className="inline-flex w-fit items-center gap-2 border-b-[1.5px] border-slate-200 pb-1.5 text-[17px] font-semibold whitespace-nowrap text-slate-950 transition-colors hover:border-slate-950"
              >
                {t.hub.ctaSecondary}
                <ArrowRight aria-hidden="true" className="size-[17px]" />
              </Link>
            </div>
            <ul className="mt-9 grid gap-2.5 text-[15px] text-slate-600">
              {t.hub.proof.map((p) => (
                <li key={p} className="flex items-center gap-2.5">
                  <CheckCircle2 aria-hidden="true" className="size-[18px] shrink-0 text-success" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
          <WaterCluster
            labels={t.animation}
            className="order-first -mx-4 h-[min(64vw,440px)] sm:-mx-6 lg:order-none lg:mx-0 lg:-mr-6 lg:h-full lg:min-h-[620px]"
          />
        </div>
      </section>

      <div id="demo" className="scroll-mt-20">
        <AhaDemo text={t.aha} ctaHref={signupHref(locale)} />
      </div>

      <section className="band-pearl py-20 sm:py-28">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow={t.demo.eyebrow} title={t.demo.title} description={t.demo.description} />
            <ol className="mt-10 space-y-6">
              {t.demo.steps.map((step, i) => {
                const Icon = [Languages, FileText, ShieldCheck][i];
                return (
                  <li key={step.title} className="flex gap-4">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-primary shadow-sm ring-1 ring-slate-200/80">
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    <div>
                      <h3 className="text-lg font-semibold text-slate-950">{step.title}</h3>
                      <p className="mt-1 text-[15px] leading-relaxed text-slate-600">{step.body}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
            <p className="mt-8 text-sm text-slate-500">{t.demo.note}</p>
          </div>
          <SdsCard locale={locale} />
        </div>
      </section>

      {t.french ? (
        <section className="border-t border-slate-200/70 bg-white py-20 sm:py-28">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHeading eyebrow={t.french.eyebrow} title={t.french.title} description={t.french.description} />
            <ul className="mt-14 grid gap-6 sm:grid-cols-2">
              {t.french.items.map((item) => (
                <li key={item.title} className="flex gap-4 rounded-2xl bg-white p-7 ring-1 ring-slate-200/80">
                  <Languages aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
                  <div>
                    <h3 className="text-lg font-semibold text-slate-950">{item.title}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{item.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <ClinicGallery text={t.gallery} />

      <section id="provinces" className="scroll-mt-20 border-t border-slate-200/70 bg-white py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading eyebrow={t.coverage.eyebrow} title={t.coverage.title} description={t.coverage.description} />
          <ul className="mt-14 grid gap-6 md:grid-cols-3">
            {PROVINCE_ORDER.map((p) => {
              const prov = t.provinces[p];
              return (
                <li key={p}>
                  <Link
                    href={canadaPath(locale, p)}
                    className="group flex h-full flex-col rounded-2xl p-7 ring-1 ring-slate-200/80 transition-shadow hover:shadow-lg hover:shadow-slate-200/70 focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none"
                  >
                    <span className="text-xl font-semibold text-slate-950">{prov.name}</span>
                    <span className="mt-1 text-sm font-medium text-primary">
                      {t.coverage.enforcedBy}
                      {prov.inspector}
                    </span>
                    <span className="mt-4 flex-1 text-[15px] leading-relaxed text-slate-600">{prov.highlight}</span>
                    <span className="mt-5 text-sm text-slate-500">{prov.law}</span>
                    <span className="mt-2 text-sm font-medium text-slate-700">{t.coverage.points(WHMIS_RULES[p].length)}</span>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-[15px] font-semibold text-slate-950 group-hover:text-primary">
                      {t.coverage.cta}
                      <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="band-pearl py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading eyebrow={t.features.eyebrow} title={t.features.title} />
          <ul className="mt-14 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {t.features.items.map((f, i) => {
              const Icon = FEATURE_ICONS[i];
              return (
                <li key={f.title}>
                  <span className="flex size-10 items-center justify-center rounded-xl bg-white text-primary shadow-sm ring-1 ring-slate-200/80">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-slate-950">{f.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{f.body}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {locale === "en" ? (
        <div className="border-t border-slate-200/70 bg-white">
          <ProductVideo />
        </div>
      ) : null}

      <section id="pricing" className="scroll-mt-20 border-t border-slate-200/70 bg-white py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading eyebrow={t.pricing.eyebrow} title={t.pricing.title} description={t.pricing.note} />
          <ul className="mt-12 grid gap-5 lg:grid-cols-3 lg:items-stretch">
            {PLANS.map((plan, i) => (
              <li
                key={plan.id}
                className={
                  plan.featured
                    ? "flex flex-col rounded-3xl bg-white p-8 shadow-lg shadow-sky-900/10 ring-2 ring-sky-400"
                    : "card-soft flex flex-col rounded-3xl p-8"
                }
              >
                <p className="flex flex-wrap items-center gap-2 text-lg font-semibold text-slate-900">
                  {t.pricing.plans[i]?.name}
                  {plan.featured ? (
                    <span className="rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold text-white">{t.pricing.popular}</span>
                  ) : null}
                </p>
                <p className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-5xl font-bold tracking-tight text-slate-950">
                    {locale === "fr" ? `${plan.monthlyCad}\u00a0$` : `$${plan.monthlyCad}`}
                  </span>
                  <span className="text-[15px] text-slate-500">{plan.locations > 1 ? t.pricing.perGroup : t.pricing.per}</span>
                </p>
                <p className="mt-4 flex-1 text-[15px] leading-relaxed text-slate-600">{t.pricing.plans[i]?.blurb}</p>
                <Link
                  href={signupHref(locale)}
                  className={
                    plan.featured
                      ? "btn-glow mt-8 inline-flex h-13 w-full items-center justify-center gap-2 rounded-md px-6 text-base font-semibold"
                      : "mt-8 inline-flex h-13 w-full items-center justify-center gap-2 rounded-md bg-white px-6 text-base font-semibold text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50"
                  }
                >
                  {t.pricing.cta}
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-center text-[15px] font-medium text-emerald-700">{t.pricing.annual}</p>
          <p className="mt-2 text-center text-sm text-slate-500">{t.pricing.included}</p>
        </div>
      </section>

      <section id="faq" className="band-pearl scroll-mt-20 py-20 sm:py-28">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <SectionHeading eyebrow={t.faq.eyebrow} title={t.faq.title} />
          <FaqList items={t.faq.items} />
        </div>
      </section>

      <FinalBand locale={locale} />
    </>
  );
}

export function FinalBand({ locale }: { locale: CanadaLocale }) {
  const t = CANADA_TEXT[locale];
  return (
    <section className="bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
        <h2 className="text-[2.1rem] leading-[1.1] font-bold tracking-[-0.025em] text-balance text-slate-950 sm:text-[2.7rem]">{t.final.title}</h2>
        <p className="mt-5 text-lg text-slate-600">{t.final.body}</p>
        <Link
          href={signupHref(locale)}
          className="btn-glow mt-9 inline-flex h-14 items-center justify-center gap-3 rounded-md px-7 text-[17px] font-semibold"
        >
          {t.final.cta}
          <ArrowUpRight aria-hidden="true" className="size-[18px]" />
        </Link>
      </div>
    </section>
  );
}

/** The demo SDS record, as the review screen shows it. */
function SdsCard({ locale }: { locale: CanadaLocale }) {
  const s = CANADA_TEXT[locale].demo.sds;
  return (
    <figure className="card-soft relative mx-auto w-full max-w-md overflow-hidden rounded-3xl shadow-[0_30px_70px_-35px_rgb(15_23_42/0.35)]">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5">
        <span className="flex min-w-0 items-center gap-2 text-[13px] text-slate-600">
          <FileText aria-hidden="true" className="size-4 shrink-0 text-slate-400" />
          <span className="truncate">{s.fileName}</span>
        </span>
        <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200">{s.languages}</span>
      </div>
      <div className="px-6 py-6">
        <Eyebrow className="text-[13px]">{s.supplier}</Eyebrow>
        <p className="mt-1.5 text-xl font-semibold text-slate-950">{s.product}</p>
        <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-slate-500">{s.signalWordLabel}</dt>
            <dd className="mt-0.5 font-bold text-red-700 uppercase">{s.signalWord}</dd>
          </div>
          <div>
            <dt className="text-slate-500">{s.revisedLabel}</dt>
            <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">{s.revised}</dd>
          </div>
        </dl>
        <div className="mt-5 flex gap-2">
          <PictogramImage code="GHS02" label={s.pictogramLabels.GHS02} className="size-12" />
          <PictogramImage code="GHS07" label={s.pictogramLabels.GHS07} className="size-12" />
        </div>
        <p className="mt-5 text-sm text-slate-500">{s.hazardsLabel}</p>
        <ul className="mt-1.5 space-y-1 text-[14.5px] text-slate-800">
          {s.hazards.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
        <dl className="mt-5 grid gap-3 border-t border-slate-100 pt-5 text-sm">
          <div className="flex gap-3">
            <dt className="w-14 shrink-0 text-slate-500">{s.ppeLabel}</dt>
            <dd className="text-slate-800">{s.ppe}</dd>
          </div>
          <div className="flex gap-3">
            <dt className="w-14 shrink-0 text-slate-500">{s.firstAidLabel}</dt>
            <dd className="text-slate-800">{s.firstAid}</dd>
          </div>
        </dl>
      </div>
      <figcaption className="flex items-center justify-between gap-3 border-t border-slate-100 bg-emerald-50/60 px-6 py-3.5 text-[13px]">
        <span className="font-medium text-emerald-800">{s.cas}</span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800">
          <CheckCircle2 aria-hidden="true" className="size-4" />
          {s.status}
        </span>
      </figcaption>
    </figure>
  );
}
