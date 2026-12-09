import "server-only";

import { generateEmergencyGuide } from "@/features/emergency/generate";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";

/** Writes the emergency guide for one confirmed SDS. Server-side only (service role). */
export async function buildEmergencyGuide(sdsId: string): Promise<"done" | "skipped" | "failed"> {
  const admin = createAdminClient();
  if (!admin) return "skipped";
  const { data: doc } = await admin
    .from("sds_documents")
    .select("id, product_name, signal_word, pictograms, hazard_statements, ppe, sections, status, archived_at, emergency_guide, clinics ( country )")
    .eq("id", sdsId)
    .maybeSingle();
  if (!doc || doc.status !== "current" || doc.archived_at || doc.emergency_guide) return "skipped";

  try {
    const { guide, model } = await generateEmergencyGuide({
      product_name: doc.product_name,
      signal_word: doc.signal_word,
      pictograms: doc.pictograms ?? [],
      hazard_statements: doc.hazard_statements,
      ppe: doc.ppe ?? [],
      sections: doc.sections,
    }, doc.clinics?.country === "CA" ? "CA" : "US");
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
  const results = { done: 0, skipped: 0, failed: 0 };
  for (const id of ids) results[await buildEmergencyGuide(id)]++;
  return { status: "done" as const, pending: ids.length, ...results };
}
