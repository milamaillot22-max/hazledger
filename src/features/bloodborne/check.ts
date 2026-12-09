/**
 * Bloodborne pathogens check, 29 CFR 1910.1030: what an OSHA inspector
 * verifies in a dental or medical office, applied to the clinic's own records.
 * Every point cites the paragraph it comes from.
 *
 * Pure (no I/O) so each point is unit-tested in tests/bloodborne.test.ts.
 * Reviewed line by line against osha.gov on BBP_REVIEWED_ON (same yearly
 * routine as src/features/readiness/rules.ts).
 */

export const BBP_REVIEWED_ON = "2026-12-09";

const BBP_URL = "https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.1030";
const PART_1904_URL = "https://www.osha.gov/laws-regs/regulations/standardnumber/1904/1904SubpartBAppA";
const VET_LETTER_URL = "https://www.osha.gov/laws-regs/standardinterpretations/2002-10-15";

export type Citation = { ref: string; url: string };
const bbp = (p: string): Citation => ({ ref: `29 CFR 1910.1030${p}`, url: BBP_URL });

/** "within one year": the plan review, the device review and training are at least annual. */
export const ANNUAL_DAYS = 365;

export const HBV_STATUSES = {
  offered: "Offered, waiting for the first dose",
  in_progress: "Series in progress",
  complete: "Series complete",
  declined: "Declined (signed Appendix A statement)",
  previously_vaccinated: "Vaccinated before joining",
  immune: "Immune (antibody test)",
  contraindicated: "Not advised for medical reasons",
} as const;
export type HbvStatus = keyof typeof HBV_STATUSES;

export const TRAINING_KINDS = {
  initial: "Initial (before exposure tasks)",
  annual: "Annual",
  update: "New or changed task",
} as const;
export type BbpTrainingKind = keyof typeof TRAINING_KINDS;

/** The 14 training elements of (g)(2)(vii)(A)-(N), shown when recording a session. */
export const TRAINING_ELEMENTS = [
  "Copy of the standard and an explanation of its contents",
  "Bloodborne diseases: epidemiology and symptoms",
  "How bloodborne pathogens are transmitted",
  "Our exposure control plan and how to get a copy",
  "Recognizing tasks that may involve exposure to blood or OPIM",
  "Engineering controls, work practices and PPE: use and limits",
  "PPE: types, use, location, removal, handling, decontamination, disposal",
  "How PPE is selected",
  "Hepatitis B vaccine: efficacy, safety, how given, benefits, free of charge",
  "Emergencies involving blood or OPIM: what to do and whom to contact",
  "After an exposure incident: what to do, how to report it, medical follow-up",
  "Post-exposure evaluation and follow-up we provide",
  "Signs, labels and color coding (biohazard label, red bags)",
  "Questions and answers with the trainer",
] as const;

export type ExposureJob = { title: string; exposure: "all" | "some"; tasks: string[] };

export type BbpProgram = {
  applies: boolean;
  exposure_jobs: ExposureJob[];
  engineering_controls: string | null;
  work_practices: string | null;
  ppe: string | null;
  housekeeping: string | null;
  hbv_provider: string | null;
  post_exposure_provider: string | null;
  plan_location: string | null;
  reviewed_on: string | null;
};

export type BbpStaff = {
  id: string;
  full_name: string;
  left_on: string | null;
  bbp_exposure: boolean | null;
};

export type BbpInput = {
  practiceType: string;
  program: BbpProgram | null;
  staff: BbpStaff[];
  /** staff_member_id → status */
  hbv: Map<string, HbvStatus>;
  /** staff_member_id → latest BBP training date (YYYY-MM-DD) */
  lastTraining: Map<string, string>;
  /** Latest safer-device review date (YYYY-MM-DD) */
  lastDeviceReview: string | null;
  today: string;
};

export type BbpPointId =
  | "exposure_determination"
  | "controls"
  | "vaccination_followup"
  | "plan_accessible"
  | "plan_reviewed"
  | "safer_devices"
  | "staff_determined"
  | "hbv_offered"
  | "training"
  | "sharps_log";

export type BbpPoint = {
  id: BbpPointId;
  title: string;
  requirement: string;
  citations: Citation[];
  /** info: shown, not scored. */
  status: "met" | "action" | "info";
  detail: string;
};

export type BbpCheck = {
  applies: boolean;
  points: BbpPoint[];
  score: { met: number; applicable: number; percent: number };
};

const DAY_MS = 86_400_000;
const filled = (s: string | null | undefined) => Boolean(s && s.trim().length >= 3);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function usDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${m}/${d}/${y}`;
}

export function daysSince(iso: string, today: string) {
  return Math.floor((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${iso.slice(0, 10)}T00:00:00Z`)) / DAY_MS);
}

export function isVeterinary(practiceType: string) {
  return practiceType === "veterinary";
}

