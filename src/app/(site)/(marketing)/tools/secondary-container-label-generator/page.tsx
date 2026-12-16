import type { Metadata } from "next";
import Link from "next/link";

import { FinalCta } from "@/components/marketing/final-cta";
import { PageBackdrop } from "@/components/marketing/page-backdrop";
import { routes, SHARE_IMAGE, siteConfig } from "@/config/site";
import { LabelMaker } from "@/features/label-maker/label-maker";
import { absoluteUrl, jsonLd } from "@/lib/seo";

const TITLE = "Free Secondary Container Label Generator (OSHA)";
const DESCRIPTION =
  "Make OSHA-compliant secondary container labels for spray bottles, soaking trays and jars. Pick pictograms, add hazards, print on Letter paper. Free, no sign-up.";
const PATH = routes.labelMaker;

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | ${siteConfig.name}` },
  description: DESCRIPTION,
  keywords: [
    "secondary container label template",
    "OSHA secondary container label generator",
    "free GHS label maker",
    "spray bottle chemical label",
    "workplace label HazCom",
  ],
  alternates: { canonical: PATH },
  openGraph: { url: PATH, title: TITLE, description: DESCRIPTION, siteName: siteConfig.name, type: "website", locale: "en_US", images: [SHARE_IMAGE] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

const FAQ = [
  {
    q: "What must a secondary container label show under OSHA?",
    a: "Under 29 CFR 1910.1200(f)(6), either the full manufacturer label information, or the product identifier plus words, pictures or symbols that convey the hazards, with the SDS immediately available to employees for the details.",
  },
  {
    q: "Which containers need one?",
    a: "Any container your staff fill, dilute or decant a hazardous chemical into: spray bottles, soaking and ultrasonic trays, squeeze bottles, specimen jars. The one exemption is a portable container filled for the immediate use of the person who filled it.",
  },
  {
    q: "Where do I find the pictograms and hazard statements?",
    a: "In section 2 of the product's Safety Data Sheet. Copy them as written; this tool does not look them up for you.",
  },
];

export default function LabelMakerPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd([
          {
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: TITLE,
            url: absoluteUrl(PATH),
            applicationCategory: "BusinessApplication",
            operatingSystem: "Any (web browser)",
            isAccessibleForFree: true,
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            publisher: { "@id": absoluteUrl("/#organization") },
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
          },
        ])}
      />
      <section className="relative overflow-hidden bg-white print:hidden">
        <PageBackdrop arch={false} />
        <div className="relative mx-auto max-w-6xl px-4 pt-14 pb-10 sm:px-6 sm:pt-20">
          <p className="text-sm font-semibold text-primary">Free tool</p>
          <h1 className="mt-3 max-w-3xl text-4xl leading-[1.08] font-semibold tracking-[-0.035em] text-slate-950 sm:text-5xl">
            Secondary container label generator
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-500">
            Print OSHA workplace labels for the spray bottles, soaking trays and jars your team fills. Copy the product name,
            pictograms and hazard statements from section 2 of the SDS, then print. Free, no account.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 print:max-w-none print:p-0">
        <LabelMaker />

        <section aria-labelledby="rules" className="mx-auto mt-20 max-w-3xl print:hidden">
          <h2 id="rules" className="text-2xl font-semibold tracking-[-0.025em] text-slate-950">What the rule says</h2>
          <dl className="mt-6 divide-y divide-slate-200/80 rounded-2xl border border-slate-200/80 bg-white">
            {FAQ.map((f) => (
              <div key={f.q} className="p-5">
                <dt className="font-semibold text-slate-900">{f.q}</dt>
                <dd className="mt-2 text-[15px] leading-relaxed text-slate-600">{f.a}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-[15px] leading-relaxed text-slate-600">
            More detail, with a sample label and common clinic cases, in our guide to{" "}
            <Link href={routes.blogPost("secondary-container-labeling-clinics")} className="font-medium text-primary hover:underline">
              secondary container labeling in clinics
            </Link>
            . In {siteConfig.name}, labels are printed straight from your confirmed SDS library, so nobody retypes them.
          </p>
        </section>
      </div>

      <div className="print:hidden">
        <FinalCta />
      </div>
    </>
  );
}
