"use server";

import { randomUUID } from "node:crypto";

import { redirect } from "next/navigation";
import { z } from "zod";

import { routes } from "@/config/site";
import { canAddSds, hasFeature } from "@/features/billing/entitlement";
import { getBillingState } from "@/features/billing/server";
import { scanStoredFile } from "@/features/sds/scan";
import { withAiClinic } from "@/lib/ai-clinic";
import { requireClinic } from "@/lib/auth/dal";
import { getMessages } from "@/lib/i18n/locale";
import { createClient } from "@/lib/supabase/server";

import { DownloadError, downloadPdf } from "./download";
import type { FoundSds } from "./parse";
import { FinderError, findSdsOnline } from "./search";
import { safeHttpsUrl } from "./url-safety";

const EDITOR_ROLES = new Set(["owner", "admin"]);

async function requireEditor() {
  const ctx = await requireClinic();
  const { locale, t } = await getMessages();
  if (!EDITOR_ROLES.has(ctx.clinic.role)) throw new Error(t.sdsErrors.editorsOnly);
  return { ...ctx, locale, t };
}

export type FinderState =
  | { status: "idle" }
  | { status: "results"; product: string; manufacturer: string; candidates: FoundSds[] }
  | { status: "none"; product: string; manufacturer: string }
  | { status: "error"; message: string };

const searchSchema = z.object({
  product: z.string().trim().min(2).max(200),
  manufacturer: z.string().trim().max(200).optional().default(""),
});

/** Step 1: search the web for the official SDS. Nothing is downloaded or stored yet. */
export async function searchSdsAction(_prev: FinderState, formData: FormData): Promise<FinderState> {
  const { clinic, locale, t } = await requireEditor();
  const m = t.finder;
  const parsed = searchSchema.safeParse({ product: formData.get("product"), manufacturer: formData.get("manufacturer") ?? "" });
  if (!parsed.success) return { status: "error", message: m.productRequired };

  const billing = await getBillingState(clinic.id);
  if (!hasFeature(billing.entitlement, "sdsFinder")) return { status: "error", message: t.upgrade.error(t.billing.planNames.pro) };
  const check = canAddSds(billing.entitlement, billing.usage, t.entitlement);
  if (!check.allowed) return { status: "error", message: check.message };

  const { product, manufacturer } = parsed.data;
  const country = clinic.country === "CA" ? "CA" : "US";
  try {
    const candidates = await withAiClinic(clinic.id, () =>
      findSdsOnline({ product, manufacturer: manufacturer || null, country, language: country === "CA" && locale === "fr" ? "fr" : "en" })
    );
    return candidates.length > 0 ? { status: "results", product, manufacturer, candidates } : { status: "none", product, manufacturer };
  } catch (error) {
    if (!(error instanceof FinderError) || error.code !== "refused") {
      console.error("[sds-finder] search failed", error instanceof Error ? error.message : error);
    }
    return { status: "error", message: error instanceof FinderError && error.code === "refused" ? m.refused : m.unavailable };
  }
}

export type ImportState = { status: "idle" } | { status: "error"; message: string };

const importSchema = z.object({
  url: z.string().max(2000),
  product: z.string().trim().max(200).optional().default(""),
  /** A newer revision of this SDS (revision alert): the alert is cleared once the import worked. */
  replaces: z.union([z.uuid(), z.literal("")]).optional().default(""),
});

/** Step 2: download the chosen PDF, store it privately and scan it for review. */
export async function importFoundSdsAction(_prev: ImportState, formData: FormData): Promise<ImportState> {
  const { clinic, locale, t } = await requireEditor();
  const m = t.finder;
  const parsed = importSchema.safeParse({ url: formData.get("url"), product: formData.get("product") ?? "", replaces: formData.get("replaces") ?? "" });
  if (!parsed.success || !safeHttpsUrl(parsed.data.url)) return { status: "error", message: m.badLink };

  const billing = await getBillingState(clinic.id);
  if (!hasFeature(billing.entitlement, "sdsFinder")) return { status: "error", message: t.upgrade.error(t.billing.planNames.pro) };
  const check = canAddSds(billing.entitlement, billing.usage, t.entitlement);
  if (!check.allowed) return { status: "error", message: check.message };

  let file: { bytes: Buffer; url: string };
  try {
    file = await downloadPdf(parsed.data.url);
  } catch (error) {
    const code = error instanceof DownloadError ? error.code : "network";
    if (!(error instanceof DownloadError)) console.error("[sds-finder] download failed", error);
    return { status: "error", message: code === "not_pdf" ? m.notPdf : code === "too_large" ? m.tooLarge : code === "blocked" ? m.badLink : m.downloadFailed };
  }

  const supabase = await createClient();
  const path = `${clinic.id}/${randomUUID()}.pdf`;
  const { error: uploadError } = await supabase.storage
    .from("sds-files")
    .upload(path, file.bytes, { contentType: "application/pdf", upsert: false });
  if (uploadError) return { status: "error", message: m.downloadFailed };

  const name = decodeURIComponent(new URL(file.url).pathname.split("/").pop() || "sds.pdf").slice(0, 255);
  const result = await scanStoredFile(supabase, { clinic, locale, t }, {
    path,
    name,
    size: file.bytes.length,
    mime: "application/pdf",
    sourceUrl: file.url,
    expectedProduct: parsed.data.product || null,
  });
  if (!result.ok) {
    if (result.id) redirect(`${routes.sdsLibrary}/${result.id}`);
    return { status: "error", message: result.error };
  }
  if (parsed.data.replaces) {
    await supabase.from("sds_documents").update({ newer_version: null }).eq("id", parsed.data.replaces).eq("clinic_id", clinic.id);
  }
  redirect(`${routes.sdsLibrary}/${result.id}`);
}

/** The manager has looked at a revision alert and keeps the current SDS. */
export async function dismissNewerVersion(formData: FormData) {
  const { clinic } = await requireEditor();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  const supabase = await createClient();
  await supabase.from("sds_documents").update({ newer_version: null }).eq("id", id.data).eq("clinic_id", clinic.id);
  redirect(`${routes.sdsLibrary}/${id.data}`);
}
