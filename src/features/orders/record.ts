import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { itemRows, orderFields } from "@/features/orders/build";
import { extractOrder, type OrderSource } from "@/features/orders/extract";
import { ScannerError } from "@/features/sds/extract";
import type { Database, Json } from "@/lib/supabase/database.types";

type Db = SupabaseClient<Database>;

/**
 * Reads an order already recorded as `processing`, stores its line items and
 * marks it ready (or failed with a message the manager can act on). Shared by
 * the upload action (member session) and the email import (service role).
 */
export async function readOrder(supabase: Db, order: { id: string; clinic_id: string }, source: OrderSource) {
  const today = new Date().toISOString().slice(0, 10);
  try {
    const { extraction, model } = await extractOrder(source);
    const rows = itemRows(extraction);
    if (!extraction.is_order_document || rows.length === 0) {
      throw new ScannerError(
        extraction.notes?.trim() || "No purchased products were found in this document. Upload an order confirmation or an invoice.",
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
    const message = error instanceof ScannerError ? error.message : "Something went wrong while reading this order. Please try again.";
    if (!(error instanceof ScannerError)) console.error("[orders] reading failed", error);
    await supabase.from("supply_orders").update({ status: "failed", error: message.slice(0, 500) }).eq("id", order.id);
    return { ok: false as const, error: message };
  }
}
