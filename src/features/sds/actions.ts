"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";

import { routes } from "@/config/site";
import { canAddSds } from "@/features/billing/entitlement";
import { buildEmergencyGuide } from "@/features/emergency/run";
import { getBillingState } from "@/features/billing/server";
import { extractSds, ScannerError, SDS_EXTRACTION_MODEL } from "@/features/sds/extract";
import { normalizeExtraction } from "@/features/sds/normalize";
import { ACCEPTED_MIME_TYPES, ARCHIVE_REASONS, GHS_CODES, MAX_UPLOAD_BYTES } from "@/features/sds/schema";
import { requireClinic } from "@/lib/auth/dal";
import { getMessages } from "@/lib/i18n/locale";
import type { Json } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

const EDITOR_ROLES = new Set(["owner", "admin"]);

async function requireEditor() {
  const ctx = await requireClinic();
  const { locale, t } = await getMessages();
  if (!EDITOR_ROLES.has(ctx.clinic.role)) throw new Error(t.sdsErrors.editorsOnly);
  return { ...ctx, locale, t };
}

const uploadSchema = z.object({
  path: z.string().min(1).max(300),
  name: z.string().max(255).optional(),
  size: z.number().int().positive().max(MAX_UPLOAD_BYTES),
  mime: z.enum(ACCEPTED_MIME_TYPES),
});

export type ScanResult = { ok: true; id: string } | { ok: false; id?: string; error: string };

/**
 * Called after the browser uploaded the file to `sds-files/<clinic_id>/…`.
 * Creates the record, runs the AI extraction, stores the result for review.
 */
export async function processSdsUpload(input: z.input<typeof uploadSchema>): Promise<ScanResult> {
  const { clinic, locale, t } = await requireEditor();
  const e = t.sdsErrors;
  const parsed = uploadSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: e.cantScan };
  const { path, name, size, mime } = parsed.data;

  // Plan gate: no plan, ended subscription, trial cap (15 SDSs), Starter limits.
  const billing = await getBillingState(clinic.id);
  const check = canAddSds(billing.entitlement, billing.usage, t.entitlement);
  if (!check.allowed) return { ok: false, error: check.message };

  // The path must live in the active clinic's folder (storage RLS enforces it too).
  if (!path.startsWith(`${clinic.id}/`) || path.includes("..")) {
    return { ok: false, error: e.badLocation };
  }

  const supabase = await createClient();
  const { data: row, error: insertError } = await supabase
    .from("sds_documents")
    .insert({
      clinic_id: clinic.id,
      source_path: path,
      source_name: name ?? null,
      source_mime: mime,
      source_size: size,
      status: "processing",
      extraction_model: SDS_EXTRACTION_MODEL,
    })
    .select("id")
    .single();
  if (insertError || !row) return { ok: false, error: e.cantCreate };

  try {
    const { data: file, error: downloadError } = await supabase.storage.from("sds-files").download(path);
    if (downloadError || !file) throw new ScannerError(e.cantRead, "unreadable");

    const bytes = Buffer.from(await file.arrayBuffer());
    // Canadian clinics: WHMIS context; summaries and review notes in the reviewer's language.
    const country = clinic.country === "CA" ? "CA" : "US";
    const language = country === "CA" && locale === "fr" ? "fr" : "en";
    const { extraction, model } = await extractSds(bytes, mime, { country, language });
    const n = normalizeExtraction(extraction, new Date(), language);

    const { error: updateError } = await supabase
      .from("sds_documents")
      .update({
        status: "needs_review",
        document_type: n.document_type,
        product_name: n.product_name,
        manufacturer: n.manufacturer,
        manufacturer_phone: n.manufacturer_phone,
        emergency_phone: n.emergency_phone,
        recommended_use: n.recommended_use,
        revision_date: n.revision_date,
        signal_word: n.signal_word,
        pictograms: n.pictograms,
        cas_numbers: n.cas_numbers,
        hazard_statements: n.hazard_statements as Json,
        ingredients: n.ingredients as Json,
        ppe: n.ppe,
        sections: n.sections as Json,
        confidence: n.confidence as Json,
        review_flags: n.review_flags,
        extraction: extraction as unknown as Json,
        extraction_model: model,
        error: null,
      })
      .eq("id", row.id);
    if (updateError) throw new Error(updateError.message);

    return { ok: true, id: row.id };
  } catch (error) {
    const message =
      error instanceof ScannerError
        ? error.message === e.cantRead || (locale === "en" && error.code !== "not_configured" && error.code !== "api_error")
          ? error.message
          : (e.scanner[error.code] ?? e.generic)
        : e.generic;
    // A configuration or upstream fault must reach the logs: the customer only
    // sees a generic "unavailable" message.
    if (!(error instanceof ScannerError) || error.code === "not_configured" || error.code === "api_error") {
      console.error("[sds] extraction failed", error instanceof ScannerError ? `${error.code}: ${error.message}` : error);
    }
    await supabase.from("sds_documents").update({ status: "failed", error: message }).eq("id", row.id);
    return { ok: false, id: row.id, error: message };
  }
}

const reviewSchema = z.object({
  id: z.uuid(),
  product_name: z.string().trim().min(1, "product_required").max(200),
  manufacturer: z.string().trim().max(200).optional(),
  emergency_phone: z.string().trim().max(60).optional(),
  revision_date: z.union([z.iso.date(), z.literal("")]).optional(),
  signal_word: z.enum(["Danger", "Warning", ""]).optional(),
  pictograms: z.array(z.enum(GHS_CODES)),
  cas_numbers: z.string().max(1000).optional(),
});

