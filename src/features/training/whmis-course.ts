/**
 * The general WHMIS course for Canadian clinics, in English and French:
 * pictograms, signal words, supplier and workplace labels, and the 16
 * sections of a safety data sheet. Workplace-specific procedures (safe use,
 * storage, disposal, emergencies) come from the manager's notes and the
 * per-product micro-trainings.
 *
 * What a worker must be taught:
 * - Ontario: R.R.O. 1990, Reg. 860, s. 7(1)(a), (b), (c), (e), (f); 7(3).
 * - British Columbia: OHS Regulation, s. 5.6, 5.7.
 * - Québec: CQLR c S-2.1, r 8.1, s. 30 to 32; training documents in
 *   French, CQLR c C-11, s. 41.
 *
 * Content sources (read on 2026-12-09):
 * - Hazardous Products Regulations (SOR/2015-17), s. 1(1) ("signal word":
 *   "Danger" or "Warning" / « Danger » ou « Attention »), Schedule 1 (the 16
 *   SDS headings, English and French texts).
 * - CCOHS, "WHMIS - Pictograms", "WHMIS - Labels", "WHMIS - Safety Data
 *   Sheets" and "How to work safely with ... Biohazardous Infectious
 *   Materials pictogram" (black circle border) (cchst.ca / ccohs.ca), for
 *   pictogram names, label elements and hazards without a pictogram.
 *
 * Pure data and checks (no I/O), tested in tests/whmis-course.test.ts.
 */

import type { WhmisProvince } from "../readiness/whmis-rules.ts";

export const WHMIS_COURSE_VERSION = 1;
export const WHMIS_COURSE_REVIEWED_ON = "2026-12-09";

export type CourseLanguage = "en" | "fr";

/** WHMIS pictograms; the GHS codes match the SDS scanner's codes. */
export const WHMIS_PICTOGRAMS = ["GHS02", "GHS03", "GHS04", "GHS05", "GHS01", "GHS06", "GHS08", "GHS07", "BIOHAZARD"] as const;
export type WhmisPictogram = (typeof WHMIS_PICTOGRAMS)[number];

export type CourseQuestion = { question: string; options: [string, string, string]; answer: 0 | 1 | 2; explanation: string };

export type WhmisCourse = {
  title: string;
  intro: string;
  whatIs: { heading: string; text: string[] };
  pictograms: { heading: string; text: string; items: Record<WhmisPictogram, { name: string; meaning: string }>; noPictogram: string; environment: string };
  signalWords: { heading: string; danger: string; warning: string };
  supplierLabel: { heading: string; text: string; items: string[]; languages: string };
  workplaceLabel: { heading: string; text: string; when: string[]; contains: string; items: string[]; exception: string };
  sds: { heading: string; text: string; sections: { title: string; what: string }[]; optional: string; where: string };
  practice: { heading: string; text: string };
  quiz: CourseQuestion[];
};

const EN_SDS_TITLES = [
  "Identification",
  "Hazard identification",
  "Composition/Information on ingredients",
  "First-aid measures",
  "Fire-fighting measures",
  "Accidental release measures",
  "Handling and storage",
  "Exposure controls/Personal protection",
  "Physical and chemical properties",
  "Stability and reactivity",
  "Toxicological information",
  "Ecological information",
  "Disposal considerations",
  "Transport information",
  "Regulatory information",
  "Other information",
] as const;

const FR_SDS_TITLES = [
  "Identification",
  "Identification des dangers",
  "Composition/information sur les ingrédients",
  "Premiers soins",
  "Mesures à prendre en cas d'incendie",
  "Mesures à prendre en cas de déversement accidentel",
  "Manutention et stockage",
  "Contrôle de l'exposition/protection individuelle",
  "Propriétés physiques et chimiques",
  "Stabilité et réactivité",
  "Données toxicologiques",
  "Données écologiques",
  "Données sur l'élimination",
  "Informations relatives au transport",
  "Informations sur la réglementation",
  "Autres informations",
] as const;

