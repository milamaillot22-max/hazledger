import { unsubscribeFromDigest } from "@/features/digest/unsubscribe-action";

/** One-click unsubscribe (RFC 8058): mail clients POST to the List-Unsubscribe URL. */
export async function POST(request: Request) {
  const q = new URL(request.url).searchParams;
  const ok = await unsubscribeFromDigest({ c: q.get("c"), u: q.get("u"), t: q.get("t") });
  return new Response(ok ? "Unsubscribed" : "Invalid link", { status: ok ? 200 : 400 });
}
