import { test } from "node:test";
import assert from "node:assert/strict";

import { lastTrainingByStaff, summarizeTraining, trainingStatus } from "../src/features/training/status.ts";

const today = "2026-11-28";
const ana = { id: "a", left_on: null };

test("someone with no initial training needs it, even with a refresher on file", () => {
  assert.deepEqual(trainingStatus(ana, [], [], today), { kind: "needs_initial" });
  assert.deepEqual(
    trainingStatus(ana, [{ staff_member_id: "a", topic: "refresher", trained_on: "2026-05-01" }], [], today),
    { kind: "needs_initial" }
  );
});

test("products confirmed after the last training are counted", () => {
  const recs = [{ staff_member_id: "a", topic: "initial", trained_on: "2026-06-01" }];
  assert.deepEqual(trainingStatus(ana, recs, ["2026-05-20", "2026-06-01", "2026-07-02", "2026-09-10"], today), {
    kind: "new_products",
    count: 2,
  });
});

test("a later training of any topic clears the new-product flag", () => {
  const recs = [
    { staff_member_id: "a", topic: "initial", trained_on: "2026-06-01" },
    { staff_member_id: "a", topic: "new_hazard", trained_on: "2026-09-15" },
  ];
  assert.deepEqual(trainingStatus(ana, recs, ["2026-07-02", "2026-09-10"], today), { kind: "up_to_date" });
});

test("people who left are former staff and excluded from totals", () => {
  const staff = [ana, { id: "b", left_on: "2026-10-01" }, { id: "c", left_on: "2027-01-01" }];
  const recs = [{ staff_member_id: "a", topic: "initial", trained_on: "2026-06-01" }];
  const { statuses, totals } = summarizeTraining(staff, recs, [], today);
  assert.equal(statuses.get("b")?.kind, "former");
  assert.equal(statuses.get("c")?.kind, "needs_initial"); // leaving later this year: still active today
  assert.deepEqual(totals, { active: 2, upToDate: 1, needsInitial: 1, newProducts: 0 });
});

test("lastTrainingByStaff keeps the most recent record per person", () => {
  const last = lastTrainingByStaff([
    { staff_member_id: "a", topic: "initial", trained_on: "2026-01-10" },
    { staff_member_id: "a", topic: "refresher", trained_on: "2026-08-03" },
    { staff_member_id: "b", topic: "initial", trained_on: "2026-02-02" },
  ]);
  assert.equal(last.get("a")?.topic, "refresher");
  assert.equal(last.get("b")?.trained_on, "2026-02-02");
});
