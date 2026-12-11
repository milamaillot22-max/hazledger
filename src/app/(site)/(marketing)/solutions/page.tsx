import type { Metadata } from "next";

import { FinalCta } from "@/components/marketing/final-cta";
import { PageBackdrop } from "@/components/marketing/page-backdrop";
import { Specialties } from "@/components/marketing/specialties";
import { routes, siteConfig, SHARE_IMAGE } from "@/config/site";
import { SOLUTIONS } from "@/features/solutions/data";
import { jsonLd, solutionsHubStructuredData } from "@/lib/seo";

const TITLE = "OSHA HazCom & SDS Software by Specialty";
const DESCRIPTION =
  "SDS management and OSHA HazCom for every medical, veterinary and dental specialty: dermatology, podiatry, med spas, urgent care, equine vets, oral surgery and more.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/solutions" },
  openGraph: { url: "/solutions", title: `${TITLE} | ${siteConfig.name}`, description: DESCRIPTION, siteName: siteConfig.name, type: "website", locale: "en_US", images: [SHARE_IMAGE] },
};

/** Hub for the specialty pages: one crawlable entry point, no more 404 on /solutions. */
export default function SolutionsPage() {
  const items = SOLUTIONS.map((s) => ({ name: s.name, path: routes.solution(s.slug) }));
  return (
    <>
      {solutionsHubStructuredData(items).map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={jsonLd(d)} />
      ))}
      <section className="relative overflow-hidden bg-white">
        <PageBackdrop arch={false} />
        <div className="relative mx-auto max-w-6xl px-4 pt-16 pb-4 sm:px-6 sm:pt-20">
          <p className="text-sm font-semibold text-primary">Solutions</p>
          <h1 className="mt-3 max-w-3xl font-heading text-4xl leading-tight font-semibold tracking-[-0.04em] text-balance text-slate-900 sm:text-5xl">
            One SDS library, shaped around your specialty.
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-slate-500">
            A dental operatory, a vet surgery suite and a surgery center&apos;s reprocessing room stock very different
            hazards. {siteConfig.name} knows each of them, so your library is complete from day one.
          </p>
        </div>
      </section>
      <Specialties />
      <FinalCta />
    </>
  );
}
