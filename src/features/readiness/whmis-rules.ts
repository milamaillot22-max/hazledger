/**
 * WHMIS readiness rules for Canadian clinics, one set per province. In
 * Canada the supplier's duties are federal (Hazardous Products Act and
 * Regulations); the employer's duties are provincial, so each rule cites
 * the provincial text it comes from.
 *
 * Every citation was checked against the official text in force on
 * WHMIS_REVIEWED_ON:
 * - Ontario: Occupational Health and Safety Act, R.S.O. 1990, c. O.1
 *   (ss. 37, 38, 42) and R.R.O. 1990, Reg. 860 (WHMIS).
 * - British Columbia: Occupational Health and Safety Regulation, Part 5.
 * - Québec: Act respecting occupational health and safety (CQLR c S-2.1)
 *   and the Regulation respecting hazardous products information
 *   (CQLR c S-2.1, r 8.1); emergency washing: Regulation respecting
 *   occupational health and safety (CQLR c S-2.1, r 13), ss. 75–76.
 * - Emergency washing in British Columbia: OHS Regulation ss. 5.85–5.86 and
 *   Tables 5-2, 5-3. Ontario's health care regulation (O. Reg. 67/93) has no
 *   eyewash provision, so the Ontario set has no such rule.
 * - Alberta: Occupational Health and Safety Code, Alta Reg 191/2021,
 *   Part 29 (ss. 394.1–414); emergency washing: Part 4, s. 24. Read on
 *   search-ohs-laws.alberta.ca on 2026-12-11. Part 29 sets no annual program
 *   review, so the Alberta set has no such rule.
 *
 * - Manitoba, Nova Scotia, New Brunswick, Newfoundland and Labrador, Prince
 *   Edward Island and Yukon: see ./whmis-rules-more.ts (read 2026-12-12).
 *
 * Auto rules reuse the ids of the OSHA rules (same records, same check);
 * manual rules carry a province prefix so an answer never crosses
 * jurisdictions. Same versioning and yearly review as ./rules.ts.
 */

import type { Citation, Rule } from "./rules.ts";
import { MORE_NOTES, MORE_RULES, MORE_SOURCES, MORE_TRAINING_SOURCE } from "./whmis-rules-more.ts";

export const WHMIS_REVIEWED_ON = "2026-12-09";

export const WHMIS_PROVINCES = ["ON", "BC", "QC", "AB", "MB", "NS", "NB", "NL", "PE", "YT"] as const;
export type WhmisProvince = (typeof WHMIS_PROVINCES)[number];

const ON_OHSA = "https://www.ontario.ca/laws/statute/90o01";
const ON_REG_860 = "https://www.ontario.ca/laws/regulation/900860";
const BC_PART_5 =
  "https://www.worksafebc.com/en/law-policy/occupational-health-safety/searchable-ohs-regulation/ohs-regulation/part-05-chemical-and-biological-substances";
const QC_LSST = "https://www.legisquebec.gouv.qc.ca/en/document/cs/S-2.1";
const QC_R_8_1 = "https://www.legisquebec.gouv.qc.ca/en/document/cr/S-2.1,%20r.%208.1";

const QC_RSST = "https://www.legisquebec.gouv.qc.ca/en/document/cr/S-2.1,%20r.%2013";
const AB_PART_29 =
  "https://search-ohs-laws.alberta.ca/legislation/occupational-health-and-safety-code/part-29-workplace-hazardous-materials-information-system-whmis/";
const AB_PART_4 =
  "https://search-ohs-laws.alberta.ca/legislation/occupational-health-and-safety-code/part-4-chemical-hazards-biological-hazards-and-harmful-substances/";

const on = (ref: string): Citation => ({ ref: `OHSA (Ont.) ${ref}`, url: ON_OHSA });
const reg860 = (ref: string): Citation => ({ ref: `O. Reg. 860 ${ref}`, url: ON_REG_860 });
const bc = (ref: string): Citation => ({ ref: `BC OHS Reg. ${ref}`, url: BC_PART_5 });
const qc = (ref: string): Citation => ({ ref: `CQLR c S-2.1, r 8.1, ${ref}`, url: QC_R_8_1 });
const lsst = (ref: string): Citation => ({ ref: `CQLR c S-2.1, ${ref}`, url: QC_LSST });
const rsst = (ref: string): Citation => ({ ref: `CQLR c S-2.1, r 13, ${ref}`, url: QC_RSST });
const ab = (ref: string): Citation => ({ ref: `Alberta OHS Code ${ref}`, url: AB_PART_29 });
const ab4 = (ref: string): Citation => ({ ref: `Alberta OHS Code ${ref}`, url: AB_PART_4 });

