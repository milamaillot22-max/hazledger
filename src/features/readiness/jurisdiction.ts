/**
 * Which rule set applies to a clinic: OSHA HazCom in the United States,
 * the province's WHMIS rules in Canada.
 */

import { RULES, RULES_REVIEWED_ON, type Rule } from "./rules.ts";
import { STATE_RULES } from "./state-plans.ts";
import { WHMIS_PROVINCES, WHMIS_REVIEWED_ON, WHMIS_RULES, WHMIS_TRAINING_SOURCE, type WhmisProvince } from "./whmis-rules.ts";

export type Jurisdiction = { kind: "osha"; state: string } | { kind: "whmis"; province: WhmisProvince };

export function jurisdictionOf(country: string, state: string): Jurisdiction {
  if (country === "CA") {
    if ((WHMIS_PROVINCES as readonly string[]).includes(state)) return { kind: "whmis", province: state as WhmisProvince };
    throw new Error(`No WHMIS rule set for province ${state}`);
  }
  return { kind: "osha", state };
}

export function rulesFor(j: Jurisdiction): readonly Rule[] {
  if (j.kind === "whmis") return WHMIS_RULES[j.province];
  const extra = STATE_RULES[j.state];
  return extra ? [...RULES, ...extra] : RULES;
}

export function reviewedOn(j: Jurisdiction) {
  return j.kind === "whmis" ? WHMIS_REVIEWED_ON : RULES_REVIEWED_ON;
}

/** Auto rules the manager may confirm (with a dated "yes") instead of fixing the records. */
export const CONFIRMABLE_AUTO_RULES = new Set(["new_hazard_training", "sds_three_years"]);

/** The training rule a clinic's employee trainings answer to. */
export function trainingSource(j: Jurisdiction): { cite: string; url: string } {
  if (j.kind === "osha") return { cite: "OSHA HazCom · 29 CFR 1910.1200(h)", url: "https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.1200" };
  return WHMIS_TRAINING_SOURCE[j.province];
}
