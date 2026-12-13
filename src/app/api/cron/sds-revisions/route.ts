import { timingSafeEqual } from "node:crypto";

import { runRevisionChecks } from "@/features/sds/finder/revisions";
import { getServerEnv } from "@/lib/env";

export const maxDuration = 300;

/** Called by Vercel Cron every hour (vercel.json): looks online for newer revisions of confirmed SDSs. */
export async function GET(request: Request) {
  const secret = getServerEnv().CRON_SECRET;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  if (!secret || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return new Response("Unauthorized", { status: 401 });
  }
  const result = await runRevisionChecks();
  console.log("[sds-revisions]", JSON.stringify(result));
  return Response.json(result);
}
