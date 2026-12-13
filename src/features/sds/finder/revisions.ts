import "server-only";

import { sameProduct } from "@/features/orders/match";
import { withAiClinic } from "@/lib/ai-clinic";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";

import type { NewerVersion } from "./newer";
import { isNewerRevision } from "./parse";
import { FinderError, findSdsOnline } from "./search";

/** How often each confirmed SDS is checked against the web. Suppliers revise SDSs every few years. */
export const REVISION_CHECK_DAYS = 90;


/** Checks one confirmed SDS for a newer revision online. Server-side only (service role). */
export async function checkRevision(sdsId: string): Promise<"newer" | "same" | "not_found" | "skipped" | "failed"> {
  const admin = createAdminClient();
  if (!admin) return "skipped";
  const { data: doc } = await admin
    .from("sds_documents")
    .select("id, clinic_id, product_name, manufacturer, revision_date, status, archived_at, clinics ( country )")
    .eq("id", sdsId)
    .maybeSingle();
  if (!doc || doc.status !== "current" || doc.archived_at || !doc.product_name || !doc.revision_date) return "skipped";

  const country = doc.clinics?.country === "CA" ? "CA" : "US";
  try {
    const found = await withAiClinic(doc.clinic_id, () =>
      findSdsOnline({ product: doc.product_name!, manufacturer: doc.manufacturer, country, language: "en" })
    );
    const now = new Date().toISOString();
    const match = found.find((f) => f.product_name && sameProduct(doc.product_name!, f.product_name) && f.revision_date);
    const newer = match && isNewerRevision(doc.revision_date, match.revision_date) ? match : null;
    const update: { revision_checked_at: string; newer_version?: Json } = { revision_checked_at: now };
    if (newer) {
      const value: NewerVersion = { url: newer.url, revision_date: newer.revision_date!, publisher: newer.publisher, found_at: now };
      update.newer_version = value as unknown as Json;
    }
    const { error } = await admin.from("sds_documents").update(update).eq("id", sdsId);
    if (error) throw error;
    return newer ? "newer" : match ? "same" : "not_found";
  } catch (error) {
    // Not configured: stop quietly and retry next run. Other faults: log, and wait for the next cycle.
    if (error instanceof FinderError && error.code === "not_configured") return "skipped";
    console.error("[sds-revisions] check failed", sdsId, error instanceof Error ? error.message : error);
    await admin.from("sds_documents").update({ revision_checked_at: new Date().toISOString() }).eq("id", sdsId);
    return "failed";
  }
}

/** Cron: the confirmed SDSs due for a check (oldest first), a few per run. */
export async function runRevisionChecks(limit = 3) {
  const admin = createAdminClient();
  if (!admin) return { status: "not_configured" as const };
  const { data, error } = await admin.rpc("sds_revisions_due", { p_limit: limit, p_days: REVISION_CHECK_DAYS });
  if (error) return { status: "error" as const, error: error.message };
  const ids = (data ?? []) as string[];
  const results = { newer: 0, same: 0, not_found: 0, skipped: 0, failed: 0 };
  for (const id of ids) results[await checkRevision(id)]++;
  return { status: "done" as const, due: ids.length, ...results };
}
