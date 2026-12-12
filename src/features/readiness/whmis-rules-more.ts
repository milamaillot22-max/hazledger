/**
 * WHMIS readiness rules for Manitoba, Nova Scotia, New Brunswick,
 * Newfoundland and Labrador, Prince Edward Island and Yukon.
 *
 * These six follow the same model WHMIS regulation, so their rules share a
 * shape and differ in citations and in a few duties (the 3-year SDS rule,
 * the portable-container exception, a product-specific training duty).
 * Every citation was read in the official text on 2026-12-12:
 * - MB: Workplace Safety and Health Regulation, Man. Reg. 217/2006, Part 35
 *   (as replaced by Man. Reg. 129/2015). Part 21 (emergency washing) was not
 *   read, so the Manitoba set has no eyewash rule.
 * - NS: Workplace Health and Safety Regulations, N.S. Reg. 52/2013, Part 3
 *   (WHMIS, in force June 18, 2024).
 * - NB: Workplace Hazardous Materials Information System Regulation,
 *   N.B. Reg. 2016-6.
 * - NL: Workplace Hazardous Materials Information System (WHMIS)
 *   Regulations, 2018, NLR 34/18.
 * - PE: Workplace Hazardous Materials Information System Regulations
 *   (Occupational Health and Safety Act, c. O-1.01).
 * - YT: Workplace Hazardous Materials Information System Regulation,
 *   O.I.C. 2015/151.
 * These WHMIS regulations contain no emergency washing provision; the
 * provinces' general OHS regulations were not reviewed for one, so these sets
 * have no eyewash rule. Saskatchewan, the Northwest Territories and Nunavut
 * are added once their WHMIS text in force has been read.
 */

import type { Citation, Rule } from "./rules.ts";
import type { RuleTextFr } from "./whmis-rules-fr.ts";

export const MORE_PROVINCES = ["MB", "NS", "NB", "NL", "PE", "YT"] as const;
export type MoreProvince = (typeof MORE_PROVINCES)[number];

type Refs = {
  obtain: string[];
  threeYear?: string[];
  update?: string[];
  avail: string[];
  committee: string[];
  supplierLabel: string[];
  decant: string[];
  waste: string[];
  inform: string[];
  train: string[];
  develop: string[];
  review: string[];
};

type Bi = { en: string; fr: string };

type Province = {
  name: Bi;
  url: string;
  /** The citation prefix as a French reader expects it. */
  citeFr: string;
  label: Bi;
  cite: string;
  refs: Refs;
  /** A new product calls for training on it (product-specific training duty). */
  newProduct: "informed" | "training_required";
  decant: Bi;
  update?: Bi;
  /** Extra sentence on how an electronic SDS counts as readily available. */
  electronic: Bi;
  trainingContent: Bi;
  /** The employer consults the committee or representative on SDS access. */
  consultOnAccess: boolean;
  /** The 3-year rule spares an SDS the supplier confirms is unchanged. */
  unchangedException?: boolean;
  /** The waste duty names a means of identification as well as training. */
  wasteIdentification: boolean;
};

