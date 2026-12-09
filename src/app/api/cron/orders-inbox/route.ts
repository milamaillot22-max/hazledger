import { timingSafeEqual } from "node:crypto";

import { runOrdersInbox } from "@/features/orders/inbox";
import { getServerEnv } from "@/lib/env";

export const maxDuration = 300;

/** Called by Vercel Cron every 15 minutes (vercel.json) with "Authorization: Bearer <CRON_SECRET>". */
export async function GET(request: Request) {
  const secret = getServerEnv().CRON_SECRET;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  if (!secret || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return new Response("Unauthorized", { status: 401 });
  }
  const result = await runOrdersInbox();
  console.log("[orders-inbox]", JSON.stringify(result));
  return Response.json(result);
}