const EN_SDS_WHAT = [
  "Product name, supplier, recommended use and emergency phone number.",
  "Hazard classes, pictograms, signal word, hazard and precautionary statements.",
  "The hazardous ingredients and their concentrations.",
  "What to do right away if the product gets in the eyes, on the skin, is inhaled or swallowed, and the symptoms to watch for.",
  "How to put out a fire involving the product, and the hazards of that fire.",
  "How to contain and clean up a spill or leak, and the protective equipment to wear.",
  "How to use and store the product safely, and what to keep it away from.",
  "Exposure limits, ventilation, and the protective equipment to wear (gloves, eye protection, respiratory protection).",
  "Appearance, odour, flash point and other properties.",
  "Conditions and products to avoid, and dangerous reactions.",
  "How the product can affect health: routes of exposure, short- and long-term effects.",
  "Effects on the environment.",
  "How to dispose of the product and its container safely.",
  "Transport classification.",
  "Other laws and regulations that apply to the product.",
  "Date of the latest revision, and other information.",
];

const FR_SDS_WHAT = [
  "Nom du produit, fournisseur, usage recommandé et numéro de téléphone d'urgence.",
  "Classes de danger, pictogrammes, mention d'avertissement, mentions de danger et conseils de prudence.",
  "Les ingrédients dangereux et leur concentration.",
  "Quoi faire immédiatement si le produit entre en contact avec les yeux ou la peau, est inhalé ou avalé, et les symptômes à surveiller.",
  "Comment éteindre un incendie où le produit est en cause, et les dangers de cet incendie.",
  "Comment contenir et nettoyer un déversement ou une fuite, et l'équipement de protection à porter.",
  "Comment utiliser et entreposer le produit de façon sécuritaire, et de quoi le tenir éloigné.",
  "Limites d'exposition, ventilation et équipement de protection individuelle (EPI) à porter : gants, protection des yeux, protection respiratoire.",
  "Apparence, odeur, point d'éclair et autres propriétés.",
  "Conditions et produits à éviter, et réactions dangereuses.",
  "Effets du produit sur la santé : voies d'exposition, effets à court et à long terme.",
  "Effets sur l'environnement.",
  "Comment éliminer le produit et son contenant de façon sécuritaire.",
  "Classification pour le transport.",
  "Autres lois et règlements qui s'appliquent au produit.",
  "Date de la dernière révision et autres renseignements.",
];

