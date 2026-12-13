import { test } from "node:test";
import assert from "node:assert/strict";

import { cleanOrderDate, itemRows, orderFields } from "../src/features/orders/build.ts";
import {
  findInLibrary,
  inboxAddress,
  itemState,
  nameTokens,
  sameProduct,
  sdsSearchUrl,
  summarizeOrders,
  tokenFromRecipients,
  type LibraryDoc,
  type OrderItem,
} from "../src/features/orders/match.ts";
import { evaluateReadiness, type ReadinessInput } from "../src/features/readiness/evaluate.ts";
import { RULES } from "../src/features/readiness/rules.ts";

test("product names match across sizes, packs and catalog numbers", () => {
  assert.ok(sameProduct("CaviCide", "CaviCide Surface Disinfectant 24 oz"));
  assert.ok(sameProduct("Opti-Cide3", "OPTI-CIDE3 RTU 24oz spray 12/cs"));
  assert.ok(sameProduct("Cavicide 1 gal", "CaviCide"));
  assert.ok(sameProduct("Henry Schein 1012345 Cavicide", "CaviCide®"));
  assert.ok(sameProduct("Isoflurane, USP 250 mL", "Isoflurane USP"));
});

test("different products never match", () => {
  assert.equal(sameProduct("CaviWipes", "CaviWipes1"), false);
  assert.equal(sameProduct("CaviWipes", "CaviCide"), false);
  assert.equal(sameProduct("Disinfectant spray", "Lysol Disinfectant Spray"), false, "generic words alone identify nothing");
  assert.equal(sameProduct("3", "Opti-Cide 3"), false);
  assert.equal(sameProduct("", "CaviCide"), false);
  assert.deepEqual(nameTokens("Wipes, 160 ct"), []);
});

const lib: LibraryDoc[] = [
  { id: "s1", product_name: "CaviCide", status: "current", archived_at: null },
  { id: "s2", product_name: "Opti-Cide3", status: "needs_review", archived_at: null },
  { id: "s3", product_name: "Old Etchant", status: "current", archived_at: "2026-01-01T00:00:00Z" },
];
const item = (over: Partial<OrderItem> = {}): OrderItem => ({
  id: "i1",
  description: "CAVICIDE 24OZ SPRAY",
  product_name: "CaviCide",
  manufacturer: "Metrex",
  suggestion: "chemical",
  decision: "needs_sds",
  sds_id: null,
  ...over,
});

test("library lookup prefers confirmed SDSs and ignores archived ones", () => {
  assert.equal(findInLibrary(["CaviCide 24 oz"], lib)?.id, "s1");
  assert.equal(findInLibrary(["Opti-Cide3"], lib)?.id, "s2");
  assert.equal(findInLibrary(["Old Etchant"], lib), null);
  assert.equal(findInLibrary([null, ""], lib), null);
});

test("each ordered line gets the state the manager must act on", () => {
  assert.equal(itemState(item({ decision: null }), lib).state, "to_review");
  assert.equal(itemState(item({ decision: "not_hazardous" }), lib).state, "not_hazardous");
  assert.equal(itemState(item(), lib).state, "covered");
  assert.equal(itemState(item({ product_name: "Opti-Cide3", description: "OPTI-CIDE3" }), lib).state, "sds_in_review");
  assert.equal(itemState(item({ product_name: "Etch-Rite 38%", description: "ETCH-RITE" }), lib).state, "sds_missing");
  assert.equal(itemState(item({ product_name: "Old Etchant", description: "OLD ETCHANT" }), lib).state, "sds_missing", "archived SDS does not cover a new purchase");
  // A manual link wins over name matching.
  assert.equal(itemState(item({ product_name: "Unknown blue liquid", description: "X", sds_id: "s1" }), lib).state, "covered");
});

test("summary counts what is left and lists missing SDSs once", () => {
  const s = summarizeOrders(
    [
      item({ id: "a", decision: null }),
      item({ id: "b", product_name: "Etch-Rite", description: "ETCH-RITE" }),
      item({ id: "c", product_name: "Etch-Rite", description: "ETCH-RITE 2/cs" }),
      item({ id: "d", product_name: "Opti-Cide3", description: "OPTI-CIDE3" }),
      item({ id: "e", decision: "not_hazardous", product_name: "Nitrile gloves" }),
    ],
    lib
  );
  assert.deepEqual(s, { total: 5, toReview: 1, sdsInReview: 1, sdsMissing: ["Etch-Rite"] });
});

