import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { summarizeOrders, type LibraryDoc, type OrderItem } from "@/features/orders/match";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

type Db = SupabaseClient<Database>;

export type OrderRow = {
  id: string;
  source: string;
  status: string;
  supplier: string | null;
  order_number: string | null;
  order_date: string | null;
  file_name: string | null;
  email_subject: string | null;
  error: string | null;
  created_at: string;
};

export type OrderItemRow = OrderItem & {
  order_id: string;
  position: number;
  supplier_sku: string | null;
  quantity: string | null;
  suggestion_reason: string | null;
  created_at: string;
};

export async function loadOrderItems(supabase: Db, clinicId: string) {
  const [items, library] = await Promise.all([
    supabase
      .from("supply_order_items")
      .select("id, order_id, position, description, product_name, manufacturer, supplier_sku, quantity, suggestion, suggestion_reason, decision, sds_id, created_at")
      .eq("clinic_id", clinicId)
      .order("created_at", { ascending: false })
      .order("position")
      .limit(3000),
    supabase.from("sds_documents").select("id, product_name, status, archived_at").eq("clinic_id", clinicId).neq("status", "failed").limit(5000),
  ]);
  if (items.error) throw new Error(`Failed to load order items: ${items.error.message}`);
  if (library.error) throw new Error(`Failed to load the SDS library: ${library.error.message}`);
  return { items: items.data as OrderItemRow[], library: library.data as LibraryDoc[] };
}

/** For the readiness check and the Monday email. */
export async function loadOrdersSummary(supabase: Db, clinicId: string) {
  const { items, library } = await loadOrderItems(supabase, clinicId);
  return summarizeOrders(items, library);
}

export async function getOrdersPage(clinicId: string) {
  const supabase = await createClient();
  const [orders, clinic, data] = await Promise.all([
    supabase
      .from("supply_orders")
      .select("id, source, status, supplier, order_number, order_date, file_name, email_subject, error, created_at")
      .eq("clinic_id", clinicId)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("clinics").select("orders_inbox_token").eq("id", clinicId).single(),
    loadOrderItems(supabase, clinicId),
  ]);
  if (orders.error) throw new Error(`Failed to load orders: ${orders.error.message}`);
  return { orders: orders.data as OrderRow[], inboxToken: clinic.data?.orders_inbox_token ?? null, ...data };
}
