/**
 * Tenant isolation, checked on the migrations themselves: every table in the
 * public schema has row level security, and every policy grants access only
 * through clinic membership. Measure A7 of the privacy impact assessment.
 * The same isolation was verified on the live database on 2026-12-10: a
 * signed-in non-member and the anonymous role see no row in any table.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dir = join(import.meta.dirname, "../supabase/migrations");
const sql = readdirSync(dir)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) => readFileSync(join(dir, f), "utf8").replace(/--[^\n]*/g, ""))
  .join("\n");

const tables = [...sql.matchAll(/create table (?:if not exists )?public\.([a-z_]+)/gi)].map((m) => m[1]);
const dropped = new Set([...sql.matchAll(/drop table (?:if exists )?public\.([a-z_]+)/gi)].map((m) => m[1]));
const live = [...new Set(tables)].filter((t) => !dropped.has(t));

/** Each `create policy` statement, up to its closing semicolon. */
const policies = [...sql.matchAll(/create policy\s+"([^"]+)"\s+on\s+(?:public\.)?([a-z_]+)([\s\S]*?);/gi)].map((m) => ({
  name: m[1],
  table: m[2],
  body: m[3].toLowerCase(),
}));

/** Membership checks the policies may rely on (defined in the migrations). */
const MEMBERSHIP = /is_clinic_member|has_clinic_role|user_id\s*=\s*\(?\s*(select\s+)?auth\.uid\(\)/;

test("the migrations define the tables we expect to check", () => {
  assert.ok(live.length >= 15, `only ${live.length} tables found`);
  for (const t of ["clinics", "staff_members", "training_records", "sds_documents", "bbp_hbv_status"]) {
    assert.ok(live.includes(t), `${t} missing`);
  }
});

test("every public table has row level security enabled", () => {
  for (const t of live) {
    const on = new RegExp(`alter table (?:only )?public\\.${t}\\s+enable row level security`, "i");
    assert.match(sql, on, `public.${t} has no row level security`);
  }
});

test("no policy is open to the anonymous role or to every row", () => {
  for (const p of policies) {
    assert.doesNotMatch(p.body, /\bto\s+(anon|public)\b/, `"${p.name}" on ${p.table} is granted to anon or public`);
    assert.doesNotMatch(p.body, /(using|with check)\s*\(\s*true\s*\)/, `"${p.name}" on ${p.table} allows every row`);
  }
});

test("every policy grants access through clinic membership", () => {
  assert.ok(policies.length > 0);
  for (const p of policies) {
    assert.match(p.body, MEMBERSHIP, `"${p.name}" on ${p.table} does not check clinic membership`);
  }
});
