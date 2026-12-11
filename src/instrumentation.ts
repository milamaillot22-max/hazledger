import type { Instrumentation } from "next";

/**
 * One structured log line per server error (Vercel → Logs, search
 * "[server-error]"). The digest is the reference shown to the user on the
 * error page, so a support request can be traced to its log line. Paths
 * only, never query strings: tokens (/c, /t, /invite) stay out of the logs.
 */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  const message = err instanceof Error ? err.message : String(err);
  const digest = typeof err === "object" && err !== null && "digest" in err ? String((err as { digest: unknown }).digest) : undefined;
  const path = request.path.split("?")[0].replace(/\/(c|t|invite)\/[^/]+/, "/$1/[token]");
  console.error(
    "[server-error]",
    JSON.stringify({ digest, message: message.slice(0, 500), method: request.method, path, route: context.routePath, type: context.routeType })
  );
};
