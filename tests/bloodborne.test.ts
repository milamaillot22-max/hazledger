import { test } from "node:test";
import assert from "node:assert/strict";

import {
  BBP_REVIEWED_ON,
  evaluateBbp,
  sharpsLogRequired,
  TRAINING_ELEMENTS,
  type BbpInput,
  type BbpProgram,
} from "../src/features/bloodborne/check.ts";

const TODAY = "2026-12-09";

const program = (over: Partial<BbpProgram> = {}): BbpProgram => ({
  applies: true,
  exposure_jobs: [
    { title: "Dental hygienist", exposure: "all", tasks: [] },
    { title: "Front desk", exposure: "some", tasks: ["Handling returned instruments"] },
  ],
  engineering_controls: "Sharps containers in every operatory; safety syringes.",
  work_practices: "No recapping by hand; one-handed scoop.",
  ppe: "Gloves, masks, protective eyewear, gowns, provided free.",
  housekeeping: "Surfaces disinfected after each patient; red bags; licensed waste hauler.",
  hbv_provider: "Main Street Occupational Health",
  post_exposure_provider: "Main Street Occupational Health",
  plan_location: "Binder at the front desk",
  reviewed_on: "2026-06-01",
  ...over,
});

const input = (over: Partial<BbpInput> = {}): BbpInput => ({
  practiceType: "dental",
  program: program(),
  staff: [
    { id: "a", full_name: "Ana", left_on: null, bbp_exposure: true },
    { id: "b", full_name: "Ben", left_on: null, bbp_exposure: false },
  ],
  hbv: new Map([["a", "complete"]]),
  lastTraining: new Map([["a", "2026-03-01"]]),
  lastDeviceReview: "2026-02-01",
  today: TODAY,
  ...over,
});

const point = (r: ReturnType<typeof evaluateBbp>, id: string) => r.points.find((p) => p.id === id)!;

test("a complete program scores 100% and cites 1910.1030 on every point", () => {
  const r = evaluateBbp(input());
  assert.equal(r.applies, true);
  assert.equal(r.score.percent, 100);
  for (const p of r.points) {
    assert.ok(p.citations.length > 0, p.id);
    assert.ok(p.citations.some((c) => c.url.startsWith("https://www.osha.gov/")), p.id);
  }
});

test("plan review and safer device review expire after a year ((c)(1)(iv))", () => {
  const r = evaluateBbp(input({ program: program({ reviewed_on: "2025-12-01" }), lastDeviceReview: "2025-11-30" }));
  assert.equal(point(r, "plan_reviewed").status, "action");
  assert.equal(point(r, "safer_devices").status, "action");
});

test("a 'some exposure' job needs its tasks ((c)(2)(i)(C))", () => {
  const r = evaluateBbp(input({ program: program({ exposure_jobs: [{ title: "Front desk", exposure: "some", tasks: [] }] }) }));
  assert.equal(point(r, "exposure_determination").status, "action");
  assert.match(point(r, "exposure_determination").detail, /Front desk/);
});

test("exposed employees need an HBV status and training within 12 months", () => {
  const r = evaluateBbp(input({ hbv: new Map(), lastTraining: new Map([["a", "2025-12-01"]]) }));
  assert.equal(point(r, "hbv_offered").status, "action");
  assert.equal(point(r, "training").status, "action");
  assert.match(point(r, "training").detail, /Ana/);
  // Ben has no exposure: never asked for.
  assert.doesNotMatch(point(r, "hbv_offered").detail, /Ben/);
});

test("undetermined employees are listed; former employees are ignored", () => {
  const r = evaluateBbp(
    input({
      staff: [
        { id: "a", full_name: "Ana", left_on: null, bbp_exposure: true },
        { id: "c", full_name: "Cleo", left_on: null, bbp_exposure: null },
        { id: "d", full_name: "Dan", left_on: "2026-01-01", bbp_exposure: null },
      ],
    })
  );
  assert.equal(point(r, "staff_determined").status, "action");
  assert.match(point(r, "staff_determined").detail, /Cleo/);
  assert.doesNotMatch(point(r, "staff_determined").detail, /Dan/);
});

test("the sharps log is informative, never scored, and required only for non-exempt employers ((h)(5)(ii))", () => {
  assert.equal(sharpsLogRequired("dental", 25), false);
  assert.equal(sharpsLogRequired("primary_care", 25), false);
  assert.equal(sharpsLogRequired("veterinary", 10), false);
  assert.equal(sharpsLogRequired("veterinary", 11), true);
  assert.equal(point(evaluateBbp(input()), "sharps_log").status, "info");
});

test("veterinary practices default to 'not applicable' until they turn it on", () => {
  const r = evaluateBbp(input({ practiceType: "veterinary", program: null }));
  assert.equal(r.applies, false);
  assert.equal(r.score.applicable, 0);
  assert.ok(r.points.every((p) => p.status === "info"));
});

test("no promise wording, 14 training elements, rules reviewed within a year", () => {
  const text = JSON.stringify(evaluateBbp(input())).toLowerCase();
  for (const w of ["compliant", "certified", "guarantee"]) assert.ok(!text.includes(w), w);
  assert.equal(TRAINING_ELEMENTS.length, 14);
  const age = (Date.now() - Date.parse(`${BBP_REVIEWED_ON}T00:00:00Z`)) / 86_400_000;
  assert.ok(age <= 366, "Review 1910.1030 against osha.gov and update BBP_REVIEWED_ON");
});
