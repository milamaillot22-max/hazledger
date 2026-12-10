/**
 * The WHMIS pictograms guide (/fr/pictogrammes-simdut, /ca/whmis-pictograms):
 * a search-facing page for « pictogrammes simdut » (720 searches a month in
 * Québec) and « simdut » (4,400), per Google Keyword Planner, 2026-12-10.
 *
 * Pictogram names and meanings come from the general WHMIS course
 * (features/training/whmis-course.ts), already checked against the
 * Hazardous Products Regulations (SOR/2015-17) and CCOHS on 2026-12-09, so
 * the page and the training never disagree.
 */
import { whmisCourse, WHMIS_COURSE_REVIEWED_ON, WHMIS_PICTOGRAMS } from "@/features/training/whmis-course";

import type { CanadaLocale } from "./content";

export const PICTOGRAMS_PATH: Record<CanadaLocale, string> = {
  en: "/ca/whmis-pictograms",
  fr: "/fr/pictogrammes-simdut",
};

/** Last substantive change to the page, for the sitemap. */
export const PICTOGRAMS_UPDATED = "2026-12-10";

type PictogramsText = {
  metaTitle: string;
  metaDescription: string;
  breadcrumb: string;
  footerLink: string;
  eyebrow: string;
  h1: string;
  lead: string;
  listHeading: string;
  signalHeading: string;
  signalText: string;
  limitsHeading: string;
  clinicHeading: string;
  clinic: string[];
  cta: string;
  sourcesHeading: string;
  sources: { label: string; href: string }[];
  reviewed: string;
};

const SOURCES = {
  hprFr: { label: "Règlement sur les produits dangereux (DORS/2015-17)", href: "https://laws-lois.justice.gc.ca/fra/reglements/DORS-2015-17/" },
  hprEn: { label: "Hazardous Products Regulations (SOR/2015-17)", href: "https://laws-lois.justice.gc.ca/eng/regulations/SOR-2015-17/" },
  ccohsFr: { label: "CCHST, SIMDUT : Pictogrammes", href: "https://www.cchst.ca/oshanswers/chemicals/whmis_ghs/pictograms.html" },
  ccohsEn: { label: "CCOHS, WHMIS: Pictograms", href: "https://www.ccohs.ca/oshanswers/chemicals/whmis_ghs/pictograms.html" },
};

export const PICTOGRAMS_TEXT: Record<CanadaLocale, PictogramsText> = {
  fr: {
    metaTitle: "Pictogrammes du SIMDUT : signification des 9 symboles",
    metaDescription:
      "Les 9 pictogrammes du SIMDUT 2015 et leur signification, la mention d'avertissement et les dangers sans pictogramme. Guide vérifié pour les cliniques.",
    breadcrumb: "Pictogrammes du SIMDUT",
    footerLink: "Guide : les pictogrammes du SIMDUT",
    eyebrow: "SIMDUT 2015 · Guide",
    h1: "Les pictogrammes du SIMDUT et leur signification",
    lead:
      "Le SIMDUT 2015 utilise neuf pictogrammes pour signaler le type de danger d'un produit. Vous les trouvez sur l'étiquette du fournisseur et dans la section 2 de la fiche de données de sécurité (FDS). Vos travailleurs doivent savoir les reconnaître : c'est l'un des sujets de la formation SIMDUT.",
    listHeading: "Les neuf pictogrammes",
    signalHeading: "La mention d'avertissement",
    signalText: "Sous les pictogrammes, l'étiquette indique un seul mot qui donne la gravité du danger :",
    limitsHeading: "Ce que les pictogrammes ne disent pas",
    clinicHeading: "Les pictogrammes dans votre clinique, avec HazLedger",
    clinic: [
      "À la numérisation d'une FDS, HazLedger en extrait les pictogrammes et les affiche sur la fiche du produit, après votre approbation.",
      "Votre personnel les voit, en français, dans l'accès par code QR de chaque local, sans compte ni mot de passe.",
      "La formation SIMDUT générale incluse enseigne leur signification, avec un questionnaire et une attestation signée versée à votre registre.",
    ],
    cta: "Démarrer l'essai gratuit",
    sourcesHeading: "Sources",
    sources: [SOURCES.hprFr, SOURCES.ccohsFr],
    reviewed: "Contenu vérifié aux sources officielles le",
  },
  en: {
    metaTitle: "WHMIS Pictograms: What the 9 Symbols Mean",
    metaDescription:
      "The 9 WHMIS 2015 pictograms and what they mean, the signal word, and the hazards that have no pictogram. A verified guide for clinics.",
    breadcrumb: "WHMIS pictograms",
    footerLink: "Guide: WHMIS pictograms",
    eyebrow: "WHMIS 2015 · Guide",
    h1: "WHMIS pictograms and what they mean",
    lead:
      "WHMIS 2015 uses nine pictograms to show the type of hazard a product presents. You find them on the supplier label and in section 2 of the safety data sheet (SDS). Your workers must be able to recognize them: it is one of the topics of WHMIS training.",
    listHeading: "The nine pictograms",
    signalHeading: "The signal word",
    signalText: "Below the pictograms, the label shows a single word that gives the severity of the hazard:",
    limitsHeading: "What pictograms do not tell you",
    clinicHeading: "Pictograms in your clinic, with HazLedger",
    clinic: [
      "When you scan an SDS, HazLedger extracts its pictograms and shows them on the product's record, once you approve it.",
      "Your staff see them in the QR access of each room, with no account or password.",
      "The included general WHMIS course teaches what they mean, with a quiz and a signed acknowledgment filed in your training register.",
    ],
    cta: "Start your free trial",
    sourcesHeading: "Sources",
    sources: [SOURCES.hprEn, SOURCES.ccohsEn],
    reviewed: "Content checked against official sources on",
  },
};

/** The pictogram list, signal words and limits, taken from the WHMIS course. */
export function pictogramContent(locale: CanadaLocale) {
  // The pictogram section does not vary by province.
  const course = whmisCourse(locale, locale === "fr" ? "QC" : "ON");
  return {
    howToRead: course.pictograms.text,
    items: WHMIS_PICTOGRAMS.map((code) => ({ code, ...course.pictograms.items[code] })),
    signal: [course.signalWords.danger, course.signalWords.warning],
    limits: [course.pictograms.noPictogram, course.pictograms.environment],
    reviewedOn: WHMIS_COURSE_REVIEWED_ON,
  };
}
