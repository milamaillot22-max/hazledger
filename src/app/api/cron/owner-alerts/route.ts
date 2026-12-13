import { timingSafeEqual } from "node:crypto";

import { runAiBudgetCheck } from "@/lib/ai-usage";
import { runOwnerAlerts } from "@/lib/owner-alerts";
import { getServerEnv } from "@/lib/env";

export const maxDuration = 60;

/**
 * Called by Vercel Cron every hour (vercel.json): AI spend against the monthly
 * budget, new trials and paying customers, and the owner's daily report.
 */
export async function GET(request: Request) {
  const secret = getServerEnv().CRON_SECRET;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  if (!secret || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return new Response("Unauthorized", { status: 401 });
  }
  const budget = await runAiBudgetCheck();
  const owner = await runOwnerAlerts();
  const result = { budget, owner };
  console.log("[owner-alerts]", JSON.stringify(result));
  return Response.json(result);
}
