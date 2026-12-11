/**
 * Decides whether a server error deserves an alert email. Pure, tested in
 * tests/error-alert.test.ts: the same error is mailed at most once per
 * window, and no more than MAX_PER_WINDOW different errors per window, so a
 * crash loop never floods the inbox.
 */

export const ALERT_WINDOW_MS = 15 * 60_000;
export const MAX_PER_WINDOW = 5;

export type AlertLedger = { windowStart: number; sent: number; seen: Map<string, number> };

export function newLedger(): AlertLedger {
  return { windowStart: 0, sent: 0, seen: new Map() };
}

/** A stable key for "the same error": message without numbers, ids and tokens, plus the route. */
export function alertKey(message: string, route: string) {
  const shape = message
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "<id>")
    .replace(/[A-Za-z0-9_-]{24,}/g, "<token>")
    .replace(/\d+/g, "<n>")
    .slice(0, 200);
  return `${route} :: ${shape}`;
}

export function shouldAlert(ledger: AlertLedger, key: string, now: number): boolean {
  if (now - ledger.windowStart >= ALERT_WINDOW_MS) {
    ledger.windowStart = now;
    ledger.sent = 0;
  }
  const last = ledger.seen.get(key);
  if (last !== undefined && now - last < ALERT_WINDOW_MS) return false;
  if (ledger.sent >= MAX_PER_WINDOW) return false;
  ledger.seen.set(key, now);
  ledger.sent++;
  if (ledger.seen.size > 500) ledger.seen.clear();
  return true;
}
