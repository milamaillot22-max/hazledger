import { timingSafeEqual } from "node:crypto";

import { runWeeklyDigest } from "@/features/digest/run";
import { getServerEnv } from "@/lib/env";

export const maxDuration = 300;

/** Called by Vercel Cron every Monday (vercel.json) with "Authorization: Bearer <CRON_SECRET>". */
export async function GET(request: Request) {
  const secret = getServerEnv().CRON_SECRET;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  if (!secret || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return new Response("Unauthorized", { status: 401 });
  }
  const result = await runWeeklyDigest();
  // Shown in Vercel → Logs: says whether the mail server accepted the sign-in and how many emails went out.
  console.log("[weekly-digest]", JSON.stringify({ status: result.status, smtp: result.smtp, sent: result.sent, skipped: result.skipped }));
  if (result.failed.length) console.error("[weekly-digest] failures", result.failed);
  return Response.json(result);
}
