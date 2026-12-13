import { test } from "node:test";
import assert from "node:assert/strict";

import { locationLine, sortLines, totals } from "../src/features/locations/overview.ts";
import type { Readiness } from "../src/features/readiness/evaluate.ts";

const check = (title: string, status: string) => ({ rule: { title }, status, detail: "", answer: null }) as unknown as Readiness["checks"][number];
const readiness = (percent: number, checks: Readiness["checks"]): Readiness => ({ checks, score: { met: 0, applicable: 0, percent }, info: { olderThan5Years: 0, archived: 0 } });
const clinic = (name: string) => ({ id: name, name, country: "US", state: "TX", role: "owner" });

test("a location's line: what to fix first, review and missing counts", () => {
  const line = locationLine({
    clinic: clinic("Austin"),
    readiness: readiness(70, [check("Answer me", "unanswered"), check("Fix me", "action"), check("Done", "met")]),
    docs: [
      { status: "needs_review", archived_at: null },
      { status: "needs_review", archived_at: "2026-01-01" },
      { status: "current", archived_at: null },
    ],
    sdsMissing: 2,
    newerVersions: 1,
  });
  assert.equal(line.toFix, 1);
  assert.equal(line.toAnswer, 1);
  assert.equal(line.nextStep, "Fix me", "a point to fix comes before a question");
  assert.equal(line.sdsInReview, 1);
  assert.equal(line.sdsMissing, 2);
  assert.equal(line.newerVersions, 1);
});

test("nothing to do: no next step", () => {
  const line = locationLine({ clinic: clinic("Dallas"), readiness: readiness(100, [check("Done", "met")]), docs: [], sdsMissing: 0, newerVersions: 0 });
  assert.equal(line.nextStep, null);
});

test("worst location first, and totals", () => {
  const mk = (name: string, percent: number, fix: number) =>
    locationLine({ clinic: clinic(name), readiness: readiness(percent, Array.from({ length: fix }, (_, i) => check(`f${i}`, "action"))), docs: [], sdsMissing: 1, newerVersions: 0 });
  const lines = sortLines([mk("B", 90, 1), mk("A", 60, 2), mk("C", 60, 4)]);
  assert.deepEqual(lines.map((l) => l.name), ["C", "A", "B"]);
  assert.deepEqual(totals(lines), { locations: 3, averagePercent: 70, toFix: 7, sdsMissing: 3, newerVersions: 0 });
  assert.equal(totals([]).averagePercent, 0);
});
