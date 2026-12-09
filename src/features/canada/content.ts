/**
 * Canadian marketing pages, in Canadian English (/ca) and Canadian French
 * (/fr). Pure data: the province rules themselves come from
 * features/readiness/whmis-rules(-fr).ts, so the pages and the inspection
 * check always cite the same articles.
 *
 * Facts used here, checked against official sources:
 * - Supplier duties are federal (Hazardous Products Act, Hazardous Products
 *   Regulations SOR/2015-17); employer duties are provincial.
 * - Inspectors: Ontario Ministry of Labour, Immigration, Training and Skills
 *   Development (MLITSD); WorkSafeBC prevention officers; CNESST inspectors.
 * - Québec: labels and SDSs in French (CQLR c S-2.1, s. 62.4, via RIPD
 *   arts. 8 and 18).
 * - Québec privacy: an organization that communicates personal information
 *   outside Québec first assesses the privacy impact (Act respecting the
 *   protection of personal information in the private sector, s. 17, in force
 *   since 2023-09-22). HazLedger is hosted in the United States.
 */

import type { AhaText } from "@/components/marketing/aha-demo";
import type { GalleryText } from "@/components/marketing/clinic-gallery";
import type { WhmisProvince } from "@/features/readiness/whmis-rules";

export type CanadaLocale = "en" | "fr";

export const CANADA_BASE: Record<CanadaLocale, string> = { en: "/ca", fr: "/fr" };

export const PROVINCE_SLUGS: Record<CanadaLocale, Record<WhmisProvince, string>> = {
  en: { QC: "quebec", ON: "ontario", BC: "british-columbia" },
  fr: { QC: "quebec", ON: "ontario", BC: "colombie-britannique" },
};

/** Order of the province cards: Québec first (largest French market), then Ontario and BC. */
export const PROVINCE_ORDER: WhmisProvince[] = ["QC", "ON", "BC"];

export function provinceFromSlug(locale: CanadaLocale, slug: string): WhmisProvince | null {
  const entry = Object.entries(PROVINCE_SLUGS[locale]).find(([, s]) => s === slug);
  return (entry?.[0] as WhmisProvince | undefined) ?? null;
}

export const canadaPath = (locale: CanadaLocale, province?: WhmisProvince) =>
  province ? `${CANADA_BASE[locale]}/${PROVINCE_SLUGS[locale][province]}` : CANADA_BASE[locale];

type ProvinceText = {
  name: string;
  /** Who inspects, in a short phrase. */
  inspector: string;
  /** The law in one line. */
  law: string;
  metaTitle: string;
  metaDescription: string;
  h1: string;
  intro: string;
  /** One sentence specific to the province, shown above the rules. */
  highlight: string;
};

export type CanadaText = {
  htmlLang: string;
  ogLocale: string;
  nav: { home: string; product: string; provinces: string; pricing: string; faq: string; signIn: string; start: string; otherLanguage: string; otherLanguageLabel: string; us: string };
  hub: {
    metaTitle: string;
    metaDescription: string;
    eyebrow: string;
    h1: string;
    lead: string;
    sub: string;
    ctaPrimary: string;
    ctaSecondary: string;
    proof: string[];
  };
  demo: {
    eyebrow: string;
    title: string;
    description: string;
    steps: { title: string; body: string }[];
    sds: {
      fileName: string;
      product: string;
      supplier: string;
      revised: string;
      revisedLabel: string;
      signalWordLabel: string;
      signalWord: string;
      hazardsLabel: string;
      hazards: string[];
      pictogramLabels: { GHS02: string; GHS07: string };
      ppeLabel: string;
      ppe: string;
      firstAidLabel: string;
      firstAid: string;
      cas: string;
      status: string;
      languages: string;
    };
    note: string;
  };
  aha: AhaText;
  gallery: GalleryText;
  animation: { play: string; pause: string };
  french?: { eyebrow: string; title: string; description: string; items: { title: string; body: string }[] };
  coverage: { eyebrow: string; title: string; description: string; cta: string; points: (n: number) => string };
  features: { eyebrow: string; title: string; items: { title: string; body: string }[] };
  pricing: {
    eyebrow: string;
    title: string;
    price: string;
    per: string;
    annual: string;
    note: string;
    cta: string;
    included: string;
  };
  faq: { eyebrow: string; title: string; items: { q: string; a: string }[] };
  final: { title: string; body: string; cta: string };
  province: {
    breadcrumb: string;
    rulesEyebrow: string;
    rulesTitle: string;
    rulesDescription: string;
    citation: string;
    howEyebrow: string;
    howTitle: string;
    checkedOn: (date: string) => string;
    sources: string;
    otherProvinces: string;
    areas: Record<"chemicals" | "sds" | "labels" | "training" | "program", string>;
    automatic: string;
    confirmed: string;
    automaticHint: string;
    confirmedHint: string;
  };
  provinces: Record<WhmisProvince, ProvinceText>;
  footer: { tagline: string; legal: string; terms: string; privacy: string; contact: string };
};

