"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { routes } from "@/config/site";
import {
  CA_PROVINCE_CODES,
  CANADA_SIGNUP_OPEN,
  PRACTICE_TYPE_VALUES,
  US_STATE_CODES,
} from "@/features/clinics/constants";
import { ACTIVE_CLINIC_COOKIE, getUser, listMyClinics } from "@/lib/auth/dal";
import { UI_LOCALE_COOKIE } from "@/lib/i18n/cookie";
import { rememberEmailLanguage } from "@/lib/i18n/email-language";
import { messagesFor } from "@/lib/i18n/messages";
import { createClient } from "@/lib/supabase/server";

const base = {
  name: z
    .string()
    .trim()
    .min(2, "name_required")
    .max(120, "name_too_long"),
  practiceType: z.enum(PRACTICE_TYPE_VALUES, { error: "practice_required" }),
};

const clinicSchema = z.discriminatedUnion("country", [
  z.object({
    ...base,
    country: z.literal("US"),
    state: z.enum(US_STATE_CODES, { error: "state_required" }),
  }),
  z.object({
    ...base,
    country: z.literal("CA"),
    state: z.enum(CA_PROVINCE_CODES, { error: "province_required" }),
  }),
]);

export type CreateClinicState = {
  status: "idle" | "error";
  message?: string;
  fieldErrors?: Partial<Record<"name" | "state" | "practiceType", string>>;
};

export async function createClinic(
  _prev: CreateClinicState,
  formData: FormData
): Promise<CreateClinicState> {
  // Re-verify the session inside the action — never trust the client.
  const user = await getUser();
  if (!user) redirect(routes.login);

  const e = messagesFor(formData.get("lang") === "fr" ? "fr" : "en").onboarding.errors;
  const country = CANADA_SIGNUP_OPEN && formData.get("country") === "CA" ? "CA" : "US";
  const parsed = clinicSchema.safeParse({
    country,
    name: formData.get("name"),
    state: formData.get("state"),
    practiceType: formData.get("practiceType"),
  });

  if (!parsed.success) {
    const fieldErrors: CreateClinicState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof NonNullable<CreateClinicState["fieldErrors"]>;
      fieldErrors[key] ??= e[issue.message] ?? issue.message;
    }
    return { status: "error", fieldErrors };
  }

  // First clinic: created once during onboarding (guards double submits).
  // Another location ("Add a location", new=1): allowed, except a second
  // submit of the same name within a minute.
  const mine = await listMyClinics();
  const addingLocation = formData.get("new") === "1";
  if (mine.length > 0 && !addingLocation) redirect(routes.dashboard);
  if (addingLocation && (await recentlyCreated(user.id, parsed.data.name))) redirect(routes.dashboard);

  const supabase = await createClient();
  const { data: clinicId, error } = await supabase.rpc("create_clinic", {
    p_name: parsed.data.name,
    p_state: parsed.data.state,
    p_practice_type: parsed.data.practiceType,
    p_country: parsed.data.country,
  });

  if (error) {
    return {
      status: "error",
      message: e.failed,
    };
  }

  // The new clinic becomes the active one (location switcher).
  if (clinicId) (await cookies()).set(ACTIVE_CLINIC_COOKIE, clinicId, { httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: 60 * 60 * 24 * 365 });

  // Emails follow the clinic's interface language (Québec clinics: French by default).
  const chosen = (await cookies()).get(UI_LOCALE_COOKIE)?.value;
  const language =
    parsed.data.country !== "CA" ? "en" : chosen === "en" || chosen === "fr" ? chosen : parsed.data.state === "QC" ? "fr" : "en";
  await rememberEmailLanguage(language);

  // Card-required trial: choose a plan first, then the team QR poster.
  redirect(`${routes.billing}?start=1`);
}

/** A clinic with this name created by this user in the last minute (double submit). */
async function recentlyCreated(userId: string, name: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("clinics")
    .select("id")
    .eq("created_by", userId)
    .eq("name", name.trim())
    .gte("created_at", new Date(Date.now() - 60_000).toISOString())
    .limit(1);
  return Boolean(data?.length);
}
