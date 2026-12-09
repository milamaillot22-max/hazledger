/**
 * Inspection readiness: applies RULES to the clinic's own records and the
 * manager's answers. Pure (no I/O) so every rule is unit-tested.
 */

import type { OrdersSummary } from "../orders/match.ts";
import { summarizeTraining, type StaffInput, type TrainingInput } from "../training/status.ts";
import { ANSWER_VALID_DAYS, RULES, type Rule } from "./rules.ts";

const THREE_YEARS_DAYS = 3 * 365;

export type Answer = "yes" | "no" | "na";

export type AnswerRow = {
  rule_id: string;
  answer: Answer;
  rule_version: number;
  answered_at: string; // ISO timestamp
};

export type ReadinessDoc = {
  status: string;
  document_type: string | null;
  product_name: string | null;
  revision_date: string | null;
  archived_at: string | null;
};

export type ReadinessInput = {
  docs: ReadinessDoc[];
  teamAccess: { enabled: boolean; posterPrintedAt: string | null };
  staff: (StaffInput & { full_name: string })[];
  records: TrainingInput[];
  /** Dates (YYYY-MM-DD) SDSs were confirmed into the library. */
  productsAddedOn: string[];
  answers: AnswerRow[];
  /** Imported supply orders compared with the library (absent = none imported). */
  orders?: OrdersSummary;
  /** YYYY-MM-DD */
  today: string;
  /** Rule set for the clinic's jurisdiction (default: OSHA HazCom). */
  rules?: readonly Rule[];
  /** Date that rule set was last checked against the law. */
  reviewedOn?: string;
  /** How dates read in details: MM/DD/YYYY (US) or YYYY-MM-DD (Canada). */
  dateStyle?: "us" | "iso";
};

/**
 * met: requirement satisfied · action: something to do · unanswered: the
 * manager has not confirmed it (or the answer expired) · not_applicable.
 */
export type CheckStatus = "met" | "action" | "unanswered" | "not_applicable";

export type CheckResult = {
  rule: Rule;
  status: CheckStatus;
  /** The fact behind the status, stated plainly. */
  detail: string;
  /** Current valid answer, for manual rules and confirmations. */
  answer: AnswerRow | null;
  /** new_hazard_training only: the manager may confirm no new hazard was introduced. */
  canConfirmNoNewHazard?: boolean;
  /** sds_three_years only: the manager may confirm the supplier's written confirmation is on file. */
  canConfirmSupplierUnchanged?: boolean;
};

export type Readiness = {
  checks: CheckResult[];
  score: { met: number; applicable: number; percent: number };
  info: { olderThan5Years: number; archived: number };
};

