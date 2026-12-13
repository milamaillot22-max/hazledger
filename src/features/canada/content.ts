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
import type { RuleArea } from "@/features/readiness/rules";

export type CanadaLocale = "en" | "fr";

export const CANADA_BASE: Record<CanadaLocale, string> = { en: "/ca", fr: "/fr" };

export const PROVINCE_SLUGS: Record<CanadaLocale, Record<WhmisProvince, string>> = {
  en: {
    QC: "quebec",
    ON: "ontario",
    BC: "british-columbia",
    AB: "alberta",
    MB: "manitoba",
    NS: "nova-scotia",
    NB: "new-brunswick",
    NL: "newfoundland-and-labrador",
    PE: "prince-edward-island",
    YT: "yukon",
  },
  fr: {
    QC: "quebec",
    ON: "ontario",
    BC: "colombie-britannique",
    AB: "alberta",
    MB: "manitoba",
    NS: "nouvelle-ecosse",
    NB: "nouveau-brunswick",
    NL: "terre-neuve-et-labrador",
    PE: "ile-du-prince-edouard",
    YT: "yukon",
  },
};

/** Order of the province cards: Québec first (largest French market), then by size. */
export const PROVINCE_ORDER: WhmisProvince[] = ["QC", "ON", "BC", "AB", "MB", "NS", "NB", "NL", "PE", "YT"];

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
  coverage: { eyebrow: string; title: string; description: string; cta: string; enforcedBy: string; points: (n: number) => string };
  features: { eyebrow: string; title: string; items: { title: string; body: string }[] };
  pricing: {
    eyebrow: string;
    title: string;
    per: string;
    perGroup: string;
    annual: string;
    note: string;
    cta: string;
    included: string;
    popular: string;
    /** In PLANS order (Essential, Clinic, Group); prices come from src/config/pricing.ts. */
    plans: { name: string; blurb: string }[];
  };
  faq: { eyebrow: string; title: string; items: { q: string; a: string }[] };
  final: { title: string; body: string; cta: string };
  province: {
    breadcrumb: string;
    rulesEyebrow: string;
    rulesTitle: string;
    rulesDescription: string;
    citation: string;
    checkedOn: (date: string) => string;
    sources: string;
    otherProvinces: string;
    areas: Record<RuleArea, string>;
    automatic: string;
    confirmed: string;
    automaticHint: string;
    confirmedHint: string;
  };
  provinces: Record<WhmisProvince, ProvinceText>;
  footer: { tagline: string; legal: string; terms: string; privacy: string; contact: string };
};

/**
 * Register: professional B2B, as Québec and Canadian OHS publications and
 * software vendors write (CNESST, CCOHS, Ontario WHMIS guide, CFIB, SST
 * vendors): formal "vous", regulatory vocabulary (exigences, obligations de
 * l'employeur, milieu de travail, mise à jour, diffusion), nominal headings,
 * full-sentence answers. OQLF terms: fiche de données de sécurité (FDS),
 * produit dangereux, étiquette du lieu de travail, mention d'avertissement,
 * équipement de protection individuelle, travailleur.
 */
