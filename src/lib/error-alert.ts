import "server-only";

import { siteConfig } from "@/config/site";
import { getDigestConfig } from "@/features/digest/mailer";
import { getServerEnv } from "@/lib/env";

import { alertKey, newLedger, shouldAlert } from "./alert-throttle";

const ledger = newLedger();

/**
 * Emails a server error to ERROR_ALERT_TO (default: the contact address),
 * through the SMTP mailbox already used for the weekly email. No external
 * service, no account. Off when SMTP is not configured. Never throws.
 */
export async function sendErrorAlert(e: { message: string; digest?: string; method: string; path: string; route: string; type: string }) {
  try {
    if (!shouldAlert(ledger, alertKey(e.message, e.route), Date.now())) return;
    const mail = getDigestConfig();
    if (!mail) return;
    const to = getServerEnv().ERROR_ALERT_TO ?? siteConfig.contactEmail;
    const env = process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "unknown";
    await mail.transport.sendMail({
      from: mail.from,
      to,
      subject: `[HazLedger ${env}] Server error on ${e.route}`,
      text: [
        `Route: ${e.route} (${e.type})`,
        `Request: ${e.method} ${e.path}`,
        `Reference: ${e.digest ?? "none"} (the user sees "Ref. ${e.digest ?? "—"}")`,
        `Time: ${new Date().toISOString()}`,
        "",
        e.message,
        "",
        'Full details: Vercel → Logs, search "[server-error]" and the reference.',
        "The same error is emailed at most once every 15 minutes.",
      ].join("\n"),
    });
  } catch (err) {
    console.error("[server-error] alert email failed", err instanceof Error ? err.message : err);
  }
}
