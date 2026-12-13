/**
 * Emails for the owner of HazLedger: a new trial, a new paying customer (the
 * first one with a reminder to turn on Anthropic auto-reload), and a daily
 * report. Pure: tested in tests/owner-events.test.ts. Keys make each email
 * go out once (stored in admin_alerts).
 */

export type Subscription = {
  clinic_id: string;
  clinic: string;
  country: string;
  state: string;
  practice_type: string;
  status: string;
  plan: string | null;
  cycle: string | null;
};

export type Activity = {
  signups_24h: number;
  users_total: number;
  clinics_24h: number;
  clinics_total: number;
  subscriptions: Subscription[];
};

export type OwnerEmail = { key: string; subject: string; body: string };

const PAYING = new Set(["active", "past_due", "unpaid"]);
const where = (s: Subscription) => `${s.clinic} (${s.practice_type.replace(/_/g, " ")}, ${s.state}, ${s.country})`;

/** New trials and new paying customers not yet announced; at most `max` per run. */
export function customerEmails(activity: Activity, sent: ReadonlySet<string>, max = 10): OwnerEmail[] {
  const out: OwnerEmail[] = [];
  const paying = activity.subscriptions.filter((s) => PAYING.has(s.status));
  if (paying.length > 0 && !sent.has("first-paying")) {
    out.push({
      key: "first-paying",
      subject: "Your first paying customer",
      body: [
        `${where(paying[0])} is paying for HazLedger.`,
        "",
        "Now is the time to turn on auto-reload in the Anthropic Console (Plans & Billing), so the AI features never stop for a customer.",
      ].join("\n"),
    });
  }
  for (const s of activity.subscriptions) {
    if (out.length >= max) break;
    const kind = PAYING.has(s.status) ? "paying" : s.status === "trialing" ? "trial" : null;
    if (!kind) continue;
    const key = `sub:${s.clinic_id}:${kind}`;
    if (sent.has(key)) continue;
    out.push({
      key,
      subject: kind === "paying" ? `New paying customer: ${s.clinic}` : `New trial: ${s.clinic}`,
      body: `${where(s)} ${kind === "paying" ? "is now paying" : "started a free trial"}${s.cycle ? ` (${s.cycle})` : ""}.`,
    });
  }
  return out;
}

export type SpendLine = { feature: string; month: number; day: number; calls: number };

export function dailyReport(activity: Activity, spend: SpendLine[], budget: number, day: string): OwnerEmail {
  const trials = activity.subscriptions.filter((s) => s.status === "trialing").length;
  const paying = activity.subscriptions.filter((s) => PAYING.has(s.status)).length;
  const monthSpent = spend.reduce((s, r) => s + r.month, 0);
  const daySpent = spend.reduce((s, r) => s + r.day, 0);
  const usd = (n: number) => `$${n.toFixed(2)}`;
  return {
    key: `report:${day}`,
    subject: `Daily report ${day}: ${activity.signups_24h} sign-up${activity.signups_24h === 1 ? "" : "s"}, ${paying} paying, ${trials} in trial`,
    body: [
      `Last 24 hours: ${activity.signups_24h} sign-up(s), ${activity.clinics_24h} new clinic(s).`,
      `Totals: ${activity.users_total} accounts, ${activity.clinics_total} clinics, ${trials} in trial, ${paying} paying.`,
      "",
      `AI spend (estimated): ${usd(daySpent)} in 24 h, ${usd(monthSpent)} this month of a ${usd(budget)} budget.`,
      ...spend.map((r) => `- ${r.feature}: ${usd(r.month)} this month, ${r.calls} call(s)`),
    ].join("\n"),
  };
}