/** The training rule of each province, shown with employee trainings. */
export const WHMIS_TRAINING_SOURCE: Record<WhmisProvince, { cite: string; url: string }> = {
  ON: { cite: "WHMIS · OHSA s. 42(1) · O. Reg. 860, s. 7(1)", url: ON_REG_860 },
  BC: { cite: "WHMIS · OHS Regulation, s. 5.6, 5.7", url: BC_PART_5 },
  QC: { cite: "SIMDUT · RLRQ c S-2.1, r 8.1, art. 30–32", url: QC_R_8_1 },
  AB: { cite: "WHMIS · Alberta OHS Code, s. 397", url: AB_PART_29 },
  ...MORE_TRAINING_SOURCE,
};

export const WHMIS_SOURCES: Record<WhmisProvince, { label: string; url: string }[]> = {
  ON: [
    { label: "Occupational Health and Safety Act, R.S.O. 1990, c. O.1", url: ON_OHSA },
    { label: "R.R.O. 1990, Reg. 860 (WHMIS)", url: ON_REG_860 },
  ],
  BC: [{ label: "Occupational Health and Safety Regulation, Part 5", url: BC_PART_5 }],
  QC: [
    { label: "Act respecting occupational health and safety, CQLR c S-2.1", url: QC_LSST },
    { label: "Regulation respecting hazardous products information, CQLR c S-2.1, r 8.1", url: QC_R_8_1 },
    { label: "Regulation respecting occupational health and safety, CQLR c S-2.1, r 13", url: QC_RSST },
  ],
  AB: [
    { label: "Occupational Health and Safety Code, Alta Reg 191/2021, Part 29 (WHMIS)", url: AB_PART_29 },
    { label: "Occupational Health and Safety Code, Part 4, s. 24 (emergency washing)", url: AB_PART_4 },
  ],
  ...MORE_SOURCES,
};

