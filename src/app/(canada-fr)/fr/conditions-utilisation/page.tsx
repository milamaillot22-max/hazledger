import type { Metadata } from "next";

import { CanadaShell } from "@/components/canada/shell";
import { LegalPage } from "@/components/marketing/legal-page";
import { routes, SHARE_IMAGE_FR } from "@/config/site";
import { CANADA_PAGES_LIVE } from "@/features/canada/seo";
import { TERMS_FR, LEGAL_LABELS_FR, TERMS_UPDATED_FR } from "@/features/legal/fr";

export const metadata: Metadata = {
  title: { absolute: `${TERMS_FR.metaTitle} | HazLedger` },
  description: TERMS_FR.metaDescription,
  alternates: { canonical: routes.termsFr, languages: { "fr-CA": routes.termsFr, en: routes.terms } },
  openGraph: { locale: "fr_CA", url: routes.termsFr, title: TERMS_FR.metaTitle, description: TERMS_FR.metaDescription, siteName: "HazLedger", type: "website", images: [SHARE_IMAGE_FR] },
  robots: CANADA_PAGES_LIVE ? undefined : { index: false, follow: true },
};

export default function Page() {
  return (
    <CanadaShell locale="fr" alternate={routes.terms}>
      <LegalPage
        title={TERMS_FR.title}
        updated={TERMS_UPDATED_FR}
        intro={TERMS_FR.intro}
        sections={TERMS_FR.sections}
        labels={LEGAL_LABELS_FR}
        translation={{ href: routes.terms, label: "English version", lang: "en" }}
      />
    </CanadaShell>
  );
}
