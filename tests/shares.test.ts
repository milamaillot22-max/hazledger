import assert from "node:assert/strict";
import test from "node:test";

import type { Readiness } from "../src/features/readiness/evaluate.ts";
import { anonymizeStaff, expiresAt, newShareToken, SHARE_TOKEN, sdsIndex, sharedChecks, shareLanguage, shareState } from "../src/features/shares/share.ts";

test("share tokens are long, URL-safe and unique", () => {
  const a = newShareToken();
  const b = newShareToken();
  assert.match(a, SHARE_TOKEN);
  assert.equal(a.length, 43);
  assert.notEqual(a, b);
});

test("a link is active until it expires or is revoked", () => {
  const now = new Date("2026-12-13T12:00:00Z");
  const exp = expiresAt(7, now);
  assert.equal(exp, "2026-12-20T12:00:00.000Z");
  assert.equal(shareState({ expires_at: exp, revoked_at: null }, now), "active");
  assert.equal(shareState({ expires_at: exp, revoked_at: null }, new Date("2026-12-21T00:00:00Z")), "expired");
  assert.equal(shareState({ expires_at: exp, revoked_at: "2026-12-14T00:00:00Z" }, now), "revoked");
});

test("open points come first and not-applicable points are left out", () => {
  const rule = (id: string) => ({ id }) as never;
  const r = {
    checks: [
      { rule: rule("a"), status: "met" },
      { rule: rule("b"), status: "not_applicable" },
      { rule: rule("c"), status: "unanswered" },
      { rule: rule("d"), status: "action" },
    ],
    score: { met: 1, applicable: 3, percent: 33 },
    info: { olderThan5Years: 0, archived: 0 },
  } as unknown as Readiness;
  assert.deepEqual(sharedChecks(r).map((c) => c.rule.id), ["d", "c", "a"]);
});

test("staff names never reach the shared file", () => {
  const staff = [
    { id: "b", full_name: "Ana Lopez", left_on: null },
    { id: "a", full_name: "Tom Ray", left_on: null },
  ];
  const out = anonymizeStaff(staff, "Employee");
  assert.deepEqual(out.map((s) => s.full_name), ["Employee 2", "Employee 1"]);
  assert.equal(JSON.stringify(out).includes("Ana"), false);
});

test("the SDS index is alphabetical, unnamed products last", () => {
  const d = (id: string, product_name: string | null) => ({ id, product_name, manufacturer: null, revision_date: null, cas_numbers: [] });
  assert.deepEqual(sdsIndex([d("1", "virkon S"), d("2", null), d("3", "CaviCide")]).map((x) => x.id), ["3", "1", "2"]);
});

test("the shared page is in French only for Canadian clinics and French browsers", () => {
  assert.equal(shareLanguage("CA", "fr-CA,fr;q=0.9,en;q=0.8"), "fr");
  assert.equal(shareLanguage("CA", "en-US,en;q=0.9,fr;q=0.5"), "en");
  assert.equal(shareLanguage("US", "fr-FR"), "en");
  assert.equal(shareLanguage("CA", null), "en");
});
