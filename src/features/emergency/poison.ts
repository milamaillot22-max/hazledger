/**
 * Poison centre shown to staff in an emergency, by the clinic's location.
 * Numbers are those published by each centre (checked 2026-12-09):
 * - US: Poison Help, poisonhelp.hrsa.gov
 * - Ontario: Ontario Poison Centre, ontariopoisoncentre.ca ("Get help now")
 * - British Columbia: BC Drug and Poison Information Centre, dpic.org/contact
 * - Alberta: Poison and Drug Information Service (PADIS), myhealth.alberta.ca/poison-and-drugs (checked 2026-12-11)
 * - Canada elsewhere: 1-844-POISON-X (Health Canada; not used in Québec)
 * - Québec: Centre antipoison du Québec, ciusss-capitalenationale.gouv.qc.ca/antipoison
 * All answer 24 hours a day.
 */

export type PoisonLine = { name: string; display: string; tel: string; source: string };

export const POISON_LINES = {
  US: { name: "Poison Help", display: "1-800-222-1222", tel: "+18002221222", source: "https://poisonhelp.hrsa.gov/" },
  ON: {
    name: "Ontario Poison Centre",
    display: "1-800-268-9017",
    tel: "+18002689017",
    source: "https://www.ontariopoisoncentre.ca/get-help/get-help-now-landing/get-help-now/",
  },
  BC: {
    name: "BC Drug and Poison Information Centre",
    display: "1-800-567-8911",
    tel: "+18005678911",
    source: "https://www.dpic.org/contact",
  },
  AB: {
    name: "Poison and Drug Information Service (PADIS)",
    display: "1-800-332-1414",
    tel: "+18003321414",
    source: "https://myhealth.alberta.ca/poison-and-drugs",
  },
  /** Health Canada's national number: routes the call to the caller's provincial centre. */
  CA: {
    name: "1-844-POISON-X",
    display: "1-844-764-7669",
    tel: "+18447647669",
    source: "https://www.canada.ca/en/health-canada/news/2023/03/canada-launches-new-toll-free-1-844-poison-x-number-for-poison-centres.html",
  },
  QC: {
    name: "Centre antipoison du Québec",
    display: "1-800-463-5060",
    tel: "+18004635060",
    source: "https://www.ciusss-capitalenationale.gouv.qc.ca/antipoison/en/a-propos/contact-us",
  },
} as const satisfies Record<string, PoisonLine>;

/** Short label for buttons, per language. */
export const POISON_SHORT_NAME: Record<keyof typeof POISON_LINES, Record<"en" | "es" | "fr", string>> = {
  US: { en: "Poison Help", es: "Poison Help", fr: "Poison Help" },
  ON: { en: "Ontario Poison Centre", es: "Ontario Poison Centre", fr: "Centre antipoison de l'Ontario" },
  BC: { en: "BC Poison Centre", es: "BC Poison Centre", fr: "Centre antipoison de la C.-B." },
  AB: { en: "PADIS (Poison Centre)", es: "PADIS (Poison Centre)", fr: "PADIS (centre antipoison)" },
  CA: { en: "Poison centre", es: "Poison centre", fr: "Centre antipoison" },
  QC: { en: "Québec Poison Centre", es: "Québec Poison Centre", fr: "Centre antipoison du Québec" },
};

export type PoisonRegion = keyof typeof POISON_LINES;

export function poisonRegion(country: string | undefined, state: string): PoisonRegion {
  if (country !== "CA") return "US";
  return state === "ON" || state === "BC" || state === "QC" || state === "AB" ? state : "CA";
}

/** The centre's name inside a sentence ("Call {poison}"), per language. */
export const POISON_IN_SENTENCE: Record<PoisonRegion, Record<"en" | "es" | "fr", string>> = {
  US: { en: "Poison Help", es: "Poison Help", fr: "Poison Help" },
  ON: { en: "the Ontario Poison Centre", es: "the Ontario Poison Centre", fr: "le Centre antipoison de l'Ontario" },
  BC: { en: "the BC Poison Centre", es: "the BC Poison Centre", fr: "le Centre antipoison de la C.-B." },
  AB: { en: "PADIS, Alberta's poison centre", es: "PADIS, Alberta's poison centre", fr: "PADIS, le centre antipoison de l'Alberta" },
  CA: { en: "a poison centre", es: "a poison centre", fr: "un centre antipoison" },
  QC: { en: "the Québec Poison Centre", es: "the Québec Poison Centre", fr: "le Centre antipoison du Québec" },
};

/** Fills {poison} in an emergency text. */
export function withPoison(text: string, region: PoisonRegion, lang: "en" | "es" | "fr") {
  return text.replaceAll("{poison}", POISON_IN_SENTENCE[region][lang]);
}
