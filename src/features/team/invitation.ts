/**
 * Pure rules for team invitations (no I/O), unit-tested in
 * tests/team.test.ts. The database enforces the same rules again
 * (clinic_invitations checks, accept_clinic_invitation()).
 */

import { teamMessages, type TeamLocale } from "./messages.ts";

export const INVITATION_DAYS = 14;
/** People per clinic, owner included. */
export const MAX_TEAM_SIZE = 25;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Lower-cased, trimmed email, or null when it is not an address. */
export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  return email.length >= 3 && email.length <= 320 && EMAIL.test(email) ? email : null;
}

export type InviteCheck =
  | { ok: true; email: string }
  | { ok: false; reason: "invalidEmail" | "yourself" | "alreadyMember" | "alreadyInvited" | "tooMany" };

export function checkInvitation(input: {
  email: unknown;
  inviterEmail: string | null;
  memberEmails: string[];
  pendingEmails: string[];
}): InviteCheck {
  const email = normalizeEmail(input.email);
  if (!email) return { ok: false, reason: "invalidEmail" };
  if (input.inviterEmail && email === input.inviterEmail.toLowerCase()) return { ok: false, reason: "yourself" };
  if (input.memberEmails.some((m) => m.toLowerCase() === email)) return { ok: false, reason: "alreadyMember" };
  if (input.pendingEmails.some((m) => m.toLowerCase() === email)) return { ok: false, reason: "alreadyInvited" };
  if (input.memberEmails.length + input.pendingEmails.length >= MAX_TEAM_SIZE) return { ok: false, reason: "tooMany" };
  return { ok: true, email };
}

export type InvitationState = "open" | "used" | "expired";

export function invitationState(row: { accepted_at: string | null; expires_at: string }, now: Date = new Date()): InvitationState {
  if (row.accepted_at) return "used";
  return new Date(row.expires_at).getTime() < now.getTime() ? "expired" : "open";
}

/** The invitation email, plain text and simple HTML. */
export function invitationEmail(input: { locale: TeamLocale; inviter: string; clinic: string; url: string }) {
  const m = teamMessages(input.locale).email;
  const lines = m.lines(input.inviter, input.clinic);
  const text = [...lines, "", input.url, "", m.ignore].join("\n");
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#0f172a">
<p>${esc(lines[0])}</p>
<p>${esc(lines[1])}</p>
<p><a href="${esc(input.url)}" style="display:inline-block;background:#0284C7;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">${esc(m.subject(input.clinic))}</a></p>
<p style="font-size:13px;color:#475569">${esc(input.url)}</p>
<p style="font-size:13px;color:#475569">${esc(m.ignore)}</p>
</div>`;
  return { subject: m.subject(input.clinic), text, html };
}
