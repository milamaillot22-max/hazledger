/**
 * HazCom training status, 29 CFR 1910.1200(h)(1): employees are trained on the
 * hazardous chemicals in their work area at initial assignment, and whenever
 * a new chemical hazard is introduced.
 *
 * Pure functions (no I/O) so the rules are unit-tested in tests/training.test.ts.
 */

export const TRAINING_TOPICS = {
  initial: "Initial HazCom training",
  new_hazard: "New chemical hazard",
  refresher: "Refresher",
} as const;
export type TrainingTopic = keyof typeof TRAINING_TOPICS;

/** The same topics under WHMIS (Canadian clinics). */
export const WHMIS_TRAINING_TOPICS: Record<TrainingTopic, string> = {
  initial: "Initial WHMIS training",
  new_hazard: "New hazardous product",
  refresher: "Refresher",
};

export function trainingTopics(country: string): Record<TrainingTopic, string> {
  return country === "CA" ? WHMIS_TRAINING_TOPICS : TRAINING_TOPICS;
}

export type TrainingStatus =
  | { kind: "needs_initial" }
  | { kind: "new_products"; count: number }
  | { kind: "up_to_date" }
  | { kind: "former" };

export type StaffInput = { id: string; left_on: string | null };
export type TrainingInput = { staff_member_id: string; topic: string; trained_on: string };

/** Latest training date per person (ISO yyyy-mm-dd), any topic. */
export function lastTrainingByStaff(records: TrainingInput[]) {
  const last = new Map<string, TrainingInput>();
  for (const r of records) {
    const prev = last.get(r.staff_member_id);
    if (!prev || r.trained_on > prev.trained_on) last.set(r.staff_member_id, r);
  }
  return last;
}

/**
 * @param productsAddedOn dates (yyyy-mm-dd) on which SDSs were confirmed into
 *   the library. A product confirmed after someone's last training may bring
 *   a hazard they have not been trained on: we flag it for the manager to
 *   judge, since only a new *hazard* (not every new product) requires training.
 */
export function trainingStatus(
  staff: StaffInput,
  records: TrainingInput[],
  productsAddedOn: string[],
  today: string,
): TrainingStatus {
  if (staff.left_on && staff.left_on <= today) return { kind: "former" };
  const own = records.filter((r) => r.staff_member_id === staff.id);
  if (!own.some((r) => r.topic === "initial")) return { kind: "needs_initial" };
  const last = own.reduce((a, b) => (b.trained_on > a ? b.trained_on : a), "");
  const count = productsAddedOn.filter((d) => d > last).length;
  return count > 0 ? { kind: "new_products", count } : { kind: "up_to_date" };
}

export function summarizeTraining(
  staff: StaffInput[],
  records: TrainingInput[],
  productsAddedOn: string[],
  today: string,
) {
  const statuses = new Map(staff.map((s) => [s.id, trainingStatus(s, records, productsAddedOn, today)]));
  const active = staff.filter((s) => statuses.get(s.id)?.kind !== "former");
  const count = (k: TrainingStatus["kind"]) => active.filter((s) => statuses.get(s.id)?.kind === k).length;
  return {
    statuses,
    totals: {
      active: active.length,
      upToDate: count("up_to_date"),
      needsInitial: count("needs_initial"),
      newProducts: count("new_products"),
    },
  };
}
