import { timingSafeEqual } from "node:crypto";

import { runEmergencyGuides } from "@/features/emergency/run";
import { getServerEnv } from "@/lib/env";

export const maxDuration = 300;

/** Called by Vercel Cron every hour (vercel.json): emergency steps for confirmed SDSs that have none yet. */
export async function GET(request: Request) {
  const secret = getServerEnv().CRON_SECRET;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  if (!secret || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return new Response("Unauthorized", { status: 401 });
  }
  const result = await runEmergencyGuides();
  console.log("[emergency-guides]", JSON.stringify(result));
  return Response.json(result);
}
