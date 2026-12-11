import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { checkInvitation, invitationEmail, invitationState, MAX_TEAM_SIZE, normalizeEmail } from "../src/features/team/invitation.ts";
import { teamMessages } from "../src/features/team/messages.ts";

const base = { inviterEmail: "owner@clinic.com", memberEmails: ["owner@clinic.com"], pendingEmails: [] as string[] };

test("emails are trimmed and lower-cased; non-addresses are refused", () => {
  assert.equal(normalizeEmail("  Jane.Doe@Clinic.COM "), "jane.doe@clinic.com");
  assert.equal(normalizeEmail("jane"), null);
  assert.equal(normalizeEmail("jane@clinic"), null);
  assert.equal(normalizeEmail(42), null);
});

test("an invitation is refused for yourself, a member, a pending email, or a full team", () => {
  assert.deepEqual(checkInvitation({ ...base, email: "New@Clinic.com" }), { ok: true, email: "new@clinic.com" });
  assert.equal(checkInvitation({ ...base, email: "OWNER@clinic.com" }).ok, false);
  assert.deepEqual(checkInvitation({ ...base, inviterEmail: "a@b.co", email: "owner@clinic.com" }), { ok: false, reason: "alreadyMember" });
  assert.deepEqual(checkInvitation({ ...base, pendingEmails: ["x@clinic.com"], email: "X@clinic.com" }), { ok: false, reason: "alreadyInvited" });
  const full = Array.from({ length: MAX_TEAM_SIZE }, (_, i) => `p${i}@clinic.com`);
  assert.deepEqual(checkInvitation({ ...base, memberEmails: full, email: "late@clinic.com" }), { ok: false, reason: "tooMany" });
  assert.deepEqual(checkInvitation({ ...base, email: "nope" }), { ok: false, reason: "invalidEmail" });
});

test("an invitation is open until used or expired", () => {
  const now = new Date("2026-12-10T12:00:00Z");
  assert.equal(invitationState({ accepted_at: null, expires_at: "2026-12-24T12:00:00Z" }, now), "open");
  assert.equal(invitationState({ accepted_at: null, expires_at: "2026-12-10T11:59:59Z" }, now), "expired");
  assert.equal(invitationState({ accepted_at: "2026-12-10T10:00:00Z", expires_at: "2026-12-24T12:00:00Z" }, now), "used");
});

test("the invitation email carries the link and escapes the clinic name", () => {
  const mail = invitationEmail({ locale: "en", inviter: "owner@clinic.com", clinic: "Smile <Dental>", url: "https://gethazledger.com/invite/abc" });
  assert.match(mail.text, /https:\/\/gethazledger\.com\/invite\/abc/);
  assert.match(mail.html, /Smile &lt;Dental&gt;/);
  assert.doesNotMatch(mail.html, /<Dental>/);
  const fr = invitationEmail({ locale: "fr", inviter: "a@b.ca", clinic: "Clinique", url: "https://x.ca/invite/abc" });
  assert.match(fr.subject, /^Rejoindre Clinique/);
});

test("French and English team text have the same keys", () => {
  const keys = (o: object): string[] =>
    Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" && !Array.isArray(v) ? keys(v).map((s) => `${k}.${s}`) : [k])).sort();
  assert.deepEqual(keys(teamMessages("fr")), keys(teamMessages("en")));
});

test("the owner can never be removed, and only the invited email can accept (SQL)", () => {
  const sql = readFileSync(join(import.meta.dirname, "../supabase/migrations/20261210220000_clinic_invitations.sql"), "utf8");
  assert.match(sql, /owner_cannot_be_removed/);
  assert.match(sql, /v_email is distinct from v_inv\.email/);
  assert.match(sql, /expires_at < now\(\)/);
  assert.match(sql, /revoke all on function public\.accept_clinic_invitation\(text\) from public, anon/);
});
