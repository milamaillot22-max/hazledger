import { PLANS } from "@/config/pricing";
import { siteConfig } from "@/config/site";
import type { WhmisProvince } from "@/features/readiness/whmis-rules";
import { absoluteUrl } from "@/lib/seo";

import { CANADA_TEXT, canadaPath, type CanadaLocale } from "./content";

const publisher = () => ({ "@type": "Organization", "@id": absoluteUrl("/#organization"), name: siteConfig.name, url: absoluteUrl("/") });

const PROVINCE_NAMES_EN: Record<WhmisProvince, string> = {
  QC: "Quebec",
  ON: "Ontario",
  BC: "British Columbia",
  AB: "Alberta",
  MB: "Manitoba",
  NS: "Nova Scotia",
  NB: "New Brunswick",
  NL: "Newfoundland and Labrador",
  PE: "Prince Edward Island",
  YT: "Yukon",
};

/** schema.org for the Canadian pages: verifiable facts only (no ratings until real ones exist). */
export function canadaStructuredData(locale: CanadaLocale, province?: WhmisProvince) {
  const t = CANADA_TEXT[locale];
  const url = absoluteUrl(canadaPath(locale, province));
  const inLanguage = t.htmlLang;

  if (province) {
    const p = t.provinces[province];
    return [
      {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: p.metaTitle,
        description: p.metaDescription,
        inLanguage,
        publisher: publisher(),
        about: { "@type": "AdministrativeArea", name: PROVINCE_NAMES_EN[province], containedInPlace: { "@type": "Country", name: "Canada" } },
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: t.province.breadcrumb, item: absoluteUrl(canadaPath(locale)) },
          { "@type": "ListItem", position: 2, name: p.name, item: url },
        ],
      },
    ];
  }

  return [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      "@id": `${url}#software`,
      name: siteConfig.name,
      url,
      description: t.hub.metaDescription,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      inLanguage: ["en-CA", "fr-CA"],
      areaServed: { "@type": "Country", name: "Canada" },
      publisher: publisher(),
      offers: PLANS.map((plan) => ({
        "@type": "Offer",
        name: plan.name,
        price: plan.monthlyCad,
        priceCurrency: "CAD",
        eligibleRegion: { "@type": "Country", name: "Canada" },
        url,
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      inLanguage,
      mainEntity: t.faq.items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];
}
