import type { Metadata } from "next";

import { AhaDemo } from "@/components/marketing/aha-demo";
import { Comparison } from "@/components/marketing/comparison";
import { Faq } from "@/components/marketing/faq";
import { FinalCta } from "@/components/marketing/final-cta";
import { Hero } from "@/components/marketing/hero";
import { InspectorCoverage, Problem, Trust } from "@/components/marketing/journey";
import { Pricing } from "@/components/marketing/pricing";
import { ProductVideo } from "@/components/marketing/product-video";
import { RiskCalculator } from "@/components/marketing/risk-calculator";
import { Specialties } from "@/components/marketing/specialties";
import { siteConfig } from "@/config/site";
import { CANADA_PAGES_LIVE } from "@/features/canada/seo";
import { homeStructuredData, jsonLd } from "@/lib/seo";

// Open Graph (incl. the share image from app/opengraph-image.tsx) is inherited
// from the root layout; redefining `openGraph` here would drop that image.
export const metadata: Metadata = {
  // Brand first: people searching "HazLedger" must land on the home page.
  title: { absolute: `${siteConfig.name}: SDS Software for Medical, Vet & Dental Practices` },
  description:
    "SDS management software for US medical, veterinary and dental practices. Scan labels, confirm AI-extracted SDSs and give staff QR access. Built for OSHA HazCom.",
  alternates: {
    canonical: "/",
    // The Canadian home pages are this page's en-CA and fr-CA versions, once they are live.
    ...(CANADA_PAGES_LIVE ? { languages: { "en-US": "/", "en-CA": "/ca", "fr-CA": "/fr", "x-default": "/" } } : {}),
  },
};

/**
 * Home, in the order a practice manager decides:
 * what is it → why I need it → how it works → does it cover everything →
 * is it for my specialty → why not the alternatives → is it worth it →
 * what does it cost → can I trust it → my remaining doubts → start.
 */
export default function LandingPage() {
  return (
    <>
      {homeStructuredData().map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={jsonLd(d)} />
      ))}
      <Hero />
      <Problem />
      <AhaDemo />
      <InspectorCoverage />
      <ProductVideo />
      <Specialties />
      <Comparison />
      <RiskCalculator />
      <Pricing showDetailsLink />
      <Trust />
      <Faq />
      <FinalCta />
    </>
  );
}
