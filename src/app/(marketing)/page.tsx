import type { Metadata } from "next";

import { AhaDemo } from "@/components/marketing/aha-demo";
import { Faq } from "@/components/marketing/faq";
import { FinalCta } from "@/components/marketing/final-cta";
import { Hero } from "@/components/marketing/hero";
import { Pricing } from "@/components/marketing/pricing";
import { ProductVideo } from "@/components/marketing/product-video";
import { RiskCalculator } from "@/components/marketing/risk-calculator";
import { Specialties } from "@/components/marketing/specialties";
import { siteConfig } from "@/config/site";
import { homeStructuredData, jsonLd } from "@/lib/seo";

// Open Graph (incl. the share image from app/opengraph-image.tsx) is inherited
// from the root layout; redefining `openGraph` here would drop that image.
export const metadata: Metadata = {
  title: { absolute: `SDS Management Software for Dental, Vet & Medical Practices | ${siteConfig.name}` },
  alternates: { canonical: "/" },
};

/** Home: one path — understand, quantify the risk, pick a plan, start. */
export default function LandingPage() {
  return (
    <>
      {homeStructuredData().map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={jsonLd(d)} />
      ))}
      <Hero />
      <AhaDemo />
      <ProductVideo />
      <RiskCalculator />
      <Specialties />
      <Pricing showDetailsLink />
      <Faq />
      <FinalCta />
    </>
  );
}
