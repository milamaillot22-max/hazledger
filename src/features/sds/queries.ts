import "server-only";

import type { SdsExtraction } from "@/features/sds/schema";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";

export type SdsRow = Tables<"sds_documents">;

export type SdsDetail = Omit<SdsRow, "hazard_statements" | "ingredients" | "sections" | "confidence"> & {
  hazard_statements: SdsExtraction["hazard_statements"];
  ingredients: SdsExtraction["ingredients"];
  sections: SdsExtraction["sections"];
  confidence: Partial<SdsExtraction["confidence"]>;
};

const LIST_COLUMNS =
  "id, status, document_type, product_name, manufacturer, revision_date, signal_word, pictograms, cas_numbers, review_flags, newer_version, created_at" as const;

/** RLS restricts rows to the caller's clinics; clinicId narrows to the active one. */
export async function listSdsDocuments(clinicId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sds_documents")
    .select(LIST_COLUMNS)
    .eq("clinic_id", clinicId)
    .is("archived_at", null)
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw new Error(`Failed to load SDS library: ${error.message}`);
  return data;
}

/** Retired SDSs, kept for the 30-year record (29 CFR 1910.1020). Newest first. */
export async function listArchivedSds(clinicId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sds_documents")
    .select(
      "id, product_name, manufacturer, cas_numbers, revision_date, pictograms, signal_word, reviewed_at, archived_at, archive_reason, archive_note, last_used_on"
    )
    .eq("clinic_id", clinicId)
    .not("archived_at", "is", null)
    .order("archived_at", { ascending: false })
    .limit(2000);
  if (error) throw new Error(`Failed to load SDS archive: ${error.message}`);
  return data;
}

export type ArchivedSds = Awaited<ReturnType<typeof listArchivedSds>>[number];

/** Number of archived SDSs, for the library header. */
export async function countArchivedSds(clinicId: string) {
  const supabase = await createClient();
  const { count } = await supabase
    .from("sds_documents")
    .select("id", { count: "exact", head: true })
    .eq("clinic_id", clinicId)
    .not("archived_at", "is", null);
  return count ?? 0;
}

/** Confirmed SDSs with what a workplace (secondary-container) label needs. */
export async function listLabelData(clinicId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sds_documents")
    .select(
      "id, product_name, manufacturer, manufacturer_phone, signal_word, pictograms, hazard_statements, ppe, precautionary_statements:extraction->precautionary_statements"
    )
    .eq("clinic_id", clinicId)
    .eq("status", "current")
    .is("archived_at", null)
    .order("product_name", { ascending: true })
    .limit(500);
  if (error) throw new Error(`Failed to load label data: ${error.message}`);
  return data.map((d) => ({
    ...d,
    hazard_statements: (d.hazard_statements ?? []) as SdsExtraction["hazard_statements"],
    precautionary_statements: (Array.isArray(d.precautionary_statements) ? d.precautionary_statements : []) as SdsExtraction["precautionary_statements"],
    ppe: d.ppe ?? [],
  }));
}

export type SdsListItem = Awaited<ReturnType<typeof listSdsDocuments>>[number];

export async function getSdsDocument(id: string, clinicId: string): Promise<SdsDetail | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sds_documents")
    .select("*")
    .eq("id", id)
    .eq("clinic_id", clinicId)
    .maybeSingle();
  if (error) throw new Error(`Failed to load SDS: ${error.message}`);
  return data as SdsDetail | null;
}

/** Short-lived link to the private source file, for the review preview. */
export async function getSourceUrl(path: string): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.storage.from("sds-files").createSignedUrl(path, 60 * 10);
  return data?.signedUrl ?? null;
}
