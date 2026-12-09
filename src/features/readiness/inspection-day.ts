/**
 * Inspection day: what to show an OSHA compliance officer, and how an
 * inspection runs, each point tied to the paragraph it comes from.
 *
 * Pure data (no I/O), unit-tested in tests/inspection-day.test.ts.
 * Reviewed against osha.gov together with the readiness rules
 * (RULES_REVIEWED_ON in ./rules.ts).
 */

import type { CheckResult } from "./evaluate";
import type { Citation } from "./rules";

const HCS_URL = "https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.1200";
const URL_1903_7 = "https://www.osha.gov/laws-regs/regulations/standardnumber/1903/1903.7";
const URL_1903_8 = "https://www.osha.gov/laws-regs/regulations/standardnumber/1903/1903.8";
const URL_1903_9 = "https://www.osha.gov/laws-regs/regulations/standardnumber/1903/1903.9";

/** Pages of the app a document lives on (resolved to routes by the page). */
export type DocumentPage = "program" | "report" | "teamAccess" | "training" | "labels";

export type InspectionDocument = {
  id: string;
  title: string;
  /** What it shows the inspector, in plain words. */
  shows: string;
  page: DocumentPage;
  action: string;
  /** Readiness rules that must be in order for this document to be ready. */
  ruleIds: string[];
  citations: Citation[];
};

/** The documents an inspector asks for under HazCom, in the order they are usually requested. */
export const INSPECTION_DOCUMENTS: InspectionDocument[] = [
  {
    id: "program",
    title: "Written hazard communication program",
    shows:
      "How your practice handles labels, safety data sheets and training, with your list of hazardous chemicals. It must be made available on request to OSHA.",
    page: "program",
    action: "Open and print the program",
    ruleIds: ["written_program", "hcs_2024_update"],
    citations: [
      { ref: "29 CFR 1910.1200(e)(1)", url: HCS_URL },
      { ref: "29 CFR 1910.1200(e)(4)", url: HCS_URL },
    ],
  },
  {
    id: "sds_index",
    title: "Chemical list and safety data sheets",
    shows:
      "Every product in the practice with its SDS, revision date and CAS numbers. Safety data sheets must be readily available to OSHA on request.",
    page: "report",
    action: "Print the SDS binder",
    ruleIds: ["chemical_list", "full_sds_each_product", "ordered_chemicals_have_sds", "sds_reviewed", "updated_sds_replaced"],
    citations: [
      { ref: "29 CFR 1910.1200(e)(1)(i)", url: HCS_URL },
      { ref: "29 CFR 1910.1200(g)(11)", url: HCS_URL },
    ],
  },
  {
    id: "employee_access",
    title: "Employee access to safety data sheets",
    shows:
      "The QR poster in each work area: any employee opens every SDS on a phone, on every shift, with no login.",
    page: "teamAccess",
    action: "Open Team QR",
    ruleIds: ["team_access", "access_without_barriers"],
    citations: [{ ref: "29 CFR 1910.1200(g)(8)", url: HCS_URL }],
  },
  {
    id: "training",
    title: "Employee training",
    shows:
      "Who was trained, when, and on which products, including training after a new hazard came into a work area.",
    page: "training",
    action: "Open the training log",
    ruleIds: ["initial_training", "new_hazard_training", "training_content"],
    citations: [
      { ref: "29 CFR 1910.1200(h)(1)", url: HCS_URL },
      { ref: "29 CFR 1910.1200(h)(3)", url: HCS_URL },
    ],
  },
  {
    id: "labels",
    title: "Workplace labels",
    shows: "Labels on secondary containers: product identifier and hazard information, printed from each SDS.",
    page: "labels",
    action: "Print labels",
    ruleIds: ["secondary_labels", "original_labels"],
    citations: [{ ref: "29 CFR 1910.1200(f)(6)", url: HCS_URL }],
  },
];

export type InspectionStep = { title: string; body: string; citations: Citation[] };

/** How an OSHA inspection runs, from 29 CFR Part 1903. */
export const INSPECTION_STEPS: InspectionStep[] = [
  {
    title: "Opening conference",
    body:
      "The compliance officer presents credentials, explains the purpose and scope of the inspection, and names the records to review. Good practice: write down the officer's name and the reason given.",
    citations: [{ ref: "29 CFR 1903.7(a)", url: URL_1903_7 }],
  },
  {
    title: "One person walks with the inspector",
    body:
      "A representative of the employer may accompany the compliance officer during the walk-through. Choose that person now: usually the practice manager or the HazCom coordinator named in your written program.",
    citations: [{ ref: "29 CFR 1903.8(a)", url: URL_1903_8 }],
  },
  {
    title: "Documents on request",
    body:
      "Hand over exactly the records requested, from the list on this page. Good practice: keep a copy of each one you give, with the date.",
    citations: [
      { ref: "29 CFR 1903.7(a)", url: URL_1903_7 },
      { ref: "29 CFR 1910.1200(e)(4)", url: HCS_URL },
      { ref: "29 CFR 1910.1200(g)(11)", url: HCS_URL },
    ],
  },
  {
    title: "Walk-through, photos and interviews",
    body:
      "The compliance officer may take photographs and samples related to the inspection and may question employees privately. Good practice: take the same photos yourself, of the same spots.",
    citations: [{ ref: "29 CFR 1903.7(b)", url: URL_1903_7 }],
  },
  {
    title: "Your safety rules apply",
    body:
      "The compliance officer follows your safety rules and wears the protective equipment your practice requires, and the inspection is conducted so as to avoid unreasonable disruption of your practice.",
    citations: [
      { ref: "29 CFR 1903.7(c)", url: URL_1903_7 },
      { ref: "29 CFR 1903.7(d)", url: URL_1903_7 },
    ],
  },
  {
    title: "Trade secrets",
    body:
      "At the start of the inspection you may identify areas that contain trade secrets; information from them is labeled confidential.",
    citations: [{ ref: "29 CFR 1903.9(c)", url: URL_1903_9 }],
  },
];

/**
 * A document is ready when every rule behind it is in order or not applicable.
 * Returns the checks still open, so the page can link to them.
 */
export function documentStatus(doc: InspectionDocument, checks: CheckResult[]) {
  const open = checks.filter(
    (c) => doc.ruleIds.includes(c.rule.id) && c.status !== "met" && c.status !== "not_applicable"
  );
  return { ready: open.length === 0, open };
}