export const MORE: Record<MoreProvince, Province> = {
  MB: {
    name: { en: "Manitoba", fr: "Manitoba" },
    citeFr: "Règl. du Man. 217/2006",
    url: "https://web2.gov.mb.ca/laws/regs/current/_pdf-regs.php?reg=217/2006",
    label: {
      en: "Workplace Safety and Health Regulation, Man. Reg. 217/2006, Part 35",
      fr: "Workplace Safety and Health Regulation, Règl. du Man. 217/2006, partie 35",
    },
    cite: "Man. Reg. 217/2006",
    refs: {
      obtain: ["s. 35.13(1)"],
      update: ["s. 35.16"],
      avail: ["s. 35.15(1)"],
      committee: ["s. 35.15(1)"],
      supplierLabel: ["s. 35.5(1)", "s. 35.5(2)"],
      decant: ["s. 35.8(1)", "s. 35.8(2)"],
      waste: ["s. 35.1(4)"],
      inform: ["s. 35.3(2)"],
      train: ["s. 35.3(1)", "s. 35.3(2)"],
      develop: ["s. 35.4(a)"],
      review: ["s. 35.4(b)"],
    },
    newProduct: "training_required",
    decant: {
      en: "A container into which a hazardous product is decanted has a workplace label, except a portable container filled directly from a labelled container when its contents are clearly identified and either all of the product is needed for immediate use, or it stays under the control of and is used only by the worker who filled it and is used up during that shift.",
      fr: "Le contenant dans lequel un produit dangereux est transvidé porte une étiquette du lieu de travail, sauf un contenant portatif rempli directement à partir d'un contenant étiqueté, dont le contenu est clairement identifié, et lorsque tout le produit est requis pour un usage immédiat, ou qu'il reste sous le contrôle du travailleur qui l'a rempli, n'est utilisé que par lui et est entièrement utilisé pendant ce quart.",
    },
    update: {
      en: "When the supplier provides significant new data, the employer, as soon as reasonably practicable, appends it to the SDS or replaces the SDS, updates the label and trains workers on the change.",
      fr: "Lorsque le fournisseur transmet une nouvelle donnée importante, l'employeur, dès que raisonnablement possible, l'ajoute à la FDS ou remplace la FDS, met l'étiquette à jour et forme les travailleurs sur le changement.",
    },
    electronic: {
      en: "A physical copy or an electronic copy present in an appropriate place at all times meets this requirement.",
      fr: "Une copie papier ou une copie électronique présente en tout temps à un endroit approprié satisfait à cette exigence.",
    },
    trainingContent: {
      en: "Workers are educated on the content of labels and SDSs and how to access them, and trained, for each hazardous product, on its SDS and label, safe use, storage, handling and disposal, fugitive emissions and emergency procedures.",
      fr: "Les travailleurs reçoivent une éducation sur le contenu des étiquettes et des FDS et la façon d'y accéder, et une formation, pour chaque produit dangereux, sur sa FDS et son étiquette, son utilisation, son entreposage, sa manutention et son élimination sécuritaires, les émissions fugitives et les procédures d'urgence.",
    },
    consultOnAccess: false,
    wasteIdentification: true,
  },
  NS: {
    name: { en: "Nova Scotia", fr: "Nouvelle-Écosse" },
    citeFr: "Règl. de la N.-É. 52/2013",
    url: "https://novascotia.ca/just/regulations/regs/ohsworkplace.htm",
    label: {
      en: "Workplace Health and Safety Regulations, N.S. Reg. 52/2013, Part 3 (WHMIS)",
      fr: "Workplace Health and Safety Regulations, Règl. de la N.-É. 52/2013, partie 3 (SIMDUT)",
    },
    cite: "N.S. Reg. 52/2013",
    refs: {
      obtain: ["s. 3.12(1)"],
      threeYear: ["s. 3.12(2)", "s. 3.12(3)", "s. 3.12(4)"],
      avail: ["s. 3.1", "s. 3.14(2)"],
      committee: ["s. 3.14(1)", "s. 3.14(2)"],
      supplierLabel: ["s. 3.6(1)", "s. 3.6(3)", "s. 3.6(4)", "s. 3.6(5)"],
      decant: ["s. 3.8(1)", "s. 3.8(2)"],
      waste: ["s. 3.2(4)"],
      inform: ["s. 3.4(1)"],
      train: ["s. 3.5(1)", "s. 3.5(2)"],
      develop: ["s. 3.5(3)"],
      review: ["s. 3.5(5)", "s. 3.5(6)"],
    },
    newProduct: "informed",
    decant: {
      en: "A container into which a hazardous product is decanted has a workplace label, except a portable container filled directly from a labelled container when all of the product is needed for immediate use, or it stays under the control of and is used only by the worker who filled it, during that shift, with its contents clearly identified.",
      fr: "Le contenant dans lequel un produit dangereux est transvidé porte une étiquette du lieu de travail, sauf un contenant portatif rempli directement à partir d'un contenant étiqueté lorsque tout le produit est requis pour un usage immédiat, ou qu'il reste sous le contrôle du travailleur qui l'a rempli et n'est utilisé que par lui, pendant ce quart, avec son contenu clairement identifié.",
    },
    electronic: {
      en: "Readily available means accessible at all times, as a physical copy or as an electronic copy for which a back-up version is available: keep the printed SDS binder from the inspection report as the back-up.",
      fr: "Facilement accessible signifie accessible en tout temps, en copie papier ou en copie électronique dont une version de secours est disponible : gardez comme copie de secours le cartable de FDS imprimé à partir du rapport d'inspection.",
    },
    trainingContent: {
      en: "Workers are educated on the content of supplier and workplace labels and SDSs, and trained on safe use, storage, handling and disposal, fugitive emissions, emergency procedures, and how to find an SDS at the workplace and in what format. Their knowledge is evaluated periodically.",
      fr: "Les travailleurs reçoivent une éducation sur le contenu des étiquettes du fournisseur et du lieu de travail et des FDS, et une formation sur l'utilisation, l'entreposage, la manutention et l'élimination sécuritaires, les émissions fugitives, les procédures d'urgence, et la façon de trouver une FDS au lieu de travail et sous quel format. Leurs connaissances sont évaluées périodiquement.",
    },
    consultOnAccess: true,
    unchangedException: true,
    wasteIdentification: true,
  },
  NB: {
    name: { en: "New Brunswick", fr: "Nouveau-Brunswick" },
    citeFr: "Règl. du N.-B. 2016-6",
    url: "https://www2.gnb.ca/content/dam/gnb/Departments/ag-pg/PDF/RegulationsReglements/2016/2016-6.pdf",
    label: {
      en: "Workplace Hazardous Materials Information System Regulation, N.B. Reg. 2016-6",
      fr: "Règlement sur le système d'information sur les matières dangereuses utilisées au travail, Règl. du N.-B. 2016-6",
    },
    cite: "N.B. Reg. 2016-6",
    refs: {
      obtain: ["s. 14(1)"],
      update: ["s. 8(5)", "s. 14(3)"],
      avail: ["s. 3", "s. 16"],
      committee: ["s. 16"],
      supplierLabel: ["s. 8(4)", "s. 8(5)", "s. 8(6)"],
      decant: ["s. 10"],
      waste: ["s. 4(3)"],
      inform: ["s. 6(1)"],
      train: ["s. 7(1)"],
      develop: ["s. 7(2)"],
      review: ["s. 7(4)"],
    },
    newProduct: "informed",
    decant: {
      en: "A container into which a hazardous product is decanted has a workplace label, except a portable container filled from a labelled container when the worker who filled it alone uses it during that shift and it is clearly identified, or all of the product is needed for immediate use.",
      fr: "Le contenant dans lequel un produit dangereux est transvidé porte une étiquette du lieu de travail, sauf un contenant portatif rempli à partir d'un contenant étiqueté lorsque seul le travailleur qui l'a rempli l'utilise pendant ce quart et qu'il est clairement identifié, ou que tout le produit est requis pour un usage immédiat.",
    },
    update: {
      en: "Labels are updated as soon as the supplier provides significant new data. When an up-to-date supplier SDS cannot be obtained, the employer adds any significant new data to the most recent one.",
      fr: "Les étiquettes sont mises à jour dès que le fournisseur transmet une nouvelle donnée importante. Si une FDS à jour du fournisseur ne peut être obtenue, l'employeur ajoute toute nouvelle donnée importante à la plus récente.",
    },
    electronic: {
      en: "Readily available covers a physical copy or an electronic copy.",
      fr: "Facilement accessible vise une copie papier ou une copie électronique.",
    },
    trainingContent: {
      en: "Workers are educated and trained on the content of labels and SDSs, safe use, storage, handling and disposal, fugitive emissions and emergency procedures. Their knowledge is evaluated regularly, in a way set with the committee or representative.",
      fr: "Les travailleurs reçoivent une éducation et une formation sur le contenu des étiquettes et des FDS, l'utilisation, l'entreposage, la manutention et l'élimination sécuritaires, les émissions fugitives et les procédures d'urgence. Leurs connaissances sont évaluées régulièrement, selon une méthode établie avec le comité ou le représentant.",
    },
    consultOnAccess: true,
    wasteIdentification: true,
  },
  NL: {
    name: { en: "Newfoundland and Labrador", fr: "Terre-Neuve-et-Labrador" },
    citeFr: "Règl. de T.-N.-L. 34/18",
    url: "https://assembly.nl.ca/Legislation/sr/regulations/rc180034.htm",
    label: {
      en: "Workplace Hazardous Materials Information System (WHMIS) Regulations, 2018, NLR 34/18",
      fr: "Workplace Hazardous Materials Information System (WHMIS) Regulations, 2018, Règl. de T.-N.-L. 34/18",
    },
    cite: "NLR 34/18",
    refs: {
      obtain: ["s. 13(1)"],
      threeYear: ["s. 13(2)", "s. 13(3)", "s. 13(4)"],
      avail: ["s. 15(a)"],
      committee: ["s. 15(b)", "s. 15(c)"],
      supplierLabel: ["s. 7(1)", "s. 7(2)", "s. 7(4)", "s. 7(5)"],
      decant: ["s. 9(1)", "s. 9(2)"],
      waste: ["s. 3(4)"],
      inform: ["s. 5(1)"],
      train: ["s. 6(1)"],
      develop: ["s. 6(2)"],
      review: ["s. 6(4)"],
    },
    newProduct: "informed",
    decant: {
      en: "A container into which a hazardous product is decanted has a workplace label, except a portable container filled directly from a labelled container when it stays under the control of and is used only by the worker who filled it, during that shift, with its contents clearly identified, or all of the product is needed for immediate use.",
      fr: "Le contenant dans lequel un produit dangereux est transvidé porte une étiquette du lieu de travail, sauf un contenant portatif rempli directement à partir d'un contenant étiqueté lorsqu'il reste sous le contrôle du travailleur qui l'a rempli et n'est utilisé que par lui, pendant ce quart, avec son contenu clairement identifié, ou que tout le produit est requis pour un usage immédiat.",
    },
    electronic: {
      en: "Keep the team QR page reachable on every shift, with the printed SDS binder from the inspection report as a back-up.",
      fr: "Gardez la page QR de l'équipe accessible à chaque quart, avec le cartable de FDS imprimé à partir du rapport d'inspection comme copie de secours.",
    },
    trainingContent: {
      en: "Workers are educated on the content of labels and SDSs and trained on safe use, storage, handling and disposal, fugitive emissions and emergency procedures. Their knowledge is evaluated periodically.",
      fr: "Les travailleurs reçoivent une éducation sur le contenu des étiquettes et des FDS et une formation sur l'utilisation, l'entreposage, la manutention et l'élimination sécuritaires, les émissions fugitives et les procédures d'urgence. Leurs connaissances sont évaluées périodiquement.",
    },
    consultOnAccess: true,
    unchangedException: true,
    wasteIdentification: true,
  },
  PE: {
    name: { en: "Prince Edward Island", fr: "Île-du-Prince-Édouard" },
    citeFr: "Règl. SIMDUT (Î.-P.-É.)",
    url: "https://www.princeedwardisland.ca/sites/default/files/legislation/O%2601-01-3-Occupational%20Health%20and%20Safety%20Act%20Workplace%20Hazardous%20Materials%20Information%20System%20Regulations.pdf",
    label: {
      en: "Workplace Hazardous Materials Information System Regulations (Occupational Health and Safety Act, c. O-1.01)",
      fr: "Workplace Hazardous Materials Information System Regulations (Occupational Health and Safety Act, c. O-1.01)",
    },
    cite: "P.E.I. WHMIS Regs",
    refs: {
      obtain: ["s. 13(1)"],
      update: ["s. 6(5)", "s. 13(3)"],
      avail: ["s. 1(o)", "s. 16(1)"],
      committee: ["s. 16(1)", "s. 16(2)"],
      supplierLabel: ["s. 6(1)", "s. 6(2)", "s. 6(3)", "s. 6(5)"],
      decant: ["s. 9(1)", "s. 9(2)"],
      waste: ["s. 2(4)"],
      inform: ["s. 4"],
      train: ["s. 5(1)", "s. 5(2)"],
      develop: ["s. 5(3)"],
      review: ["s. 5(5)"],
    },
    newProduct: "informed",
    decant: {
      en: "A container into which a hazardous product is decanted has a workplace label, except a portable container filled directly from a labelled container when all of the product is needed for immediate use, or it is used only by the worker who filled it, during that shift, and is clearly identified.",
      fr: "Le contenant dans lequel un produit dangereux est transvidé porte une étiquette du lieu de travail, sauf un contenant portatif rempli directement à partir d'un contenant étiqueté lorsque tout le produit est requis pour un usage immédiat, ou qu'il n'est utilisé que par le travailleur qui l'a rempli, pendant ce quart, et qu'il est clairement identifié.",
    },
    update: {
      en: "When significant new data is provided, the employer promptly updates the supplier SDS and the label.",
      fr: "Lorsqu'une nouvelle donnée importante est transmise, l'employeur met rapidement à jour la FDS du fournisseur et l'étiquette.",
    },
    electronic: {
      en: "Readily available covers a physical or electronic copy, kept in an appropriate place and accessible at all times.",
      fr: "Facilement accessible vise une copie papier ou électronique, conservée à un endroit approprié et accessible en tout temps.",
    },
    trainingContent: {
      en: "Workers are educated on the content and meaning of labels and SDSs and trained on safe use, handling, storage and disposal, fugitive emissions and emergency procedures. Their knowledge is checked periodically.",
      fr: "Les travailleurs reçoivent une éducation sur le contenu et la signification des étiquettes et des FDS et une formation sur l'utilisation, la manutention, l'entreposage et l'élimination sécuritaires, les émissions fugitives et les procédures d'urgence. Leurs connaissances sont vérifiées périodiquement.",
    },
    consultOnAccess: true,
    wasteIdentification: true,
  },
  YT: {
    name: { en: "Yukon", fr: "Yukon" },
    citeFr: "Décret du Yn 2015/151",
    url: "https://laws.yukon.ca/cms/images/LEGISLATION/SUBORDINATE/2015/2015-0151/2015-0151.pdf",
    label: {
      en: "Workplace Hazardous Materials Information System Regulation, O.I.C. 2015/151",
      fr: "Règlement sur le système d'information sur les matières dangereuses utilisées au travail, décret 2015/151",
    },
    cite: "Y.O.I.C. 2015/151",
    refs: {
      obtain: ["s. 12(1)"],
      threeYear: ["s. 12(2)", "s. 12(3)"],
      avail: ["s. 1(1)", "s. 14"],
      committee: ["s. 14"],
      supplierLabel: ["s. 6(1)", "s. 6(2)", "s. 6(3)"],
      decant: ["s. 8(1)", "s. 8(2)"],
      waste: ["s. 2(4)"],
      inform: ["s. 5(1)"],
      train: ["s. 5(1)"],
      develop: ["s. 5(2)"],
      review: ["s. 5(4)"],
    },
    newProduct: "informed",
    decant: {
      en: "A container into which a hazardous product is decanted has a workplace label, except a portable container filled directly from a labelled container when it stays under the control of and is used only by the worker who filled it, for that shift only, with its contents clearly identified, or all of the product is needed for immediate use.",
      fr: "Le contenant dans lequel un produit dangereux est transvidé porte une étiquette du lieu de travail, sauf un contenant portatif rempli directement à partir d'un contenant étiqueté lorsqu'il reste sous le contrôle du travailleur qui l'a rempli et n'est utilisé que par lui, pour ce quart seulement, avec son contenu clairement identifié, ou que tout le produit est requis pour un usage immédiat.",
    },
    electronic: {
      en: "Readily available means easily accessible at all relevant times, in physical or electronic form. SDSs are also available to first-aid attendants and treating health professionals.",
      fr: "Facilement accessible signifie accessible en tout temps pertinent, sur papier ou en format électronique. Les FDS sont aussi accessibles aux secouristes et aux professionnels de la santé traitants.",
    },
    trainingContent: {
      en: "Workers are taught the content and purpose of supplier labels, workplace labels and SDSs, and trained on safe use, storage, handling and disposal, fugitive emissions and emergency procedures.",
      fr: "Les travailleurs apprennent le contenu et le but des étiquettes du fournisseur, des étiquettes du lieu de travail et des FDS, et sont formés sur l'utilisation, l'entreposage, la manutention et l'élimination sécuritaires, les émissions fugitives et les procédures d'urgence.",
    },
    consultOnAccess: false,
    unchangedException: false,
    wasteIdentification: false,
  },
};

