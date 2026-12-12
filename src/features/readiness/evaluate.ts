/**
 * Inspection readiness: applies RULES to the clinic's own records and the
 * manager's answers. Pure (no I/O) so every rule is unit-tested.
 */

import type { OrdersSummary } from "../orders/match.ts";
import { summarizeTraining, type StaffInput, type TrainingInput } from "../training/status.ts";
import { DETAILS, type DetailLanguage } from "./details.ts";
import { triggers } from "./hazards.ts";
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
  /** When the SDS was confirmed into the library. */
  reviewed_at?: string | null;
  /** GHS pictogram codes read from the SDS (GHS01–GHS09). */
  pictograms?: string[] | null;
  /** Hazard statements read from the SDS: [{ code, text }]. */
  hazard_statements?: unknown;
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
  /** Language of the result sentences (French for Canadian clinics that chose it). */
  language?: DetailLanguage;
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
  const T = DETAILS[input.language ?? "en"];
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
          return { status: "action", detail: T.emptyList };
        if (unnamed.length > 0)
          return { status: "action", detail: T.unnamed(unnamed.length) };
        return { status: "met", detail: T.listed(confirmed.length) };

      case "full_sds_each_product":
        if (library.length === 0) return { status: "action", detail: T.noSds };
        if (labelsOnly.length > 0)
          return { status: "action", detail: T.labelsOnly(labelsOnly.length) };
        return { status: "met", detail: T.fullSds(library.length) };

      case "ordered_chemicals_have_sds": {
        const o = input.orders;
        if (!o || o.total === 0)
          return { status: "not_applicable", detail: T.noOrders };
        const parts: string[] = [];
        if (o.toReview > 0) parts.push(T.ordersToSort(o.toReview));
        if (o.sdsMissing.length > 0) {
          parts.push(T.ordersMissing(o.sdsMissing.slice(0, 5), Math.max(0, o.sdsMissing.length - 5)));
        }
        if (o.sdsInReview > 0) parts.push(T.ordersInReview(o.sdsInReview));
        if (parts.length > 0) return { status: "action", detail: parts.join(" ") };
        return { status: "met", detail: T.ordersOk(o.total) };
      }

      case "sds_reviewed":
        if (library.length === 0) return { status: "action", detail: T.noSds };
        if (awaiting.length > 0)
          return { status: "action", detail: T.awaiting(awaiting.length) };
        return { status: "met", detail: T.allConfirmed(confirmed.length) };

      case "team_access":
        if (!input.teamAccess.enabled)
          return { status: "action", detail: T.qrOff };
        if (!input.teamAccess.posterPrintedAt)
          return { status: "action", detail: T.qrPoster };
        return { status: "met", detail: T.qrOk(usDate(input.teamAccess.posterPrintedAt)) };

      case "initial_training": {
        if (active.length === 0)
          return { status: "action", detail: T.addStaff };
        const missing = names("needs_initial");
        if (missing.length > 0)
          return { status: "action", detail: T.noInitial(missing) };
        return { status: "met", detail: T.allInitial(active.length) };
      }

      case "new_hazard_training": {
        if (active.length === 0)
          return { status: "action", detail: T.addStaffNewHazard };
        const behind = names("new_products");
        if (behind.length === 0)
          return { status: "met", detail: T.allTrainedAfter };
        const latestProduct = input.productsAddedOn.reduce((a, b) => (b > a ? b : a), "");
        const mode = rule.newProduct ?? "no_new_hazard";
        if (mode === "training_required")
          return {
            status: "action",
            detail: T.trainBeforeUse(behind),
          };
        const { valid } = validAnswer(rule, input.answers, today);
        if (valid?.answer === "yes" && valid.answered_at.slice(0, 10) >= latestProduct)
          return {
            status: "met",
            detail:
              mode === "informed"
                ? T.informedConfirmed(usDate(valid.answered_at))
                : T.noNewHazardConfirmed(usDate(valid.answered_at)),
          };
        return {
          status: "action",
          detail:
            mode === "informed"
              ? T.informedAction(behind)
              : T.noNewHazardAction(behind),
          canConfirmNoNewHazard: true,
        };
      }
      case "mn_annual_training": {
        // Minn. R. 5206.0700, subp. 1(G)(4): updates at intervals of not more than one year.
        if (active.length === 0) return { status: "action", detail: T.addStaff };
        const last = new Map<string, string>();
        for (const r of input.records) {
          if ((last.get(r.staff_member_id) ?? "") < r.trained_on) last.set(r.staff_member_id, r.trained_on);
        }
        const yearAgo = addDays(today, -365);
        // People with no training at all are listed by initial_training.
        const due = active.filter((s) => last.has(s.id) && (last.get(s.id) as string) < yearAgo).map((s) => s.full_name);
        if (due.length > 0) return { status: "action", detail: T.annualDue(due) };
        return { status: "met", detail: T.annualOk };
      }
      case "sds_three_years": {
        // 5.14(2): a supplier SDS 3 years from its revision date needs an update.
        const stale = confirmed
          .filter((d) => d.revision_date && daysBetween(d.revision_date, today) >= THREE_YEARS_DAYS)
          .map((d) => ({ name: d.product_name?.trim() || T.unnamedProduct, since: addDays(d.revision_date as string, THREE_YEARS_DAYS) }));
        const undated = confirmed.filter((d) => !d.revision_date).length;
        if (stale.length === 0 && undated === 0)
          return { status: "met", detail: T.allRecent };
        const { valid } = validAnswer(rule, input.answers, today);
        // A confirmation covers the SDSs that had reached 3 years when it was given.
        const uncovered = valid?.answer === "yes" ? stale.filter((s) => s.since > valid.answered_at.slice(0, 10)) : stale;
        if (uncovered.length === 0 && undated === 0)
          return {
            status: "met",
            detail: T.supplierConfirmed(usDate(valid!.answered_at)),
          };
        const parts: string[] = [];
        if (uncovered.length > 0) {
          const shown = uncovered.slice(0, 5).map((s) => s.name);
          parts.push(T.stale(uncovered.length, shown, Math.max(0, uncovered.length - 5), rule.staleConfirm === "unobtainable"));
        }
        if (undated > 0)
          parts.push(T.undated(undated));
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

    if (rule.appliesTo) {
      // Applies only while a confirmed product carries the hazard; a product
      // confirmed after the answer asks the question again.
      const trigger = rule.appliesTo;
      const hits = confirmed.filter((d) => triggers(d, trigger));
      if (hits.length === 0) return { rule, answer: null, status: "not_applicable", detail: T.noTriggerProduct[trigger] };
      const names = hits.map((d) => d.product_name?.trim() || T.unnamedProduct);
      const products = T.triggerProducts(names.slice(0, 5), Math.max(0, names.length - 5));
      const answeredOn = valid?.answered_at.slice(0, 10) ?? "";
      const newer = hits.filter((d) => (d.reviewed_at ?? "").slice(0, 10) > answeredOn);
      if (valid && newer.length > 0) {
        const added = newer.map((d) => d.product_name?.trim() || T.unnamedProduct);
        return { rule, answer: null, status: "unanswered", detail: T.triggerAdded(added.slice(0, 5), Math.max(0, added.length - 5)) };
      }
      if (valid?.answer === "yes") return { rule, answer: valid, status: "met", detail: `${T.confirmedOn(usDate(valid.answered_at))} ${products}` };
      if (valid?.answer === "no") return { rule, answer: valid, status: "action", detail: `${rule.fix} ${products}` };
      return { rule, answer: null, status: "unanswered", detail: `${products} ${expired ? T.expired(usDate(expired.answered_at)) : T.unanswered}` };
    }

    if (valid?.answer === "yes") return { rule, answer: valid, status: "met", detail: T.confirmedOn(usDate(valid.answered_at)) };
    if (valid?.answer === "na") return { rule, answer: valid, status: "not_applicable", detail: T.naOn(usDate(valid.answered_at)) };
    if (valid?.answer === "no") return { rule, answer: valid, status: "action", detail: rule.fix };
    return {
      rule,
      answer: null,
      status: "unanswered",
      detail: expired
        ? T.expired(usDate(expired.answered_at))
        : T.unanswered,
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
