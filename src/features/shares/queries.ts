import "server-only";

import { evaluateReadiness } from "@/features/readiness/evaluate";
import { loadReadinessInput } from "@/features/readiness/queries";
import { summarizeTraining } from "@/features/training/status";
import { messagesFor } from "@/lib/i18n/messages";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

import { anonymizeStaff, SHARE_TOKEN, sdsIndex, sharedChecks, shareLanguage } from "./share";

export type ShareRow = {
  id: string;
  label: string;
  token: string;
  created_at: string;
  expires_at: string;
  revoked_at: string | null;
  view_count: number;
  last_viewed_at: string | null;
};

/** The active clinic's links, newest first (owners and admins only, by RLS). */
export async function listShares(clinicId: string): Promise<ShareRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("compliance_shares")
    .select("id, label, token, created_at, expires_at, revoked_at, view_count, last_viewed_at")
    .eq("clinic_id", clinicId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(`Failed to load shared links: ${error.message}`);
  return data ?? [];
}

/**
 * Everything the shared page shows, read with the service role after the
 * token was checked (and the visit counted) by open_compliance_share().
 * Null when the link is unknown, expired, revoked or the plan has ended.
 */
export async function loadSharedFile(token: string, acceptLanguage: string | null) {
  if (!SHARE_TOKEN.test(token)) return null;
  const admin = createAdminClient();
  if (!admin) return null;
  const { data: opened, error } = await admin.rpc("open_compliance_share", { p_token: token });
  if (error) throw new Error(`Failed to open shared link: ${error.message}`);
  const share = opened?.[0];
  if (!share) return null;

  const { data: clinic, error: clinicError } = await admin
    .from("clinics")
    .select("name, country, state")
    .eq("id", share.clinic_id)
    .single();
  if (clinicError || !clinic) throw new Error(`Failed to load clinic: ${clinicError?.message}`);

  const language = shareLanguage(clinic.country, acceptLanguage);
  const t = messagesFor(language);
  const today = new Date().toISOString().slice(0, 10);
  const [input, docs] = await Promise.all([
    loadReadinessInput(admin, share.clinic_id, today, language),
    admin
      .from("sds_documents")
      .select("id, product_name, manufacturer, revision_date, cas_numbers")
      .eq("clinic_id", share.clinic_id)
      .eq("status", "current")
      .is("archived_at", null)
      .limit(2000),
  ]);
  if (docs.error) throw new Error(`Failed to load SDSs: ${docs.error.message}`);

  // Staff names never leave the clinic: readiness details read "Employee 2".
  input.staff = anonymizeStaff(input.staff, t.share.employee);
  const readiness = evaluateReadiness(input);
  const training = summarizeTraining(input.staff, input.records, input.productsAddedOn, today).totals;

  return {
    share,
    clinic,
    language,
    t,
    today,
    readiness,
    checks: sharedChecks(readiness),
    sds: sdsIndex(docs.data ?? []),
    training,
  };
}