const cites = (p: MoreProvince, refs: string[]): Citation[] =>
  refs.map((ref) => ({ ref: `${MORE[p].cite}, ${ref}`, url: MORE[p].url }));

/** The rule set and its French text for one province. */
function build(p: MoreProvince): { rules: Rule[]; fr: Record<string, RuleTextFr> } {
  const d = MORE[p];
  const r = d.refs;
  const id = (s: string) => `${p.toLowerCase()}_${s}`;
  const rules: Rule[] = [];
  const fr: Record<string, RuleTextFr> = {};
  const add = (rule: Rule, text: RuleTextFr) => {
    rules.push(rule);
    fr[rule.id] = text;
  };

  add(
    {
      id: "full_sds_each_product",
      version: 1,
      kind: "auto",
      area: "sds",
      title: "A supplier SDS for each hazardous product acquired",
      requirement: "The employer obtains a supplier safety data sheet for every hazardous product acquired for use, storage or handling at the workplace.",
      citations: cites(p, r.obtain),
    },
    {
      title: "Une FDS du fournisseur pour chaque produit dangereux acquis",
      requirement: "L'employeur obtient la fiche de données de sécurité du fournisseur pour chaque produit dangereux acquis pour être utilisé, entreposé ou manipulé au lieu de travail.",
    }
  );
  add(
    {
      id: "ordered_chemicals_have_sds",
      version: 1,
      kind: "auto",
      area: "sds",
      title: "An SDS on file for every hazardous product you buy",
      requirement: "Each hazardous product acquired needs its supplier SDS. HazLedger compares your imported supply orders with your SDS library.",
      citations: cites(p, r.obtain),
    },
    {
      title: "Une FDS au dossier pour chaque produit dangereux acheté",
      requirement: "Chaque produit dangereux acquis doit avoir sa FDS du fournisseur. HazLedger compare vos commandes importées avec votre bibliothèque de FDS.",
    }
  );
  if (r.threeYear) {
    add(
      {
        id: "sds_three_years",
        version: 1,
        kind: "auto",
        area: "sds",
        title: "No supplier SDS older than 3 years without an update",
        requirement: `When a supplier SDS is 3 years old, the employer obtains an up-to-date SDS from the supplier where possible${
          d.unchangedException ? ", unless the supplier confirms it is unchanged" : ""
        }. When none can be obtained, the employer adds any significant new data it knows of to the existing SDS.`,
        citations: cites(p, r.threeYear),
        ...(d.unchangedException ? {} : { staleConfirm: "unobtainable" as const }),
      },
      {
        title: "Aucune FDS du fournisseur de plus de 3 ans sans mise à jour",
        requirement: `Lorsqu'une FDS du fournisseur a 3 ans, l'employeur obtient du fournisseur une FDS à jour lorsque c'est possible${
          d.unchangedException ? ", sauf si le fournisseur confirme qu'elle est inchangée" : ""
        }. S'il ne peut en obtenir une, l'employeur ajoute à la FDS existante toute nouvelle donnée importante dont il a connaissance.`,
      }
    );
  }
  add(
    {
      id: "sds_reviewed",
      version: 1,
      kind: "auto",
      area: "sds",
      title: "Every SDS is confirmed and readily available",
      requirement: "A copy of the SDS is readily available to workers who may be exposed to the product. An SDS still awaiting review is not shown in the team view.",
      citations: cites(p, r.avail),
    },
    {
      title: "Chaque FDS est confirmée et facilement accessible",
      requirement: "Une copie de la FDS est facilement accessible aux travailleurs susceptibles d'être exposés au produit. Une FDS encore en attente de vérification n'apparaît pas dans l'accès d'équipe.",
    }
  );
  add(
    {
      id: "team_access",
      version: 1,
      kind: "auto",
      area: "sds",
      title: "Workers reach the SDSs at all times through the team QR code",
      requirement: `SDSs are readily available to the workers who may be exposed. ${d.electronic.en}`,
      citations: cites(p, r.avail),
    },
    {
      title: "Les travailleurs accèdent aux FDS en tout temps par le code QR de l'équipe",
      requirement: `Les FDS sont facilement accessibles aux travailleurs susceptibles d'être exposés. ${d.electronic.fr}`,
    }
  );
  add(
    {
      id: id("sds_committee"),
      version: 1,
      kind: "manual",
      area: "sds",
      title: "SDSs available to the committee or representative",
      requirement: `SDSs are readily available to the joint health and safety committee or health and safety representative, if there is one${
        d.consultOnAccess ? ", and the employer consults them on how SDSs are made accessible" : ""
      }.`,
      question: d.consultOnAccess
        ? "Does your committee or health and safety representative have access to the SDSs, and were they consulted on how staff reach them (the team QR code)?"
        : "Does your committee or health and safety representative have access to the SDSs (the team QR code)?",
      fix: "Share the team QR code with your committee or representative and note their input.",
      allowNotApplicable: true,
      citations: cites(p, r.committee),
    },
    {
      title: "FDS accessibles au comité ou au représentant",
      requirement: `Les FDS sont facilement accessibles au comité mixte de santé et de sécurité ou au représentant en santé et sécurité, s'il y en a un${
        d.consultOnAccess ? ", et l'employeur les consulte sur la façon de rendre les FDS accessibles" : ""
      }.`,
      question: d.consultOnAccess
        ? "Votre comité ou votre représentant en santé et sécurité a-t-il accès aux FDS, et a-t-il été consulté sur la façon dont l'équipe y accède (le code QR de l'équipe)?"
        : "Votre comité ou votre représentant en santé et sécurité a-t-il accès aux FDS (le code QR de l'équipe)?",
      fix: "Communiquez le code QR de l'équipe à votre comité ou à votre représentant et notez ses commentaires.",
    }
  );
  if (r.update && d.update) {
    add(
      {
        id: id("updated_sds"),
        version: 1,
        kind: "manual",
        area: "sds",
        title: "SDSs and labels updated when the supplier sends new data",
        requirement: d.update.en,
        question: "When a supplier sends a new version of an SDS, is it scanned into HazLedger right away to replace the old one, and are labels updated?",
        fix: "Scan each revised SDS as it arrives; HazLedger archives the previous version.",
        citations: cites(p, r.update),
      },
      {
        title: "FDS et étiquettes mises à jour quand le fournisseur transmet de nouvelles données",
        requirement: d.update.fr,
        question: "Lorsqu'un fournisseur envoie une nouvelle version d'une FDS, est-elle numérisée dans HazLedger sans tarder pour remplacer l'ancienne, et les étiquettes sont-elles mises à jour?",
        fix: "Numérisez chaque FDS révisée dès sa réception; HazLedger archive la version précédente.",
      }
    );
  }
  add(
    {
      id: id("supplier_labels"),
      version: 1,
      kind: "manual",
      area: "labels",
      title: "Supplier labels are present, unaltered and legible",
      requirement:
        "Each hazardous product received has a supplier label, which is not removed or altered while product remains in the container. An illegible or removed label is replaced with a supplier or workplace label.",
      question: "Does every product received from a supplier carry its supplier label, intact and readable?",
      fix: "Replace any illegible or missing label with a workplace label printed from HazLedger.",
      citations: cites(p, r.supplierLabel),
    },
    {
      title: "Les étiquettes du fournisseur sont présentes, intactes et lisibles",
      requirement:
        "Chaque produit dangereux reçu porte une étiquette du fournisseur, qui n'est ni enlevée ni modifiée tant qu'il reste du produit dans le contenant. Une étiquette illisible ou enlevée est remplacée par une étiquette du fournisseur ou du lieu de travail.",
      question: "Chaque produit reçu d'un fournisseur porte-t-il son étiquette du fournisseur, intacte et lisible?",
      fix: "Remplacez toute étiquette illisible ou manquante par une étiquette du lieu de travail imprimée à partir de HazLedger.",
    }
  );
  add(
    {
      id: id("workplace_labels"),
      version: 1,
      kind: "manual",
      area: "labels",
      title: "Decanted products carry a workplace label",
      requirement: d.decant.en,
      question: "Does every spray bottle, dilution or transfer container carry a workplace label (unless it qualifies for the portable-container exception)?",
      fix: "Print workplace labels from the Labels page and apply them.",
      allowNotApplicable: true,
      citations: cites(p, r.decant),
    },
    {
      title: "Les produits transvidés portent une étiquette du lieu de travail",
      requirement: d.decant.fr,
      question: "Chaque vaporisateur, contenant de dilution ou de transvidage porte-t-il une étiquette du lieu de travail (sauf s'il répond à l'exception du contenant portatif)?",
      fix: "Imprimez des étiquettes du lieu de travail à partir de la page Étiquettes et apposez-les.",
    }
  );
  add(
    {
      id: id("hazardous_waste"),
      version: 1,
      kind: "manual",
      area: "labels",
      title: "Hazardous waste identified and workers trained",
      requirement: `Hazardous waste (for example spent fixer, used disinfectant or expired product) is stored and handled safely, through ${
        d.wasteIdentification ? "a means of identification and worker training" : "worker training"
      }.`,
      question: "Is your hazardous waste clearly identified, and do workers know how to handle it safely?",
      fix: "Label each waste container and add waste handling to your next training session.",
      allowNotApplicable: true,
      citations: cites(p, r.waste),
    },
    {
      title: "Déchets dangereux identifiés et travailleurs formés",
      requirement: `Les déchets dangereux (par exemple fixateur usé, désinfectant usé ou produit périmé) sont entreposés et manipulés de façon sécuritaire, au moyen ${
        d.wasteIdentification ? "d'une identification et de la formation des travailleurs" : "de la formation des travailleurs"
      }.`,
      question: "Vos déchets dangereux sont-ils clairement identifiés, et les travailleurs savent-ils comment les manipuler de façon sécuritaire?",
      fix: "Étiquetez chaque contenant de déchets et ajoutez leur manipulation à votre prochaine séance de formation.",
    }
  );
  add(
    {
      id: "initial_training",
      version: 1,
      kind: "auto",
      area: "training",
      title: "Every exposed worker received WHMIS education and training",
      requirement: "Every worker who works with or may be exposed to a hazardous product receives WHMIS education and workplace-specific training.",
      citations: cites(p, r.train),
    },
    {
      title: "Chaque travailleur exposé a reçu l'éducation et la formation SIMDUT",
      requirement: "Chaque travailleur qui travaille avec un produit dangereux ou peut y être exposé reçoit l'éducation SIMDUT et une formation propre au lieu de travail.",
    }
  );
  add(
    d.newProduct === "training_required"
      ? {
          id: "new_hazard_training",
          newProduct: "training_required",
          version: 1,
          kind: "auto",
          area: "training",
          title: "Training on each new hazardous product",
          requirement: "Training covers each hazardous product the worker works with, so a new product calls for training on it.",
          citations: cites(p, r.inform),
        }
      : {
          id: "new_hazard_training",
          newProduct: "informed",
          version: 1,
          kind: "auto",
          area: "training",
          title: "Workers are informed of each new product's hazards",
          requirement: "The employer informs exposed workers of all hazard information received from the supplier and any further hazard information it knows of.",
          citations: cites(p, r.inform),
        },
    d.newProduct === "training_required"
      ? {
          title: "Formation sur chaque nouveau produit dangereux",
          requirement: "La formation couvre chaque produit dangereux avec lequel le travailleur travaille; un nouveau produit exige donc une formation sur celui-ci.",
        }
      : {
          title: "Les travailleurs sont informés des dangers de chaque nouveau produit",
          requirement: "L'employeur informe les travailleurs exposés de tous les renseignements sur les dangers reçus du fournisseur et de tout autre renseignement sur les dangers dont il a connaissance.",
        }
  );
  add(
    {
      id: id("training_content"),
      version: 1,
      kind: "manual",
      area: "training",
      title: "Training covers every required topic",
      requirement: d.trainingContent.en,
      question: "Did your training cover: reading labels and SDSs, safe use, storage, handling and disposal, leaks and spills (fugitive emissions), and emergency procedures?",
      fix: "Cover the missing topics in your next session and record it on the Training page.",
      citations: cites(p, r.train),
    },
    {
      title: "La formation couvre chaque sujet exigé",
      requirement: d.trainingContent.fr,
      question: "Votre formation a-t-elle couvert : la lecture des étiquettes et des FDS, l'utilisation, l'entreposage, la manutention et l'élimination sécuritaires, les fuites et déversements (émissions fugitives) et la procédure d'urgence?",
      fix: "Couvrez les sujets manquants lors de votre prochaine séance et inscrivez-la à la page Formation.",
    }
  );
  add(
    {
      id: id("training_review"),
      version: 1,
      kind: "manual",
      area: "program",
      title: "Training developed with the committee and reviewed every year",
      requirement:
        "The education and training program is developed for the workplace with the joint committee or health and safety representative, if there is one, and reviewed with them at least once a year, or sooner when work conditions or hazard information change.",
      question: "In the last 12 months, did you review your workers' WHMIS training, with your committee or representative if you have one?",
      fix: "Hold the annual review, note the date and who took part, then confirm here.",
      citations: cites(p, [...r.develop, ...r.review]),
    },
    {
      title: "Formation élaborée avec le comité et revue chaque année",
      requirement:
        "Le programme d'éducation et de formation est élaboré pour le lieu de travail avec le comité mixte ou le représentant en santé et sécurité, s'il y en a un, et revu avec eux au moins une fois par année, ou plus tôt si les conditions de travail ou les renseignements sur les dangers changent.",
      question: "Au cours des 12 derniers mois, avez-vous revu la formation SIMDUT de vos travailleurs, avec votre comité ou votre représentant si vous en avez un?",
      fix: "Tenez la revue annuelle, notez la date et les participants, puis confirmez ici.",
    }
  );
  return { rules, fr };
}