/** When a decanted product may go without a workplace label, as each province words it. */
const DECANT_EXCEPTION: Record<WhmisProvince, Record<CourseLanguage, string>> = {
  // Reg. 860, s. 10(1), (2) (rule "on_decant_label" in whmis-rules.ts).
  ON: {
    en: "Exception: a portable container filled from a labelled container needs no workplace label if it stays under the exclusive control of the worker who filled it and is used during that shift, or if the product is used immediately.",
    fr: "Exception : un contenant portatif rempli à partir d'un contenant étiqueté n'a pas besoin d'étiquette du lieu de travail s'il reste sous le contrôle exclusif de la personne qui l'a rempli et qu'il est utilisé pendant ce quart de travail, ou si le produit est utilisé immédiatement.",
  },
  // OHS Regulation, Part 5 (rule "bc_decant_label").
  BC: {
    en: "Exception: a portable container filled directly from a labelled container needs no workplace label if it is for one worker's use during the same shift.",
    fr: "Exception : un contenant portatif rempli directement à partir d'un contenant étiqueté n'a pas besoin d'étiquette du lieu de travail s'il sert à une seule personne pendant le même quart de travail.",
  },
  // CQLR c S-2.1, r 8.1 (rule "qc_decant_label").
  QC: {
    en: "Exception: a portable container filled from a labelled container may carry only the product name if it is used only by the worker who filled it, during that shift.",
    fr: "Exception : un contenant portatif rempli à partir d'un contenant étiqueté peut porter seulement le nom du produit s'il est utilisé uniquement par la personne qui l'a rempli, pendant ce quart de travail.",
  },
  // Alberta OHS Code, s. 400(2) (rule "ab_workplace_labels").
  AB: {
    en: "Exception: a portable container filled directly from a labelled container needs no work site label if all of the product is needed right away, it stays with and is used only by the worker who filled it, during that shift, and its contents are clearly identified.",
    fr: "Exception : un contenant portatif rempli directement à partir d'un contenant étiqueté n'a pas besoin d'étiquette du lieu de travail si tout le produit est requis immédiatement, qu'il reste avec la personne qui l'a rempli et n'est utilisé que par elle, pendant ce quart de travail, et que son contenu est clairement identifié.",
  },
  // Man. Reg. 217/2006, s. 35.8(2) (rule "mb_workplace_labels").
  MB: {
    en: "Exception: a portable container filled directly from a labelled container needs no workplace label if its contents are clearly identified and either all of the product is needed right away, or it stays with and is used only by the worker who filled it and is used up during that shift.",
    fr: "Exception : un contenant portatif rempli directement à partir d'un contenant étiqueté n'a pas besoin d'étiquette du lieu de travail si son contenu est clairement identifié et que tout le produit est requis immédiatement, ou qu'il reste avec la personne qui l'a rempli, n'est utilisé que par elle et est entièrement utilisé pendant ce quart de travail.",
  },
  // N.S. Reg. 52/2013, s. 3.8(2) (rule "ns_workplace_labels").
  NS: {
    en: "Exception: a portable container filled directly from a labelled container needs no workplace label if all of the product is needed right away, or if it stays with and is used only by the worker who filled it, during that shift, with its contents clearly identified.",
    fr: "Exception : un contenant portatif rempli directement à partir d'un contenant étiqueté n'a pas besoin d'étiquette du lieu de travail si tout le produit est requis immédiatement, ou s'il reste avec la personne qui l'a rempli et n'est utilisé que par elle, pendant ce quart de travail, avec son contenu clairement identifié.",
  },
  // N.B. Reg. 2016-6, s. 10 (rule "nb_workplace_labels").
  NB: {
    en: "Exception: a portable container filled from a labelled container needs no workplace label if only the worker who filled it uses it, during that shift, and it is clearly identified, or if all of the product is needed right away.",
    fr: "Exception : un contenant portatif rempli à partir d'un contenant étiqueté n'a pas besoin d'étiquette du lieu de travail si seule la personne qui l'a rempli l'utilise, pendant ce quart de travail, et qu'il est clairement identifié, ou si tout le produit est requis immédiatement.",
  },
  // NLR 34/18, s. 9(2) (rule "nl_workplace_labels").
  NL: {
    en: "Exception: a portable container filled directly from a labelled container needs no workplace label if it stays with and is used only by the worker who filled it, during that shift, with its contents clearly identified, or if all of the product is needed right away.",
    fr: "Exception : un contenant portatif rempli directement à partir d'un contenant étiqueté n'a pas besoin d'étiquette du lieu de travail s'il reste avec la personne qui l'a rempli et n'est utilisé que par elle, pendant ce quart de travail, avec son contenu clairement identifié, ou si tout le produit est requis immédiatement.",
  },
  // P.E.I. WHMIS Regs, s. 9(2) (rule "pe_workplace_labels").
  PE: {
    en: "Exception: a portable container filled directly from a labelled container needs no workplace label if all of the product is needed right away, or if it is used only by the worker who filled it, during that shift, and is clearly identified.",
    fr: "Exception : un contenant portatif rempli directement à partir d'un contenant étiqueté n'a pas besoin d'étiquette du lieu de travail si tout le produit est requis immédiatement, ou s'il n'est utilisé que par la personne qui l'a rempli, pendant ce quart de travail, et qu'il est clairement identifié.",
  },
  // Y.O.I.C. 2015/151, s. 8(2) (rule "yt_workplace_labels").
  YT: {
    en: "Exception: a portable container filled directly from a labelled container needs no workplace label if it stays with and is used only by the worker who filled it, for that shift only, with its contents clearly identified, or if all of the product is needed right away.",
    fr: "Exception : un contenant portatif rempli directement à partir d'un contenant étiqueté n'a pas besoin d'étiquette du lieu de travail s'il reste avec la personne qui l'a rempli et n'est utilisé que par elle, pour ce quart de travail seulement, avec son contenu clairement identifié, ou si tout le produit est requis immédiatement.",
  },
};