const ONTARIO: Rule[] = [
  {
    id: "full_sds_each_product",
    version: 1,
    kind: "auto",
    area: "sds",
    title: "A supplier SDS for each hazardous product received",
    requirement:
      "The employer obtains the supplier safety data sheet for every hazardous product received for use, storage or handling at the workplace.",
    citations: [on("s. 37(1)"), reg860("s. 17(1)")],
  },
  {
    id: "ordered_chemicals_have_sds",
    version: 1,
    kind: "auto",
    area: "sds",
    title: "An SDS on file for every hazardous product you buy",
    requirement:
      "Each hazardous product received from a supplier needs its supplier SDS. HazLedger compares your imported supply orders with your SDS library.",
    citations: [reg860("s. 17(1)")],
  },
  {
    id: "sds_reviewed",
    version: 1,
    kind: "auto",
    area: "sds",
    title: "Every SDS is confirmed and available to workers",
    requirement:
      "Copies of the current SDSs are available to all workers and readily available to those who may be exposed to the product. An SDS still awaiting review is not shown in the team view.",
    citations: [on("s. 38(1)(a)"), on("s. 38(1.1)")],
  },
  {
    id: "team_access",
    version: 1,
    kind: "auto",
    area: "sds",
    title: "Workers reach the SDSs on every shift through the team QR code",
    requirement:
      "SDSs are readily available to the workers who may be exposed. Providing them in electronic format meets this requirement.",
    citations: [on("s. 38(1.1)"), on("s. 38(5)")],
  },
  {
    id: "on_sds_committee",
    version: 1,
    kind: "manual",
    area: "sds",
    title: "SDSs available to the joint committee or health and safety representative",
    requirement:
      "Copies of the SDSs are available to the joint health and safety committee or the health and safety representative, who is consulted on how best to make them available.",
    question:
      "Does your joint committee or health and safety representative have access to the SDSs, and did you consult them on how staff reach them (the team QR code)?",
    fix: "Share the team QR code with your committee or representative and note their input on how SDSs are made available.",
    allowNotApplicable: true,
    citations: [on("s. 38(1)(b)"), on("s. 38(6)")],
  },
  {
    id: "on_updated_sds",
    version: 1,
    kind: "manual",
    area: "sds",
    title: "SDSs updated as soon as practicable after new data",
    requirement:
      "The employer updates a supplier SDS as soon as practicable after significant new data about the product is provided by the supplier or otherwise becomes available.",
    question: "When a supplier sends a new version of an SDS, is it scanned into HazLedger right away to replace the old one?",
    fix: "Scan each revised SDS as it arrives; HazLedger archives the previous version.",
    citations: [reg860("s. 17(2)")],
  },
  {
    id: "on_supplier_labels",
    version: 1,
    kind: "manual",
    area: "labels",
    title: "Supplier labels are present, unaltered and legible",
    requirement:
      "Every container received from a supplier has a supplier label, which is not altered while product remains in it. An illegible or removed label is replaced with a supplier or workplace label.",
    question: "Does every product received from a supplier carry its supplier label, intact and readable?",
    fix: "Replace any illegible or missing label with a workplace label printed from HazLedger.",
    citations: [reg860("s. 8(1)"), reg860("s. 8(2)"), reg860("s. 8(3)")],
  },
  {
    id: "on_workplace_labels",
    version: 1,
    kind: "manual",
    area: "labels",
    title: "Decanted products carry a workplace label",
    requirement:
      "A product transferred from a supplier container into another container has a workplace label, except a portable container under the exclusive control of the worker who filled it and used on that shift, or needed for immediate use.",
    question: "Does every spray bottle, dilution or transfer container carry a workplace label (unless used up by the same worker on the same shift)?",
    fix: "Print workplace labels from the Labels page and apply them.",
    allowNotApplicable: true,
    citations: [reg860("s. 10(1)"), reg860("s. 10(2)")],
  },
  {
    id: "initial_training",
    version: 1,
    kind: "auto",
    area: "training",
    title: "Every exposed worker received WHMIS instruction and training",
    requirement:
      "A worker exposed or likely to be exposed to a hazardous product receives and participates in the prescribed instruction and training.",
    citations: [on("s. 42(1)"), reg860("s. 7(1)")],
  },
  {
    id: "new_hazard_training",
    newProduct: "informed",
    version: 1,
    kind: "auto",
    area: "training",
    title: "Workers are informed of each new product's hazards",
    requirement:
      "The employer informs exposed workers of the hazard information received from the supplier and instructs them on the product's label, SDS and safe procedures.",
    citations: [reg860("s. 6(1)"), reg860("s. 7(1)"), on("s. 42(1)")],
  },
  {
    id: "on_training_content",
    version: 1,
    kind: "manual",
    area: "training",
    title: "Instruction covers every required topic",
    requirement:
      "Workers are instructed on the contents and purpose of labels and SDSs, procedures for safe use, storage, handling and disposal, procedures for fugitive emissions, and emergency procedures.",
    question:
      "Did your training cover: reading labels and SDSs, safe use, storage, handling and disposal, fugitive emissions, and emergency procedures?",
    fix: "Cover the missing topics in your next session and record it on the Training page.",
    citations: [reg860("s. 7(1)"), reg860("s. 7(3)")],
  },
  {
    id: "on_training_review",
    version: 1,
    kind: "manual",
    area: "program",
    title: "Training reviewed at least once a year with the committee or representative",
    requirement:
      "The instruction and training program is developed in consultation with the joint committee or health and safety representative, and reviewed with them at least annually, or more often when circumstances change.",
    question:
      "In the last 12 months, did you review your workers' WHMIS training with your joint committee or health and safety representative (or yourself, if you have neither)?",
    fix: "Hold the annual review, note the date and who took part, then confirm here.",
    citations: [on("s. 42(2)"), on("s. 42(3)")],
  },
];

