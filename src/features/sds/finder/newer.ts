import type { Json } from "@/lib/supabase/database.types";

/** A newer revision found on the supplier's website (sds_documents.newer_version). */
export type NewerVersion = { url: string; revision_date: string; publisher: string | null; found_at: string };

/** Reads a stored newer_version value (null if absent or malformed). */
export function readNewerVersion(v: Json | null | undefined): NewerVersion | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const o = v as Record<string, unknown>;
  if (typeof o.url !== "string" || !o.url.startsWith("https://")) return null;
  if (typeof o.revision_date !== "string" || typeof o.found_at !== "string") return null;
  return { url: o.url, revision_date: o.revision_date, publisher: typeof o.publisher === "string" ? o.publisher : null, found_at: o.found_at };
}
