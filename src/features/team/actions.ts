"use server";

import { randomBytes } from "node:crypto";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { routes } from "@/config/site";
import { getDigestConfig } from "@/features/digest/mailer";
import { ACTIVE_CLINIC_COOKIE, listMyClinics, requireClinic, requireUser } from "@/lib/auth/dal";
import { env } from "@/lib/env";
import { getUiLocale } from "@/lib/i18n/locale";
import { createClient } from "@/lib/supabase/server";

import { checkInvitation, invitationEmail } from "./invitation";
import { teamMessages } from "./messages";
import { getTeam } from "./queries";

export type InviteState = { status: "idle" | "ok" | "error"; message?: string; link?: string };

const COOKIE_OPTIONS = { httpOnly: true, sameSite: "lax" as const, secure: true, path: "/", maxAge: 60 * 60 * 24 * 365 };

const invitePath = (token: string) => `/invite/${token}`;

async function requireManager() {
  const ctx = await requireClinic();
  const locale = await getUiLocale();
  const m = teamMessages(locale);
  if (ctx.clinic.role !== "owner" && ctx.clinic.role !== "admin") throw new Error(m.editorsOnly);
  return { ...ctx, locale, m };
}

/** Invites a colleague as an administrator of the active clinic, by email. */
export async function inviteColleague(_prev: InviteState, formData: FormData): Promise<InviteState> {
  const { user, clinic, locale, m } = await requireManager();
  const team = await getTeam(clinic.id);
  const check = checkInvitation({
    email: formData.get("email"),
    inviterEmail: user.email,
    memberEmails: team.members.map((x) => x.email).filter((e): e is string => Boolean(e)),
    pendingEmails: team.pending.map((x) => x.email),
  });
  if (!check.ok) return { status: "error", message: m.errors[check.reason] };

  const token = randomBytes(32).toString("base64url");
  const supabase = await createClient();
  const { error } = await supabase
    .from("clinic_invitations")
    .insert({ clinic_id: clinic.id, email: check.email, role: "admin", token, invited_by: user.id });
  if (error) {
    return { status: "error", message: error.code === "23505" ? m.errors.alreadyInvited : m.errors.failed };
  }

  const link = `${env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "")}${invitePath(token)}`;
  const mail = getDigestConfig();
  let sent = false;
  if (mail) {
    try {
      const email = invitationEmail({ locale, inviter: user.email ?? clinic.name, clinic: clinic.name, url: link });
      await mail.transport.sendMail({ from: mail.from, to: check.email, subject: email.subject, text: email.text, html: email.html });
      sent = true;
    } catch (e) {
      console.error("[team] invitation email failed", e instanceof Error ? e.message : e);
    }
  }
  refresh();
  return { status: "ok", message: sent ? m.sent(check.email) : m.sentNoMail(check.email), link: sent ? undefined : link };
}

export async function cancelInvitation(formData: FormData) {
  const { clinic } = await requireManager();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  const supabase = await createClient();
  await supabase.from("clinic_invitations").delete().eq("id", id.data).eq("clinic_id", clinic.id).is("accepted_at", null);
  refresh();
}

/** Removes an administrator, or lets a user leave the clinic. Never the owner (enforced in SQL too). */
export async function removeMember(formData: FormData) {
  const { user, clinic } = await requireClinic();
  const target = z.uuid().safeParse(formData.get("user_id"));
  if (!target.success) return;
  const self = target.data === user.id;
  if (!self && clinic.role !== "owner" && clinic.role !== "admin") return;
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_clinic_member", { p_clinic_id: clinic.id, p_user_id: target.data });
  if (error) throw new Error(error.message);
  if (self) {
    (await cookies()).delete(ACTIVE_CLINIC_COOKIE);
    redirect(routes.dashboard);
  }
  refresh();
}

/** Accepts an invitation with the signed-in account, then opens that clinic. */
export async function acceptInvitation(formData: FormData) {
  await requireUser();
  const token = z.string().regex(/^[A-Za-z0-9_-]{32,64}$/).safeParse(formData.get("token"));
  if (!token.success) redirect(routes.dashboard);
  const supabase = await createClient();
  const { data: clinicId, error } = await supabase.rpc("accept_clinic_invitation", { p_token: token.data });
  if (error || !clinicId) redirect(`${invitePath(token.data)}?error=1`);
  (await cookies()).set(ACTIVE_CLINIC_COOKIE, clinicId, COOKIE_OPTIONS);
  redirect(routes.dashboard);
}

/** Opens another location the user belongs to. */
export async function switchClinic(formData: FormData) {
  const id = String(formData.get("clinic_id") ?? "");
  const clinics = await listMyClinics();
  if (clinics.some((c) => c.id === id)) {
    (await cookies()).set(ACTIVE_CLINIC_COOKIE, id, COOKIE_OPTIONS);
  }
  // Optional landing page inside the app (multi-location overview opens a location's check).
  const next = String(formData.get("next") ?? "");
  redirect(/^\/dashboard(\/[a-z0-9/-]*)?$/.test(next) ? next : routes.dashboard);
}
