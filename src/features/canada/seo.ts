import type { Metadata } from "next";

import { CANADA_SIGNUP_OPEN } from "@/features/clinics/constants";
import type { WhmisProvince } from "@/features/readiness/whmis-rules";

import { absoluteUrl } from "@/lib/seo";

import { CANADA_TEXT, canadaPath, type CanadaLocale } from "./content";
import { PICTOGRAMS_PATH, PICTOGRAMS_TEXT, PICTOGRAMS_UPDATED } from "./pictograms";

/**
 * The Canadian pages go live with Canadian sign-up: until then they are
 * reachable for review but kept out of search (noindex, no sitemap entry,
 * no hreflang from the US home page).
 */
export const CANADA_PAGES_LIVE = CANADA_SIGNUP_OPEN;

/** hreflang: each page lists itself and its translation; hubs add the US home as en-US and x-default. */
export function canadaAlternates(locale: CanadaLocale, province?: WhmisProvince): Metadata["alternates"] {
  const languages: Record<string, string> = {
    "en-CA": canadaPath("en", province),
    "fr-CA": canadaPath("fr", province),
  };
  if (!province) {
    languages["en-US"] = "/";
    languages["x-default"] = "/";
  }
  return { canonical: canadaPath(locale, province), languages };
}

export function canadaMetadata(locale: CanadaLocale, province?: WhmisProvince): Metadata {
  const t = CANADA_TEXT[locale];
  const title = province ? t.provinces[province].metaTitle : t.hub.metaTitle;
  const description = province ? t.provinces[province].metaDescription : t.hub.metaDescription;
  return {
    title: { absolute: `${title} | HazLedger` },
    description,
    alternates: canadaAlternates(locale, province),
    openGraph: {
      type: "website",
      siteName: "HazLedger",
      locale: t.ogLocale,
      alternateLocale: [locale === "fr" ? "en_CA" : "fr_CA"],
      url: canadaPath(locale, province),
      title,
      description,
    },
    robots: CANADA_PAGES_LIVE ? undefined : { index: false, follow: true },
  };
}

/** Metadata of the WHMIS pictograms guide, with its translation as hreflang. */
export function pictogramsMetadata(locale: CanadaLocale): Metadata {
  const t = PICTOGRAMS_TEXT[locale];
  return {
    title: { absolute: `${t.metaTitle} | HazLedger` },
    description: t.metaDescription,
    alternates: {
      canonical: PICTOGRAMS_PATH[locale],
      languages: { "en-CA": PICTOGRAMS_PATH.en, "fr-CA": PICTOGRAMS_PATH.fr },
    },
    openGraph: {
      type: "article",
      siteName: "HazLedger",
      locale: CANADA_TEXT[locale].ogLocale,
      alternateLocale: [locale === "fr" ? "en_CA" : "fr_CA"],
      url: PICTOGRAMS_PATH[locale],
      title: t.metaTitle,
      description: t.metaDescription,
    },
    robots: CANADA_PAGES_LIVE ? undefined : { index: false, follow: true },
  };
}

/** Article and breadcrumb structured data of the pictograms guide. */
export function pictogramsStructuredData(locale: CanadaLocale) {
  const t = PICTOGRAMS_TEXT[locale];
  const url = absoluteUrl(PICTOGRAMS_PATH[locale]);
  return [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: t.h1,
      description: t.metaDescription,
      inLanguage: CANADA_TEXT[locale].htmlLang,
      url,
      dateModified: PICTOGRAMS_UPDATED,
      author: { "@type": "Organization", name: "HazLedger", url: absoluteUrl("/") },
      publisher: { "@type": "Organization", name: "HazLedger", url: absoluteUrl("/") },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: CANADA_TEXT[locale].nav.home, item: absoluteUrl(canadaPath(locale)) },
        { "@type": "ListItem", position: 2, name: t.breadcrumb, item: url },
      ],
    },
  ];
}
