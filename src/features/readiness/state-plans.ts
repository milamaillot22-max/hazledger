/**
 * OSHA-approved State Plans and the state rules that add to federal HazCom
 * for a private practice. Pure data, unit-tested in tests/state-plans.test.ts.
 *
 * Checked on STATE_PLANS_REVIEWED_ON against:
 * - osha.gov/stateplans: the 22 plans covering private-sector employers. In
 *   the 7 plans that cover state and local government workers only (CT, IL,
 *   ME, MA, NJ, NY, VI), federal OSHA inspects private practices.
 * - California: Title 8, CCR, section 5194 (Hazard Communication), the rule
 *   Cal/OSHA cites instead of 29 CFR 1910.1200.
 * - Minnesota: Minn. R. 5206.0700 (Employee Right-to-Know training).
 */

import type { Citation, Rule } from "./rules.ts";

export const STATE_PLANS_REVIEWED_ON = "2026-12-10";

export type StatePlan = {
  /** The agency that inspects private practices in the state. */
  agency: string;
  /** The plan's page on osha.gov. */
  url: string;
  /** The state's own hazard communication rule, when inspectors cite it instead of 1910.1200. */
  hazcomRule?: Citation;
};

const plan = (code: string, agency: string, hazcomRule?: Citation): StatePlan => ({
  agency,
  url: `https://www.osha.gov/stateplans/${code.toLowerCase()}`,
  ...(hazcomRule ? { hazcomRule } : {}),
});

const CA_5194_URL = "https://www.dir.ca.gov/title8/5194.html";
const MN_5206_0700_URL = "https://www.revisor.mn.gov/rules/5206.0700/";

/** State Plans covering private-sector employers, by state code (osha.gov/stateplans). */
export const STATE_PLANS: Record<string, StatePlan> = {
  AK: plan("AK", "Alaska Occupational Safety and Health (AKOSH)"),
  AZ: plan("AZ", "Arizona Division of Occupational Safety and Health (ADOSH)"),
  CA: plan("CA", "Cal/OSHA", { ref: "Cal. Code Regs., tit. 8, § 5194", url: CA_5194_URL }),
  HI: plan("HI", "Hawaii Occupational Safety and Health (HIOSH)"),
  IN: plan("IN", "Indiana Occupational Safety and Health Administration (IOSHA)"),
  IA: plan("IA", "Iowa Occupational Safety and Health (Iowa OSHA)"),
  KY: plan("KY", "Kentucky Occupational Safety and Health Program"),
  MD: plan("MD", "Maryland Occupational Safety and Health (MOSH)"),
  MI: plan("MI", "Michigan Occupational Safety and Health Administration (MIOSHA)"),
  MN: plan("MN", "Minnesota Occupational Safety and Health (MNOSHA)"),
  NV: plan("NV", "Nevada Occupational Safety and Health Administration (Nevada OSHA)"),
  NM: plan("NM", "New Mexico Occupational Health and Safety Bureau"),
  NC: plan("NC", "North Carolina Department of Labor, Occupational Safety and Health Division"),
  OR: plan("OR", "Oregon Occupational Safety and Health (Oregon OSHA)"),
  PR: plan("PR", "Puerto Rico Occupational Safety and Health Administration (PR OSHA)"),
  SC: plan("SC", "South Carolina Occupational Safety and Health (SC OSHA)"),
  TN: plan("TN", "Tennessee Occupational Safety and Health Administration (TOSHA)"),
  UT: plan("UT", "Utah Occupational Safety and Health (UOSH)"),
  VT: plan("VT", "Vermont Occupational Safety and Health Administration (VOSHA)"),
  VA: plan("VA", "Virginia Occupational Safety and Health (VOSH)"),
  WA: plan("WA", "Washington Division of Occupational Safety and Health (DOSH)"),
  WY: plan("WY", "Wyoming Occupational Safety and Health (Wyoming OSHA)"),
};

/** Rules a state adds to the federal set, checked the same way (same ids across years, prefixed by state). */
export const STATE_RULES: Record<string, readonly Rule[]> = {
  CA: [
    {
      id: "ca_missing_sds_inquiry",
      version: 1,
      kind: "manual",
      area: "sds",
      allowNotApplicable: true,
      title: "A written request for every missing or incomplete SDS",
      requirement:
        "When the manufacturer or importer has not provided an SDS, or an item of it, the employer makes a written inquiry within 7 working days of noting it, asking for the complete SDS, and sends the Director a copy of the inquiry if no response is received within 25 working days.",
      question:
        "For each SDS a manufacturer did not send, or sent incomplete, did you request it in writing within 7 working days, and send Cal/OSHA a copy of the request if no answer came within 25 working days?",
      fix: "Send the manufacturer a written request for the complete SDS today, keep a copy, and forward it to Cal/OSHA if no answer comes within 25 working days.",
      citations: [{ ref: "Cal. Code Regs., tit. 8, § 5194(g)(12)", url: CA_5194_URL }],
    },
    {
      id: "ca_revised_sds_30_days",
      version: 1,
      kind: "manual",
      area: "training",
      title: "Revised SDS information shared with staff within 30 days",
      requirement:
        "Whenever the employer receives a new or revised SDS showing significantly increased risks, or measures necessary to protect employee health, compared with the previous SDS, the information is provided to employees within 30 days of receipt.",
      question:
        "When a revised SDS shows a greater risk or a new protective measure, do you inform the employees concerned within 30 days of receiving it?",
      fix: "Share the revised SDS with the employees concerned, record it as a new-hazard training, and do so within 30 days for each future revision.",
      citations: [{ ref: "Cal. Code Regs., tit. 8, § 5194(h)(3)", url: CA_5194_URL }],
    },
  ],
  MN: [
    {
      id: "mn_annual_training",
      version: 1,
      kind: "auto",
      area: "training",
      title: "Training repeated at least once a year",
      requirement:
        "Under Minnesota's Employee Right-to-Know standard, training is given before initial assignment and training updates are repeated at intervals of not more than one year.",
      citations: [{ ref: "Minn. R. 5206.0700, subp. 1(G)", url: MN_5206_0700_URL }],
    },
  ],
};

/** The State Plan that inspects private practices in this state, if any. */
export function statePlanOf(state: string): StatePlan | null {
  return STATE_PLANS[state] ?? null;
}
