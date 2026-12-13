/**
 * Estimated cost of Claude calls, from the token counts the API returns, and
 * the budget alerts derived from it. Pure: tested in tests/ai-cost.test.ts.
 *
 * Prices in US dollars per million tokens (Anthropic price list, Dec 2026).
 * Unknown models are priced like Opus 5.5 (the fallback models cost the same
 * or more per token, so this errs on the high side only slightly).
 */
const PRICES: Record<string, { input: number; output: number }> = {
  "claude-opus-5-5": { input: 4, output: 20 },
  "claude-opus-5": { input: 5, output: 25 },
  "claude-opus-4-8": { input: 5, output: 25 },
  "claude-sonnet-5-5": { input: 2, output: 10 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5 },
};
const CACHE_READ = 0.05; // × input price
const CACHE_WRITE = 1.25; // × input price (5-minute cache)
const WEB_SEARCH_USD = 0.01; // $10 per 1,000 searches

export type AiUsage = {
  model: string;
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
  web_search_requests?: number | null;
};

export function priceOf(model: string) {
  const base = Object.keys(PRICES).find((k) => model === k || model.startsWith(`${k}-`));
  return PRICES[base ?? "claude-opus-5-5"];
}

export function costOf(u: AiUsage): number {
  const p = priceOf(u.model);
  const usd =
    (u.input_tokens * p.input +
      (u.cache_read_input_tokens ?? 0) * p.input * CACHE_READ +
      (u.cache_creation_input_tokens ?? 0) * p.input * CACHE_WRITE +
      u.output_tokens * p.output) /
      1_000_000 +
    (u.web_search_requests ?? 0) * WEB_SEARCH_USD;
  return Math.round(usd * 10_000) / 10_000;
}

export const BUDGET_STEPS = [50, 80, 100] as const;

export type BudgetAlert = { key: string; subject: string; body: string };

/**
 * Alerts newly due: each budget step once per month, and a "spike" once per
 * day when the last 24 hours used a quarter of the monthly budget (a runaway
 * job, or abuse). `sent` holds the keys already sent.
 */
export function budgetAlerts(input: {
  monthSpent: number;
  daySpent: number;
  budget: number;
  month: string; // YYYY-MM
  day: string; // YYYY-MM-DD
  sent: ReadonlySet<string>;
}): BudgetAlert[] {
  const { monthSpent, daySpent, budget, month, day, sent } = input;
  const out: BudgetAlert[] = [];
  const pct = budget > 0 ? (monthSpent / budget) * 100 : 0;
  const step = [...BUDGET_STEPS].reverse().find((s) => pct >= s);
  const usd = (n: number) => `$${n.toFixed(2)}`;
  // Only the highest step reached is sent; lower ones are marked too, so they never arrive late.
  if (step && !sent.has(`${month}:${step}`)) {
    out.push({
      key: `${month}:${step}`,
      subject: `AI spend at ${step}% of the monthly budget`,
      body: `Estimated AI spend this month: ${usd(monthSpent)} of ${usd(budget)} (${Math.round(pct)}%).`,
    });
  }
  if (budget > 0 && daySpent >= budget / 4 && !sent.has(`${day}:spike`)) {
    out.push({
      key: `${day}:spike`,
      subject: "Unusual AI spend in the last 24 hours",
      body: `Estimated AI spend in the last 24 hours: ${usd(daySpent)}, a quarter of the monthly budget (${usd(budget)}). Check for a job that keeps retrying.`,
    });
  }
  return out;
}

/** Keys to store with an alert: the step sent and every lower step of the month. */
export function keysToMark(alert: BudgetAlert): string[] {
  const [period, kind] = alert.key.split(":");
  if (kind === "spike") return [alert.key];
  const step = Number(kind);
  return BUDGET_STEPS.filter((s) => s <= step).map((s) => `${period}:${s}`);
}