export function whmisCourse(lang: CourseLanguage, province: WhmisProvince): WhmisCourse {
  return lang === "fr" ? frCourse(province) : enCourse(province);
}

function enCourse(province: WhmisProvince): WhmisCourse {
  return {
    title: "WHMIS: the essentials for our clinic",
    intro: "This training explains how to read the pictograms, labels and safety data sheets of the hazardous products you work with. Read it, answer the questions, then sign. It takes about 10 minutes.",
    whatIs: {
      heading: "What WHMIS is",
      text: [
        "WHMIS (Workplace Hazardous Materials Information System) is Canada's system for communicating the hazards of products used at work.",
        "Suppliers must classify their products and provide a label and a safety data sheet (SDS) in English and French. Your employer must label products in the workplace, keep the SDSs available, and train you.",
        "Your role: read the label and the SDS before using a product, follow the safe work procedures, and ask when something is unclear.",
      ],
    },
    pictograms: {
      heading: "The pictograms",
      text: "Each pictogram is a black symbol on a white background inside a red diamond, except the biohazard pictogram, which is inside a black circle. It tells you the type of hazard at a glance.",
      items: {
        GHS02: { name: "Flame", meaning: "Catches fire easily, or can heat up or catch fire on its own." },
        GHS03: { name: "Flame over circle", meaning: "Oxidizer: can cause or worsen a fire." },
        GHS04: { name: "Gas cylinder", meaning: "Gas under pressure: may explode if heated; a very cold gas can cause cold burns." },
        GHS05: { name: "Corrosion", meaning: "Can burn the skin and cause serious eye damage; can attack metals." },
        GHS01: { name: "Exploding bomb", meaning: "Can explode or react violently, for example when heated." },
        GHS06: { name: "Skull and crossbones", meaning: "Can cause death or serious poisoning, even in small amounts, if swallowed, inhaled or in contact with skin." },
        GHS08: { name: "Health hazard", meaning: "Can cause serious or long-term health effects: cancer, genetic damage, harm to fertility or the unborn child, organ damage, asthma-like allergy, or lung damage if swallowed." },
        GHS07: { name: "Exclamation mark", meaning: "Can irritate the skin, eyes or airways, cause a skin allergy, drowsiness or dizziness, or be harmful if swallowed, inhaled or in contact with skin." },
        BIOHAZARD: { name: "Biohazardous infectious materials", meaning: "Contains organisms or toxins that can cause disease in people or animals." },
      },
      noPictogram: "Some hazards have no pictogram (for example combustible dust or a gas that displaces oxygen). Always read the hazard statements, not only the pictograms.",
      environment: "You may also see a dead tree and fish (environment). It is not required under WHMIS, but it warns that the product harms aquatic life.",
    },
    signalWords: {
      heading: "The signal word",
      danger: "\"Danger\": the more severe hazards.",
      warning: "\"Warning\": the less severe hazards.",
    },
    supplierLabel: {
      heading: "The supplier label",
      text: "Every hazardous product arrives with a supplier label that contains:",
      items: [
        "The product identifier (the product's name, as on the SDS).",
        "The initial supplier identifier (Canadian manufacturer or importer).",
        "The pictograms.",
        "The signal word.",
        "The hazard statements (what the hazard is).",
        "The precautionary statements (how to protect yourself, first aid, storage, disposal).",
        "Supplementary information, when required.",
      ],
      languages: "The supplier label is in English and French. Never remove it or cover it.",
    },
    workplaceLabel: {
      heading: "The workplace label",
      text: "A workplace label is needed for:",
      contains: "It contains:",
      items: ["The product identifier.", "Information for safe handling.", "A reference to the safety data sheet (SDS)."],
      when: [
        "A product transferred (decanted) into another container, such as a spray bottle or a dilution.",
        "A supplier label that is lost, damaged or unreadable.",
        "A product made and used in the clinic.",
      ],
      exception: DECANT_EXCEPTION[province].en,
    },
    sds: {
      heading: "The safety data sheet (SDS)",
      text: "The SDS gives the full information on a product in 16 sections, always in the same order. The ones you will use most: 2 (hazards), 4 (first aid), 7 (handling and storage) and 8 (protective equipment).",
      sections: EN_SDS_TITLES.map((title, i) => ({ title, what: EN_SDS_WHAT[i] })),
      optional: "Sections 12 to 15 are always present, but the supplier may leave them without information.",
      where: "Every SDS of our clinic is available on your phone at any time: scan the QR poster in your work area, no login needed. Ask your manager for a printed copy at any time.",
    },
    practice: {
      heading: "In our clinic",
      text: "Your manager's procedures for safe use, storage, disposal and emergencies:",
    },
    quiz: [
      {
        question: "What does the flame over a circle pictogram mean?",
        options: ["The product catches fire easily", "The product can cause or worsen a fire (oxidizer)", "The product is under pressure"],
        answer: 1,
        explanation: "Flame over circle: oxidizer, which can cause or worsen a fire. The plain flame means flammable.",
      },
      {
        question: "Which signal word shows the more severe hazard?",
        options: ["Warning", "Caution", "Danger"],
        answer: 2,
        explanation: "\"Danger\" is used for the more severe hazards, \"Warning\" for the less severe ones.",
      },
      {
        question: "You pour a disinfectant into a spray bottle that colleagues will use all week. What must the bottle have?",
        options: ["A workplace label", "Nothing, if you know what is inside", "A copy of the full SDS"],
        answer: 0,
        explanation: "A transferred product used by others or after the shift needs a workplace label: product identifier, safe handling information and a reference to the SDS.",
      },
      {
        question: "A product splashed in a colleague's eyes. Which SDS section tells you what to do?",
        options: ["Section 2", "Section 4", "Section 11"],
        answer: 1,
        explanation: "Section 4, first-aid measures: follow its steps right away, then get help.",
      },
      {
        question: "Which SDS section tells you which gloves and eye protection to wear?",
        options: ["Section 8", "Section 7", "Section 14"],
        answer: 0,
        explanation: "Section 8, exposure controls and personal protection.",
      },
      {
        question: "What does the skull and crossbones pictogram mean?",
        options: ["Long-term health effects", "Skin or eye irritation", "Can cause death or serious poisoning, even in small amounts"],
        answer: 2,
        explanation: "Skull and crossbones: acute toxicity. Long-term effects use the health hazard pictogram; irritation uses the exclamation mark.",
      },
      {
        question: "Where can you find the SDS of a product in our clinic?",
        options: ["Only by asking the supplier", "By scanning the QR poster in your work area", "There is no SDS for products we already use"],
        answer: 1,
        explanation: "Every SDS is available on your phone by scanning the QR poster, at any time, without login.",
      },
    ],
  };
}

