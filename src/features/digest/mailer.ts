import "server-only";

import nodemailer from "nodemailer";

import { getServerEnv } from "@/lib/env";

export type DigestConfig = {
  from: string;
  signingSecret: string;
  transport: nodemailer.Transporter;
};

/** Null until every digest variable is set: the weekly job then does nothing. */
export function getDigestConfig(): DigestConfig | null {
  const e = getServerEnv();
  if (!e.SMTP_USER || !e.SMTP_PASSWORD || !e.DIGEST_FROM || !e.DIGEST_SIGNING_SECRET) return null;
  const transport = nodemailer.createTransport({
    host: e.SMTP_HOST,
    port: e.SMTP_PORT,
    secure: e.SMTP_PORT === 465, // 465 = implicit TLS; 587 = STARTTLS (required below)
    requireTLS: e.SMTP_PORT !== 465,
    auth: { user: e.SMTP_USER, pass: e.SMTP_PASSWORD },
  });
  return { from: e.DIGEST_FROM, signingSecret: e.DIGEST_SIGNING_SECRET, transport };
}
