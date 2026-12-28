/**
 * Short answers to the WHMIS training questions people search for by province
 * ("pei whmis training", "quebec whmis training", "does whmis expire in bc").
 * What each province requires is taken from its rules, so these answers, the
 * inspection check and the citations never disagree.
 *
 * Refresher and education/training wording: CCOHS, "WHMIS - Education and
 * Training" (fact sheet revised 2026-05-28), checked on 2026-12-28.
 */
import type { CanadaLocale } from "./content.ts";
import type { Citation, Rule } from "../readiness/rules.ts";
import { WHMIS_RULES, type WhmisProvince } from "../readiness/whmis-rules.ts";
import { rulesInFrench } from "../readiness/whmis-rules-fr.ts";

export type TrainingAnswer = { q: string; a: string; citations: Citation[] };

const CCOHS: Record<CanadaLocale, Citation> = {
  en: { ref: "CCOHS, Education and Training", url: "https://www.ccohs.ca/oshanswers/chemicals/whmis_ghs/education_training.html" },
  fr: { ref: "CCHST, éducation et formation", url: "https://www.cchst.ca/oshanswers/chemicals/whmis_ghs/education_training.html" },
};

/** The province with its preposition, as it reads in a question. */
const IN_PROVINCE: Record<CanadaLocale, Record<WhmisProvince, string>> = {
  en: {
    QC: "in Québec",
    ON: "in Ontario",
    BC: "in BC",
    AB: "in Alberta",
    MB: "in Manitoba",
    NS: "in Nova Scotia",
    NB: "in New Brunswick",
    NL: "in Newfoundland and Labrador",
    PE: "in PEI",
    YT: "in Yukon",
  },
  fr: {
    QC: "au Québec",
    ON: "en Ontario",
    BC: "en Colombie-Britannique",
    AB: "en Alberta",
    MB: "au Manitoba",
    NS: "en Nouvelle-Écosse",
    NB: "au Nouveau-Brunswick",
    NL: "à Terre-Neuve-et-Labrador",
    PE: "à l'Île-du-Prince-Édouard",
    YT: "au Yukon",
  },
};

const TEXT = {
  en: {
    heading: (place: string) => `WHMIS training ${place}`,
    who: (place: string) => `Who needs WHMIS training ${place}?`,
    expiry: (place: string) => `Does WHMIS training expire ${place}?`,
    refresher:
      "CCOHS sets no fixed interval: refresher training is needed when products, hazard information or working conditions change.",
    newProduct: "What must you do when a new product arrives?",
    online: "Is an online WHMIS course enough?",
    onlineAnswer:
      "Not on its own. A general course teaches how WHMIS works, its labels, pictograms and SDSs. The employer must add training on the products and procedures of its own workplace. HazLedger includes the general course and short trainings on each of your products, and keeps every signed record.",
  },
  fr: {
    heading: (place: string) => `La formation SIMDUT ${place}`,
    who: (place: string) => `Qui doit suivre la formation SIMDUT ${place}?`,
    expiry: (place: string) => `La formation SIMDUT expire-t-elle ${place}?`,
    refresher:
      "Le CCHST ne fixe pas d'intervalle : une formation de rappel est nécessaire lorsque les produits, les renseignements sur les dangers ou les conditions de travail changent.",
    newProduct: "Que faire à l'arrivée d'un nouveau produit?",
    online: "Un cours SIMDUT en ligne est-il suffisant?",
    onlineAnswer:
      "Pas à lui seul. Un cours général explique le fonctionnement du SIMDUT, les étiquettes, les pictogrammes et les FDS. L'employeur doit y ajouter une formation sur les produits et les procédures de son propre lieu de travail. HazLedger comprend le cours général et de courtes formations sur chacun de vos produits, et conserve chaque attestation signée.",
  },
} as const;

export const trainingHeading = (locale: CanadaLocale, province: WhmisProvince) => TEXT[locale].heading(IN_PROVINCE[locale][province]);

export function trainingAnswers(locale: CanadaLocale, province: WhmisProvince): TrainingAnswer[] {
  const t = TEXT[locale];
  const place = IN_PROVINCE[locale][province];
  const rules: readonly Rule[] = locale === "fr" ? rulesInFrench(WHMIS_RULES[province], province) : WHMIS_RULES[province];
  const rule = (match: (r: Rule) => boolean) => {
    const found = rules.find(match);
    if (!found) throw new Error(`Missing WHMIS training rule for ${province}`);
    return found;
  };
  const who = rule((r) => r.id === "initial_training");
  const newProduct = rule((r) => r.id === "new_hazard_training");
  // Alberta's code sets no yearly review, so its answer stops at the refresher rule.
  const review = rules.find((r) => /_training_review$|_program_(review|update)$/.test(r.id));

  return [
    { q: t.who(place), a: who.requirement, citations: who.citations },
    {
      q: t.expiry(place),
      a: review ? `${t.refresher} ${review.requirement}` : t.refresher,
      citations: [CCOHS[locale], ...(review?.citations ?? [])],
    },
    { q: t.newProduct, a: newProduct.requirement, citations: newProduct.citations },
    { q: t.online, a: t.onlineAnswer, citations: [CCOHS[locale]] },
  ];
}
