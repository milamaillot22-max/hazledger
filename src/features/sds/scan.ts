import "server-only";

import { extractSds, ScannerError, SDS_EXTRACTION_MODEL } from "@/features/sds/extract";
import { normalizeExtraction } from "@/features/sds/normalize";
import type { AcceptedMimeType } from "@/features/sds/schema";
import { sameProduct } from "@/features/orders/match";
import { withAiClinic } from "@/lib/ai-clinic";
import type { ActiveClinic } from "@/lib/auth/dal";
import type { Messages, UiLocale } from "@/lib/i18n/messages";
import type { Json } from "@/lib/supabase/database.types";
import type { createClient } from "@/lib/supabase/server";

export type ScanResult = { ok: true; id: string } | { ok: false; id?: string; error: string };

type StoredFile = {
  path: string;
  name: string | null;
  size: number;
  mime: AcceptedMimeType;
  /** Where the file was downloaded from (SDS finder), shown to the reviewer. */
  sourceUrl?: string | null;
  /** The product the manager asked for (SDS finder): a different name on the document is flagged. */
  expectedProduct?: string | null;
};

/**
 * Creates the SDS record for a file already stored in `sds-files/<clinic_id>/…`,
 * runs the AI extraction and stores the result for human review. Callers check
 * the editor role, the plan and the path first.
 */
export async function scanStoredFile(
  supabase: Awaited<ReturnType<typeof createClient>>,
  ctx: { clinic: ActiveClinic; locale: UiLocale; t: Messages },
  file: StoredFile
): Promise<ScanResult> {
  const { clinic, locale, t } = ctx;
  const e = t.sdsErrors;
  const { path, name, size, mime } = file;

  const { data: row, error: insertError } = await supabase
    .from("sds_documents")
    .insert({
      clinic_id: clinic.id,
      source_path: path,
      source_name: name ?? null,
      source_mime: mime,
      source_size: size,
      source_url: file.sourceUrl ?? null,
      status: "processing",
      extraction_model: SDS_EXTRACTION_MODEL,
    })
    .select("id")
    .single();
  if (insertError || !row) return { ok: false, error: e.cantCreate };

  try {
    const { data: blob, error: downloadError } = await supabase.storage.from("sds-files").download(path);
    if (downloadError || !blob) throw new ScannerError(e.cantRead, "unreadable");

    const bytes = Buffer.from(await blob.arrayBuffer());
    // Canadian clinics: WHMIS context; summaries and review notes in the reviewer's language.
    const country = clinic.country === "CA" ? "CA" : "US";
    const language = country === "CA" && locale === "fr" ? "fr" : "en";
    const { extraction, model } = await withAiClinic(clinic.id, () => extractSds(bytes, mime, { country, language }));
    const n = normalizeExtraction(extraction, new Date(), language);

    const flags = [...n.review_flags];
    if (file.sourceUrl) {
      const host = new URL(file.sourceUrl).hostname;
      flags.unshift(t.finder.foundFlag(host));
      if (file.expectedProduct && (!n.product_name || !sameProduct(file.expectedProduct, n.product_name))) {
        flags.unshift(t.finder.mismatchFlag(file.expectedProduct, n.product_name ?? "—"));
      }
    }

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
        review_flags: [...new Set(flags)],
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
