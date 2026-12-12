/**
 * Inspection readiness rules: one entry per HazCom requirement an OSHA
 * compliance officer checks in a clinic. Every rule cites the paragraph of
 * the regulation it comes from, with a link to the official text.
 *
 * Pure data (no I/O) so it is unit-tested in tests/readiness.test.ts.
 *
 * KEEPING THE RULES CURRENT
 * - RULES_REVIEWED_ON is the date the rules were last checked line by line
 *   against osha.gov. A test fails once it is more than 12 months old, so the
 *   annual review cannot be forgotten (same January routine as
 *   src/config/compliance.ts).
 * - When the law or a rule's wording changes, bump that rule's `version`.
 *   Answers given for an older version no longer count: the manager is asked
 *   again (see evaluate.ts).
 * - Manual answers also expire after ANSWER_VALID_DAYS, so each one is
 *   re-confirmed at least once a year.
 */

import type { HazardTrigger } from "./hazards.ts";

export const RULES_REVIEWED_ON = "2026-12-09";

/** A manual answer counts for one year, then is asked again. */
export const ANSWER_VALID_DAYS = 365;

const HCS_URL = "https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.1200";
const MEDICAL_FIRST_AID_URL = "https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.151";
const RECORDS_URL = "https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.1020";
const HCS_2024_DATES_URL = "https://www.federalregister.gov/documents/2026/01/15/2026-00653/hazard-communication-standard";

export type Citation = { ref: string; url: string };

/** HazCom 2024 deadlines for employers, 29 CFR 1910.1200(j) as amended Jan 15, 2026. */
export const HCS_2024_EMPLOYER_DEADLINES = {
  substances: "2026-11-20", // (j)(2)(ii)
  mixtures: "2028-05-19", // (j)(3)(ii)
} as const;

export type RuleArea = "chemicals" | "sds" | "labels" | "training" | "emergency" | "program";

export const AREA_LABELS: Record<RuleArea, string> = {
  chemicals: "Chemical list",
  sds: "Safety data sheets",
  labels: "Labels",
  training: "Training",
  emergency: "Emergency washing",
  program: "Written program",
};

type BaseRule = {
  id: string;
  /** Bump when the requirement or its wording changes: older answers are asked again. */
  version: number;
  area: RuleArea;
  /** The requirement, stated as the inspector will check it. */
  title: string;
  /** What the regulation requires, in plain words. */
  requirement: string;
  citations: Citation[];
  /**
   * new_hazard_training only: what the manager may confirm instead of a new
   * training record when products were added. Default "no_new_hazard"
   * (29 CFR 1910.1200(h)(1) turns on a new hazard, not a new product).
   */
  newProduct?: "no_new_hazard" | "informed" | "training_required";
  /**
   * sds_three_years only: what the manager may confirm for an old SDS.
   * Default "unchanged" (the supplier confirmed in writing it is unchanged);
   * "unobtainable" where the text has no such exception and only allows
   * adding new data when no update can be obtained (Yukon, s. 12(3)).
   */
  staleConfirm?: "unchanged" | "unobtainable";
};

/** Verified by HazLedger from the clinic's own records. */
export type AutoRule = BaseRule & { kind: "auto" };

/** A fact only the clinic can see (a bottle's label, a signed binder): the manager confirms it. */
export type ManualRule = BaseRule & {
  kind: "manual";
  /** The question asked to the manager. Answering "yes" means the requirement is met. */
  question: string;
  /** What to do when the answer is "no". */
  fix: string;
  /** Some clinics have no such item (e.g. no secondary containers). */
  allowNotApplicable?: boolean;
  /**
   * The rule applies only when a confirmed SDS in the library carries these
   * hazards (see ./hazards.ts). Without such a product it is not applicable,
   * and adding one asks the question again.
   */
  appliesTo?: HazardTrigger;
};

export type Rule = AutoRule | ManualRule;

