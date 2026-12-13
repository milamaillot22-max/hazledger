import "server-only";

import { generateEmergencyGuide } from "@/features/emergency/generate";
import { ScannerError } from "@/features/sds/extract";
import { withAiClinic } from "@/lib/ai-clinic";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";

/** Writes the emergency guide for one confirmed SDS. Server-side only (service role). */
export async function buildEmergencyGuide(sdsId: string): Promise<"done" | "skipped" | "failed" | "outage"> {
  const admin = createAdminClient();
  if (!admin) return "skipped";
  const { data: doc } = await admin
    .from("sds_documents")
    .select("id, clinic_id, product_name, signal_word, pictograms, hazard_statements, ppe, sections, status, archived_at, emergency_guide, clinics ( country )")
    .eq("id", sdsId)
    .maybeSingle();
  if (!doc || doc.status !== "current" || doc.archived_at || doc.emergency_guide) return "skipped";

  try {
    const { guide, model } = await withAiClinic(doc.clinic_id, () => generateEmergencyGuide({
      product_name: doc.product_name,
      signal_word: doc.signal_word,
      pictograms: doc.pictograms ?? [],
      hazard_statements: doc.hazard_statements,
      ppe: doc.ppe ?? [],
      sections: doc.sections,
    }, doc.clinics?.country === "CA" ? "CA" : "US"));
    const { error } = await admin
      .from("sds_documents")
      .update({
        emergency_guide: guide as unknown as Json,
        emergency_guide_at: new Date().toISOString(),
        emergency_guide_model: model,
      })
      .eq("id", sdsId)
      .is("emergency_guide", null);
    if (error) throw error;
    return "done";
  } catch (error) {
    console.error("[emergency] guide failed", sdsId, error instanceof Error ? error.message : error);
    // Our outage (API down, no credits, no key): not the SDS's fault, try again later.
    if (error instanceof ScannerError && (error.code === "api_error" || error.code === "not_configured")) return "outage";
    // Declined or rejected by our checks: wait 24 h before the next try, give up after 3 (see emergency_guides_pending).
    const { data: row } = await admin.from("sds_documents").select("emergency_guide_failures").eq("id", sdsId).maybeSingle();
    await admin
      .from("sds_documents")
      .update({ emergency_guide_failures: (row?.emergency_guide_failures ?? 0) + 1, emergency_guide_failed_at: new Date().toISOString() })
      .eq("id", sdsId);
    return "failed";
  }
}

/** Cron backfill: guides for confirmed SDSs that have none yet (live clinics only). */
export async function runEmergencyGuides(limit = 8) {
  const admin = createAdminClient();
  if (!admin) return { status: "not_configured" as const };
  const { data, error } = await admin.rpc("emergency_guides_pending", { p_limit: limit });
  if (error) return { status: "error" as const, error: error.message };
  const ids = (data ?? []) as string[];
  const results = { done: 0, skipped: 0, failed: 0, outage: 0 };
  for (const id of ids) {
    const r = await buildEmergencyGuide(id);
    results[r]++;
    if (r === "outage") break; // no point paying for, or hammering, the rest of the batch
  }
  return { status: "done" as const, pending: ids.length, ...results };
}
