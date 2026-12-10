import { test } from "node:test";
import assert from "node:assert/strict";

import { evaluateReadiness, type ReadinessInput } from "../src/features/readiness/evaluate.ts";
import { documentStatus, INSPECTION_DOCUMENTS, INSPECTION_STEPS } from "../src/features/readiness/inspection-day.ts";
import { RULES } from "../src/features/readiness/rules.ts";

const CITE = /^29 CFR 19(10\.1200|03\.[789])\([a-z]\)/;

test("every document and step cites a paragraph with an official osha.gov link", () => {
  for (const item of [...INSPECTION_DOCUMENTS, ...INSPECTION_STEPS]) {
    assert.ok(item.citations.length > 0, item.title);
    for (const c of item.citations) {
      assert.match(c.ref, CITE, `${item.title}: ${c.ref}`);
      assert.ok(c.url.startsWith("https://www.osha.gov/laws-regs/regulations/standardnumber/"), c.url);
      const part = c.ref.includes("1910.1200") ? "1910/1910.1200" : `1903/${c.ref.match(/1903\.\d/)![0]}`;
      assert.ok(c.url.endsWith(part), `${c.ref} must link to ${part}`);
    }
  }
});

test("documents point to existing readiness rules and cover every rule", () => {
  const ids = new Set<string>(RULES.map((r) => r.id));
  const covered = new Set<string>();
  for (const d of INSPECTION_DOCUMENTS) {
    for (const id of d.ruleIds) {
      assert.ok(ids.has(id), `${d.id}: unknown rule ${id}`);
      covered.add(id);
    }
  }
  // Emergency washing is equipment the inspector sees in the work area, not a document.
  const documented = RULES.filter((r) => r.area !== "emergency").map((r) => r.id);
  assert.deepEqual(documented.filter((id) => !covered.has(id)), []);
});

test("never promises compliance or certification", () => {
  const text = JSON.stringify([INSPECTION_DOCUMENTS, INSPECTION_STEPS]).toLowerCase();
  for (const word of ["compliant", "certified", "guarantee", "osha-approved"]) {
    assert.equal(text.includes(word), false, word);
  }
});

const base: ReadinessInput = {
  docs: [{ status: "current", document_type: "sds", product_name: "Cavicide", revision_date: "2025-06-01", archived_at: null }],
  teamAccess: { enabled: true, posterPrintedAt: "2026-11-15T09:00:00Z" },
  staff: [{ id: "a", left_on: null, full_name: "Ana" }],
  records: [{ staff_member_id: "a", topic: "initial", trained_on: "2026-11-20" }],
  productsAddedOn: ["2026-11-10"],
  answers: RULES.filter((r) => r.kind === "manual").map((r) => ({
    rule_id: r.id,
    answer: "yes" as const,
    rule_version: r.version,
    answered_at: "2026-12-01T10:00:00Z",
  })),
  today: "2026-12-09",
};

test("a document is ready only when every rule behind it is in order", () => {
  const ok = evaluateReadiness(base).checks;
  for (const d of INSPECTION_DOCUMENTS) assert.equal(documentStatus(d, ok).ready, true, d.id);

  const noQr = evaluateReadiness({ ...base, teamAccess: { enabled: false, posterPrintedAt: null } }).checks;
  const access = INSPECTION_DOCUMENTS.find((d) => d.id === "employee_access")!;
  const s = documentStatus(access, noQr);
  assert.equal(s.ready, false);
  assert.deepEqual(s.open.map((c) => c.rule.id), ["team_access"]);
  assert.equal(documentStatus(INSPECTION_DOCUMENTS.find((d) => d.id === "labels")!, noQr).ready, true);
});

test("secondary labels marked not applicable keep the labels document ready", () => {
  const answers = base.answers.map((a) => (a.rule_id === "secondary_labels" ? { ...a, answer: "na" as const } : a));
  const checks = evaluateReadiness({ ...base, answers }).checks;
  assert.equal(documentStatus(INSPECTION_DOCUMENTS.find((d) => d.id === "labels")!, checks).ready, true);
});