const BRITISH_COLUMBIA: Rule[] = [
  {
    id: "full_sds_each_product",
    version: 1,
    kind: "auto",
    area: "sds",
    title: "A supplier SDS for each hazardous product acquired",
    requirement: "The employer obtains a supplier SDS for every hazardous product acquired for use at the workplace.",
    citations: [bc("s. 5.14(1)")],
  },
  {
    id: "ordered_chemicals_have_sds",
    version: 1,
    kind: "auto",
    area: "sds",
    title: "An SDS on file for every hazardous product you buy",
    requirement:
      "Each hazardous product acquired needs its supplier SDS. HazLedger compares your imported supply orders with your SDS library.",
    citations: [bc("s. 5.14(1)")],
  },
  {
    id: "sds_three_years",
    version: 1,
    kind: "auto",
    area: "sds",
    title: "No supplier SDS older than 3 years without an update",
    requirement:
      "When a supplier SDS is 3 years old, the employer obtains an up-to-date SDS from the supplier, unless the supplier confirms in writing that it is unchanged or obtaining it is not practicable. In that case the employer adds any significant new data it knows of to the existing SDS.",
    citations: [bc("s. 5.14(2)"), bc("s. 5.14(3)"), bc("s. 5.14(4)")],
  },
  {
    id: "sds_reviewed",
    version: 1,
    kind: "auto",
    area: "sds",
    title: "Every SDS is confirmed and readily available",
    requirement:
      "A copy of the SDS is readily available to workers who may be exposed to the product. An SDS still awaiting review is not shown in the team view.",
    citations: [bc("s. 5.16")],
  },
  {
    id: "team_access",
    version: 1,
    kind: "auto",
    area: "sds",
    title: "Workers reach the SDSs at all times through the team QR code",
    requirement:
      "Readily available means present in an appropriate place as a hard copy or an electronic copy accessible to a worker at all times.",
    citations: [bc("s. 5.1"), bc("s. 5.16")],
  },
  {
    id: "bc_sds_committee",
    version: 1,
    kind: "manual",
    area: "sds",
    title: "SDSs available to the joint committee or worker representative",
    requirement:
      "SDSs are readily available to the joint committee or worker health and safety representative, who is consulted on how they are made accessible.",
    question:
      "Does your joint committee or worker representative have access to the SDSs, and did you consult them on how staff reach them (the team QR code)?",
    fix: "Share the team QR code with your committee or representative and note their input.",
    allowNotApplicable: true,
    citations: [bc("s. 5.16")],
  },
  {
    id: "bc_supplier_labels",
    version: 1,
    kind: "manual",
    area: "labels",
    title: "Supplier labels are present, unaltered and legible",
    requirement:
      "Each container of a hazardous product received has a supplier label, which is not removed or altered while product remains in it. An illegible or missing label is replaced.",
    question: "Does every product received from a supplier carry its supplier label, intact and readable?",
    fix: "Replace any illegible or missing label with a workplace label printed from HazLedger.",
    citations: [bc("s. 5.8")],
  },
  {
    id: "bc_workplace_labels",
    version: 1,
    kind: "manual",
    area: "labels",
    title: "Decanted products carry a workplace label",
    requirement:
      "A container into which a hazardous product is transferred has a workplace label, except a portable container filled directly from a labelled container for one worker's use during the same shift.",
    question: "Does every spray bottle, dilution or transfer container carry a workplace label (unless used by the same worker on the same shift)?",
    fix: "Print workplace labels from the Labels page and apply them.",
    allowNotApplicable: true,
    citations: [bc("s. 5.10")],
  },
  {
    id: "initial_training",
    version: 1,
    kind: "auto",
    area: "training",
    title: "Every worker received WHMIS education and training",
    requirement:
      "Workers receive general WHMIS education and workplace-specific training on the products they work with, including safe work and emergency procedures.",
    citations: [bc("s. 5.6"), bc("s. 5.7")],
  },
  {
    id: "new_hazard_training",
    newProduct: "informed",
    version: 1,
    kind: "auto",
    area: "training",
    title: "Workers are informed of each new product's hazards",
    requirement:
      "The employer conveys the hazard information on the products workers handle and trains them on the related safe work procedures.",
    citations: [bc("s. 5.6"), bc("s. 5.7")],
  },
  {
    id: "bc_training_content",
    version: 1,
    kind: "manual",
    area: "training",
    title: "Training covers every required topic",
    requirement:
      "Training covers the contents of labels and SDSs, procedures for safe use, storage, handling and disposal, and emergency procedures, specific to the workplace.",
    question:
      "Did your training cover: reading labels and SDSs, safe use, storage, handling and disposal of your products, and your emergency procedures?",
    fix: "Cover the missing topics in your next session and record it on the Training page.",
    citations: [bc("s. 5.7")],
  },
  {
    id: "bc_eyewash",
    version: 1,
    kind: "manual",
    area: "emergency",
    appliesTo: "eye_skin",
    title: "Emergency washing facilities within the work area",
    requirement:
      "Appropriate emergency washing facilities are provided within the work area where a worker's eyes or skin may be exposed to harmful or corrosive materials, or to materials which may burn or irritate. The equipment follows the risk: for corrosive products, a tempered, continuous-flow eyewash giving at least 15 minutes of flow, within 5 seconds' walking distance and no more than 6 m away; for irritants, a tempered, continuous-flow eyewash or, for mild irritants, an effective means to flush the eyes. The water is potable, or an isotonic saline solution in a portable unit.",
    question:
      "For each of these products, is the eyewash the risk calls for installed within the work area, with potable water or saline?",
    fix: "Assess each product's risk (Table 5-2), install the eyewash Table 5-3 requires within the work area, then confirm here.",
    citations: [bc("s. 5.85"), bc("s. 5.86"), bc("Tables 5-2, 5-3")],
  },
  {
    id: "bc_program_review",
    version: 1,
    kind: "manual",
    area: "program",
    title: "WHMIS program reviewed at least once a year",
    requirement:
      "The WHMIS program, including worker education and training, is reviewed at least annually, or more often when work conditions or hazard information change.",
    question: "In the last 12 months, did you review your WHMIS program and training?",
    fix: "Hold the annual review, note the date and who took part, then confirm here.",
    citations: [bc("s. 5.5")],
  },
];

