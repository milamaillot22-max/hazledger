import "server-only";

import { siteConfig } from "@/config/site";
import { getDigestConfig } from "@/features/digest/mailer";
import { getServerEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

import { currentAiClinic } from "./ai-clinic";
import { budgetAlerts, costOf, keysToMark } from "./ai-cost";

type ResponseLike = {
  model: string;
  usage?: {
    input_tokens?: number | null;
    output_tokens?: number | null;
    cache_read_input_tokens?: number | null;
    cache_creation_input_tokens?: number | null;
    server_tool_use?: { web_search_requests?: number | null } | null;
  } | null;
};

/** Stores one Claude call's tokens and estimated cost. Never throws; skipped without the service role. */
export async function recordAiUsage(feature: string, response: ResponseLike | null | undefined) {
  try {
    if (!response?.usage) return;
    const admin = createAdminClient();
    if (!admin) return;
    const u = response.usage;
    const usage = {
      model: response.model,
      input_tokens: u.input_tokens ?? 0,
      output_tokens: u.output_tokens ?? 0,
      cache_read_input_tokens: u.cache_read_input_tokens ?? 0,
      cache_creation_input_tokens: u.cache_creation_input_tokens ?? 0,
      web_search_requests: u.server_tool_use?.web_search_requests ?? 0,
    };
    const { error } = await admin.from("ai_usage").insert({
      clinic_id: currentAiClinic(),
      feature,
      model: usage.model,
      input_tokens: usage.input_tokens,
      output_tokens: usage.output_tokens,
      cache_read_tokens: usage.cache_read_input_tokens,
      cache_write_tokens: usage.cache_creation_input_tokens,
      web_searches: usage.web_search_requests,
      cost_usd: costOf(usage),
    });
    if (error) console.error("[ai-usage] insert failed", error.message);
  } catch (e) {
    console.error("[ai-usage] failed", e instanceof Error ? e.message : e);
  }
}

/**
 * Hourly: compares estimated spend with AI_MONTHLY_BUDGET_USD and emails the
 * alert address once per budget step (50/80/100 %) and once a day on a spike.
 */
export async function runAiBudgetCheck(now = new Date()) {
  const admin = createAdminClient();
  if (!admin) return { status: "not_configured" as const };
  const { data, error } = await admin.rpc("ai_spend_summary");
  if (error) return { status: "error" as const, error: error.message };
  const rows = (data ?? []).map((r) => ({ feature: r.feature, month: Number(r.month_usd), day: Number(r.day_usd), calls: Number(r.calls_month) }));
  const monthSpent = rows.reduce((s, r) => s + r.month, 0);
  const daySpent = rows.reduce((s, r) => s + r.day, 0);
  const env = getServerEnv();
  const budget = env.AI_MONTHLY_BUDGET_USD;
  const month = now.toISOString().slice(0, 7);
  const day = now.toISOString().slice(0, 10);

  const { data: sentRows, error: sentError } = await admin.from("admin_alerts").select("key").or(`key.like."${month}:*",key.like."${day}:*"`);
  if (sentError) return { status: "error" as const, error: sentError.message };
  const alerts = budgetAlerts({ monthSpent, daySpent, budget, month, day, sent: new Set((sentRows ?? []).map((r) => r.key)) });
  const mail = getDigestConfig();
  let sent = 0;
  for (const alert of alerts) {
    if (!mail) break;
    const lines = rows.map((r) => `- ${r.feature}: $${r.month.toFixed(2)} this month (${r.calls} calls), $${r.day.toFixed(2)} in the last 24 h`);
    try {
      await mail.transport.sendMail({
        from: mail.from,
        to: env.ERROR_ALERT_TO ?? siteConfig.contactEmail,
        subject: `[HazLedger] ${alert.subject}`,
        text: [
          alert.body,
          "",
          "By feature:",
          ...lines,
          "",
          "These are estimates from token counts. The real balance is in the Anthropic Console (Plans & Billing);",
          "turn on auto-reload there so the AI features never stop. Change the budget with AI_MONTHLY_BUDGET_USD.",
        ].join("\n"),
      });
      await admin.from("admin_alerts").upsert(keysToMark(alert).map((key) => ({ key })), { onConflict: "key" });
      sent++;
    } catch (e) {
      console.error("[ai-budget] alert email failed", e instanceof Error ? e.message : e);
    }
  }
  return { status: "done" as const, monthSpent: Math.round(monthSpent * 100) / 100, daySpent: Math.round(daySpent * 100) / 100, budget, sent };
}