export type ReviewState = { status: "idle" | "error"; message?: string };

export async function confirmSdsReview(_prev: ReviewState, formData: FormData): Promise<ReviewState> {
  const { user, clinic, t } = await requireEditor();
  const e = t.sdsErrors;
  const parsed = reviewSchema.safeParse({
    id: formData.get("id"),
    product_name: formData.get("product_name"),
    manufacturer: formData.get("manufacturer") ?? undefined,
    emergency_phone: formData.get("emergency_phone") ?? undefined,
    revision_date: formData.get("revision_date") ?? undefined,
    signal_word: formData.get("signal_word") ?? undefined,
    pictograms: formData.getAll("pictograms"),
    cas_numbers: formData.get("cas_numbers") ?? undefined,
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { status: "error", message: issue?.message === "product_required" ? e.productRequired : e.checkFields };
  }
  const v = parsed.data;
  const cas = (v.cas_numbers ?? "")
    .split(/[\s,;]+/)
    .map((c) => c.trim())
    .filter(Boolean);

  const supabase = await createClient();
  const { error } = await supabase
    .from("sds_documents")
    .update({
      status: "current",
      product_name: v.product_name,
      manufacturer: v.manufacturer || null,
      emergency_phone: v.emergency_phone || null,
      revision_date: v.revision_date || null,
      signal_word: v.signal_word || null,
      pictograms: v.pictograms,
      cas_numbers: [...new Set(cas)],
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", v.id)
    .eq("clinic_id", clinic.id)
    .in("status", ["needs_review", "current"])
    .is("archived_at", null);
  if (error) return { status: "error", message: e.cantSaveReview };

  // Prepare the team QR emergency steps for this product without delaying the redirect.
  after(() => buildEmergencyGuide(v.id));
  redirect(`${routes.sdsLibrary}?saved=1`);
}

/**
 * Deletes a scan that was never confirmed (mistake, failed or duplicate scan).
 * Confirmed SDSs are archived instead; the database refuses to delete them.
 */
export async function deleteSdsDocument(formData: FormData) {
  const { clinic } = await requireEditor();
  const id = z.uuid().parse(formData.get("id"));
  const supabase = await createClient();
  const { data: deleted } = await supabase
    .from("sds_documents")
    .delete()
    .eq("id", id)
    .eq("clinic_id", clinic.id)
    .in("status", ["processing", "needs_review", "failed"])
    .select("source_path");
  const path = deleted?.[0]?.source_path;
  if (path) await supabase.storage.from("sds-files").remove([path]);
  redirect(routes.sdsLibrary);
}

const archiveSchema = z.object({
  id: z.uuid(),
  reason: z.enum(Object.keys(ARCHIVE_REASONS) as [keyof typeof ARCHIVE_REASONS, ...(keyof typeof ARCHIVE_REASONS)[]], {
    error: "choose_reason",
  }),
  last_used_on: z.union([z.iso.date(), z.literal("")]).optional(),
  note: z.string().trim().max(500, "note_too_long").optional(),
});

export type ArchiveState = { status: "idle" | "error"; message?: string };

/**
 * Retires a confirmed SDS: it leaves the library, labels and team QR view,
 * and is kept in the archive for 30 years (29 CFR 1910.1020).
 */
export async function archiveSdsDocument(_prev: ArchiveState, formData: FormData): Promise<ArchiveState> {
  const { user, clinic, t } = await requireEditor();
  const e = t.sdsErrors;
  const parsed = archiveSchema.safeParse({
    id: formData.get("id"),
    reason: formData.get("reason") ?? undefined,
    last_used_on: formData.get("last_used_on") ?? undefined,
    note: formData.get("note") ?? undefined,
  });
  if (!parsed.success) {
    const code = parsed.error.issues[0]?.message;
    const message = code === "choose_reason" ? e.chooseReason : code === "note_too_long" ? e.noteTooLong : e.checkForm;
    return { status: "error", message };
  }
  const v = parsed.data;
  const today = new Date().toISOString().slice(0, 10);
  if (v.last_used_on && v.last_used_on > today) {
    return { status: "error", message: e.futureDate };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sds_documents")
    .update({
      archived_at: new Date().toISOString(),
      archived_by: user.id,
      archive_reason: v.reason,
      archive_note: v.note || null,
      last_used_on: v.last_used_on || today,
    })
    .eq("id", v.id)
    .eq("clinic_id", clinic.id)
    .eq("status", "current")
    .is("archived_at", null)
    .select("id");
  if (error || !data?.length) return { status: "error", message: e.cantArchive };

  redirect(`${routes.sdsLibrary}?archived=1`);
}

/** Puts an archived SDS back in the active library (product back in use). */
export async function restoreSdsDocument(formData: FormData) {
  const { clinic } = await requireEditor();
  const id = z.uuid().parse(formData.get("id"));
  const supabase = await createClient();
  await supabase
    .from("sds_documents")
    .update({
      archived_at: null,
      archived_by: null,
      archive_reason: null,
      archive_note: null,
      last_used_on: null,
    })
    .eq("id", id)
    .eq("clinic_id", clinic.id)
    .not("archived_at", "is", null);
  redirect(`${routes.sdsLibrary}/${id}?restored=1`);
}
