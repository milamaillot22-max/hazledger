import type { Instrumentation } from "next";

/**
 * One structured log line per server error (Vercel → Logs, search
 * "[server-error]"), and an alert email (src/lib/error-alert.ts). The digest
 * is the reference shown to the user on the error page, so a support request
 * can be traced to its log line. Paths only, never query strings: tokens
 * (/c, /t, /invite) stay out of logs and emails.
 */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  const message = (err instanceof Error ? err.message : String(err)).slice(0, 500);
  const digest = typeof err === "object" && err !== null && "digest" in err ? String((err as { digest: unknown }).digest) : undefined;
  const path = request.path.split("?")[0].replace(/\/(c|t|invite|digest)\/[^/]+/, "/$1/[token]");
  const event = { digest, message, method: request.method, path, route: context.routePath, type: context.routeType };
  console.error("[server-error]", JSON.stringify(event));
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { sendErrorAlert } = await import("./lib/error-alert");
    await sendErrorAlert(event);
  }
};
