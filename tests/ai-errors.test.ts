import assert from "node:assert/strict";
import test from "node:test";

import { isOutOfCredits } from "../src/lib/ai-errors.ts";

test("an empty Anthropic balance is told apart from a bad file", () => {
  const msg = '400 {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API."}}';
  assert.equal(isOutOfCredits({ status: 400, message: msg }), true);
  assert.equal(isOutOfCredits({ status: 400, message: "Could not process image" }), false);
  assert.equal(isOutOfCredits({ status: 429, message: msg }), false);
  assert.equal(isOutOfCredits(null), false);
  assert.equal(isOutOfCredits("credit balance is too low"), false);
});