const QUEBEC: Rule[] = [
  {
    id: "full_sds_each_product",
    version: 1,
    kind: "auto",
    area: "sds",
    title: "An SDS for each hazardous product in the workplace",
    requirement:
      "The employer keeps a safety data sheet for each hazardous product present in the workplace, for as long as the product is there.",
    citations: [qc("s. 20")],
  },
  {
    id: "ordered_chemicals_have_sds",
    version: 1,
    kind: "auto",
    area: "sds",
    title: "An SDS on file for every hazardous product you buy",
    requirement:
      "Each hazardous product brought into the workplace needs its SDS. HazLedger compares your imported supply orders with your SDS library.",
    citations: [qc("s. 20")],
  },
  {
    id: "sds_reviewed",
    version: 1,
    kind: "auto",
    area: "sds",
    title: "Every SDS is confirmed and kept where workers know to find it",
    requirement:
      "The SDS is kept at a place known to the workers. An SDS still awaiting review is not shown in the team view.",
    citations: [qc("s. 20")],
  },
  {
    id: "team_access",
    version: 1,
    kind: "auto",
    area: "sds",
    title: "Workers reach the SDSs through the team QR code",
    requirement:
      "The SDS may be kept electronically, provided it is easily legible and quickly accessible on paper for any worker who may be exposed.",
    citations: [qc("s. 20")],
  },
  {
    id: "qc_paper_copy",
    version: 1,
    kind: "manual",
    area: "sds",
    title: "A paper copy of any SDS can be printed quickly",
    requirement:
      "An electronic SDS is quickly accessible on paper for any worker who may be exposed to the product.",
    question: "Can any worker get a printed copy of an SDS quickly, from a printer on site or a printed binder?",
    fix: "Keep a printer reachable from the team QR page, or print the SDS binder from the inspection report.",
    citations: [qc("s. 20")],
  },
  {
    id: "qc_updated_sds",
    version: 1,
    kind: "manual",
    area: "sds",
    title: "SDSs updated within 90 days of new data, workers notified",
    requirement:
      "On learning of significant new data, the employer notifies workers in writing as soon as possible and updates the SDS within 90 days.",
    question:
      "When a supplier sends a new version of an SDS, is it scanned into HazLedger within 90 days, and are workers told about the change?",
    fix: "Scan each revised SDS as it arrives and tell your team; HazLedger archives the previous version.",
    citations: [qc("s. 23")],
  },
  {
    id: "qc_labels_intact",
    version: 1,
    kind: "manual",
    area: "labels",
    title: "Labels are intact, legible and replaced without delay",
    requirement:
      "A label is not removed, altered or defaced while the product remains in its original container. A lost, destroyed or illegible label is replaced without delay with one carrying the same information. A label is updated within 180 days of significant new data.",
    question: "Is every label intact and readable, and is any damaged label replaced right away?",
    fix: "Replace any illegible or missing label with a workplace label printed from HazLedger.",
    citations: [qc("s. 9"), qc("s. 10"), qc("s. 11")],
  },
  {
    id: "qc_workplace_labels",
    version: 1,
    kind: "manual",
    area: "labels",
    title: "Decanted products carry a label",
    requirement:
      "A container into which a hazardous product is transferred carries a label of the same kind, except a portable container filled from a labelled container, marked with the product name, and used only by the worker who filled it during that shift.",
    question: "Does every spray bottle, dilution or transfer container carry a label (or, if used up by the same worker on the same shift, the product name)?",
    fix: "Print workplace labels from the Labels page and apply them.",
    allowNotApplicable: true,
    citations: [qc("s. 12"), qc("s. 13")],
  },
  {
    id: "qc_french",
    version: 1,
    kind: "manual",
    area: "labels",
    title: "Labels and SDSs in French",
    requirement:
      "Labels, signs and safety data sheets of hazardous products are in French. A translation may accompany the French text but never prevails over it.",
    question: "Is every label and SDS in your workplace available in French?",
    fix: "Ask your supplier for the French SDS and label, then scan the French version into HazLedger.",
    citations: [lsst("s. 62.4"), qc("s. 8"), qc("s. 18")],
  },
  {
    id: "initial_training",
    version: 1,
    kind: "auto",
    area: "training",
    title: "Every worker trained under the training and information program",
    requirement:
      "Each new worker, and each worker assigned to a new task involving a hazardous product, is trained under the employer's training and information program.",
    citations: [qc("s. 32"), lsst("s. 62.5")],
  },
  {
    id: "new_hazard_training",
    newProduct: "training_required",
    version: 1,
    kind: "auto",
    area: "training",
    title: "Training before any new hazardous product is used",
    requirement:
      "Workers are trained before using a new hazardous product, and again after a label or SDS changes because of significant new data.",
    citations: [qc("s. 32"), qc("s. 31")],
  },
  {
    id: "qc_training_content",
    version: 1,
    kind: "manual",
    area: "training",
    title: "Training covers every required topic",
    requirement:
      "The program covers the meaning of labels and SDSs, the hazards of each product, safe use, handling, storage and disposal, fugitive emissions where relevant, emergency procedures, and where the SDSs are, how to reach them and how to print them.",
    question:
      "Did your training cover: labels and SDSs, the hazards of each product, safe use and disposal, emergency procedures, and how to reach and print the SDSs?",
    fix: "Cover the missing topics in your next session and record it on the Training page.",
    citations: [qc("s. 30")],
  },
  {
    id: "qc_eyewash",
    version: 1,
    kind: "manual",
    area: "emergency",
    appliesTo: "qc_severe",
    title: "Eyewash or emergency shower within immediate reach",
    requirement:
      "An eyewash or emergency shower is provided where a corrosive or other dangerous material may rapidly cause serious or irreversible damage to the skin or eyes, or a toxic material may be rapidly absorbed through them. It is clearly identified, easy to access, within immediate reach of exposed workers, and supplied with tepid water if installed or modified since August 2, 2002.",
    question:
      "For each of these products, is an eyewash or emergency shower clearly identified, easy to access and within immediate reach of the workers exposed?",
    fix: "Install an eyewash or emergency shower within immediate reach of each workstation where these products are used, identify it clearly, then confirm here.",
    citations: [rsst("s. 75"), rsst("s. 76")],
  },
  {
    id: "qc_rinsing",
    version: 1,
    kind: "manual",
    area: "emergency",
    appliesTo: "qc_irritant",
    title: "Eye and skin rinsing equipment near the workstation",
    requirement:
      "Where products present other eye or skin hazards, equipment for rinsing the eyes or washing the skin, such as an eyewash, a portable shower or a suitable faucet, is provided near the workstation of the workers exposed, according to the nature of the hazard.",
    question: "Is there equipment to rinse the eyes or wash the skin near the workstation where these products are used?",
    fix: "Provide an eyewash or suitable rinsing equipment near the workstation where these products are used, then confirm here.",
    citations: [rsst("s. 75")],
  },
  {
    id: "qc_program_update",
    version: 1,
    kind: "manual",
    area: "program",
    title: "Training and information program updated every year",
    requirement:
      "The training and information program is established by the health and safety committee, or by the employer after consulting the workers where there is no committee. It is updated annually, and as soon as a new hazardous product arrives or work methods, exposure risks or emergency procedures change.",
    question:
      "In the last 12 months, did you update your WHMIS training and information program, with your health and safety committee or after consulting your workers?",
    fix: "Update the program with your committee or after consulting your workers, note the date, then confirm here.",
    citations: [qc("s. 31"), lsst("s. 62.5")],
  },
];


