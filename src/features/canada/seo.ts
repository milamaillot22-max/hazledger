import type { Metadata } from "next";

import { CANADA_SIGNUP_OPEN } from "@/features/clinics/constants";
import type { WhmisProvince } from "@/features/readiness/whmis-rules";

import { CANADA_TEXT, canadaPath, type CanadaLocale } from "./content";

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
