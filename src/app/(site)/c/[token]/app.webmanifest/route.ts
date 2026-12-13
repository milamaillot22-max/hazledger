/** Web app manifest for one team QR page: "Add to home screen" opens this clinic's staff page. */
export async function GET(_request: Request, { params }: RouteContext<"/c/[token]/app.webmanifest">) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{16,128}$/.test(token)) return new Response("Not found", { status: 404 });
  const start = `/c/${token}`;
  return Response.json(
    {
      name: "Safety Data Sheets",
      short_name: "SDS",
      description: "Safety Data Sheets and emergency steps for your workplace.",
      start_url: start,
      scope: start,
      display: "standalone",
      background_color: "#F8FAFC",
      theme_color: "#0284C7",
      icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
    },
    { headers: { "content-type": "application/manifest+json", "cache-control": "public, max-age=3600", "x-robots-tag": "noindex" } }
  );
}
