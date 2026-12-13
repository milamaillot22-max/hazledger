"use server";

import { z } from "zod";

import { canAddSds, hasFeature } from "@/features/billing/entitlement";
import { getBillingState } from "@/features/billing/server";
import type { LibraryDoc } from "@/features/orders/match";
import { ScannerError } from "@/features/sds/extract";
import { ACCEPTED_MIME_TYPES, MAX_UPLOAD_BYTES } from "@/features/sds/schema";
import { withAiClinic } from "@/lib/ai-clinic";
import { requireClinic } from "@/lib/auth/dal";
import { getMessages } from "@/lib/i18n/locale";
import { createClient } from "@/lib/supabase/server";

import { extractShelf } from "./extract";
import { shelfRows, type ShelfRow } from "./match";
import { MAX_SHELF_PHOTOS, SHELF_FOLDER } from "./schema";

const IMAGE_TYPES = ACCEPTED_MIME_TYPES.filter((m) => m.startsWith("image/")) as ["image/jpeg", "image/png", "image/webp"];

const inputSchema = z.object({
  photos: z
    .array(z.object({ path: z.string().min(1).max(300), size: z.number().int().positive().max(MAX_UPLOAD_BYTES), mime: z.enum(IMAGE_TYPES) }))
    .min(1)
    .max(MAX_SHELF_PHOTOS),
});

export type ShelfResult = { ok: true; rows: ShelfRow[]; notes: string | null } | { ok: false; error: string };

/**
 * Reads the photos the browser uploaded to `sds-files/<clinic>/shelf/…`, lists
 * the containers, matches them against the SDS library, then deletes the
 * photos: they are only needed for this check.
 */
export async function analyzeShelf(input: z.input<typeof inputSchema>): Promise<ShelfResult> {
  const { clinic } = await requireClinic();
  const { t } = await getMessages();
  const m = t.shelf;
  if (clinic.role !== "owner" && clinic.role !== "admin") return { ok: false, error: t.sdsErrors.editorsOnly };
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: m.badPhotos };
  const prefix = `${clinic.id}/${SHELF_FOLDER}/`;
  if (parsed.data.photos.some((p) => !p.path.startsWith(prefix) || p.path.includes(".."))) return { ok: false, error: t.sdsErrors.badLocation };

  // Same gate as a scan (plan live, monthly scans), without the library size cap: nothing is added here.
  const billing = await getBillingState(clinic.id);
  if (!hasFeature(billing.entitlement, "shelfScan")) return { ok: false, error: t.upgrade.error(t.billing.planNames.pro) };
  const check = canAddSds(billing.entitlement, { sdsCount: 0, scansThisMonth: billing.usage.scansThisMonth }, t.entitlement);
  if (!check.allowed) return { ok: false, error: check.message };

  const supabase = await createClient();
  const paths = parsed.data.photos.map((p) => p.path);
  try {
    const photos = await Promise.all(
      parsed.data.photos.map(async (p) => {
        const { data, error } = await supabase.storage.from("sds-files").download(p.path);
        if (error || !data) throw new ScannerError(m.badPhotos, "unreadable");
        return { bytes: Buffer.from(await data.arrayBuffer()), mime: p.mime };
      })
    );
    const country = clinic.country === "CA" ? "CA" : "US";
    const [{ extraction }, library] = await Promise.all([
      withAiClinic(clinic.id, () => extractShelf(photos, country)),
      supabase.from("sds_documents").select("id, product_name, status, archived_at").eq("clinic_id", clinic.id).neq("status", "failed").limit(5000),
    ]);
    if (library.error) throw new Error(library.error.message);
    return { ok: true, rows: shelfRows(extraction.products, library.data as LibraryDoc[]), notes: extraction.notes };
  } catch (error) {
    if (!(error instanceof ScannerError) || error.code === "not_configured" || error.code === "api_error") {
      console.error("[shelf] scan failed", error instanceof Error ? error.message : error);
    }
    const code = error instanceof ScannerError ? error.code : "generic";
    return { ok: false, error: code === "incomplete" ? m.tooMany : code === "unreadable" ? m.badPhotos : code === "refused" ? m.refused : m.unavailable };
  } finally {
    await supabase.storage.from("sds-files").remove(paths);
  }
}