function frCourse(province: WhmisProvince): WhmisCourse {
  return {
    title: "SIMDUT : l'essentiel pour notre clinique",
    intro: "Cette formation explique comment lire les pictogrammes, les étiquettes et les fiches de données de sécurité des produits dangereux que vous utilisez. Lisez-la, répondez aux questions, puis signez. Comptez environ 10 minutes.",
    whatIs: {
      heading: "Qu'est-ce que le SIMDUT?",
      text: [
        "Le SIMDUT (Système d'information sur les matières dangereuses utilisées au travail) est le système canadien qui communique les dangers des produits utilisés au travail.",
        "Les fournisseurs doivent classer leurs produits et fournir une étiquette et une fiche de données de sécurité (FDS) en français et en anglais. Votre employeur doit étiqueter les produits sur le lieu de travail, garder les FDS accessibles et vous former.",
        "Votre rôle : lire l'étiquette et la FDS avant d'utiliser un produit, suivre les méthodes de travail sécuritaires et poser des questions quand quelque chose n'est pas clair.",
      ],
    },
    pictograms: {
      heading: "Les pictogrammes",
      text: "Chaque pictogramme est un symbole noir sur fond blanc dans un losange à bordure rouge, sauf celui des matières infectieuses, qui est dans un cercle noir. Il indique d'un coup d'œil le type de danger.",
      items: {
        GHS02: { name: "Flamme", meaning: "S'enflamme facilement, ou peut chauffer ou s'enflammer de lui-même." },
        GHS03: { name: "Flamme sur un cercle", meaning: "Comburant : peut provoquer ou aggraver un incendie." },
        GHS04: { name: "Bouteille à gaz", meaning: "Gaz sous pression : peut exploser sous l'effet de la chaleur; un gaz très froid peut causer des brûlures par le froid." },
        GHS05: { name: "Corrosion", meaning: "Peut brûler la peau et causer de graves lésions aux yeux; peut attaquer les métaux." },
        GHS01: { name: "Bombe explosant", meaning: "Peut exploser ou réagir violemment, par exemple sous l'effet de la chaleur." },
        GHS06: { name: "Tête de mort sur deux tibias", meaning: "Peut causer la mort ou une intoxication grave, même en petite quantité, s'il est avalé, inhalé ou en contact avec la peau." },
        GHS08: { name: "Danger pour la santé", meaning: "Peut causer des effets graves ou à long terme : cancer, dommages génétiques, atteinte à la fertilité ou au fœtus, lésions aux organes, allergie de type asthme, ou lésions aux poumons s'il est avalé." },
        GHS07: { name: "Point d'exclamation", meaning: "Peut irriter la peau, les yeux ou les voies respiratoires, causer une allergie cutanée, de la somnolence ou des étourdissements, ou être nocif s'il est avalé, inhalé ou en contact avec la peau." },
        BIOHAZARD: { name: "Matières infectieuses présentant un danger biologique", meaning: "Contient des organismes ou des toxines qui peuvent causer des maladies chez les personnes ou les animaux." },
      },
      noPictogram: "Certains dangers n'ont pas de pictogramme (par exemple les poussières combustibles ou un gaz qui remplace l'oxygène). Lisez toujours les mentions de danger, pas seulement les pictogrammes.",
      environment: "Vous verrez peut-être aussi un arbre et un poisson morts (environnement). Ce pictogramme n'est pas exigé par le SIMDUT, mais il signale que le produit nuit à la vie aquatique.",
    },
    signalWords: {
      heading: "La mention d'avertissement",
      danger: "« Danger » : les dangers les plus graves.",
      warning: "« Attention » : les dangers moins graves.",
    },
    supplierLabel: {
      heading: "L'étiquette du fournisseur",
      text: "Chaque produit dangereux arrive avec une étiquette du fournisseur qui contient :",
      items: [
        "L'identificateur du produit (le nom du produit, comme sur la FDS).",
        "L'identificateur du fournisseur initial (fabricant ou importateur canadien).",
        "Les pictogrammes.",
        "La mention d'avertissement.",
        "Les mentions de danger (la nature du danger).",
        "Les conseils de prudence (comment se protéger, premiers soins, entreposage, élimination).",
        "Les renseignements supplémentaires, s'il y a lieu.",
      ],
      languages: "L'étiquette du fournisseur est en français et en anglais. Ne l'enlevez jamais et ne la couvrez pas.",
    },
    workplaceLabel: {
      heading: "L'étiquette du lieu de travail",
      text: "Une étiquette du lieu de travail est nécessaire pour :",
      contains: "Elle contient :",
      items: ["L'identificateur du produit.", "Les renseignements pour une manutention sécuritaire.", "Une référence à la fiche de données de sécurité (FDS)."],
      when: [
        "Un produit transvasé dans un autre contenant, comme un vaporisateur ou une dilution.",
        "Une étiquette du fournisseur perdue, abîmée ou illisible.",
        "Un produit fabriqué et utilisé à la clinique.",
      ],
      exception: DECANT_EXCEPTION[province].fr,
    },
    sds: {
      heading: "La fiche de données de sécurité (FDS)",
      text: "La FDS donne l'information complète sur un produit en 16 rubriques, toujours dans le même ordre. Celles que vous utiliserez le plus : 2 (dangers), 4 (premiers soins), 7 (manutention et stockage) et 8 (équipement de protection).",
      sections: FR_SDS_TITLES.map((title, i) => ({ title, what: FR_SDS_WHAT[i] })),
      optional: "Les rubriques 12 à 15 sont toujours présentes, mais le fournisseur peut ne pas y inscrire d'information.",
      where: "Toutes les FDS de notre clinique sont accessibles en tout temps sur votre téléphone : lisez le code QR de l'affiche de votre zone de travail, sans connexion. Demandez une copie papier à votre gestionnaire en tout temps.",
    },
    practice: {
      heading: "Dans notre clinique",
      text: "Les méthodes de votre gestionnaire pour l'utilisation, l'entreposage, l'élimination et les urgences :",
    },
    quiz: [
      {
        question: "Que signifie le pictogramme de la flamme sur un cercle?",
        options: ["Le produit s'enflamme facilement", "Le produit peut provoquer ou aggraver un incendie (comburant)", "Le produit est sous pression"],
        answer: 1,
        explanation: "Flamme sur un cercle : comburant, qui peut provoquer ou aggraver un incendie. La flamme seule signifie inflammable.",
      },
      {
        question: "Quelle mention d'avertissement indique le danger le plus grave?",
        options: ["Attention", "Prudence", "Danger"],
        answer: 2,
        explanation: "« Danger » sert aux dangers les plus graves, « Attention » aux dangers moins graves.",
      },
      {
        question: "Vous versez un désinfectant dans un vaporisateur que vos collègues utiliseront toute la semaine. Que doit porter le vaporisateur?",
        options: ["Une étiquette du lieu de travail", "Rien, si vous savez ce qu'il contient", "Une copie de la FDS complète"],
        answer: 0,
        explanation: "Un produit transvasé utilisé par d'autres ou après le quart de travail doit porter une étiquette du lieu de travail : identificateur du produit, renseignements pour une manutention sécuritaire et référence à la FDS.",
      },
      {
        question: "Un produit a éclaboussé les yeux d'un collègue. Quelle rubrique de la FDS indique quoi faire?",
        options: ["La rubrique 2", "La rubrique 4", "La rubrique 11"],
        answer: 1,
        explanation: "La rubrique 4, premiers soins : suivez ses étapes immédiatement, puis demandez de l'aide.",
      },
      {
        question: "Quelle rubrique de la FDS indique les gants et la protection des yeux à porter?",
        options: ["La rubrique 8", "La rubrique 7", "La rubrique 14"],
        answer: 0,
        explanation: "La rubrique 8, contrôle de l'exposition et protection individuelle.",
      },
      {
        question: "Que signifie le pictogramme de la tête de mort sur deux tibias?",
        options: ["Des effets sur la santé à long terme", "Une irritation de la peau ou des yeux", "Peut causer la mort ou une intoxication grave, même en petite quantité"],
        answer: 2,
        explanation: "Tête de mort sur deux tibias : toxicité aiguë. Les effets à long terme utilisent le pictogramme danger pour la santé; l'irritation, le point d'exclamation.",
      },
      {
        question: "Où trouver la FDS d'un produit dans notre clinique?",
        options: ["Seulement en la demandant au fournisseur", "En lisant le code QR de l'affiche de votre zone de travail", "Il n'y a pas de FDS pour les produits déjà utilisés"],
        answer: 1,
        explanation: "Toutes les FDS sont accessibles sur votre téléphone en lisant le code QR de l'affiche, en tout temps, sans connexion.",
      },
    ],
  };
}

/** Problems that make the course unusable: run in tests for every province and language. */
export function courseProblems(en: WhmisCourse, fr: WhmisCourse): string[] {
  const problems: string[] = [];
  for (const [lang, c] of [["en", en], ["fr", fr]] as const) {
    if (c.sds.sections.length !== 16) problems.push(`${lang}: the SDS has 16 sections`);
    for (const p of WHMIS_PICTOGRAMS) if (!c.pictograms.items[p]?.name || !c.pictograms.items[p]?.meaning) problems.push(`${lang}: pictogram ${p} incomplete`);
    c.quiz.forEach((q, i) => {
      if (new Set(q.options.map((o) => o.trim().toLowerCase())).size !== 3) problems.push(`${lang}: question ${i + 1} repeats an option`);
    });
  }
  if (en.quiz.length !== fr.quiz.length) problems.push("both languages have the same number of questions");
  else if (en.quiz.some((q, i) => q.answer !== fr.quiz[i].answer)) problems.push("both languages have the same correct answers");
  return problems;
}
