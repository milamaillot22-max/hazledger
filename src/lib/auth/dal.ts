import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { routes } from "@/config/site";
import type { ClinicRole, Country, PracticeType } from "@/features/clinics/constants";
import { createClient } from "@/lib/supabase/server";

/**
 * Data Access Layer — the single place that resolves "who is the user" and
 * "which clinic are they acting for". Every page, Server Action and Route
 * Handler that touches tenant data goes through these helpers.
 * `cache()` dedupes the lookups within a single request.
 */

export type SessionUser = {
  id: string;
  email: string | null;
};

export type ActiveClinic = {
  id: string;
  name: string;
  state: string;
  country: Country;
  practiceType: PracticeType;
  role: ClinicRole;
  qrPosterPrintedAt: string | null;
};

export const getUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  return {
    id: data.claims.sub,
    email: typeof data.claims.email === "string" ? data.claims.email : null,
  };
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect(routes.login);
  return user;
}

/** Cookie holding the clinic (location) the user last chose. Not a permission: membership is always re-checked. */
export const ACTIVE_CLINIC_COOKIE = "hl_clinic";

type MembershipRow = {
  role: string;
  clinics: { id: string; name: string; state: string; country: string | null; practice_type: string; qr_poster_printed_at: string | null } | null;
};

function toActiveClinic(row: MembershipRow): ActiveClinic | null {
  if (!row.clinics) return null;
  return {
    id: row.clinics.id,
    name: row.clinics.name,
    state: row.clinics.state,
    country: row.clinics.country === "CA" ? "CA" : "US",
    practiceType: row.clinics.practice_type as PracticeType,
    role: row.role as ClinicRole,
    qrPosterPrintedAt: row.clinics.qr_poster_printed_at,
  };
}

/** Every clinic (location) the user belongs to, oldest first. */
export const listMyClinics = cache(async (): Promise<ActiveClinic[]> => {
  const user = await getUser();
  if (!user) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("clinic_members")
    .select("role, clinics ( id, name, state, country, practice_type, qr_poster_printed_at )")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(200);

  if (error) throw new Error(`Failed to load clinic: ${error.message}`);
  return ((data ?? []) as MembershipRow[]).map(toActiveClinic).filter((c): c is ActiveClinic => c !== null);
});

/** The clinic chosen in the location switcher, or the user's first clinic. */
export const getActiveClinic = cache(async (): Promise<ActiveClinic | null> => {
  const clinics = await listMyClinics();
  if (clinics.length === 0) return null;
  const chosen = (await cookies()).get(ACTIVE_CLINIC_COOKIE)?.value;
  return clinics.find((c) => c.id === chosen) ?? clinics[0];
});

/** Use in every tenant-scoped page: sends users without a clinic to onboarding. */
export async function requireClinic(): Promise<{
  user: SessionUser;
  clinic: ActiveClinic;
}> {
  const user = await requireUser();
  const clinic = await getActiveClinic();
  if (!clinic) redirect(routes.onboarding);
  return { user, clinic };
}

/** Pages built on an OSHA standard: a clinic outside the United States is sent to its own check. */
export function requireUsClinic(clinic: Pick<ActiveClinic, "country">) {
  if (clinic.country !== "US") redirect(routes.readiness);
}