const BUILT = Object.fromEntries(MORE_PROVINCES.map((p) => [p, build(p)])) as Record<MoreProvince, ReturnType<typeof build>>;

export const MORE_RULES = Object.fromEntries(MORE_PROVINCES.map((p) => [p, BUILT[p].rules])) as Record<MoreProvince, Rule[]>;
export const MORE_RULES_FR = Object.fromEntries(MORE_PROVINCES.map((p) => [p, BUILT[p].fr])) as Record<MoreProvince, Record<string, RuleTextFr>>;

export const MORE_SOURCES = Object.fromEntries(MORE_PROVINCES.map((p) => [p, [{ label: MORE[p].label.en, url: MORE[p].url }]])) as Record<
  MoreProvince,
  { label: string; url: string }[]
>;
export const MORE_SOURCES_FR = Object.fromEntries(MORE_PROVINCES.map((p) => [p, [{ label: MORE[p].label.fr, url: MORE[p].url }]])) as Record<
  MoreProvince,
  { label: string; url: string }[]
>;

export const MORE_TRAINING_SOURCE = Object.fromEntries(
  MORE_PROVINCES.map((p) => [p, { cite: `WHMIS · ${MORE[p].cite}, ${MORE[p].refs.train.join(", ")}`, url: MORE[p].url }])
) as Record<MoreProvince, { cite: string; url: string }>;

