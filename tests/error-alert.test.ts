import { test } from "node:test";
import assert from "node:assert/strict";

import { ALERT_WINDOW_MS, MAX_PER_WINDOW, alertKey, newLedger, shouldAlert } from "../src/lib/alert-throttle.ts";

test("the same error is alerted once per window, then again after it", () => {
  const l = newLedger();
  const k = alertKey("Failed to load clinic: timeout after 5000 ms", "/dashboard");
  assert.equal(shouldAlert(l, k, 1_000), true);
  assert.equal(shouldAlert(l, k, 2_000), false);
  assert.equal(shouldAlert(l, alertKey("Failed to load clinic: timeout after 9000 ms", "/dashboard"), 3_000), false, "numbers don't make a new error");
  assert.equal(shouldAlert(l, k, 1_000 + ALERT_WINDOW_MS), true);
});

test("a crash loop of different errors is capped per window", () => {
  const l = newLedger();
  let sent = 0;
  for (let i = 0; i < 50; i++) if (shouldAlert(l, alertKey(`boom ${"x".repeat(i % 7)}${String.fromCharCode(97 + (i % 26))}`, `/r${i}`), 10_000)) sent++;
  assert.equal(sent, MAX_PER_WINDOW);
});

test("ids and tokens never reach the alert key", () => {
  const k = alertKey("No row for 3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90 token abcdefghijklmnopqrstuvwxyz012345", "/c/[token]");
  assert.doesNotMatch(k, /3f2a9c1e|abcdefghijklmnop/);
});
