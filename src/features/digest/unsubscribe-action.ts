import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { getServerEnv } from "@/lib/env";

import { verifyUnsubscribe } from "./unsubscribe";

/** Turns the weekly digest off for one member of one clinic, if the signed link is valid. */
export async function unsubscribeFromDigest(params: { c?: string | null; u?: string | null; t?: string | null }) {
  const secret = getServerEnv().DIGEST_SIGNING_SECRET;
  const admin = createAdminClient();
  const { c, u, t } = params;
  if (!secret || !admin || !c || !u || !t || !verifyUnsubscribe(secret, c, u, t)) return false;
  const { error } = await admin.from("clinic_members").update({ weekly_digest: false }).eq("clinic_id", c).eq("user_id", u);
  return !error;
}