/** Notes shown with the Canadian check, per province (EN, FR). */
export const MORE_NOTES = Object.fromEntries(
  MORE_PROVINCES.map((p) => {
    const d = MORE[p];
    const three = d.refs.threeYear;
    const en = three
      ? "An up-to-date SDS is required once a supplier SDS is 3 years old, where one can be obtained."
      : "No fixed age is set for an SDS: the employer updates it when the supplier provides significant new data.";
    const fr = three
      ? "Une FDS à jour est exigée lorsqu'une FDS du fournisseur a 3 ans, si elle peut être obtenue."
      : "Aucune durée de validité n'est fixée pour une FDS : l'employeur la met à jour lorsque le fournisseur transmet une nouvelle donnée importante.";
    return [p, { en, fr, citation: cites(p, three ?? d.refs.update ?? d.refs.obtain)[0] }];
  })
) as Record<MoreProvince, { en: string; fr: string; citation: Citation }>;

const frRefs = (refs: string[]) => refs.map((r) => r.replace(/^s\. /, "art. ")).join(", ");

/** The inspection report's citation lines, per province. */
export function moreReportCites(lang: "en" | "fr") {
  return Object.fromEntries(
    MORE_PROVINCES.map((p) => {
      const d = MORE[p];
      const r = d.refs;
      const backup = p === "NS";
      return [
        p,
        lang === "fr"
          ? {
              badge: `SIMDUT · ${d.name.fr} · ${d.citeFr}`,
              training: `Éducation et formation des travailleurs · ${frRefs(r.train)}`,
              access: `Les FDS sont facilement accessibles aux travailleurs susceptibles d'être exposés et au comité ou au représentant, en version électronique par le code QR de l'équipe affiché dans chaque aire de travail${
                backup ? ", avec ce rapport imprimé comme copie de secours" : ""
              } (${d.citeFr}, ${frRefs(r.avail)}).`,
            }
          : {
              badge: `WHMIS · ${d.name.en} · ${d.cite}`,
              training: `Worker education and training · ${r.train.join(", ")}`,
              access: `SDSs are readily available to workers who may be exposed and to the committee or representative, electronically through the team QR code posted in each work area${
                backup ? ", with this printed report as the back-up copy" : ""
              } (${d.cite}, ${r.avail.join(", ")}).`,
            },
      ];
    })
  ) as Record<MoreProvince, { badge: string; training: string; access: string }>;
}

/** The training page's intro, per province. */
export function moreTrainingIntro(lang: "en" | "fr") {
  return Object.fromEntries(
    MORE_PROVINCES.map((p) => {
      const d = MORE[p];
      const each = d.newProduct === "training_required";
      return [
        p,
        lang === "fr"
          ? `Qui a été formé sur les produits dangereux de votre clinique, et quand. Chaque travailleur qui travaille avec un produit dangereux ou peut y être exposé reçoit l'éducation SIMDUT et une formation propre au lieu de travail${
              each ? " sur chaque produit qu'il utilise" : ""
            } (${d.citeFr}, ${frRefs(d.refs.train)}).`
          : `Who was trained on the hazardous products in your practice, and when. Every worker who works with or may be exposed to a hazardous product receives WHMIS education and workplace-specific training${
              each ? " on each product they work with" : ""
            } (${d.cite}, ${d.refs.train.join(", ")}).`,
      ];
    })
  ) as Record<MoreProvince, string>;
}