export const RULES = [
  // ── Chemical list ──────────────────────────────────────────────
  {
    id: "chemical_list",
    version: 1,
    kind: "auto",
    area: "chemicals",
    title: "A list of the hazardous chemicals present, by product identifier",
    requirement:
      "The written program includes a list of the hazardous chemicals known to be present, using a product identifier that is referenced on the appropriate SDS.",
    citations: [{ ref: "29 CFR 1910.1200(e)(1)(i)", url: HCS_URL }],
  },

  // ── Safety data sheets ────────────────────────────────────────
  {
    id: "full_sds_each_product",
    version: 1,
    kind: "auto",
    area: "sds",
    title: "A full safety data sheet for each hazardous chemical used",
    requirement:
      "Employers have a safety data sheet in the workplace for each hazardous chemical they use. A product label alone does not replace the SDS.",
    citations: [{ ref: "29 CFR 1910.1200(g)(1)", url: HCS_URL }],
  },
  {
    id: "ordered_chemicals_have_sds",
    version: 1,
    kind: "auto",
    area: "sds",
    title: "An SDS on file for every hazardous chemical you buy",
    requirement:
      "Each hazardous chemical the practice buys needs its safety data sheet in the workplace and a place on the chemical list. HazLedger compares your imported supply orders with your SDS library.",
    citations: [
      { ref: "29 CFR 1910.1200(g)(1)", url: HCS_URL },
      { ref: "29 CFR 1910.1200(e)(1)(i)", url: HCS_URL },
    ],
  },
  {
    id: "sds_reviewed",
    version: 1,
    kind: "auto",
    area: "sds",
    title: "Every SDS is confirmed and visible to staff",
    requirement:
      "SDSs are readily accessible to employees during each work shift, in their work areas. An SDS still awaiting review is not shown to staff in the team view.",
    citations: [{ ref: "29 CFR 1910.1200(g)(8)", url: HCS_URL }],
  },
  {
    id: "team_access",
    version: 1,
    kind: "auto",
    area: "sds",
    title: "Staff reach the SDSs on every shift through the team QR code",
    requirement:
      "SDSs are readily accessible during each work shift. Electronic access is allowed when it creates no barrier to immediate employee access.",
    citations: [{ ref: "29 CFR 1910.1200(g)(8)", url: HCS_URL }],
  },
  {
    id: "access_without_barriers",
    version: 1,
    kind: "manual",
    area: "sds",
    title: "Electronic access works without barriers in every work area",
    requirement:
      "Electronic access to SDSs must create no barrier to immediate employee access in each workplace.",
    question:
      "In every work area, can staff open the SDSs right away (a phone or tablet at hand), with a backup such as a printed binder if the network or device fails?",
    fix: "Keep a device available in each work area and print a backup binder from the inspection report.",
    citations: [{ ref: "29 CFR 1910.1200(g)(8)", url: HCS_URL }],
  },
  {
    id: "updated_sds_replaced",
    version: 1,
    kind: "manual",
    area: "sds",
    title: "Updated SDSs from suppliers replace the old ones",
    requirement:
      "The employer maintains copies of the required SDSs for each hazardous chemical. When a supplier sends a revised SDS, the revised one is the one on file.",
    question: "When a supplier sends a new version of an SDS (often with a shipment), is it scanned into HazLedger to replace the old one?",
    fix: "Scan each revised SDS as it arrives; HazLedger archives the previous version.",
    citations: [{ ref: "29 CFR 1910.1200(g)(8)", url: HCS_URL }],
  },

  // ── Labels ────────────────────────────────────────────────────
  {
    id: "secondary_labels",
    version: 1,
    kind: "manual",
    area: "labels",
    title: "Secondary containers are labeled",
    requirement:
      "Each workplace container (spray bottle, dilution, transfer jug) shows the product identifier and words, pictures or symbols giving at least general information on its hazards.",
    question: "Does every spray bottle, dilution or transfer container show the product name and its hazards?",
    fix: "Print secondary container labels from the Labels page and apply them.",
    allowNotApplicable: true,
    citations: [{ ref: "29 CFR 1910.1200(f)(6)", url: HCS_URL }],
  },
  {
    id: "original_labels",
    version: 1,
    kind: "manual",
    area: "labels",
    title: "Original labels are intact, legible and in English",
    requirement:
      "Existing labels on incoming containers are not removed or defaced, and workplace labels are legible, in English, and prominently displayed.",
    question: "Are the original labels on every product intact and readable, and are all workplace labels in English?",
    fix: "Replace damaged labels with a workplace label printed from HazLedger, without removing what remains of the original.",
    citations: [
      { ref: "29 CFR 1910.1200(f)(9)", url: HCS_URL },
      { ref: "29 CFR 1910.1200(f)(10)", url: HCS_URL },
    ],
  },

  // ── Training ──────────────────────────────────────────────────
  {
    id: "initial_training",
    version: 1,
    kind: "auto",
    area: "training",
    title: "Every employee was trained at initial assignment",
    requirement:
      "Employees receive effective information and training on the hazardous chemicals in their work area at the time of their initial assignment.",
    citations: [{ ref: "29 CFR 1910.1200(h)(1)", url: HCS_URL }],
  },
  {
    id: "new_hazard_training",
    version: 1,
    kind: "auto",
    area: "training",
    title: "Training follows every new chemical hazard",
    requirement:
      "Training is repeated whenever a new chemical hazard the employees have not previously been trained about is introduced into their work area.",
    citations: [{ ref: "29 CFR 1910.1200(h)(1)", url: HCS_URL }],
  },
  {
    id: "training_content",
    version: 1,
    kind: "manual",
    area: "training",
    title: "Training covers every required topic",
    requirement:
      "Training covers how to detect a release, the physical and health hazards, protective measures, and the details of the program, including labels and SDSs. Employees are told where the written program and chemical list are kept.",
    question:
      "Did your training cover: detecting a release, the hazards of your products, how to protect yourself (PPE, procedures), how to read labels and SDSs, and where the program is kept?",
    fix: "Use the training outline in your written program and record the session on the Training page.",
    citations: [
      { ref: "29 CFR 1910.1200(h)(2)", url: HCS_URL },
      { ref: "29 CFR 1910.1200(h)(3)", url: HCS_URL },
    ],
  },

  // ── Emergency washing ─────────────────────────────────────────
  {
    id: "eyewash_corrosives",
    version: 1,
    kind: "manual",
    area: "emergency",
    appliesTo: "corrosive",
    title: "An eyewash within the work area where corrosive products are used",
    requirement:
      "Where the eyes or body of any person may be exposed to injurious corrosive materials, suitable facilities for quick drenching or flushing of the eyes and body are provided within the work area for immediate emergency use. OSHA refers to ANSI Z358.1 as guidance: a unit reachable in about 10 seconds, giving 15 minutes of tepid flushing.",
    question:
      "Is there an eyewash (a plumbed or self-contained unit, not a squeeze bottle alone) within the work area of each of these products, reachable without obstacles and checked regularly?",
    fix: "Install a plumbed or self-contained eyewash in each work area where these products are used, keep the way to it clear, and check it regularly.",
    citations: [{ ref: "29 CFR 1910.151(c)", url: MEDICAL_FIRST_AID_URL }],
  },

  // ── Written program ───────────────────────────────────────────
  {
    id: "written_program",
    version: 1,
    kind: "manual",
    area: "program",
    title: "The written program is completed, signed and available",
    requirement:
      "The clinic develops, implements and maintains a written hazard communication program covering labels, SDSs, training, the chemical list and non-routine tasks, and makes it available on request to employees.",
    question: "Is your written HazCom program printed, completed, signed, and kept where any employee can ask to see it?",
    fix: "Open the Written program page, complete the blanks, sign it and keep it with your SDS binder.",
    citations: [
      { ref: "29 CFR 1910.1200(e)(1)", url: HCS_URL },
      { ref: "29 CFR 1910.1200(e)(4)", url: HCS_URL },
    ],
  },
  {
    id: "hcs_2024_update",
    version: 1,
    kind: "manual",
    area: "program",
    title: "Program, labels and training updated for HazCom 2024 (substances)",
    requirement:
      "By November 20, 2026, employers update, as necessary, alternative workplace labeling and the hazard communication program, and provide additional training for newly identified hazards of substances. The same applies to mixtures by May 19, 2028.",
    question:
      "Since your suppliers' updated SDSs arrived, have you updated your workplace labels and written program and trained staff on any newly identified hazard?",
    fix: "Reprint your written program and workplace labels from HazLedger, then record a new-hazard training session.",
    citations: [{ ref: "29 CFR 1910.1200(j)(2)(ii), (j)(3)(ii)", url: HCS_2024_DATES_URL }],
  },
] as const satisfies readonly Rule[];

export type RuleId = (typeof RULES)[number]["id"];

export const RULE_BY_ID = new Map<string, Rule>(RULES.map((r) => [r.id, r]));

/** Facts shown with the check but not scored: they are not requirements. */
export const NOTES = {
  sdsAge: {
    text: "An SDS has no expiry date under OSHA. Manufacturers add significant new hazard information to their SDS within three months of learning it; ask your supplier for the current version of older SDSs.",
    citation: { ref: "29 CFR 1910.1200(g)(5)", url: HCS_URL },
  },
  archive: {
    text: "Retired products stay in your archive with their identity and where and when they were used, kept for at least 30 years.",
    citation: { ref: "29 CFR 1910.1020(d)(1)(ii)(B)", url: RECORDS_URL },
  },
} as const;
