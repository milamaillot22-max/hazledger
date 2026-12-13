import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { itemRows, orderFields } from "@/features/orders/build";
import { extractOrder, type OrderSource } from "@/features/orders/extract";
import { ScannerError } from "@/features/sds/extract";
import { withAiClinic } from "@/lib/ai-clinic";
import type { Database, Json } from "@/lib/supabase/database.types";

type Db = SupabaseClient<Database>;

const TEXT = {
  en: {
    noProducts: "No purchased products were found in this document. Upload an order confirmation or an invoice.",
    failed: "Something went wrong while reading this order. Please try again.",
  },
  fr: {
    noProducts: "Aucun produit acheté n'a été trouvé dans ce document. Téléversez une confirmation de commande ou une facture.",
    failed: "Une erreur est survenue pendant la lecture de cette commande. Veuillez réessayer.",
  },
} as const;

/**
 * Reads an order already recorded as `processing`, stores its line items and
 * marks it ready (or failed with a message the manager can act on). Shared by
 * the upload action (member session) and the email import (service role).
 *
 * language: the manager's interface language when known (upload); for an
 * emailed order, French for Québec clinics and English elsewhere.
 */
export async function readOrder(
  supabase: Db,
  order: { id: string; clinic_id: string },
  source: OrderSource,
  language?: "en" | "fr"
) {
  const today = new Date().toISOString().slice(0, 10);
  const { data: clinic } = await supabase.from("clinics").select("country, state").eq("id", order.clinic_id).maybeSingle();
  const country = clinic?.country === "CA" ? "CA" : "US";
  const lang = country === "CA" ? (language ?? (clinic?.state === "QC" ? "fr" : "en")) : "en";
  const T = TEXT[lang];
  try {
    const { extraction, model } = await withAiClinic(order.clinic_id, () => extractOrder(source, { country, language: lang }));
    const rows = itemRows(extraction);
    if (!extraction.is_order_document || rows.length === 0) {
      throw new ScannerError(
        extraction.notes?.trim() || T.noProducts,
        "unreadable"
      );
    }
    const { error: itemsError } = await supabase
      .from("supply_order_items")
      .insert(rows.map((r) => ({ ...r, order_id: order.id, clinic_id: order.clinic_id })));
    if (itemsError) throw new Error(itemsError.message);

    const { error } = await supabase
      .from("supply_orders")
      .update({ status: "ready", ...orderFields(extraction, today), extraction: extraction as unknown as Json, extraction_model: model, error: null })
      .eq("id", order.id);
    if (error) throw new Error(error.message);
    return { ok: true as const, items: rows.length };
  } catch (error) {
    const message =
      error instanceof ScannerError && error.code !== "not_configured" && error.code !== "api_error" ? error.message : T.failed;
    // A configuration or upstream fault must reach the logs: the customer only
    // sees a generic "unavailable" message.
    if (!(error instanceof ScannerError) || error.code === "not_configured" || error.code === "api_error") {
      console.error("[orders] reading failed", error instanceof ScannerError ? `${error.code}: ${error.message}` : error);
    }
    await supabase.from("supply_orders").update({ status: "failed", error: message.slice(0, 500) }).eq("id", order.id);
    return { ok: false as const, error: message };
  }
}
