/**
 * Anthropic answers 400 "Your credit balance is too low" when the account runs
 * out of credits. That is an outage on our side, never the customer's file.
 * Pure: tested in tests/ai-errors.test.ts.
 */
export function isOutOfCredits(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const { status, message } = error as { status?: unknown; message?: unknown };
  return status === 400 && typeof message === "string" && /credit balance is too low/i.test(message);
}