const ALBERTA: Rule[] = [
  {
    id: "full_sds_each_product",
    version: 1,
    kind: "auto",
    area: "sds",
    title: "A supplier SDS for each hazardous product acquired",
    requirement:
      "An employer who acquires a hazardous product for use at a work site obtains the supplier safety data sheet for it. A product may be stored without one for at most 120 days while the employer actively seeks it.",
    citations: [ab("s. 404(1)"), ab("s. 404(2)")],
  },
  {
    id: "ordered_chemicals_have_sds",
    version: 1,
    kind: "auto",
    area: "sds",
    title: "An SDS on file for every hazardous product you buy",
    requirement:
      "Each hazardous product acquired needs its supplier SDS. HazLedger compares your imported supply orders with your SDS library.",
    citations: [ab("s. 404(1)")],
  },
  {
    id: "sds_reviewed",
    version: 1,
    kind: "auto",
    area: "sds",
    title: "Every SDS is confirmed and readily available at the work site",
    requirement:
      "The SDS is readily available at the work site to workers who may be exposed to the product. An SDS still awaiting review is not shown in the team view.",
    citations: [ab("s. 407")],
  },
  {
    id: "team_access",
    version: 1,
    kind: "auto",
    area: "sds",
    title: "Workers reach the SDSs at the work site through the team QR code",
    requirement:
      "SDSs are readily available at the work site to the workers who may be exposed. Make sure every shift has a phone or shared device that opens the team QR page.",
    citations: [ab("s. 407")],
  },
  {
    id: "ab_sds_committee",
    version: 1,
    kind: "manual",
    area: "sds",
    title: "SDSs available to the joint committee or health and safety representative",
    requirement:
      "SDSs are readily available to the joint health and safety committee or the health and safety representative, if there is one.",
    question: "Does your joint committee or health and safety representative have access to the SDSs (the team QR code)?",
    fix: "Share the team QR code with your committee or representative.",
    allowNotApplicable: true,
    citations: [ab("s. 407")],
  },
  {
    id: "ab_current_sds",
    version: 1,
    kind: "manual",
    area: "sds",
    title: "SDSs are the current version and updated within 90 days of new data",
    requirement:
      "The SDS received at purchase is the most current version. When the supplier provides significant new data, the employer updates the SDS as soon as reasonably practicable and within 90 days.",
    question:
      "When a supplier sends a new version of an SDS, is it scanned into HazLedger within 90 days to replace the old one?",
    fix: "Scan each revised SDS as it arrives; HazLedger archives the previous version.",
    citations: [ab("s. 406(1)"), ab("s. 406(2)")],
  },
  {
    id: "ab_supplier_labels",
    version: 1,
    kind: "manual",
    area: "labels",
    title: "Every container has a supplier or work site label, intact and legible",
    requirement:
      "Each hazardous product or its container has a supplier label or a work site label. A supplier label is not removed or altered while product remains in the container, and an illegible, removed or detached label is replaced immediately.",
    question: "Does every hazardous product carry a supplier or work site label, intact and readable?",
    fix: "Replace any illegible or missing label with a work site label printed from HazLedger.",
    citations: [ab("s. 398(1)"), ab("s. 398(2)"), ab("s. 398(4)")],
  },
  {
    id: "ab_workplace_labels",
    version: 1,
    kind: "manual",
    area: "labels",
    title: "Decanted products carry a work site label",
    requirement:
      "A container into which a hazardous product is decanted has a work site label, except a portable container filled directly from a labelled container when all of the product is needed for immediate use, stays under the control of and is used only by the worker who filled it, is used only during that shift, and its contents are clearly identified.",
    question:
      "Does every spray bottle, dilution or transfer container carry a work site label (unless it is used up by the same worker on the same shift, with its contents clearly identified)?",
    fix: "Print work site labels from the Labels page and apply them.",
    allowNotApplicable: true,
    citations: [ab("s. 400(1)"), ab("s. 400(2)")],
  },
  {
    id: "ab_hazardous_waste",
    version: 1,
    kind: "manual",
    area: "labels",
    title: "Hazardous waste identified and workers instructed",
    requirement:
      "Hazardous waste generated at the work site (for example spent fixer, used disinfectant or expired product) is stored and handled safely, with an appropriate means of identification and instruction of workers on its safe handling.",
    question: "Is your hazardous waste clearly identified, and do workers know how to handle it safely?",
    fix: "Label each waste container and add waste handling to your next training session.",
    allowNotApplicable: true,
    citations: [ab("s. 396")],
  },
  {
    id: "initial_training",
    version: 1,
    kind: "auto",
    area: "training",
    title: "Every worker who works with or near a hazardous product is trained",
    requirement:
      "The employer ensures that every worker who works with or near a hazardous product is trained in labels, SDSs, and the procedures for the products at the work site.",
    citations: [ab("s. 397(1)")],
  },
  {
    id: "new_hazard_training",
    newProduct: "training_required",
    version: 1,
    kind: "auto",
    area: "training",
    title: "Training on the procedures for each new hazardous product",
    requirement:
      "Training covers the procedures for safely storing, using and handling each hazardous product the worker works with or near, so a new product calls for training on it.",
    citations: [ab("s. 397(1)(c)")],
  },
  {
    id: "ab_training_content",
    version: 1,
    kind: "manual",
    area: "training",
    title: "Training covers every required topic",
    requirement:
      "Training covers the content, purpose and significance of supplier and work site labels and of SDSs, the procedures for safely storing, using and handling the products, the procedures for fugitive emissions, and the procedures in case of an emergency.",
    question:
      "Did your training cover: reading labels and SDSs, safe storage, use and handling of your products, leaks and spills (fugitive emissions), and emergency procedures?",
    fix: "Cover the missing topics in your next session and record it on the Training page.",
    citations: [ab("s. 397(1)")],
  },
  {
    id: "ab_procedures_consulted",
    version: 1,
    kind: "manual",
    area: "program",
    title: "Procedures developed with the committee or representative",
    requirement:
      "The employer develops and implements the storage, use, handling, fugitive emission and emergency procedures in consultation with the joint health and safety committee or health and safety representative, if there is one.",
    question:
      "Were your WHMIS procedures (storage, use, spills, emergencies) developed with your joint committee or health and safety representative?",
    fix: "Review your procedures with your committee or representative, note the date, then confirm here.",
    allowNotApplicable: true,
    citations: [ab("s. 397(2)")],
  },
  {
    id: "ab_eyewash",
    version: 1,
    kind: "manual",
    area: "emergency",
    appliesTo: "eye_skin",
    title: "Immediate access to emergency washing equipment",
    requirement:
      "Where chemicals harmful to the eyes or skin are used, workers have immediate access at the work site to emergency baths, showers, eye wash equipment or other equipment appropriate for the potential level of exposure.",
    question:
      "For each of these products, do workers have immediate access to an eyewash or other washing equipment suited to the exposure?",
    fix: "Install eyewash or washing equipment suited to the products within immediate reach, then confirm here.",
    citations: [ab4("s. 24")],
  },
];

