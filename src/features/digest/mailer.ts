import "server-only";

import { createHmac } from "node:crypto";

import nodemailer, { type Transporter } from "nodemailer";

import { getServerEnv } from "@/lib/env";

export type DigestConfig = {
  from: string;
  signingSecret: string;
  transport: Transporter;
};

/** Null until every digest variable is set: the weekly job then does nothing. */
export function getDigestConfig(): DigestConfig | null {
  const e = getServerEnv();
  const signingSecret = digestSigningSecret();
  if (!e.SMTP_USER || !e.SMTP_PASSWORD || !signingSecret) return null;
  const transport = nodemailer.createTransport({
    host: e.SMTP_HOST,
    port: e.SMTP_PORT,
    secure: e.SMTP_PORT === 465, // 465 = implicit TLS; 587 = STARTTLS (required below)
    requireTLS: e.SMTP_PORT !== 465,
    auth: { user: e.SMTP_USER, pass: e.SMTP_PASSWORD },
  });
  return { from: e.DIGEST_FROM ?? `HazLedger <${e.SMTP_USER}>`, signingSecret, transport };
}

/**
 * Key for unsubscribe links: DIGEST_SIGNING_SECRET when set, otherwise derived
 * from the service role key (already a server secret), so no extra setting is needed.
 */
export function digestSigningSecret() {
  const e = getServerEnv();
  if (e.DIGEST_SIGNING_SECRET) return e.DIGEST_SIGNING_SECRET;
  if (!e.SUPABASE_SERVICE_ROLE_KEY) return null;
  return createHmac("sha256", e.SUPABASE_SERVICE_ROLE_KEY).update("hazledger-digest-unsubscribe-v1").digest("base64url");
}