export const CANADA_TEXT: Record<CanadaLocale, CanadaText> = {
  en: {
    htmlLang: "en-CA",
    ogLocale: "en_CA",
    nav: {
      home: "HazLedger Canada home",
      product: "How it works",
      provinces: "Provinces",
      pricing: "Pricing",
      faq: "FAQ",
      signIn: "Sign in",
      start: "Start free trial",
      otherLanguage: "Français",
      otherLanguageLabel: "Version française",
      us: "United States",
    },
    hub: {
      metaTitle: "WHMIS SDS Management Software for Canadian Clinics",
      metaDescription:
        "WHMIS SDS management for dental, veterinary and medical clinics in Ontario, British Columbia and Québec. AI-read SDSs, team QR access, inspection check cited to your province.",
      eyebrow: "WHMIS 2015 · Ontario, British Columbia, Québec",
      h1: "WHMIS-ready SDS management for Canadian clinics",
      lead:
        "Scan a supplier label or SDS and HazLedger drafts the record for you to confirm. Every worker opens it from a QR poster, on every shift, and your clinic stays ready for a provincial inspection.",
      sub: "Set up in an afternoon. English and French included.",
      ctaPrimary: "Start your free trial",
      ctaSecondary: "Rules by province",
      proof: ["Rules cited to your province's text", "Bilingual SDSs read in both languages", "Staff view in English and French"],
    },
    aha: {
      eyebrow: "See it in action",
      title: "From the supplier's SDS to inspection-ready in three steps.",
      steps: [
        { label: "Scan", title: "Scan the label or drop the SDS", body: "A phone photo of the container or the supplier's PDF, in English, French or both." },
        { label: "AI reading", title: "HazLedger reads all 16 sections", body: "Hazard classes, pictograms, first aid, PPE and the supplier's revision date, in about 30 seconds." },
        { label: "Ready", title: "You confirm, your team sees it", body: "The record goes live on the team QR poster and counts toward your inspection check." },
      ],
      cta: "Try it with your own SDS",
      ctaNote: "Free trial · Cancel anytime",
      brand: "SAMPLE",
      productShort: "Isopropyl alcohol 70% wipes",
      productName: "Isopropyl alcohol 70% wipes",
      signalWord: "Danger",
      signalDanger: true,
      labelLine: "Highly flammable liquid and vapour. Causes serious eye irritation.",
      captured: "Label captured",
      rows: {
        product: "Product",
        hazards: "Hazards",
        hazardCode: "H225",
        hazardText: "Highly flammable liquid and vapour",
        ppe: "PPE",
        ppeValue: "Gloves · Safety glasses",
        firstAid: "First aid",
        firstAidValue: "Rinse eyes for several minutes",
      },
      percentSuffix: "%",
      ready: "ready",
      inspectionReady: "Inspection-ready",
      added: "Added · Current",
      footer: "87 SDSs current · QR poster updated",
    },
    gallery: {
      eyebrow: "Built for real clinics",
      title: "Every room where hazardous products live",
      description: "From the operatory to the supply room, your team finds the right SDS with one scan of the poster on the wall.",
      tiles: [
        { alt: "Organized clinic supply and procedure room with labelled storage", room: "Supply & lab", caption: "Reagents, sterilants and cleaners, each with a current SDS." },
        { alt: "Bright, modern dental treatment room", room: "Operatory", caption: "Etchants, bonding agents and disinfectants mapped to the chair." },
        { alt: "Veterinary team performing an ultrasound on a small dog", room: "Treatment room", caption: "Anaesthetic gases and lab reagents, one scan away for every technician." },
      ],
    },
    animation: { play: "Play animation", pause: "Pause animation" },
    demo: {
      eyebrow: "Canadian SDSs",
      title: "Bilingual SDSs, read the Canadian way",
      description: "A Canadian SDS is often bilingual and dated day-first. HazLedger reads both languages and asks you to confirm any date it cannot place with certainty.",
      steps: [
        { title: "Both languages, one record", body: "HazLedger reads the English and French parts and builds one record in the language your clinic works in." },
        { title: "The 16 sections of the HPR", body: "Product identifier, hazard classification, pictograms, first aid, PPE and the supplier's revision date, as Schedule 1 of the Hazardous Products Regulations sets them out." },
        { title: "Checked before it goes live", body: "CAS numbers are validated, ambiguous dates are flagged, and nothing reaches your team until you confirm it." },
      ],
      sds: {
        fileName: "SDS_Isopropyl-Alcohol-70_EN-FR.pdf",
        product: "Isopropyl alcohol 70% wipes",
        supplier: "Sample supplier · Laval, QC",
        revised: "2025-03-14",
        revisedLabel: "Supplier revision",
        signalWordLabel: "Signal word",
        signalWord: "Danger",
        hazardsLabel: "Hazard statements",
        hazards: ["Highly flammable liquid and vapour", "Causes serious eye irritation", "May cause drowsiness or dizziness"],
        pictogramLabels: { GHS02: "Flame", GHS07: "Exclamation mark" },
        ppeLabel: "PPE",
        ppe: "Safety glasses, nitrile gloves",
        firstAidLabel: "Eyes",
        firstAid: "Rinse cautiously with water for several minutes.",
        cas: "CAS 67-63-0 · checked",
        status: "Ready to confirm",
        languages: "EN · FR",
      },
      note: "Illustrative example. The supplier is fictional; the classification is the standard one for 70% isopropyl alcohol.",
    },
    coverage: {
      eyebrow: "Your province",
      title: "Each province writes its own WHMIS rules",
      description:
        "Suppliers follow the federal Hazardous Products Regulations; employers follow their province. HazLedger checks your clinic against the text of your province, article by article.",
      cta: "See the rules",
      points: (n) => `${n} points checked`,
    },
    features: {
      eyebrow: "Included",
      title: "Everything an inspector asks to see",
      items: [
        { title: "SDS library, always current", body: "Every hazardous product with its supplier SDS, reviewed and dated. Retired products are archived, never deleted." },
        { title: "Team QR poster", body: "Workers open any SDS from their phone, without an account, in English or French." },
        { title: "Workplace labels", body: "Print WHMIS workplace labels for decanted products, in French for Québec clinics." },
        { title: "WHMIS training, signed", body: "A general WHMIS course and a micro-training per product, each signed by the worker and logged." },
        { title: "Supply orders read for you", body: "Forward an invoice: HazLedger lists the hazardous products bought and the SDSs still to get." },
        { title: "Inspection check", body: "A readiness score where every point cites the article of your province it comes from." },
      ],
    },
    pricing: {
      eyebrow: "Pricing",
      title: "One plan, everything included",
      price: "US$149",
      per: "per location, per month",
      annual: "Two months free when billed yearly.",
      note: "Billed in US dollars. Your card issuer converts the amount to Canadian dollars.",
      cta: "Start your free trial",
      included: "Free trial, card required, cancel anytime before it ends.",
    },
    faq: {
      eyebrow: "Questions",
      title: "Canadian clinics ask",
      items: [
        {
          q: "Which provinces does HazLedger cover?",
          a: "Ontario, British Columbia and Québec. Each rule in the inspection check cites the provincial text it comes from: the Occupational Health and Safety Act and Regulation 860 in Ontario, Part 5 of the OHS Regulation in British Columbia, and the Regulation respecting hazardous products information in Québec.",
        },
        {
          q: "Does HazLedger read bilingual SDSs?",
          a: "Yes. Canadian SDSs are often printed in English and French. HazLedger reads both parts and writes the summary in the language your clinic works in.",
        },
        {
          q: "Is HazLedger available in French?",
          a: "Yes. The whole application, the staff view, the workplace labels, the WHMIS course and the Monday email are available in French. Québec clinics start in French; any Canadian user can switch language.",
        },
        {
          q: "Does HazLedger replace WHMIS training?",
          a: "HazLedger delivers and records it: a general WHMIS course and a short training per product, signed by each worker. Your clinic still adapts the training to its own workplace, as every province requires.",
        },
        {
          q: "Where is our data hosted?",
          a: "In the United States, encrypted in transit and at rest. Québec clinics: before personal information such as worker names leaves Québec, the private sector privacy act (s. 17) asks you to assess the privacy impact. We provide the information you need for that assessment on request.",
        },
        {
          q: "What does it cost in Canadian dollars?",
          a: "The price is US$149 per location per month, billed in US dollars. Your card issuer converts it at its exchange rate.",
        },
      ],
    },
    final: {
      title: "Your clinic, ready for the inspector",
      body: "Scan your first SDS today. Your team QR poster is ready before the end of the afternoon.",
      cta: "Start your free trial",
    },
    province: {
      breadcrumb: "Canada",
      rulesEyebrow: "What the law requires",
      rulesTitle: "Every point an inspector checks",
      rulesDescription: "These are the rules HazLedger checks for your clinic, each with the article it comes from.",
      citation: "Source:",
      howEyebrow: "How HazLedger covers it",
      howTitle: "Checked from your records, or confirmed by you",
      checkedOn: (date) => `Rules checked against the official text in force on ${date}.`,
      sources: "Official sources",
      otherProvinces: "Other provinces",
      areas: { chemicals: "Product list", sds: "Safety data sheets", labels: "Labels", training: "Training", program: "Program" },
      automatic: "Checked by HazLedger",
      confirmed: "Confirmed by you",
      automaticHint: "from your library, labels and training records.",
      confirmedHint: "visible only on site, so you answer once a year and HazLedger keeps the date.",
    },
    provinces: {
      QC: {
        name: "Québec",
        inspector: "CNESST inspectors",
        law: "Regulation respecting hazardous products information (CQLR c S-2.1, r 8.1)",
        metaTitle: "WHMIS for Québec Clinics: SDS and Training Rules",
        metaDescription:
          "What the CNESST checks in a Québec clinic: SDSs in French, workplace labels, WHMIS training updated every year. Each point cited to CQLR c S-2.1, r 8.1.",
        h1: "WHMIS for Québec clinics",
        intro:
          "In Québec, WHMIS employer duties come from the Act respecting occupational health and safety and the Regulation respecting hazardous products information. CNESST inspectors check them.",
        highlight: "Labels and SDSs must be available in French, and the training program is updated at least once a year.",
      },
      ON: {
        name: "Ontario",
        inspector: "Ministry of Labour (MLITSD) inspectors",
        law: "Occupational Health and Safety Act and R.R.O. 1990, Reg. 860",
        metaTitle: "WHMIS for Ontario Clinics: SDS and Training Rules",
        metaDescription:
          "What an Ontario Ministry of Labour inspector checks in a clinic: supplier SDSs, workplace labels, WHMIS instruction reviewed yearly. Each point cited to the OHSA and Reg. 860.",
        h1: "WHMIS for Ontario clinics",
        intro:
          "In Ontario, WHMIS employer duties come from the Occupational Health and Safety Act and Regulation 860. Inspectors of the Ministry of Labour, Immigration, Training and Skills Development check them.",
        highlight: "Worker instruction and training are reviewed at least once a year with the joint committee or health and safety representative.",
      },
      BC: {
        name: "British Columbia",
        inspector: "WorkSafeBC prevention officers",
        law: "Occupational Health and Safety Regulation, Part 5",
        metaTitle: "WHMIS for BC Clinics: SDS and Training Rules",
        metaDescription:
          "What a WorkSafeBC prevention officer checks in a BC clinic: current SDSs, workplace labels, WHMIS education and training. Each point cited to OHS Regulation Part 5.",
        h1: "WHMIS for British Columbia clinics",
        intro:
          "In British Columbia, WHMIS employer duties come from Part 5 of the Occupational Health and Safety Regulation. WorkSafeBC prevention officers check them.",
        highlight: "A supplier SDS is replaced once it is three years old, unless the supplier confirms in writing that it is unchanged. The WHMIS program is reviewed at least once a year.",
      },
    },
    footer: {
      tagline: "WHMIS SDS management for dental, veterinary and medical clinics.",
      legal: "Legal",
      terms: "Terms of Service",
      privacy: "Privacy Policy",
      contact: "Contact",
    },
  },

  fr: {
    htmlLang: "fr-CA",
    ogLocale: "fr_CA",
    nav: {
      home: "Accueil HazLedger Canada",
      product: "Fonctionnement",
      provinces: "Provinces",
      pricing: "Tarif",
      faq: "Questions",
      signIn: "Connexion",
      start: "Essai gratuit",
      otherLanguage: "English",
      otherLanguageLabel: "English version",
      us: "États-Unis",
    },
    hub: {
      metaTitle: "Logiciel de gestion des FDS SIMDUT pour cliniques",
      metaDescription:
        "Gestion des fiches de données de sécurité SIMDUT pour cliniques dentaires, vétérinaires et médicales au Québec, en Ontario et en Colombie-Britannique. Tout en français.",
      eyebrow: "SIMDUT 2015 · Québec, Ontario, Colombie-Britannique",
      h1: "Vos FDS conformes au SIMDUT, prêtes pour l'inspection",
      lead:
        "Numérisez une étiquette ou une fiche de données de sécurité : HazLedger prépare le dossier, vous le confirmez. Chaque travailleur le consulte en français à partir d'une affiche QR, à chaque quart de travail.",
      sub: "Prêt en un après-midi. Entièrement en français.",
      ctaPrimary: "Commencer l'essai gratuit",
      ctaSecondary: "Exigences par province",
      proof: ["Chaque règle citée au texte de votre province", "FDS bilingues lues dans les deux langues", "Logiciel, étiquettes et formation en français"],
    },
    aha: {
      eyebrow: "Démonstration",
      title: "De la FDS du fournisseur au dossier prêt pour l'inspection, en trois étapes.",
      steps: [
        { label: "Numériser", title: "Numérisez l'étiquette ou déposez la FDS", body: "Une photo du contenant ou le PDF du fournisseur, en français, en anglais ou bilingue." },
        { label: "Lecture par IA", title: "HazLedger lit les 16 rubriques", body: "Classes de danger, pictogrammes, premiers soins, EPI et date de révision du fournisseur, en 30 secondes environ." },
        { label: "Prête", title: "Vous confirmez, l'équipe y accède", body: "Le dossier apparaît sur l'affiche QR de l'équipe et compte dans votre vérification d'inspection." },
      ],
      cta: "Essayez avec votre propre FDS",
      ctaNote: "Essai gratuit · Annulable en tout temps",
      brand: "EXEMPLE",
      productShort: "Lingettes d'alcool isopropylique 70\u00a0%",
      productName: "Lingettes d'alcool isopropylique 70\u00a0%",
      signalWord: "Danger",
      signalDanger: true,
      labelLine: "Liquide et vapeur très inflammables. Provoque une sévère irritation des yeux.",
      captured: "Étiquette numérisée",
      rows: {
        product: "Produit",
        hazards: "Dangers",
        hazardCode: "H225",
        hazardText: "Liquide et vapeur très inflammables",
        ppe: "EPI",
        ppeValue: "Gants · Lunettes de sécurité",
        firstAid: "Premiers soins",
        firstAidValue: "Rincer les yeux plusieurs minutes",
      },
      percentSuffix: "\u202f%",
      ready: "prête",
      inspectionReady: "Prête pour l'inspection",
      added: "Ajoutée · À jour",
      footer: "87 FDS à jour · affiche QR mise à jour",
    },
    gallery: {
      eyebrow: "Pensé pour de vraies cliniques",
      title: "Chaque salle où se trouvent des produits dangereux",
      description: "De la salle de soins à la réserve, votre équipe trouve la bonne FDS d'un simple balayage de l'affiche au mur.",
      tiles: [
        { alt: "Salle de fournitures et d'intervention organisée, aux rangements étiquetés", room: "Réserve et labo", caption: "Réactifs, stérilisants et nettoyants, chacun avec une FDS à jour." },
        { alt: "Salle de soins dentaires moderne et lumineuse", room: "Salle de soins", caption: "Mordançants, adhésifs et désinfectants associés au fauteuil." },
        { alt: "Équipe vétérinaire faisant une échographie à un petit chien", room: "Salle de traitement", caption: "Gaz anesthésiques et réactifs de laboratoire, à un balayage de chaque technicien." },
      ],
    },
    animation: { play: "Lancer l'animation", pause: "Mettre l'animation en pause" },
    demo: {
      eyebrow: "FDS canadiennes",
      title: "Les FDS bilingues, lues à la canadienne",
      description:
        "Une FDS canadienne est souvent bilingue et datée jour-mois. HazLedger lit les deux langues et vous demande de confirmer toute date ambiguë.",
      steps: [
        { title: "Deux langues, un seul dossier", body: "HazLedger lit les parties française et anglaise et constitue un seul dossier, dans la langue de votre clinique." },
        { title: "Les 16 rubriques du RPD", body: "Identificateur du produit, classification, pictogrammes, premiers soins, EPI et date de révision, comme les prévoit l'annexe 1 du Règlement sur les produits dangereux." },
        { title: "Vérifiée avant d'être publiée", body: "Les numéros CAS sont validés, les dates ambiguës sont signalées, et rien n'atteint votre équipe avant votre confirmation." },
      ],
      sds: {
        fileName: "FDS_Alcool-isopropylique-70_FR-EN.pdf",
        product: "Lingettes d'alcool isopropylique 70\u00a0%",
        supplier: "Fournisseur fictif · Laval (Québec)",
        revised: "2025-03-14",
        revisedLabel: "Révision du fournisseur",
        signalWordLabel: "Mention d'avertissement",
        signalWord: "Danger",
        hazardsLabel: "Mentions de danger",
        hazards: ["Liquide et vapeur très inflammables", "Provoque une sévère irritation des yeux", "Peut provoquer somnolence ou vertiges"],
        pictogramLabels: { GHS02: "Flamme", GHS07: "Point d'exclamation" },
        ppeLabel: "EPI",
        ppe: "Lunettes de sécurité, gants de nitrile",
        firstAidLabel: "Yeux",
        firstAid: "Rincer avec précaution à l'eau pendant plusieurs minutes.",
        cas: "CAS 67-63-0 · vérifié",
        status: "Prête à confirmer",
        languages: "FR · EN",
      },
      note: "Exemple illustratif. Le fournisseur est fictif; la classification est celle de l'alcool isopropylique à 70\u00a0%.",
    },
    french: {
      eyebrow: "En français",
      title: "Pensé pour le Québec, du logiciel à l'étiquette",
      description:
        "Au Québec, les étiquettes et les fiches de données de sécurité doivent être offertes en français. HazLedger travaille en français de bout en bout.",
      items: [
        { title: "Le logiciel en français", body: "Chaque écran, chaque message et le courriel du lundi. Vos travailleurs anglophones peuvent passer à l'anglais." },
        { title: "Résumés de FDS en français", body: "Même d'une FDS bilingue, HazLedger tire le texte de la partie française." },
        { title: "Étiquettes du lieu de travail en français", body: "Pour les produits transvidés, avec les pictogrammes et les mentions du SIMDUT." },
        { title: "Formation SIMDUT en français", body: "Un cours général et une microformation par produit, signés par chaque travailleur." },
      ],
    },
    coverage: {
      eyebrow: "Votre province",
      title: "Chaque province fixe ses propres règles SIMDUT",
      description:
        "Les fournisseurs suivent le Règlement fédéral sur les produits dangereux; les employeurs suivent leur province. HazLedger vérifie votre clinique selon le texte de votre province, article par article.",
      cta: "Voir les règles",
      points: (n) => `${n} points vérifiés`,
    },
    features: {
      eyebrow: "Inclus",
      title: "Tout ce qu'un inspecteur demande à voir",
      items: [
        { title: "Bibliothèque de FDS à jour", body: "Chaque produit dangereux avec la FDS de son fournisseur, vérifiée et datée. Les produits retirés sont archivés, jamais supprimés." },
        { title: "Affiche QR de l'équipe", body: "Les travailleurs ouvrent n'importe quelle FDS sur leur téléphone, sans compte, en français ou en anglais." },
        { title: "Étiquettes du lieu de travail", body: "Imprimez les étiquettes SIMDUT des produits transvidés, en français pour les cliniques du Québec." },
        { title: "Formation SIMDUT signée", body: "Un cours général et une microformation par produit, signés par le travailleur et consignés au registre." },
        { title: "Commandes lues pour vous", body: "Transférez une facture : HazLedger repère les produits dangereux achetés et les FDS à obtenir." },
        { title: "Vérification d'inspection", body: "Un score de préparation où chaque point cite l'article de votre province dont il découle." },
      ],
    },
    pricing: {
      eyebrow: "Tarif",
      title: "Un forfait, tout compris",
      price: "149\u00a0$\u00a0US",
      per: "par emplacement, par mois",
      annual: "Deux mois gratuits en facturation annuelle.",
      note: "Facturé en dollars américains. L'émetteur de votre carte convertit le montant en dollars canadiens.",
      cta: "Commencer l'essai gratuit",
      included: "Essai gratuit, carte requise, annulable en tout temps avant la fin de l'essai.",
    },
    faq: {
      eyebrow: "Questions",
      title: "Les cliniques nous demandent",
      items: [
        {
          q: "Quelles provinces HazLedger couvre-t-il?",
          a: "Le Québec, l'Ontario et la Colombie-Britannique. Chaque règle de la vérification d'inspection cite le texte provincial dont elle découle : le Règlement sur l'information concernant les produits dangereux au Québec, la Loi sur la santé et la sécurité au travail et le Règlement 860 en Ontario, et la partie 5 du règlement sur la santé et la sécurité au travail en Colombie-Britannique.",
        },
        {
          q: "HazLedger est-il entièrement en français?",
          a: "Oui. Le logiciel, la vue du personnel, les étiquettes du lieu de travail, le cours SIMDUT et le courriel du lundi sont en français. Les cliniques du Québec démarrent en français; chaque utilisateur peut passer à l'anglais.",
        },
        {
          q: "HazLedger lit-il les FDS bilingues?",
          a: "Oui. HazLedger lit les deux parties d'une FDS bilingue et rédige le résumé en français à partir de la partie française.",
        },
        {
          q: "HazLedger remplace-t-il la formation SIMDUT?",
          a: "HazLedger la donne et la consigne : un cours général et une courte formation par produit, signés par chaque travailleur. Votre clinique adapte ensuite la formation à son propre milieu de travail, comme l'exige chaque province.",
        },
        {
          q: "Où nos données sont-elles hébergées?",
          a: "Aux États-Unis, chiffrées en transit et au repos. Avant que des renseignements personnels, comme le nom des travailleurs, soient communiqués à l'extérieur du Québec, la Loi sur la protection des renseignements personnels dans le secteur privé (art. 17) vous demande d'évaluer les facteurs relatifs à la vie privée. Nous vous fournissons sur demande l'information nécessaire à cette évaluation.",
        },
        {
          q: "Combien cela coûte-t-il en dollars canadiens?",
          a: "Le tarif est de 149\u00a0$\u00a0US par emplacement, par mois, facturé en dollars américains. L'émetteur de votre carte le convertit à son taux de change.",
        },
      ],
    },
    final: {
      title: "Votre clinique, prête pour l'inspecteur",
      body: "Numérisez votre première FDS aujourd'hui. L'affiche QR de votre équipe est prête avant la fin de l'après-midi.",
      cta: "Commencer l'essai gratuit",
    },
    province: {
      breadcrumb: "Canada",
      rulesEyebrow: "Ce que la loi exige",
      rulesTitle: "Chaque point qu'un inspecteur vérifie",
      rulesDescription: "Voici les règles que HazLedger vérifie pour votre clinique, chacune avec l'article dont elle découle.",
      citation: "Source :",
      howEyebrow: "Comment HazLedger s'en charge",
      howTitle: "Vérifié à partir de vos dossiers, ou confirmé par vous",
      checkedOn: (date) => `Règles vérifiées selon le texte officiel en vigueur le ${date}.`,
      sources: "Sources officielles",
      otherProvinces: "Autres provinces",
      areas: { chemicals: "Liste des produits", sds: "Fiches de données de sécurité", labels: "Étiquettes", training: "Formation", program: "Programme" },
      automatic: "Vérifié par HazLedger",
      confirmed: "Confirmé par vous",
      automaticHint: "à partir de votre bibliothèque, de vos étiquettes et de vos dossiers de formation.",
      confirmedHint: "constatable seulement sur place; vous répondez une fois par année et HazLedger en garde la date.",
    },
    provinces: {
      QC: {
        name: "Québec",
        inspector: "Inspecteurs de la CNESST",
        law: "Règlement sur l'information concernant les produits dangereux (RLRQ c S-2.1, r 8.1)",
        metaTitle: "SIMDUT au Québec : règles pour les cliniques",
        metaDescription:
          "Ce que la CNESST vérifie dans une clinique au Québec : FDS en français, étiquettes du lieu de travail, formation SIMDUT mise à jour chaque année. Chaque point cité au RLRQ c S-2.1, r 8.1.",
        h1: "Le SIMDUT pour les cliniques du Québec",
        intro:
          "Au Québec, les obligations SIMDUT de l'employeur découlent de la Loi sur la santé et la sécurité du travail et du Règlement sur l'information concernant les produits dangereux. Les inspecteurs de la CNESST en vérifient l'application.",
        highlight: "Les étiquettes et les FDS doivent être offertes en français, et le programme de formation et d'information est mis à jour au moins une fois par année.",
      },
      ON: {
        name: "Ontario",
        inspector: "Inspecteurs du ministère du Travail (MTIFDC)",
        law: "Loi sur la santé et la sécurité au travail et Règlement 860",
        metaTitle: "SIMDUT en Ontario : règles pour les cliniques",
        metaDescription:
          "Ce que vérifie un inspecteur du ministère du Travail de l'Ontario : FDS, étiquettes du lieu de travail, directives SIMDUT revues chaque année. Chaque point cité à la LSST et au Règlement 860.",
        h1: "Le SIMDUT pour les cliniques de l'Ontario",
        intro:
          "En Ontario, les obligations SIMDUT de l'employeur découlent de la Loi sur la santé et la sécurité au travail et du Règlement 860. Les inspecteurs du ministère du Travail, de l'Immigration, de la Formation et du Développement des compétences en vérifient l'application.",
        highlight: "Les directives et la formation des travailleurs sont revues au moins une fois par année avec le comité mixte ou le délégué à la santé et à la sécurité.",
      },
      BC: {
        name: "Colombie-Britannique",
        inspector: "Agents de prévention de WorkSafeBC",
        law: "Occupational Health and Safety Regulation, partie 5",
        metaTitle: "SIMDUT en C.-B. : règles pour les cliniques",
        metaDescription:
          "Ce qu'un agent de prévention de WorkSafeBC vérifie en clinique : FDS à jour, étiquettes du lieu de travail, éducation et formation SIMDUT. Chaque point cité à la partie 5 du règlement.",
        h1: "Le SIMDUT pour les cliniques de la Colombie-Britannique",
        intro:
          "En Colombie-Britannique, les obligations SIMDUT de l'employeur découlent de la partie 5 de l'Occupational Health and Safety Regulation. Les agents de prévention de WorkSafeBC en vérifient l'application.",
        highlight: "Une FDS du fournisseur est remplacée après trois ans, sauf si le fournisseur confirme par écrit qu'elle n'a pas changé. Le programme SIMDUT est revu au moins une fois par année.",
      },
    },
    footer: {
      tagline: "Gestion des FDS SIMDUT pour cliniques dentaires, vétérinaires et médicales.",
      legal: "Mentions légales",
      terms: "Conditions d'utilisation",
      privacy: "Politique de confidentialité",
      contact: "Nous joindre",
    },
  },
};
