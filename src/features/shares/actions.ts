"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { hasFeature } from "@/features/billing/entitlement";
import { requirePlan } from "@/features/billing/server";
import { getMessages } from "@/lib/i18n/locale";
import { hasAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

import { expiresAt, newShareToken, SHARE_DAYS, type ShareDays } from "./share";

export type ShareFormState = { status: "idle" } | { status: "ok" } | { status: "error"; message: string };

const formSchema = z.object({
  label: z.string().trim().min(1).max(80),
  days: z.coerce.number().refine((d): d is ShareDays => (SHARE_DAYS as readonly number[]).includes(d)),
});

/** Creates a read-only link to the active clinic's compliance file. */
export async function createShare(_prev: ShareFormState, formData: FormData): Promise<ShareFormState> {
  const [{ user, clinic, billing }, { t }] = await Promise.all([requirePlan(), getMessages()]);
  const m = t.share;
  if (!hasFeature(billing.entitlement, "complianceShare")) return { status: "error", message: t.upgrade.error(t.billing.planNames.group) };
  if (clinic.role !== "owner" && clinic.role !== "admin") return { status: "error", message: m.editorsOnly };
  // The shared page reads with the service role; without it the link could not open.
  if (!hasAdminClient()) return { status: "error", message: m.notConfigured };
  const parsed = formSchema.safeParse({ label: formData.get("label"), days: formData.get("days") });
  if (!parsed.success) return { status: "error", message: m.badLabel };

  const supabase = await createClient();
  const { error } = await supabase.from("compliance_shares").insert({
    clinic_id: clinic.id,
    token: newShareToken(),
    label: parsed.data.label,
    created_by: user.id,
    expires_at: expiresAt(parsed.data.days as ShareDays, new Date()),
  });
  if (error) {
    console.error("[shares] create failed", error.message);
    return { status: "error", message: m.failed };
  }
  refresh();
  return { status: "ok" };
}

/** Revokes a link for good (owners and admins, checked again by the database). */
export async function revokeShare(formData: FormData) {
  const { clinic } = await requirePlan();
  if (clinic.role !== "owner" && clinic.role !== "admin") return;
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc("revoke_compliance_share", { p_id: id.data });
  if (error) console.error("[shares] revoke failed", error.message);
  refresh();
}
