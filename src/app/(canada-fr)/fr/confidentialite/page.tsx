import type { Metadata } from "next";

import { CanadaShell } from "@/components/canada/shell";
import { LegalPage } from "@/components/marketing/legal-page";
import { routes, SHARE_IMAGE_FR } from "@/config/site";
import { CANADA_PAGES_LIVE } from "@/features/canada/seo";
import { PRIVACY_FR, LEGAL_LABELS_FR, LEGAL_UPDATED_FR } from "@/features/legal/fr";

export const metadata: Metadata = {
  title: { absolute: `${PRIVACY_FR.metaTitle} | HazLedger` },
  description: PRIVACY_FR.metaDescription,
  alternates: { canonical: routes.privacyFr, languages: { "fr-CA": routes.privacyFr, en: routes.privacy } },
  openGraph: { locale: "fr_CA", url: routes.privacyFr, title: PRIVACY_FR.metaTitle, description: PRIVACY_FR.metaDescription, siteName: "HazLedger", type: "website", images: [SHARE_IMAGE_FR] },
  robots: CANADA_PAGES_LIVE ? undefined : { index: false, follow: true },
};

export default function Page() {
  return (
    <CanadaShell locale="fr" alternate={routes.privacy}>
      <LegalPage
        title={PRIVACY_FR.title}
        updated={LEGAL_UPDATED_FR}
        intro={PRIVACY_FR.intro}
        sections={PRIVACY_FR.sections}
        labels={LEGAL_LABELS_FR}
        translation={{ href: routes.privacy, label: "English version", lang: "en" }}
      />
    </CanadaShell>
  );
}
