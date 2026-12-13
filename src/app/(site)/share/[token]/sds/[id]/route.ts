import type { NextRequest } from "next/server";

import { SHARE_TOKEN } from "@/features/shares/share";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Opens one SDS PDF from a shared compliance file: the link is checked again
 * (not counted as a new visit), the SDS must be a current one of that clinic,
 * then a 5-minute signed URL is issued.
 */
export async function GET(_req: NextRequest, ctx: RouteContext<"/share/[token]/sds/[id]">) {
  const { token, id } = await ctx.params;
  if (!SHARE_TOKEN.test(token) || !UUID.test(id)) return new Response("Not found", { status: 404 });
  const admin = createAdminClient();
  if (!admin) return new Response("Not found", { status: 404 });

  const { data: opened } = await admin.rpc("open_compliance_share", { p_token: token, p_count: false });
  const share = opened?.[0];
  if (!share) return new Response("This link has expired or was revoked.", { status: 404 });

  const { data: doc } = await admin
    .from("sds_documents")
    .select("source_path")
    .eq("id", id)
    .eq("clinic_id", share.clinic_id)
    .eq("status", "current")
    .is("archived_at", null)
    .maybeSingle();
  if (!doc?.source_path) return new Response("Not found", { status: 404 });

  const { data } = await admin.storage.from("sds-files").createSignedUrl(doc.source_path, 300);
  if (!data?.signedUrl) return new Response("Document unavailable.", { status: 502 });
  return new Response(null, {
    status: 302,
    headers: { Location: data.signedUrl, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });
}
