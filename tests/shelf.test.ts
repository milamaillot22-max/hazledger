import { test } from "node:test";
import assert from "node:assert/strict";

import type { LibraryDoc } from "../src/features/orders/match.ts";
import { shelfRows, shelfSummary } from "../src/features/shelf/match.ts";
import type { ShelfProduct } from "../src/features/shelf/schema.ts";

const p = (over: Partial<ShelfProduct>): ShelfProduct => ({
  product_name: "CaviCide",
  manufacturer: "Metrex",
  visible_text: "CaviCide surface disinfectant",
  kind: "chemical",
  container: "original",
  count: 1,
  photo: 1,
  confidence: 0.9,
  ...over,
});

const library: LibraryDoc[] = [
  { id: "a", product_name: "CaviCide Surface Disinfectant", status: "current", archived_at: null },
  { id: "b", product_name: "Opalescence Boost PF", status: "needs_review", archived_at: null },
  { id: "c", product_name: "Old Etch", status: "current", archived_at: "2026-01-01" },
];

test("each container gets the state that says what to do", () => {
  const rows = shelfRows(
    [
      p({}),
      p({ product_name: "Opalescence Boost" }),
      p({ product_name: "Old Etch" }),
      p({ product_name: "Virkon S", manufacturer: null }),
      p({ product_name: null, container: "secondary_unlabeled", visible_text: "" }),
      p({ product_name: "Something", confidence: 0.3 }),
      p({ product_name: "Nitrile gloves", kind: "not_chemical" }),
    ],
    library
  );
  const byName = Object.fromEntries(rows.map((r) => [r.product.product_name ?? "(unlabeled)", r.state]));
  assert.equal(byName["CaviCide"], "covered");
  assert.equal(byName["Opalescence Boost"], "in_review");
  assert.equal(byName["Old Etch"], "missing", "an archived SDS does not cover a product still on the shelf");
  assert.equal(byName["Virkon S"], "missing");
  assert.equal(byName["(unlabeled)"], "unlabeled");
  assert.equal(byName["Something"], "unreadable", "a low-confidence name is not matched");
  assert.equal(byName["Nitrile gloves"], "not_chemical");
  assert.deepEqual(rows.map((r) => r.state).slice(0, 2), ["unlabeled", "missing"], "actions first");
});

test("an unlabeled secondary container is flagged even if the name matches", () => {
  const [row] = shelfRows([p({ container: "secondary_unlabeled" })], library);
  assert.equal(row.state, "unlabeled");
});

test("a labeled secondary container is matched by its workplace label", () => {
  const [row] = shelfRows([p({ container: "secondary_labeled" })], library);
  assert.equal(row.state, "covered");
  assert.equal(row.sds?.id, "a");
});

test("summary counts chemicals only", () => {
  const rows = shelfRows([p({}), p({ product_name: "Virkon S" }), p({ product_name: "Gauze", kind: "not_chemical" })], library);
  assert.deepEqual(shelfSummary(rows), { chemicals: 2, covered: 1, inReview: 0, missing: 1, unlabeled: 0, unreadable: 0 });
});
