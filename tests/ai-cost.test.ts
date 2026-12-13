import assert from "node:assert/strict";
import test from "node:test";

import { budgetAlerts, costOf, keysToMark } from "../src/lib/ai-cost.ts";

test("cost follows the price list, cache and web searches included", () => {
  // 30k in, 8k out on Opus 5.5: 0.12 + 0.16
  assert.equal(costOf({ model: "claude-opus-5-5", input_tokens: 30_000, output_tokens: 8_000 }), 0.28);
  // cached library read at 5 % of input, plus 3 searches
  assert.equal(
    costOf({ model: "claude-opus-5-5", input_tokens: 1_000, output_tokens: 1_000, cache_read_input_tokens: 40_000, web_search_requests: 3 }),
    0.004 + 0.02 + 0.008 + 0.03,
  );
  // a fallback model is priced as itself
  assert.equal(costOf({ model: "claude-opus-4-8", input_tokens: 1_000_000, output_tokens: 0 }), 5);
});

test("each budget step is sent once a month, the highest one reached", () => {
  const base = { daySpent: 1, budget: 50, month: "2026-12", day: "2026-12-13" };
  assert.deepEqual(budgetAlerts({ ...base, monthSpent: 20, sent: new Set() }), []);
  const a = budgetAlerts({ ...base, monthSpent: 41, sent: new Set() });
  assert.equal(a.length, 1);
  assert.equal(a[0].key, "2026-12:80");
  assert.deepEqual(keysToMark(a[0]), ["2026-12:50", "2026-12:80"]);
  assert.deepEqual(budgetAlerts({ ...base, monthSpent: 45, sent: new Set(["2026-12:50", "2026-12:80"]) }), []);
  assert.equal(budgetAlerts({ ...base, monthSpent: 51, sent: new Set(["2026-12:50", "2026-12:80"]) })[0].key, "2026-12:100");
});

test("a day that uses a quarter of the budget raises a spike alert once", () => {
  const base = { monthSpent: 14, budget: 50, month: "2026-12", day: "2026-12-13" };
  assert.equal(budgetAlerts({ ...base, daySpent: 13, sent: new Set() })[0].key, "2026-12-13:spike");
  assert.deepEqual(budgetAlerts({ ...base, daySpent: 13, sent: new Set(["2026-12-13:spike"]) }), []);
});
