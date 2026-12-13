import "server-only";

import { siteConfig } from "@/config/site";
import { getDigestConfig } from "@/features/digest/mailer";
import { getServerEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

import { customerEmails, dailyReport, type Activity, type OwnerEmail } from "./owner-events";

/** UTC hour after which the daily report goes out (12:00 UTC = 7 AM Eastern, 1 PM Paris). */
const REPORT_HOUR_UTC = 12;

/**
 * Hourly: emails the owner about new trials and paying customers, and once a
 * day a report of sign-ups, customers and AI spend. Each email goes out once.
 */
export async function runOwnerAlerts(now = new Date()) {
  const admin = createAdminClient();
  if (!admin) return { status: "not_configured" as const };
  const mail = getDigestConfig();
  if (!mail) return { status: "no_mail" as const };
  const [activityRes, spendRes] = await Promise.all([admin.rpc("owner_activity"), admin.rpc("ai_spend_summary")]);
  if (activityRes.error) return { status: "error" as const, error: activityRes.error.message };
  if (spendRes.error) return { status: "error" as const, error: spendRes.error.message };
  const activity = activityRes.data as unknown as Activity;
  const spend = (spendRes.data ?? []).map((r) => ({ feature: r.feature, month: Number(r.month_usd), day: Number(r.day_usd), calls: Number(r.calls_month) }));

  const day = now.toISOString().slice(0, 10);
  const { data: sentRows, error } = await admin.from("admin_alerts").select("key").or(`key.like."sub:*",key.eq.first-paying,key.eq."report:${day}"`);
  if (error) return { status: "error" as const, error: error.message };
  const sent = new Set((sentRows ?? []).map((r) => r.key));

  const env = getServerEnv();
  const emails: OwnerEmail[] = customerEmails(activity, sent);
  if (now.getUTCHours() >= REPORT_HOUR_UTC && !sent.has(`report:${day}`)) {
    emails.push(dailyReport(activity, spend, env.AI_MONTHLY_BUDGET_USD, day));
  }
  let delivered = 0;
  for (const email of emails) {
    try {
      await mail.transport.sendMail({
        from: mail.from,
        to: env.ERROR_ALERT_TO ?? siteConfig.contactEmail,
        subject: `[HazLedger] ${email.subject}`,
        text: email.body,
      });
      await admin.from("admin_alerts").upsert({ key: email.key }, { onConflict: "key" });
      delivered++;
    } catch (e) {
      console.error("[owner-alerts] email failed", e instanceof Error ? e.message : e);
    }
  }
  return { status: "done" as const, delivered };
}