const DAY_MS = 86_400_000;
const STALE_YEARS = 5;

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function formatUsDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${m}/${d}/${y}`;
}

function addDays(iso: string, days: number) {
  return new Date(Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

function daysBetween(fromIso: string, toIso: string) {
  return Math.floor((Date.parse(`${toIso.slice(0, 10)}T00:00:00Z`) - Date.parse(`${fromIso.slice(0, 10)}T00:00:00Z`)) / DAY_MS);
}

/** The answer still counts: same rule version and given within the last year. */
export function validAnswer(rule: Rule, answers: AnswerRow[], today: string): { valid: AnswerRow | null; expired: AnswerRow | null } {
  const a = answers.find((x) => x.rule_id === rule.id) ?? null;
  if (!a) return { valid: null, expired: null };
  if (a.rule_version !== rule.version) return { valid: null, expired: a };
  if (daysBetween(a.answered_at, today) > ANSWER_VALID_DAYS) return { valid: null, expired: a };
  if (a.answer === "na" && !(rule.kind === "manual" && rule.allowNotApplicable)) return { valid: null, expired: null };
  return { valid: a, expired: null };
}

export function evaluateReadiness(input: ReadinessInput): Readiness {
  const { today } = input;
  const usDate = (iso: string) => (input.dateStyle === "iso" ? iso.slice(0, 10) : formatUsDate(iso));
  const library = input.docs.filter((d) => d.archived_at === null && (d.status === "current" || d.status === "needs_review"));
  const confirmed = library.filter((d) => d.status === "current");
  const awaiting = library.filter((d) => d.status === "needs_review");
  const labelsOnly = library.filter((d) => d.document_type === "label");
  const unnamed = confirmed.filter((d) => !d.product_name?.trim());

  const training = summarizeTraining(input.staff, input.records, input.productsAddedOn, today);
  const active = input.staff.filter((s) => training.statuses.get(s.id)?.kind !== "former");
  const names = (kind: string) =>
    active.filter((s) => training.statuses.get(s.id)?.kind === kind).map((s) => s.full_name);

  const auto = (rule: Rule): Omit<CheckResult, "rule" | "answer"> => {
    switch (rule.id) {
      case "chemical_list":
        if (confirmed.length === 0)
          return { status: "action", detail: "Your chemical list is empty. Scan the SDS of each product you use to build it." };
        if (unnamed.length > 0)
          return { status: "action", detail: `${plural(unnamed.length, "confirmed SDS")} ${unnamed.length === 1 ? "has" : "have"} no product identifier. Open ${unnamed.length === 1 ? "it" : "them"} and add the product name shown on the SDS.` };
        return { status: "met", detail: `${plural(confirmed.length, "product")} listed by the product identifier on ${confirmed.length === 1 ? "its" : "their"} SDS.` };

      case "full_sds_each_product":
        if (library.length === 0) return { status: "action", detail: "No SDS on file yet. Scan the SDS of each product you use." };
        if (labelsOnly.length > 0)
          return { status: "action", detail: `${plural(labelsOnly.length, "product")} ${labelsOnly.length === 1 ? "has" : "have"} only a label on file. Get the full SDS from the supplier or the manufacturer's website and scan it.` };
        return { status: "met", detail: `A full SDS is on file for all ${plural(library.length, "product")}.` };

      case "ordered_chemicals_have_sds": {
        const o = input.orders;
        if (!o || o.total === 0)
          return { status: "not_applicable", detail: "No supply order imported yet. Import your orders to check every purchase against your SDS library." };
        const parts: string[] = [];
        if (o.toReview > 0) parts.push(`${plural(o.toReview, "product")} from your orders to sort: chemical or not.`);
        if (o.sdsMissing.length > 0) {
          const shown = o.sdsMissing.slice(0, 5).join(", ");
          const more = o.sdsMissing.length > 5 ? ` and ${o.sdsMissing.length - 5} more` : "";
          parts.push(`No SDS on file yet for ${shown}${more}.`);
        }
        if (o.sdsInReview > 0) parts.push(`${plural(o.sdsInReview, "ordered product")} ${o.sdsInReview === 1 ? "has its" : "have their"} SDS awaiting your review.`);
        if (parts.length > 0) return { status: "action", detail: parts.join(" ") };
        return { status: "met", detail: `Every hazardous chemical in your ${plural(o.total, "imported order line")} has a confirmed SDS.` };
      }

      case "sds_reviewed":
        if (library.length === 0) return { status: "action", detail: "No SDS on file yet. Scan the SDS of each product you use." };
        if (awaiting.length > 0)
          return { status: "action", detail: `${plural(awaiting.length, "SDS", "SDSs")} ${awaiting.length === 1 ? "awaits" : "await"} your review. Staff see an SDS in the team view once you confirm it.` };
        return { status: "met", detail: `All ${plural(confirmed.length, "SDS", "SDSs")} confirmed and shown to staff.` };

      case "team_access":
        if (!input.teamAccess.enabled)
          return { status: "action", detail: "Team QR access is turned off. Turn it on so staff can open the SDSs on every shift." };
        if (!input.teamAccess.posterPrintedAt)
          return { status: "action", detail: "Print the team QR poster and post it in each work area where chemicals are used." };
        return { status: "met", detail: `Team QR access is on; poster printed ${usDate(input.teamAccess.posterPrintedAt)}.` };

      case "initial_training": {
        if (active.length === 0)
          return { status: "action", detail: "Add your employees on the Training page and record their initial training." };
        const missing = names("needs_initial");
        if (missing.length > 0)
          return { status: "action", detail: `No initial training on record for ${missing.join(", ")}.` };
        return { status: "met", detail: `All ${plural(active.length, "active employee")} have initial training on record.` };
      }

      case "new_hazard_training": {
        if (active.length === 0)
          return { status: "action", detail: "Add your employees on the Training page to track new-hazard training." };
        const behind = names("new_products");
        if (behind.length === 0)
          return { status: "met", detail: "Every employee was trained after the latest product was added." };
        const latestProduct = input.productsAddedOn.reduce((a, b) => (b > a ? b : a), "");
        const mode = rule.newProduct ?? "no_new_hazard";
        if (mode === "training_required")
          return {
            status: "action",
            detail: `Products were added after the last training of ${behind.join(", ")}. Train them on these products before they use them, then record the session.`,
          };
        const { valid } = validAnswer(rule, input.answers, today);
        if (valid?.answer === "yes" && valid.answered_at.slice(0, 10) >= latestProduct)
          return {
            status: "met",
            detail:
              mode === "informed"
                ? `You confirmed on ${usDate(valid.answered_at)} that your workers were informed of the hazards of the products added since the last training, shown their labels and SDSs, and instructed on any new handling or emergency procedure.`
                : `You confirmed on ${usDate(valid.answered_at)} that the products added since the last training bring no hazard your team was not trained on.`,
          };
        return {
          status: "action",
          detail:
            mode === "informed"
              ? `Products were added after the last training of ${behind.join(", ")}. Record a training, or confirm that your workers were informed of these products' hazards, shown their labels and SDSs, and instructed on any new handling or emergency procedure.`
              : `Products were added after the last training of ${behind.join(", ")}. Record a new-hazard training, or confirm that these products bring no hazard your team was not trained on.`,
          canConfirmNoNewHazard: true,
        };
      }
      case "sds_three_years": {
        // 5.14(2): a supplier SDS 3 years from its revision date needs an update.
        const stale = confirmed
          .filter((d) => d.revision_date && daysBetween(d.revision_date, today) >= THREE_YEARS_DAYS)
          .map((d) => ({ name: d.product_name?.trim() || "Unnamed product", since: addDays(d.revision_date as string, THREE_YEARS_DAYS) }));
        const undated = confirmed.filter((d) => !d.revision_date).length;
        if (stale.length === 0 && undated === 0)
          return { status: "met", detail: `Every confirmed SDS was revised less than 3 years ago.` };
        const { valid } = validAnswer(rule, input.answers, today);
        // A confirmation covers the SDSs that had reached 3 years when it was given.
        const uncovered = valid?.answer === "yes" ? stale.filter((s) => s.since > valid.answered_at.slice(0, 10)) : stale;
        if (uncovered.length === 0 && undated === 0)
          return {
            status: "met",
            detail: `You confirmed on ${usDate(valid!.answered_at)} that the supplier confirmed in writing that the older SDSs are unchanged, or that an update cannot be obtained and any new data was added.`,
          };
        const parts: string[] = [];
        if (uncovered.length > 0) {
          const shown = uncovered.slice(0, 5).map((s) => s.name).join(", ");
          const more = uncovered.length > 5 ? ` and ${uncovered.length - 5} more` : "";
          parts.push(`${plural(uncovered.length, "SDS", "SDSs")} 3 years old or more: ${shown}${more}. Ask the supplier for the current version and scan it, or keep the supplier's written confirmation that it is unchanged.`);
        }
        if (undated > 0)
          parts.push(`${plural(undated, "confirmed SDS", "confirmed SDSs")} ${undated === 1 ? "has" : "have"} no revision date. Open ${undated === 1 ? "it" : "them"} and add the date shown on the SDS.`);
        return { status: "action", detail: parts.join(" "), canConfirmSupplierUnchanged: uncovered.length > 0 && undated === 0 };
      }
      default:
        return { status: "action", detail: "" };
    }
  };

  const rules = input.rules ?? RULES;
  const checks: CheckResult[] = rules.map((rule: Rule) => {
    const { valid, expired } = validAnswer(rule, input.answers, today);
    if (rule.kind === "auto") return { rule, answer: valid, ...auto(rule) };

    if (valid?.answer === "yes") return { rule, answer: valid, status: "met", detail: `Confirmed on ${usDate(valid.answered_at)}.` };
    if (valid?.answer === "na") return { rule, answer: valid, status: "not_applicable", detail: `Marked not applicable on ${usDate(valid.answered_at)}.` };
    if (valid?.answer === "no") return { rule, answer: valid, status: "action", detail: rule.fix };
    return {
      rule,
      answer: null,
      status: "unanswered",
      detail: expired
        ? `Last confirmed on ${usDate(expired.answered_at)}. Confirm it again: each answer is renewed every year and whenever the requirement changes.`
        : "Answer this question to complete your check.",
    };
  });

  const applicable = checks.filter((c) => c.status !== "not_applicable");
  const met = applicable.filter((c) => c.status === "met").length;

  const olderThan5Years = confirmed.filter(
    (d) => d.revision_date && daysBetween(d.revision_date, today) > STALE_YEARS * 365.25
  ).length;
  const archived = input.docs.filter((d) => d.archived_at !== null).length;

  return {
    checks,
    score: { met, applicable: applicable.length, percent: applicable.length ? Math.floor((met / applicable.length) * 100) : 0 },
    info: { olderThan5Years, archived },
  };
}

/** Order for the to-do list: things to fix first, then questions to answer. */
export function nextActions(r: Readiness) {
  return [...r.checks.filter((c) => c.status === "action"), ...r.checks.filter((c) => c.status === "unanswered")];
}