test("order rows: cleaned, positioned, nothing kept from a non-order document", () => {
  const x = {
    is_order_document: true,
    supplier: "  Henry   Schein ",
    order_number: "123",
    order_date: "2026-12-03",
    notes: null,
    items: [
      { description: " CAVICIDE 24OZ ", product_name: "CaviCide", manufacturer: "Metrex", supplier_sku: "1012345", quantity: "2 EA", suggestion: "chemical" as const, reason: "Disinfectant." },
      { description: "   ", product_name: null, manufacturer: null, supplier_sku: null, quantity: null, suggestion: "unsure" as const, reason: "" },
      { description: "Nitrile gloves M", product_name: "Nitrile gloves", manufacturer: null, supplier_sku: null, quantity: "1 BX", suggestion: "not_chemical" as const, reason: "Article." },
    ],
  };
  const rows = itemRows(x);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows.map((r) => [r.position, r.description]), [[0, "CAVICIDE 24OZ"], [1, "Nitrile gloves M"]]);
  assert.deepEqual(orderFields(x, "2026-12-09"), { supplier: "Henry Schein", order_number: "123", order_date: "2026-12-03" });
  assert.deepEqual(itemRows({ ...x, is_order_document: false }), []);
});

test("order dates must be real and not in the future", () => {
  assert.equal(cleanOrderDate("2026-02-30", "2026-12-09"), null);
  assert.equal(cleanOrderDate("2027-01-01", "2026-12-09"), null);
  assert.equal(cleanOrderDate("12/03/2026", "2026-12-09"), null);
  assert.equal(cleanOrderDate("2026-12-10", "2026-12-09"), "2026-12-10", "a day ahead is allowed (time zones)");
});

test("forwarding address carries the clinic token and is read back from any recipient", () => {
  assert.equal(inboxAddress("orders@gethazledger.com", "abc123def456"), "orders+abc123def456@gethazledger.com");
  assert.equal(tokenFromRecipients("orders@gethazledger.com", ["someone@clinic.com", "Orders+ABC123DEF456@GetHazLedger.com"]), "abc123def456");
  assert.equal(tokenFromRecipients("orders@gethazledger.com", ["orders+abc@gethazledger.com"]), null, "malformed token");
  assert.equal(tokenFromRecipients("orders@gethazledger.com", ["orders+abc123def456@evil.com"]), null, "other domain");
  assert.equal(tokenFromRecipients("orders@gethazledger.com", ["sales+abc123def456@gethazledger.com"]), null, "other mailbox");
});

test("SDS search link names the manufacturer and the product", () => {
  assert.match(sdsSearchUrl(item()), /q=Metrex%20CaviCide%20safety%20data%20sheet$/);
});

const base: ReadinessInput = {
  docs: [{ status: "current", document_type: "sds", product_name: "CaviCide", revision_date: "2025-06-01", archived_at: null }],
  teamAccess: { enabled: true, posterPrintedAt: "2026-11-15T09:00:00Z" },
  staff: [],
  records: [],
  productsAddedOn: [],
  answers: [],
  today: "2026-12-09",
};
const ordersCheck = (orders: ReadinessInput["orders"]) =>
  evaluateReadiness({ ...base, orders }).checks.find((c) => c.rule.id === "ordered_chemicals_have_sds")!;

test("readiness: every hazardous chemical bought needs its SDS", () => {
  const rule = RULES.find((r) => r.id === "ordered_chemicals_have_sds")!;
  assert.deepEqual(rule.citations.map((c) => c.ref), ["29 CFR 1910.1200(g)(1)", "29 CFR 1910.1200(e)(1)(i)"]);
  assert.equal(ordersCheck(undefined).status, "not_applicable");
  assert.equal(ordersCheck({ total: 0, toReview: 0, sdsInReview: 0, sdsMissing: [] }).status, "not_applicable");
  assert.equal(ordersCheck({ total: 4, toReview: 0, sdsInReview: 0, sdsMissing: [] }).status, "met");
  const c = ordersCheck({ total: 4, toReview: 2, sdsInReview: 1, sdsMissing: ["Etch-Rite"] });
  assert.equal(c.status, "action");
  assert.match(c.detail, /2 products from your orders to sort/);
  assert.match(c.detail, /No SDS on file yet for Etch-Rite\./);
  assert.match(c.detail, /1 ordered product has its SDS awaiting your review/);
});

test("trademark signs never split a word (found live by the SDS finder evaluation)", () => {
  assert.ok(sameProduct("Virkon S", "Virkon™ S"));
  assert.ok(sameProduct("Clorox Healthcare Bleach Germicidal Wipes", "Clorox Healthcare™ Bleach Germicidal Wipes"));
  assert.ok(sameProduct("Cidex OPA", "CIDEX ® OPA Solution"));
  assert.ok(sameProduct("Opalescence℠ Boost", "Opalescence Boost"));
});