export const CANADA_TEXT: Record<CanadaLocale, CanadaText> = {
  en: {
    htmlLang: "en-CA",
    ogLocale: "en_CA",
    nav: {
      home: "HazLedger Canada home",
      product: "Solution",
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
      metaTitle: "SDS Management and WHMIS Compliance for Clinics",
      metaDescription:
        "SDS and WHMIS software for dental, veterinary and medical clinics in Québec, Ontario, BC, Alberta, the Prairies, the Atlantic provinces and Yukon, each requirement tied to its regulation.",
      eyebrow: "WHMIS 2015 · 9 provinces and Yukon",
      h1: "SDS management and WHMIS compliance for clinics",
      lead:
        "HazLedger centralizes your safety data sheets, keeps them current and gives every worker access at all times through a QR poster. Each requirement of your province is verified and documented, ready to present during an inspection.",
      sub: "Up and running in an afternoon, with nothing to install.",
      ctaPrimary: "Start your free trial",
      ctaSecondary: "Requirements by province",
      proof: ["Requirements tied to your province's regulations", "Bilingual SDS support", "Interface, labels and training in English and French"],
    },
    aha: {
      eyebrow: "How it works",
      title: "From supplier SDS to an inspection-ready record in three steps",
      steps: [
        { label: "Capture", title: "Label or SDS capture", body: "Photograph the container or upload the supplier's PDF, in English, French or both." },
        { label: "Extraction", title: "Extraction of all 16 sections", body: "Classification, pictograms, first aid, protective equipment and revision date are extracted in about 30 seconds." },
        { label: "Approval", title: "Review and release", body: "Once approved, the record is available to your team through the QR poster and included in your compliance tracking." },
      ],
      cta: "Try it with your own SDSs",
      ctaNote: "Free trial · No commitment",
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
      added: "Approved · Current",
      footer: "87 SDSs current · QR poster synced",
    },
    gallery: {
      eyebrow: "Clinical settings",
      title: "Every room where hazardous products are used or stored",
      description: "From treatment rooms to the supply room, each worker reaches the right SDS by scanning the QR poster.",
      tiles: [
        { alt: "Organized clinic supply and procedure room with labelled storage", room: "Supply room & lab", caption: "Reagents, sterilants and cleaning products, each with a current SDS." },
        { alt: "Bright, modern dental treatment room", room: "Dental operatory", caption: "Etchants, bonding agents and disinfectants, listed by workstation." },
        { alt: "Veterinary team performing an ultrasound on a small dog", room: "Veterinary treatment room", caption: "Anaesthetic gases and laboratory reagents, accessible to every technician." },
      ],
    },
    animation: { play: "Play animation", pause: "Pause animation" },
    demo: {
      eyebrow: "Canadian SDSs",
      title: "Built for bilingual SDSs",
      description:
        "Canadian SDSs are often bilingual and use varying date formats. HazLedger interprets both language versions and flags any ambiguous date for review.",
      steps: [
        { title: "One record for both versions", body: "The English and French sections are combined into a single record, presented in your clinic's working language." },
        {
          title: "Structured in 16 sections",
          body: "Information is organized as set out in Schedule 1 of the Hazardous Products Regulations: identification, classification, first aid, personal protection and revision date.",
        },
        { title: "Verified before release", body: "CAS numbers are validated, and no SDS reaches your team before you approve it." },
      ],
      sds: {
        fileName: "SDS_Isopropyl-Alcohol-70_EN-FR.pdf",
        product: "Isopropyl alcohol 70% wipes",
        supplier: "Fictional supplier · Laval, QC",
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
        cas: "CAS 67-63-0 · validated",
        status: "Pending approval",
        languages: "EN · FR",
      },
      note: "Illustrative example. Fictional supplier; standard classification for 70% isopropyl alcohol.",
    },
    coverage: {
      eyebrow: "Regulatory framework",
      title: "WHMIS requirements specific to each province",
      description:
        "Suppliers are subject to the federal Hazardous Products Regulations, while employer obligations are set by each province. HazLedger assesses your clinic against the applicable regulations, section by section.",
      cta: "View requirements",
      enforcedBy: "Enforcement: ",
      points: (n) => `${n} requirements verified`,
    },
    features: {
      eyebrow: "Features",
      title: "Everything an inspector asks for, in one place",
      items: [
        { title: "SDS library", body: "Each hazardous product is paired with its supplier SDS, reviewed and dated. Discontinued products are archived." },
        { title: "Team QR poster", body: "Workers open SDSs on their phone, with no account required, in English or French." },
        { title: "Workplace labels", body: "WHMIS workplace labels for decanted products are ready to print, in French for Québec clinics." },
        { title: "Training records", body: "General WHMIS training and product-specific training are signed by each worker and recorded." },
        { title: "Purchase tracking", body: "Forwarded invoices are analyzed to identify the hazardous products purchased and any missing SDSs." },
        { title: "Compliance check", body: "An inspection readiness score ties each requirement to the applicable regulatory provision." },
      ],
    },
    pricing: {
      eyebrow: "Pricing",
      title: "Three plans, one for every clinic",
      per: "per location, per month",
      perGroup: "per month, up to 3 locations",
      popular: "Most popular",
      plans: [
        { name: "Essential", blurb: "Up to 75 SDSs and 20 AI scans a month: the SDS library, QR poster, labels, training log and inspection check." },
        { name: "Clinic", blurb: "Unlimited SDSs, plus the Monday email, inspection day mode, SDS finder, revision alerts, shelf scan and Ask HazLedger." },
        { name: "Group", blurb: "Everything in Clinic for up to 3 locations, every location on one screen, and expiring read-only links for inspectors and insurers." },
      ],
      annual: "Two months free with annual billing.",
      note: "Billed in Canadian dollars, plus applicable taxes.",
      cta: "Start your free trial",
      included: "Free trial with credit card. Cancel any time before the trial ends.",
    },
    faq: {
      eyebrow: "FAQ",
      title: "Frequently asked questions",
      items: [
        {
          q: "Which provinces are covered?",
          a: "HazLedger covers Québec, Ontario, British Columbia, Alberta, Manitoba, Nova Scotia, New Brunswick, Newfoundland and Labrador, Prince Edward Island and Yukon. Each requirement is tied to the applicable text: the Regulation respecting hazardous products information in Québec; the Occupational Health and Safety Act and Regulation 860 in Ontario; Part 5 of the Occupational Health and Safety Regulation in British Columbia; Part 29 of the Occupational Health and Safety Code in Alberta; and each other province's or territory's WHMIS regulation. Saskatchewan, the Northwest Territories and Nunavut are not covered yet.",
        },
        {
          q: "Is the solution available in French?",
          a: "The interface, worker access, workplace labels, WHMIS training and weekly report are all available in French. Clinics located in Québec are set up in French by default, and each user can choose English.",
        },
        {
          q: "How are bilingual SDSs handled?",
          a: "Both language versions are analyzed and combined into a single record. The summary is prepared in your clinic's working language from the corresponding version of the SDS.",
        },
        {
          q: "Does HazLedger replace WHMIS training?",
          a: "HazLedger delivers general WHMIS training and product-specific training, and keeps signed proof of completion. As provincial regulations require, the employer remains responsible for adapting training to the specific conditions of its workplace.",
        },
        {
          q: "Where is data hosted?",
          a: "Data is hosted in the United States and encrypted in transit and at rest. In Québec, before personal information such as worker names is communicated outside the province, a business must conduct a privacy impact assessment (Act respecting the protection of personal information in the private sector, s. 17). We provide the information required for that assessment on request.",
        },
        {
          q: "How does billing work in Canada?",
          a: "Three plans, billed in Canadian dollars, plus applicable taxes: Essential at $109, Clinic at $199 per location per month, and Group at $399 per month for up to 3 locations. Annual billing gives two months free (Clinic: $1,990 per year). No currency conversion applies.",
        },
      ],
    },
    final: {
      title: "Prepare your clinic for its next inspection",
      body: "Scan your first SDSs today; your team's QR poster is ready the same day.",
      cta: "Start your free trial",
    },
    province: {
      breadcrumb: "Canada",
      rulesEyebrow: "Regulatory requirements",
      rulesTitle: "What an inspection covers",
      rulesDescription: "Requirements HazLedger assesses for your clinic, each with the corresponding regulatory provision.",
      citation: "Reference:",
      checkedOn: (date) => `Requirements verified against the official text in force on ${date}.`,
      sources: "Official texts",
      otherProvinces: "Other provinces",
      areas: { chemicals: "Product inventory", sds: "Safety data sheets", labels: "Labelling", training: "Training", emergency: "Emergency washing", program: "WHMIS program" },
      automatic: "Automated check",
      confirmed: "Annual attestation",
      automaticHint: "based on your SDS library, labels and training records.",
      confirmedHint: "for items that can only be observed on site; HazLedger records the date of each attestation.",
    },
    provinces: {
      QC: {
        name: "Québec",
        inspector: "CNESST",
        law: "Regulation respecting hazardous products information (CQLR c S-2.1, r 8.1)",
        metaTitle: "WHMIS in Québec: Requirements for Clinics",
        metaDescription:
          "WHMIS for Québec clinics: SDSs and labels in French, workplace labels, a training program updated yearly, eyewash. Each requirement cited to Québec law.",
        h1: "WHMIS in Québec clinics",
        intro:
          "In Québec, employer WHMIS obligations derive from the Act respecting occupational health and safety and the Regulation respecting hazardous products information. They are enforced by the Commission des normes, de l'équité, de la santé et de la sécurité du travail (CNESST).",
        highlight: "Labels and SDSs must be available in French, and the training and information program must be updated at least once a year.",
      },
      ON: {
        name: "Ontario",
        inspector: "Ministry of Labour (MLITSD)",
        law: "Occupational Health and Safety Act and R.R.O. 1990, Reg. 860",
        metaTitle: "WHMIS in Ontario: Requirements for Clinics",
        metaDescription:
          "WHMIS for Ontario clinics: supplier SDSs, workplace labels, worker instruction reviewed yearly. Each requirement cited to the OHSA and Regulation 860.",
        h1: "WHMIS in Ontario clinics",
        intro:
          "In Ontario, employer WHMIS obligations derive from the Occupational Health and Safety Act and Regulation 860. They are enforced by inspectors of the Ministry of Labour, Immigration, Training and Skills Development.",
        highlight: "Worker instruction and training must be reviewed at least once a year, in consultation with the joint health and safety committee or representative.",
      },
      BC: {
        name: "British Columbia",
        inspector: "WorkSafeBC",
        law: "Occupational Health and Safety Regulation, Part 5",
        metaTitle: "WHMIS in BC: Requirements for Clinics",
        metaDescription:
          "WHMIS for BC clinics: current SDSs, workplace labels, worker education, emergency eyewash. Each requirement cited to Part 5 of the OHS Regulation.",
        h1: "WHMIS in British Columbia clinics",
        intro:
          "In British Columbia, employer WHMIS obligations derive from Part 5 of the Occupational Health and Safety Regulation. They are enforced by WorkSafeBC prevention officers.",
        highlight:
          "A supplier SDS must be replaced once it is three years old, unless the supplier confirms in writing that it is unchanged. The WHMIS program must be reviewed at least once a year.",
      },
      AB: {
        name: "Alberta",
        inspector: "Alberta OHS officers",
        law: "Occupational Health and Safety Code, Part 29 (Alta Reg 191/2021)",
        metaTitle: "WHMIS in Alberta: Requirements for Clinics",
        metaDescription:
          "WHMIS for Alberta clinics: supplier SDSs, work site labels, training on each product's procedures, emergency eyewash. Each requirement cited to the OHS Code.",
        h1: "WHMIS in Alberta clinics",
        intro:
          "In Alberta, employer WHMIS obligations derive from Part 29 of the Occupational Health and Safety Code, made under the Occupational Health and Safety Act. They are enforced by Alberta occupational health and safety officers.",
        highlight:
          "Training must cover the procedures for each hazardous product, developed with the joint committee or representative if there is one, and an SDS must be updated within 90 days of significant new data.",
      },
      MB: {
        name: "Manitoba",
        inspector: "Manitoba safety and health officers",
        law: "Workplace Safety and Health Regulation, Part 35 (Man. Reg. 217/2006)",
        metaTitle: "WHMIS in Manitoba: Requirements for Clinics",
        metaDescription: "WHMIS for Manitoba clinics: supplier SDSs, workplace labels, training on each product, a program reviewed yearly. Each requirement cited to Part 35.",
        h1: "WHMIS in Manitoba clinics",
        intro: "In Manitoba, employer WHMIS obligations derive from Part 35 of the Workplace Safety and Health Regulation, made under The Workplace Safety and Health Act. They are enforced by Manitoba safety and health officers.",
        highlight: "Training must cover each hazardous product the worker works with, and the program must be reviewed at least once a year with the committee or representative.",
      },
      NS: {
        name: "Nova Scotia",
        inspector: "Nova Scotia OHS officers",
        law: "Workplace Health and Safety Regulations, Part 3 (N.S. Reg. 52/2013)",
        metaTitle: "WHMIS in Nova Scotia: Requirements for Clinics",
        metaDescription: "WHMIS for Nova Scotia clinics: SDSs no older than three years, a back-up for electronic SDSs, workplace labels, yearly review. Each requirement cited.",
        h1: "WHMIS in Nova Scotia clinics",
        intro: "In Nova Scotia, employer WHMIS obligations derive from Part 3 of the Workplace Health and Safety Regulations, made under the Occupational Health and Safety Act. They are enforced by Nova Scotia occupational health and safety officers.",
        highlight: "An electronic SDS counts only if a back-up version is available, and a supplier SDS that is three years old must be replaced where possible.",
      },
      NB: {
        name: "New Brunswick",
        inspector: "WorkSafeNB",
        law: "WHMIS Regulation (N.B. Reg. 2016-6)",
        metaTitle: "WHMIS in New Brunswick: Requirements for Clinics",
        metaDescription: "WHMIS for New Brunswick clinics: supplier SDSs, workplace labels, training evaluated regularly, a program reviewed yearly. Each requirement cited.",
        h1: "WHMIS in New Brunswick clinics",
        intro: "In New Brunswick, employer WHMIS obligations derive from the Workplace Hazardous Materials Information System Regulation, made under the Occupational Health and Safety Act. They are enforced by WorkSafeNB.",
        highlight: "The education and training program is developed with the committee or representative and reviewed at least once a year, and workers' knowledge is evaluated regularly.",
      },
      NL: {
        name: "Newfoundland and Labrador",
        inspector: "Newfoundland and Labrador OHS officers",
        law: "WHMIS Regulations, 2018 (NLR 34/18)",
        metaTitle: "WHMIS in Newfoundland and Labrador Clinics",
        metaDescription: "WHMIS for Newfoundland and Labrador clinics: SDSs no older than three years, workplace labels, a training program reviewed yearly. Each requirement cited.",
        h1: "WHMIS in Newfoundland and Labrador clinics",
        intro: "In Newfoundland and Labrador, employer WHMIS obligations derive from the Workplace Hazardous Materials Information System (WHMIS) Regulations, 2018, made under the Occupational Health and Safety Act. They are enforced by occupational health and safety officers.",
        highlight: "A supplier SDS that is three years old must be replaced where possible, and the training program must be reviewed at least once a year.",
      },
      PE: {
        name: "Prince Edward Island",
        inspector: "P.E.I. OHS officers",
        law: "WHMIS Regulations (Occupational Health and Safety Act, c. O-1.01)",
        metaTitle: "WHMIS in P.E.I.: Requirements for Clinics",
        metaDescription: "WHMIS for P.E.I. clinics: supplier SDSs accessible at all times, workplace labels, a training program reviewed yearly. Each requirement cited.",
        h1: "WHMIS in Prince Edward Island clinics",
        intro: "In Prince Edward Island, employer WHMIS obligations derive from the Workplace Hazardous Materials Information System Regulations, made under the Occupational Health and Safety Act. They are enforced by occupational health and safety officers.",
        highlight: "SDSs must be kept in an appropriate place and accessible at all times, and the training program must be reviewed at least once a year.",
      },
      YT: {
        name: "Yukon",
        inspector: "Yukon OHS officers",
        law: "WHMIS Regulation (O.I.C. 2015/151)",
        metaTitle: "WHMIS in Yukon: Requirements for Clinics",
        metaDescription: "WHMIS for Yukon clinics: SDSs no older than three years, workplace labels, a training program reviewed yearly. Each requirement cited to the regulation.",
        h1: "WHMIS in Yukon clinics",
        intro: "In Yukon, employer WHMIS obligations derive from the Workplace Hazardous Materials Information System Regulation, made under the Occupational Health and Safety Act. They are enforced by occupational health and safety officers.",
        highlight: "A supplier SDS in use for three years must be replaced where possible, and SDSs must also be available to first-aid attendants.",
      },
    },
    footer: {
      tagline: "SDS management and WHMIS compliance for dental, veterinary and medical clinics.",
      legal: "Legal",
      terms: "Terms of Service",
      privacy: "Privacy Policy",
      contact: "Contact us",
    },
  },

  fr: {
    htmlLang: "fr-CA",
    ogLocale: "fr_CA",
    nav: {
      home: "Accueil HazLedger Canada",
      product: "Solution",
      provinces: "Provinces",
      pricing: "Tarification",
      faq: "FAQ",
      signIn: "Se connecter",
      start: "Essai gratuit",
      otherLanguage: "English",
      otherLanguageLabel: "English version",
      us: "États-Unis",
    },
    hub: {
      metaTitle: "Gestion des FDS et conformité SIMDUT | Cliniques",
      metaDescription:
        "Logiciel de FDS et de SIMDUT pour les cliniques dentaires, vétérinaires et médicales du Québec, de l'Ontario, de l'Ouest, de l'Atlantique et du Yukon, règlement cité.",
      eyebrow: "SIMDUT 2015 · 9 provinces et le Yukon",
      h1: "Gestion des FDS et conformité au SIMDUT pour les cliniques",
      lead:
        "HazLedger centralise vos fiches de données de sécurité, en assure la mise à jour et les rend accessibles en tout temps à vos travailleurs, en français, au moyen d'une affiche à code QR. Chaque exigence de votre province fait l'objet d'une vérification documentée, prête à présenter lors d'une inspection.",
      sub: "Mise en place en un après-midi, sans installation.",
      ctaPrimary: "Démarrer l'essai gratuit",
      ctaSecondary: "Exigences par province",
      proof: ["Exigences rattachées à la réglementation de votre province", "Prise en charge des FDS bilingues", "Interface, étiquettes et formation en français"],
    },
    aha: {
      eyebrow: "Fonctionnement",
      title: "De la FDS du fournisseur à un dossier prêt pour l'inspection, en trois étapes",
      steps: [
        { label: "Saisie", title: "Numérisation de l'étiquette ou de la FDS", body: "Photographiez le contenant ou téléversez le PDF du fournisseur, en français, en anglais ou bilingue." },
        {
          label: "Extraction",
          title: "Extraction des 16 rubriques",
          body: "Classification, pictogrammes, premiers soins, équipements de protection et date de révision sont extraits en une trentaine de secondes.",
        },
        {
          label: "Validation",
          title: "Validation et diffusion",
          body: "Une fois validée, la fiche est accessible à l'équipe au moyen de l'affiche QR et intégrée à votre suivi de conformité.",
        },
      ],
      cta: "Essayer avec vos propres FDS",
      ctaNote: "Essai gratuit · Sans engagement",
      brand: "EXEMPLE",
      productShort: "Lingettes d'alcool isopropylique 70 %",
      productName: "Lingettes d'alcool isopropylique 70 %",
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
      percentSuffix: " %",
      ready: "prête",
      inspectionReady: "Prête pour l'inspection",
      added: "Validée · À jour",
      footer: "87 FDS à jour · affiche QR synchronisée",
    },
    gallery: {
      eyebrow: "Milieux cliniques",
      title: "Tous les locaux où des produits dangereux sont utilisés ou entreposés",
      description: "De la salle de traitement à la réserve, chaque travailleur accède à la bonne FDS en balayant l'affiche QR.",
      tiles: [
        {
          alt: "Réserve et salle d'intervention organisées, aux rangements étiquetés",
          room: "Réserve et laboratoire",
          caption: "Réactifs, stérilisants et produits d'entretien, chacun accompagné de sa FDS à jour.",
        },
        { alt: "Salle de traitement dentaire moderne et lumineuse", room: "Salle de traitement dentaire", caption: "Agents de mordançage, adhésifs et désinfectants, répertoriés par poste de travail." },
        {
          alt: "Équipe vétérinaire effectuant une échographie sur un petit chien",
          room: "Salle de soins vétérinaires",
          caption: "Gaz anesthésiques et réactifs de laboratoire, accessibles à toute l'équipe technique.",
        },
      ],
    },
    animation: { play: "Lancer l'animation", pause: "Mettre l'animation en pause" },
    demo: {
      eyebrow: "FDS canadiennes",
      title: "Prise en charge des FDS bilingues",
      description:
        "Les FDS canadiennes sont souvent bilingues et leurs dates suivent des formats variés. HazLedger interprète les deux versions linguistiques et signale toute date ambiguë pour validation.",
      steps: [
        { title: "Un dossier unique pour les deux versions", body: "Les parties française et anglaise sont regroupées en un seul dossier, présenté dans la langue de travail de votre clinique." },
        {
          title: "Structure en 16 rubriques",
          body: "Les renseignements sont organisés selon l'annexe 1 du Règlement sur les produits dangereux : identification, classification, premiers soins, protection individuelle et date de révision.",
        },
        { title: "Contrôle avant diffusion", body: "Les numéros CAS sont validés, et aucune fiche n'est diffusée à l'équipe avant votre approbation." },
      ],
      sds: {
        fileName: "FDS_Alcool-isopropylique-70_FR-EN.pdf",
        product: "Lingettes d'alcool isopropylique 70 %",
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
        cas: "CAS 67-63-0 · validé",
        status: "En attente de validation",
        languages: "FR · EN",
      },
      note: "Exemple à titre illustratif. Fournisseur fictif; classification usuelle de l'alcool isopropylique à 70 %.",
    },
    french: {
      eyebrow: "Langue française",
      title: "Une solution conçue pour le milieu de travail québécois",
      description:
        "Au Québec, les étiquettes et les fiches de données de sécurité doivent être offertes en français. HazLedger l'est intégralement, de l'interface aux documents remis aux travailleurs.",
      items: [
        { title: "Interface en français", body: "Écrans, notifications et rapport hebdomadaire sont offerts en français; chaque personne peut choisir l'anglais." },
        { title: "Résumés de FDS en français", body: "Les résumés sont établis à partir de la version française des FDS bilingues." },
        { title: "Étiquettes du lieu de travail", body: "Les étiquettes SIMDUT des produits transvidés sont produites en français, avec pictogrammes et mentions réglementaires." },
        { title: "Formation SIMDUT en français", body: "La formation générale et les formations propres à chaque produit sont attestées par la signature de chaque travailleur." },
      ],
    },
    coverage: {
      eyebrow: "Cadre réglementaire",
      title: "Des exigences SIMDUT propres à chaque province",
      description:
        "Les fournisseurs sont assujettis au Règlement fédéral sur les produits dangereux, tandis que les obligations de l'employeur relèvent de chaque province. HazLedger évalue la conformité de votre clinique selon la réglementation applicable, article par article.",
      cta: "Consulter les exigences",
      enforcedBy: "Surveillance : ",
      points: (n) => `${n} exigences vérifiées`,
    },
    features: {
      eyebrow: "Fonctionnalités",
      title: "Les documents exigés lors d'une inspection, réunis au même endroit",
      items: [
        { title: "Bibliothèque de FDS", body: "Chaque produit dangereux est associé à la FDS de son fournisseur, vérifiée et datée. Les produits retirés sont archivés." },
        { title: "Affiche QR de l'équipe", body: "Les travailleurs consultent les FDS sur leur téléphone, sans créer de compte, en français ou en anglais." },
        { title: "Étiquettes du lieu de travail", body: "Les étiquettes SIMDUT des produits transvidés sont prêtes à imprimer, en français pour les cliniques du Québec." },
        { title: "Registre de formation", body: "La formation générale SIMDUT et les formations par produit sont signées par chaque travailleur et consignées au registre." },
        { title: "Suivi des achats", body: "Les factures transmises sont analysées afin de repérer les produits dangereux achetés et les FDS manquantes." },
        { title: "Vérification de conformité", body: "Un indicateur de préparation à l'inspection rattache chaque exigence à la disposition réglementaire applicable." },
      ],
    },
    pricing: {
      eyebrow: "Tarification",
      title: "Trois forfaits, un pour chaque clinique",
      per: "par établissement, par mois",
      perGroup: "par mois, jusqu'à 3 établissements",
      popular: "Le plus choisi",
      plans: [
        { name: "Essentiel", blurb: "Jusqu'à 75 FDS et 20 numérisations IA par mois : la bibliothèque de FDS, l'affiche QR, les étiquettes, le registre de formation et la vérification d'inspection." },
        { name: "Clinique", blurb: "FDS illimitées, plus le courriel du lundi, le mode jour d'inspection, la recherche de FDS, les alertes de révision, le scan d'étagère et Demander à HazLedger." },
        { name: "Groupe", blurb: "Tout le forfait Clinique pour un maximum de 3 établissements, tous sur un seul écran, et des liens en lecture seule qui expirent pour les inspecteurs et les assureurs." },
      ],
      annual: "Deux mois offerts avec la facturation annuelle.",
      note: "Facturé en dollars canadiens, taxes en sus.",
      cta: "Démarrer l'essai gratuit",
      included: "Essai gratuit avec carte de crédit, résiliable en tout temps avant la fin de la période d'essai.",
    },
    faq: {
      eyebrow: "FAQ",
      title: "Questions fréquentes",
      items: [
        {
          q: "Quelles provinces sont couvertes?",
          a: "HazLedger couvre le Québec, l'Ontario, la Colombie-Britannique, l'Alberta, le Manitoba, la Nouvelle-Écosse, le Nouveau-Brunswick, Terre-Neuve-et-Labrador, l'Île-du-Prince-Édouard et le Yukon. Chaque exigence est rattachée au texte applicable : le Règlement sur l'information concernant les produits dangereux au Québec; la Loi sur la santé et la sécurité au travail et le Règlement 860 en Ontario; la partie 5 de l'Occupational Health and Safety Regulation en Colombie-Britannique; la partie 29 de l'Occupational Health and Safety Code en Alberta; et le règlement sur le SIMDUT de chaque autre province ou territoire. La Saskatchewan, les Territoires du Nord-Ouest et le Nunavut ne sont pas encore couverts.",
        },
        {
          q: "La solution est-elle offerte entièrement en français?",
          a: "L'interface, l'accès des travailleurs, les étiquettes du lieu de travail, la formation SIMDUT et le rapport hebdomadaire sont offerts en français. Les cliniques situées au Québec sont configurées en français par défaut; chaque personne peut choisir l'anglais.",
        },
        {
          q: "Comment les FDS bilingues sont-elles traitées?",
          a: "Les deux versions linguistiques sont analysées et regroupées en un seul dossier. Le résumé en français est établi à partir de la version française de la fiche.",
        },
        {
          q: "HazLedger remplace-t-il la formation SIMDUT?",
          a: "HazLedger fournit une formation générale et des formations propres à chaque produit, et en conserve la preuve signée. Conformément à la réglementation, l'employeur demeure responsable d'adapter la formation aux conditions particulières de son milieu de travail.",
        },
        {
          q: "Où les données sont-elles hébergées?",
          a: "Les données sont hébergées aux États-Unis et chiffrées en transit et au repos. Avant de communiquer à l'extérieur du Québec des renseignements personnels, comme le nom des travailleurs, une entreprise doit procéder à une évaluation des facteurs relatifs à la vie privée (Loi sur la protection des renseignements personnels dans le secteur privé, art. 17). Nous fournissons sur demande les renseignements nécessaires à cette évaluation.",
        },
        {
          q: "Comment la facturation fonctionne-t-elle au Canada?",
          a: "Trois forfaits, facturés en dollars canadiens, taxes en sus : Essentiel à 109 $, Clinique à 199 $ par établissement, par mois, et Groupe à 399 $ par mois pour un maximum de 3 établissements. La facturation annuelle offre deux mois gratuits (Clinique : 1 990 $ par année). Aucune conversion de devises ne s'applique.",
        },
      ],
    },
    final: {
      title: "Préparez votre clinique à sa prochaine inspection",
      body: "Numérisez vos premières FDS dès aujourd'hui; l'affiche QR de votre équipe est prête le jour même.",
      cta: "Démarrer l'essai gratuit",
    },
    province: {
      breadcrumb: "Canada",
      rulesEyebrow: "Exigences réglementaires",
      rulesTitle: "Les points vérifiés lors d'une inspection",
      rulesDescription: "Exigences évaluées par HazLedger pour votre clinique, accompagnées de la disposition réglementaire correspondante.",
      citation: "Référence :",
      checkedOn: (date) => `Exigences vérifiées selon le texte officiel en vigueur le ${date}.`,
      sources: "Textes officiels",
      otherProvinces: "Autres provinces",
      areas: { chemicals: "Inventaire des produits", sds: "Fiches de données de sécurité", labels: "Étiquetage", training: "Formation", emergency: "Lavage d'urgence", program: "Programme SIMDUT" },
      automatic: "Vérification automatique",
      confirmed: "Attestation annuelle",
      automaticHint: "établie à partir de votre bibliothèque de FDS, de vos étiquettes et de vos registres de formation.",
      confirmedHint: "pour les éléments constatables uniquement sur place; HazLedger conserve la date de chaque attestation.",
    },
    provinces: {
      QC: {
        name: "Québec",
        inspector: "CNESST",
        law: "Règlement sur l'information concernant les produits dangereux (RLRQ, c. S-2.1, r. 8.1)",
        metaTitle: "SIMDUT au Québec : exigences pour les cliniques",
        metaDescription:
          "SIMDUT au Québec : FDS et étiquettes en français, étiquettes du lieu de travail, programme de formation mis à jour chaque année et douche oculaire.",
        h1: "Le SIMDUT dans les cliniques du Québec",
        intro:
          "Au Québec, les obligations de l'employeur en matière de SIMDUT découlent de la Loi sur la santé et la sécurité du travail et du Règlement sur l'information concernant les produits dangereux. Leur application relève de la Commission des normes, de l'équité, de la santé et de la sécurité du travail (CNESST).",
        highlight: "Les étiquettes et les FDS doivent être offertes en français, et le programme de formation et d'information doit être mis à jour au moins une fois par année.",
      },
      ON: {
        name: "Ontario",
        inspector: "ministère du Travail (MTIFDC)",
        law: "Loi sur la santé et la sécurité au travail et Règlement 860",
        metaTitle: "SIMDUT en Ontario : exigences pour les cliniques",
        metaDescription:
          "SIMDUT en Ontario : FDS des fournisseurs, étiquettes du lieu de travail, directives revues chaque année. Chaque exigence renvoie à la LSST et au Règlement 860.",
        h1: "Le SIMDUT dans les cliniques de l'Ontario",
        intro:
          "En Ontario, les obligations de l'employeur en matière de SIMDUT découlent de la Loi sur la santé et la sécurité au travail et du Règlement 860. Leur application relève des inspecteurs du ministère du Travail, de l'Immigration, de la Formation et du Développement des compétences.",
        highlight:
          "Les directives et la formation des travailleurs doivent être revues au moins une fois par année, en consultation avec le comité mixte ou le délégué à la santé et à la sécurité.",
      },
      BC: {
        name: "Colombie-Britannique",
        inspector: "WorkSafeBC",
        law: "Occupational Health and Safety Regulation, partie 5",
        metaTitle: "SIMDUT en C.-B. : exigences pour les cliniques",
        metaDescription:
          "SIMDUT en Colombie-Britannique : FDS à jour, étiquettes du lieu de travail, formation des travailleurs, douche oculaire. Références à la partie 5 du règlement.",
        h1: "Le SIMDUT dans les cliniques de la Colombie-Britannique",
        intro:
          "En Colombie-Britannique, les obligations de l'employeur en matière de SIMDUT découlent de la partie 5 de l'Occupational Health and Safety Regulation. Leur application relève des agents de prévention de WorkSafeBC.",
        highlight:
          "Une FDS de fournisseur doit être remplacée lorsqu'elle date de trois ans, sauf confirmation écrite du fournisseur qu'elle est inchangée. Le programme SIMDUT doit être revu au moins une fois par année.",
      },
      AB: {
        name: "Alberta",
        inspector: "agents de santé et de sécurité au travail de l'Alberta",
        law: "Occupational Health and Safety Code, partie 29 (Alta Reg 191/2021)",
        metaTitle: "SIMDUT en Alberta : exigences pour les cliniques",
        metaDescription:
          "SIMDUT en Alberta : FDS des fournisseurs, étiquettes du lieu de travail, formation sur les procédures de chaque produit, rince-yeux. Références au OHS Code.",
        h1: "Le SIMDUT dans les cliniques de l'Alberta",
        intro:
          "En Alberta, les obligations de l'employeur en matière de SIMDUT découlent de la partie 29 de l'Occupational Health and Safety Code, pris en vertu de l'Occupational Health and Safety Act. Leur application relève des agents de santé et de sécurité au travail de l'Alberta.",
        highlight:
          "La formation doit couvrir les procédures propres à chaque produit dangereux, élaborées avec le comité mixte ou le représentant s'il y en a un, et une FDS doit être mise à jour dans les 90 jours d'une nouvelle donnée importante.",
      },
      MB: {
        name: "Manitoba",
        inspector: "agents de sécurité et d'hygiène du Manitoba",
        law: "Workplace Safety and Health Regulation, partie 35 (Règl. du Man. 217/2006)",
        metaTitle: "SIMDUT au Manitoba : exigences pour les cliniques",
        metaDescription: "SIMDUT au Manitoba : FDS des fournisseurs, étiquettes du lieu de travail, formation sur chaque produit, programme revu chaque année. Partie 35 citée.",
        h1: "Le SIMDUT dans les cliniques du Manitoba",
        intro: "Au Manitoba, les obligations de l'employeur en matière de SIMDUT découlent de la partie 35 du Workplace Safety and Health Regulation, pris en vertu de la Loi sur la sécurité et l'hygiène du travail. Leur application relève des agents de sécurité et d'hygiène du Manitoba.",
        highlight: "La formation doit couvrir chaque produit dangereux avec lequel le travailleur travaille, et le programme doit être revu au moins une fois par année avec le comité ou le représentant.",
      },
      NS: {
        name: "Nouvelle-Écosse",
        inspector: "agents de santé et de sécurité au travail de la Nouvelle-Écosse",
        law: "Workplace Health and Safety Regulations, partie 3 (Règl. de la N.-É. 52/2013)",
        metaTitle: "SIMDUT en Nouvelle-Écosse : exigences cliniques",
        metaDescription: "SIMDUT en Nouvelle-Écosse : FDS de moins de trois ans, copie de secours des FDS électroniques, étiquettes, revue annuelle. Chaque exigence citée.",
        h1: "Le SIMDUT dans les cliniques de la Nouvelle-Écosse",
        intro: "En Nouvelle-Écosse, les obligations de l'employeur en matière de SIMDUT découlent de la partie 3 des Workplace Health and Safety Regulations, pris en vertu de l'Occupational Health and Safety Act. Leur application relève des agents de santé et de sécurité au travail de la Nouvelle-Écosse.",
        highlight: "Une FDS électronique n'est valable que si une version de secours est disponible, et une FDS de fournisseur qui a trois ans doit être remplacée lorsque c'est possible.",
      },
      NB: {
        name: "Nouveau-Brunswick",
        inspector: "Travail sécuritaire NB",
        law: "Règlement sur le SIMDUT (Règl. du N.-B. 2016-6)",
        metaTitle: "SIMDUT au Nouveau-Brunswick : exigences cliniques",
        metaDescription: "SIMDUT au Nouveau-Brunswick : FDS des fournisseurs, étiquettes du lieu de travail, formation évaluée, programme revu chaque année. Chaque exigence citée.",
        h1: "Le SIMDUT dans les cliniques du Nouveau-Brunswick",
        intro: "Au Nouveau-Brunswick, les obligations de l'employeur en matière de SIMDUT découlent du Règlement sur le système d'information sur les matières dangereuses utilisées au travail, pris en vertu de la Loi sur l'hygiène et la sécurité au travail. Leur application relève de Travail sécuritaire NB.",
        highlight: "Le programme d'éducation et de formation est élaboré avec le comité ou le représentant et revu au moins une fois par année, et les connaissances des travailleurs sont évaluées régulièrement.",
      },
      NL: {
        name: "Terre-Neuve-et-Labrador",
        inspector: "agents de santé et de sécurité au travail de Terre-Neuve-et-Labrador",
        law: "WHMIS Regulations, 2018 (Règl. de T.-N.-L. 34/18)",
        metaTitle: "SIMDUT : cliniques de Terre-Neuve-et-Labrador",
        metaDescription: "SIMDUT à Terre-Neuve-et-Labrador : FDS de moins de trois ans, étiquettes du lieu de travail, formation revue chaque année. Chaque exigence citée.",
        h1: "Le SIMDUT dans les cliniques de Terre-Neuve-et-Labrador",
        intro: "À Terre-Neuve-et-Labrador, les obligations de l'employeur en matière de SIMDUT découlent des Workplace Hazardous Materials Information System (WHMIS) Regulations, 2018, pris en vertu de l'Occupational Health and Safety Act. Leur application relève des agents de santé et de sécurité au travail.",
        highlight: "Une FDS de fournisseur qui a trois ans doit être remplacée lorsque c'est possible, et le programme de formation doit être revu au moins une fois par année.",
      },
      PE: {
        name: "Île-du-Prince-Édouard",
        inspector: "agents de santé et de sécurité au travail de l'Î.-P.-É.",
        law: "WHMIS Regulations (Occupational Health and Safety Act, c. O-1.01)",
        metaTitle: "SIMDUT : cliniques de l'Î.-P.-É.",
        metaDescription: "SIMDUT à l'Î.-P.-É. : FDS accessibles en tout temps, étiquettes du lieu de travail, programme de formation revu chaque année. Chaque exigence citée.",
        h1: "Le SIMDUT dans les cliniques de l'Île-du-Prince-Édouard",
        intro: "À l'Île-du-Prince-Édouard, les obligations de l'employeur en matière de SIMDUT découlent des Workplace Hazardous Materials Information System Regulations, pris en vertu de l'Occupational Health and Safety Act. Leur application relève des agents de santé et de sécurité au travail.",
        highlight: "Les FDS doivent être conservées à un endroit approprié et accessibles en tout temps, et le programme de formation doit être revu au moins une fois par année.",
      },
      YT: {
        name: "Yukon",
        inspector: "agents de santé et de sécurité au travail du Yukon",
        law: "Règlement sur le SIMDUT (décret 2015/151)",
        metaTitle: "SIMDUT au Yukon : exigences pour les cliniques",
        metaDescription: "SIMDUT au Yukon : FDS de moins de trois ans, étiquettes du lieu de travail, programme de formation revu chaque année. Chaque exigence citée.",
        h1: "Le SIMDUT dans les cliniques du Yukon",
        intro: "Au Yukon, les obligations de l'employeur en matière de SIMDUT découlent du Règlement sur le système d'information sur les matières dangereuses utilisées au travail, pris en vertu de la Loi sur la santé et la sécurité au travail. Leur application relève des agents de santé et de sécurité au travail.",
        highlight: "Une FDS de fournisseur utilisée depuis trois ans doit être remplacée lorsque c'est possible, et les FDS doivent aussi être accessibles aux secouristes.",
      },
    },
    footer: {
      tagline: "Gestion des FDS et conformité au SIMDUT pour les cliniques dentaires, vétérinaires et médicales.",
      legal: "Renseignements juridiques",
      terms: "Conditions d'utilisation",
      privacy: "Politique de confidentialité",
      contact: "Nous joindre",
    },
  },
};
