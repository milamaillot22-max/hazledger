/**
 * Turns the model's reading of an order into database rows. Pure, tested in
 * tests/orders.test.ts.
 */

import { MAX_ORDER_ITEMS, type OrderExtraction } from "./schema.ts";

const clip = (s: string | null | undefined, max: number) => {
  const t = s?.replace(/\s+/g, " ").trim();
  return t ? t.slice(0, max) : null;
};

/** A real calendar date, not in the future by more than a day, not before 2000. */
export function cleanOrderDate(raw: string | null, today: string): string | null {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const d = new Date(`${raw}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== raw) return null;
  const max = new Date(Date.parse(`${today}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  if (raw > max || raw < "2000-01-01") return null;
  return raw;
}

export function orderFields(x: OrderExtraction, today: string) {
  return {
    supplier: clip(x.supplier, 120),
    order_number: clip(x.order_number, 80),
    order_date: cleanOrderDate(x.order_date, today),
  };
}

export function itemRows(x: OrderExtraction) {
  if (!x.is_order_document) return [];
  return x.items
    .map((it) => ({
      description: clip(it.description, 500),
      product_name: clip(it.product_name, 200),
      manufacturer: clip(it.manufacturer, 120),
      supplier_sku: clip(it.supplier_sku, 80),
      quantity: clip(it.quantity, 60),
      suggestion: it.suggestion,
      suggestion_reason: clip(it.reason, 300),
    }))
    .filter((it): it is typeof it & { description: string } => it.description !== null)
    .slice(0, MAX_ORDER_ITEMS)
    .map((it, position) => ({ ...it, position }));
}
