import type { Metadata } from "next";
import Link from "next/link";

import { FinalCta } from "@/components/marketing/final-cta";
import { PageBackdrop } from "@/components/marketing/page-backdrop";
import { routes, siteConfig, SHARE_IMAGE } from "@/config/site";
import { PILLAR_SLUG } from "@/features/blog/guides";
import { absoluteUrl, jsonLd } from "@/lib/seo";

const TITLE = "About HazLedger and our editorial policy";
const DESCRIPTION =
  "Why HazLedger exists, who it is for, how we protect clinic data, and the editorial standards behind our OSHA Hazard Communication guides.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: routes.about },
  openGraph: { url: routes.about, title: `${TITLE} | ${siteConfig.name}`, description: DESCRIPTION, siteName: siteConfig.name, type: "website", locale: "en_US", images: [SHARE_IMAGE] },
};

const SOURCES = [
  "OSHA standards in 29 CFR, quoted from osha.gov or the eCFR.",
  "OSHA letters of interpretation, enforcement directives and the Field Operations Manual.",
  "Federal Register final rules, for effective and compliance dates.",
  "CDC, NIOSH and FDA guidance where a topic goes beyond OSHA (disinfection, exposure limits).",
];

export default function AboutPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: TITLE,
          url: absoluteUrl(routes.about),
          about: { "@id": absoluteUrl("/#organization") },
        })}
      />
      <section className="relative overflow-hidden bg-white">
        <PageBackdrop />
        <div className="relative mx-auto max-w-3xl px-4 pt-16 pb-12 sm:px-6 sm:pt-24">
          <p className="text-sm font-semibold text-primary">About</p>
          <h1 className="mt-3 text-4xl leading-[1.08] font-semibold tracking-[-0.035em] text-slate-950 sm:text-6xl">
            Compliance that fits a clinic&apos;s day.
          </h1>
          <p className="mt-6 text-xl leading-relaxed text-slate-500">
            Small practices carry the same OSHA hazard communication duties as large employers, without a safety department.{" "}
            {siteConfig.name} exists to make the most time-consuming part, a current and accessible SDS library, take an
            afternoon instead of a season.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-3xl space-y-14 px-4 pb-20 sm:px-6">
        <section aria-labelledby="who">
          <h2 id="who" className="text-2xl font-semibold tracking-[-0.025em] text-slate-950">Who we build for</h2>
          <p className="mt-4 text-[17px] leading-[1.75] text-slate-700">
            Practice owners and office managers at US medical clinics and ambulatory surgery centers, veterinary practices and
            dental offices: the person who is told &quot;you&apos;re in charge of OSHA&quot; on top of everything else. Every
            feature is judged by one question: does it help that person answer an inspector, or an employee who has just
            been splashed, faster?
          </p>
        </section>

        <section aria-labelledby="data">
          <h2 id="data" className="text-2xl font-semibold tracking-[-0.025em] text-slate-950">How we handle your data</h2>
          <p className="mt-4 text-[17px] leading-[1.75] text-slate-700">
            Clinic data is hosted in a US region, encrypted at rest (AES-256) and in transit (TLS), and isolated per clinic with
            row-level security. We store your SDS documents and the people who added and confirmed them; we do not need, and do
            not ask for, patient information. Details are in our <Link href={routes.privacy} className="font-medium text-primary hover:underline">Privacy Policy</Link>.
          </p>
        </section>

        <section aria-labelledby="editorial-policy" id="editorial-policy" className="scroll-mt-24">
          <h2 id="editorial-policy-title" className="text-2xl font-semibold tracking-[-0.025em] text-slate-950">Editorial policy</h2>
          <p className="mt-4 text-[17px] leading-[1.75] text-slate-700">
            Our guides, such as the{" "}
            <Link href={routes.blogPost(PILLAR_SLUG)} className="font-medium text-primary hover:underline">
              complete guide to OSHA Hazard Communication for healthcare practices
            </Link>
            , are published by {siteConfig.name} Editorial and held to the standard an OSHA compliance consultant would apply:
          </p>
          <ul className="mt-5 space-y-3 text-[16px] leading-relaxed text-slate-700">
            <li>Every regulatory statement is checked against a primary source, and the sources are listed at the end of each article.</li>
            <li>We prefer, in this order:</li>
          </ul>
          <ol className="mt-3 list-decimal space-y-2 pl-6 text-[16px] leading-relaxed text-slate-700">
            {SOURCES.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <ul className="mt-5 space-y-3 text-[16px] leading-relaxed text-slate-700">
            <li>We separate what a standard requires from what is good practice, and say which is which.</li>
            <li>Figures that change, like penalty amounts and compliance dates, are reviewed when OSHA publishes changes, and each article shows when it was last updated.</li>
            <li>Drafts may be prepared with AI assistance. Nothing is published until each statement has been checked against its cited source.</li>
            <li>We never present invented experts, reviews or testimonials.</li>
            <li>
              Our articles are general information, not legal advice. Spotted an error? Write to{" "}
              <a href={`mailto:${siteConfig.contactEmail}?subject=Correction`} className="font-medium text-primary hover:underline">
                {siteConfig.contactEmail}
              </a>{" "}
              and we will correct it and note the update date.
            </li>
          </ul>
        </section>

        <section aria-labelledby="limits">
          <h2 id="limits" className="text-2xl font-semibold tracking-[-0.025em] text-slate-950">What we are not</h2>
          <p className="mt-4 text-[17px] leading-[1.75] text-slate-700">
            {siteConfig.name} is software, not a law firm or a safety consultancy, and OSHA does not endorse products. It helps
            you organize hazard communication records; it does not replace your written program, your training or professional
            safety advice where you need it.
          </p>
        </section>
      </div>

      <FinalCta />
    </>
  );
}
