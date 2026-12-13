import { timingSafeEqual } from "node:crypto";

import { runAiBudgetCheck } from "@/lib/ai-usage";
import { getServerEnv } from "@/lib/env";

export const maxDuration = 60;

/** Called by Vercel Cron every hour (vercel.json): estimated AI spend against the monthly budget. */
export async function GET(request: Request) {
  const secret = getServerEnv().CRON_SECRET;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  if (!secret || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return new Response("Unauthorized", { status: 401 });
  }
  const result = await runAiBudgetCheck();
  console.log("[ai-budget]", JSON.stringify(result));
  return Response.json(result);
}