export const WHMIS_RULES: Record<WhmisProvince, readonly Rule[]> = {
  ON: ONTARIO,
  BC: BRITISH_COLUMBIA,
  QC: QUEBEC,
  AB: ALBERTA,
  ...MORE_RULES,
};

/** Notes shown with the Canadian check, not scored. */
export const WHMIS_NOTES: Record<WhmisProvince, { text: string; citation: Citation }> = {
  ON: {
    text: "Ontario sets no fixed age for an SDS: the employer updates it as soon as practicable after significant new data.",
    citation: reg860("s. 17(2)"),
  },
  BC: {
    text: "British Columbia requires an up-to-date SDS once a supplier SDS is 3 years old, unless the supplier confirms in writing that it is unchanged.",
    citation: bc("s. 5.14(2)"),
  },
  QC: {
    text: "Québec sets no fixed age for an SDS: the employer updates it within 90 days of significant new data.",
    citation: qc("s. 23"),
  },
  AB: {
    text: "Alberta sets no fixed age for an SDS: it must be the current version when purchased, and is updated within 90 days of significant new data.",
    citation: ab("s. 406"),
  },  ...(Object.fromEntries(Object.entries(MORE_NOTES).map(([p, n]) => [p, { text: n.en, citation: n.citation }])) as Record<
    keyof typeof MORE_NOTES,
    { text: string; citation: Citation }
  >),
};