/** Sharps injury log: required for employers who keep OSHA 300 records, (h)(5)(ii). */
export function sharpsLogRequired(practiceType: string, activeStaff: number) {
  // Offices of physicians (6211), dentists (6212) and other health practitioners (6213) are partially
  // exempt from Part 1904 (Subpart B, Appendix A); any employer with 10 or fewer employees is too (1904.1).
  const exemptIndustry = !isVeterinary(practiceType);
  return !exemptIndustry && activeStaff > 10;
}

export function evaluateBbp(input: BbpInput): BbpCheck {
  const { program, today } = input;
  const applies = program ? program.applies : !isVeterinary(input.practiceType);
  const active = input.staff.filter((s) => !s.left_on || s.left_on > today);
  const exposed = active.filter((s) => s.bbp_exposure === true);
  const names = (list: BbpStaff[]) => list.map((s) => s.full_name).join(", ");
  const points: BbpPoint[] = [];

  // Exposure Control Plan ───────────────────────────────────────
  const jobs = (program?.exposure_jobs ?? []).filter((j) => j.title.trim());
  const someWithoutTasks = jobs.filter((j) => j.exposure === "some" && j.tasks.filter((t) => t.trim()).length === 0);
  points.push({
    id: "exposure_determination",
    title: "Exposure determination by job classification",
    requirement:
      "The written Exposure Control Plan lists the job classifications in which all employees have occupational exposure, those in which some do, and for the latter the tasks and procedures that cause exposure. It is made without regard to PPE.",
    citations: [bbp("(c)(1)(i)"), bbp("(c)(1)(ii)(A)"), bbp("(c)(2)(i)")],
    ...(jobs.length === 0
      ? { status: "action" as const, detail: "List the jobs in your practice that involve contact with blood or OPIM." }
      : someWithoutTasks.length > 0
        ? {
            status: "action" as const,
            detail: `List the exposure tasks for: ${someWithoutTasks.map((j) => j.title).join(", ")}.`,
          }
        : { status: "met" as const, detail: `${plural(jobs.length, "job classification")} listed with their exposure.` }),
  });

  const missingControls = (
    [
      ["engineering controls (sharps containers, safer devices)", program?.engineering_controls],
      ["work practices", program?.work_practices],
      ["personal protective equipment", program?.ppe],
      ["housekeeping, regulated waste and laundry", program?.housekeeping],
    ] as const
  ).filter(([, v]) => !filled(v));
  points.push({
    id: "controls",
    title: "Methods of compliance described in the plan",
    requirement:
      "The plan sets out how the practice eliminates or minimizes exposure: engineering and work practice controls, personal protective equipment provided at no cost, housekeeping, regulated waste and laundry.",
    citations: [bbp("(c)(1)(ii)(B)"), bbp("(d)(2)(i)"), bbp("(d)(3)(i)"), bbp("(d)(4)")],
    ...(missingControls.length === 0
      ? { status: "met" as const, detail: "Controls, PPE and housekeeping are described in your plan." }
      : { status: "action" as const, detail: `Describe in your plan: ${missingControls.map(([l]) => l).join("; ")}.` }),
  });

  points.push({
    id: "vaccination_followup",
    title: "Hepatitis B vaccination and post-exposure follow-up arranged",
    requirement:
      "The hepatitis B vaccine is made available to every employee with occupational exposure, and a confidential medical evaluation and follow-up to every employee after an exposure incident, at no cost, by or under a licensed healthcare professional.",
    citations: [bbp("(f)(1)(i)"), bbp("(f)(1)(ii)"), bbp("(f)(3)")],
    ...(filled(program?.hbv_provider) && filled(program?.post_exposure_provider)
      ? { status: "met" as const, detail: "Vaccination and post-exposure providers are named in your plan." }
      : { status: "action" as const, detail: "Name who gives the vaccine and who sees an employee after an exposure incident." }),
  });

  points.push({
    id: "plan_accessible",
    title: "The plan is accessible to employees",
    requirement: "Employees can get a copy of the Exposure Control Plan, as provided in 29 CFR 1910.20(e).",
    citations: [bbp("(c)(1)(iii)")],
    ...(filled(program?.plan_location)
      ? { status: "met" as const, detail: `Kept at: ${program?.plan_location?.trim()}.` }
      : { status: "action" as const, detail: "Say where employees can find the plan, then print it and keep it there." }),
  });

  const reviewAge = program?.reviewed_on ? daysSince(program.reviewed_on, today) : null;
  points.push({
    id: "plan_reviewed",
    title: "The plan was reviewed and updated within the last year",
    requirement:
      "The Exposure Control Plan is reviewed and updated at least annually, and whenever new or modified tasks or procedures, or new or revised positions, affect exposure.",
    citations: [bbp("(c)(1)(iv)")],
    ...(reviewAge !== null && reviewAge <= ANNUAL_DAYS
      ? { status: "met" as const, detail: `Last reviewed ${usDate(program!.reviewed_on!)}.` }
      : {
          status: "action" as const,
          detail: program?.reviewed_on
            ? `Last reviewed ${usDate(program.reviewed_on)}: review it again and record the date.`
            : "Review the completed plan and record the date.",
        }),
  });

  const deviceAge = input.lastDeviceReview ? daysSince(input.lastDeviceReview, today) : null;
  points.push({
    id: "safer_devices",
    title: "Safer medical devices considered this year, with front-line input",
    requirement:
      "Each year the practice documents that it considered and implemented appropriate, commercially available safer medical devices, and asked for the input of non-managerial employees who do patient care and may be injured by sharps.",
    citations: [bbp("(c)(1)(iv)(B)"), bbp("(c)(1)(v)")],
    ...(deviceAge !== null && deviceAge <= ANNUAL_DAYS
      ? { status: "met" as const, detail: `Recorded on ${usDate(input.lastDeviceReview!)}, with employee input.` }
      : {
          status: "action" as const,
          detail: input.lastDeviceReview
            ? `Last recorded ${usDate(input.lastDeviceReview)}: record this year's review.`
            : "Record your safer device review and who among your staff gave input.",
        }),
  });

  // Employees ───────────────────────────────────────────────────
  const undetermined = active.filter((s) => s.bbp_exposure === null);
  points.push({
    id: "staff_determined",
    title: "Each employee's exposure is determined",
    requirement: "Each employee is placed in the exposure determination according to the job they do.",
    citations: [bbp("(c)(2)(i)")],
    ...(active.length === 0
      ? { status: "action" as const, detail: "Add your employees on the Training page first." }
      : undetermined.length > 0
        ? { status: "action" as const, detail: `Say whether these employees have exposure: ${names(undetermined)}.` }
        : {
            status: "met" as const,
            detail: `${plural(exposed.length, "employee")} with occupational exposure, out of ${active.length}.`,
          }),
  });

  const noHbv = exposed.filter((s) => !input.hbv.has(s.id));
  points.push({
    id: "hbv_offered",
    title: "Hepatitis B vaccine offered to every exposed employee",
    requirement:
      "The vaccine series is offered after training and within 10 working days of initial assignment, unless the employee was already vaccinated, is immune, or it is medically contraindicated. An employee who declines signs the statement in Appendix A.",
    citations: [bbp("(f)(2)(i)"), bbp("(f)(2)(iv)")],
    ...(exposed.length === 0
      ? { status: "info" as const, detail: "No employee with occupational exposure yet." }
      : noHbv.length > 0
        ? { status: "action" as const, detail: `Record the hepatitis B vaccination status of: ${names(noHbv)}.` }
        : { status: "met" as const, detail: `Status recorded for all ${plural(exposed.length, "exposed employee")}.` }),
  });

  const untrained = exposed.filter((s) => {
    const last = input.lastTraining.get(s.id);
    return !last || daysSince(last, today) > ANNUAL_DAYS;
  });
  points.push({
    id: "training",
    title: "Exposed employees trained at assignment and within the last year",
    requirement:
      "Each employee with occupational exposure is trained, at no cost and during working hours, at the time of initial assignment and at least annually after that, by a person knowledgeable in the subject. Records show the dates, content, trainer and attendees.",
    citations: [bbp("(g)(2)(i)"), bbp("(g)(2)(ii)"), bbp("(h)(2)(i)")],
    ...(exposed.length === 0
      ? { status: "info" as const, detail: "No employee with occupational exposure yet." }
      : untrained.length > 0
        ? { status: "action" as const, detail: `No bloodborne pathogens training in the last 12 months for: ${names(untrained)}.` }
        : { status: "met" as const, detail: `All ${plural(exposed.length, "exposed employee")} trained in the last 12 months.` }),
  });

  const sharpsRequired = sharpsLogRequired(input.practiceType, active.length);
  points.push({
    id: "sharps_log",
    title: "Sharps injury log",
    requirement:
      "Employers who keep OSHA injury and illness records under Part 1904 keep a confidential sharps injury log: device type and brand, work area, and how the incident happened.",
    citations: [bbp("(h)(5)(i)"), bbp("(h)(5)(ii)"), { ref: "29 CFR 1904, Subpart B, Appendix A", url: PART_1904_URL }],
    status: "info",
    detail: sharpsRequired
      ? "Required for your practice: record every sharps injury here."
      : "Offices of physicians and dentists, and employers with 10 or fewer employees, are exempt from Part 1904 records. Recording each injury here is still the best evidence of follow-up.",
  });

  if (!applies) {
    return {
      applies: false,
      points: points.map((p) => ({ ...p, status: "info" as const })),
      score: { met: 0, applicable: 0, percent: 0 },
    };
  }
  const scored = points.filter((p) => p.status !== "info");
  const met = scored.filter((p) => p.status === "met").length;
  return {
    applies: true,
    points,
    score: { met, applicable: scored.length, percent: scored.length ? Math.round((met / scored.length) * 100) : 0 },
  };
}

export const VET_NOTE = {
  text: "The standard covers human blood and other potentially infectious materials (OPIM). Animal blood is covered only when it is known to carry HIV or HBV. Keep this module on if your team can be exposed to human blood, for example when giving first aid to a coworker as an assigned duty.",
  citation: { ref: "OSHA interpretation letter, October 15, 2002", url: VET_LETTER_URL },
};
