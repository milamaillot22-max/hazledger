import { test } from "node:test";
import assert from "node:assert/strict";

import { filterSds, normalize, parseQuery, parseStatusFilter } from "../src/features/sds/filter.ts";

const docs = [
  { id: "1", status: "current", product_name: "CaviWipes Désinfectant", manufacturer: "Metrex", cas_numbers: ["67-63-0"] },
  { id: "2", status: "needs_review", product_name: "Etch-Rite 38% Phosphoric Acid", manufacturer: "Pulpdent", cas_numbers: ["7664-38-2"] },
  { id: "3", status: "failed", product_name: null, manufacturer: null, cas_numbers: [] },
];

test("search matches product, manufacturer and CAS, accent- and case-insensitive", () => {
  assert.deepEqual(filterSds(docs, "desinfectant", null).map((d) => d.id), ["1"]);
  assert.deepEqual(filterSds(docs, "PULPDENT", null).map((d) => d.id), ["2"]);
  assert.deepEqual(filterSds(docs, "7664-38", null).map((d) => d.id), ["2"]);
  assert.deepEqual(filterSds(docs, "etch acid", null).map((d) => d.id), ["2"]);
  assert.deepEqual(filterSds(docs, "etch metrex", null), []);
});

test("an empty query keeps every SDS; the status filter narrows", () => {
  assert.equal(filterSds(docs, "", null).length, 3);
  assert.deepEqual(filterSds(docs, "", "failed").map((d) => d.id), ["3"]);
  assert.deepEqual(filterSds(docs, "metrex", "needs_review"), []);
});

test("only known statuses and bounded queries are accepted from the URL", () => {
  assert.equal(parseStatusFilter("current"), "current");
  assert.equal(parseStatusFilter("archived"), null);
  assert.equal(parseStatusFilter(["current"]), null);
  assert.equal(parseQuery("  x  "), "x");
  assert.equal(parseQuery("a".repeat(500)).length, 100);
  assert.equal(parseQuery(undefined), "");
  assert.equal(normalize("Éthanol"), "ethanol");
});
