import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

import { invitationState } from "./invitation";

export type TeamMember = { userId: string; email: string | null; role: string; since: string };
export type PendingInvitation = { id: string; email: string; expiresAt: string; token: string };

/**
 * People with access to a clinic and its open invitations. Memberships come
 * through RLS (members only); email addresses live in auth.users, read with
 * the service role for these user ids only.
 */
export async function getTeam(clinicId: string): Promise<{ members: TeamMember[]; pending: PendingInvitation[] }> {
  const supabase = await createClient();
  const [members, invitations] = await Promise.all([
    supabase.from("clinic_members").select("user_id, role, created_at").eq("clinic_id", clinicId).order("created_at").limit(100),
    supabase
      .from("clinic_invitations")
      .select("id, email, expires_at, token, accepted_at")
      .eq("clinic_id", clinicId)
      .is("accepted_at", null)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);
  if (members.error) throw new Error(`Failed to load the team: ${members.error.message}`);

  const admin = createAdminClient();
  const emails = new Map<string, string | null>();
  if (admin) {
    await Promise.all(
      (members.data ?? []).map(async (m) => {
        const { data } = await admin.auth.admin.getUserById(m.user_id);
        emails.set(m.user_id, data?.user?.email ?? null);
      })
    );
  }

  return {
    members: (members.data ?? []).map((m) => ({ userId: m.user_id, email: emails.get(m.user_id) ?? null, role: m.role, since: m.created_at })),
    // Owners and admins only (RLS); expired invitations are left out and can be sent again.
    pending: (invitations.data ?? [])
      .filter((i) => invitationState(i) === "open")
      .map((i) => ({ id: i.id, email: i.email, expiresAt: i.expires_at, token: i.token })),
  };
}

/** Open invitations for this email, across clinics (shown during onboarding). */
export async function openInvitationsFor(email: string | null) {
  if (!email) return [];
  const admin = createAdminClient();
  if (!admin) return [];
  const { data } = await admin
    .from("clinic_invitations")
    .select("token, expires_at, accepted_at, clinics ( name )")
    .eq("email", email.toLowerCase())
    .is("accepted_at", null)
    .limit(10);
  return (data ?? [])
    .filter((i) => invitationState(i) === "open")
    .map((i) => ({ token: i.token, clinic: (i.clinics as { name: string } | null)?.name ?? "HazLedger" }));
}
