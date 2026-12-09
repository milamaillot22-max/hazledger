import "server-only";

import { ImapFlow } from "imapflow";
import { simpleParser, type Attachment, type ParsedMail } from "mailparser";

import { resolveEntitlement } from "@/features/billing/entitlement";
import { ORDER_EXTRACTION_MODEL } from "@/features/orders/extract";
import { inboxAddress, tokenFromRecipients } from "@/features/orders/match";
import { readOrder } from "@/features/orders/record";
import { ORDER_FOLDER, ORDER_LIMITS } from "@/features/orders/schema";
import { ACCEPTED_MIME_TYPES, MAX_UPLOAD_BYTES, type AcceptedMimeType } from "@/features/sds/schema";
import { getServerEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

/** Messages handled per run; the cron runs every 15 minutes. */
const MAX_MESSAGES_PER_RUN = 5;
/** Processed messages are moved here, out of the inbox. */
export const PROCESSED_FOLDER = "HazLedger orders";
const LIVE = new Set(["trialing", "subscribed", "past_due"]);
const EXTENSIONS: Record<AcceptedMimeType, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export type InboxConfig = { host: string; port: number; user: string; pass: string };

/** The orders mailbox: ORDERS_IMAP_* when set, otherwise the digest's SMTP mailbox. */
export function getInboxConfig(): InboxConfig | null {
  const e = getServerEnv();
  const user = e.ORDERS_IMAP_USER ?? e.SMTP_USER;
  const pass = e.ORDERS_IMAP_USER ? e.ORDERS_IMAP_PASSWORD : e.SMTP_PASSWORD;
  if (!user || !pass) return null;
  return { host: e.ORDERS_IMAP_HOST, port: e.ORDERS_IMAP_PORT, user, pass };
}

/** The address a clinic forwards its orders to, or null while email import is not configured. */
export function clinicInboxAddress(token: string) {
  const c = getInboxConfig();
  return c ? inboxAddress(c.user, token) : null;
}

export type InboxRunResult = {
  status: "disabled" | "imap_failed" | "done";
  imap?: "ok" | string;
  messages: number;
  orders: number;
  ignored: number;
};

type Part = { kind: "file"; bytes: Buffer; mime: AcceptedMimeType; name: string | null } | { kind: "text"; text: string };

function isAccepted(a: Attachment): a is Attachment & { contentType: AcceptedMimeType } {
  return (ACCEPTED_MIME_TYPES as readonly string[]).includes(a.contentType) && a.size > 0 && a.size <= MAX_UPLOAD_BYTES;
}

/** Order documents in a message: attached PDFs and photos (also inside a forwarded message), else the email text. */
async function orderParts(mail: ParsedMail, depth = 0): Promise<Part[]> {
  const parts: Part[] = [];
  for (const a of mail.attachments) {
    if (isAccepted(a)) parts.push({ kind: "file", bytes: a.content, mime: a.contentType, name: a.filename ?? null });
    else if (a.contentType === "message/rfc822" && depth < 2) parts.push(...(await orderParts(await simpleParser(a.content), depth + 1)));
  }
  if (parts.some((p) => p.kind === "file")) return parts.filter((p) => p.kind === "file");
  const text = [mail.subject ? `Subject: ${mail.subject}` : "", mail.from?.text ? `From: ${mail.from.text}` : "", mail.text ?? ""]
    .filter(Boolean)
    .join("\n")
    .trim();
  return text.length > 40 ? [{ kind: "text", text }] : parts;
}

function recipients(mail: ParsedMail): string[] {
  const list: string[] = [];
  for (const field of [mail.to, mail.cc]) {
    for (const group of Array.isArray(field) ? field : field ? [field] : []) {
      for (const v of group.value) if (v.address) list.push(v.address);
    }
  }
  for (const h of ["delivered-to", "x-original-to"]) {
    const v = mail.headers.get(h);
    for (const x of Array.isArray(v) ? v : v ? [v] : []) if (typeof x === "string") list.push(x.replace(/[<>]/g, ""));
  }
  return list;
}

/**
 * Reads orders forwarded to <mailbox>+<token>@domain. Only messages addressed
 * with a "+" tag are fetched; every other message in the mailbox is left alone.
 */
export async function runOrdersInbox(): Promise<InboxRunResult> {
  const config = getInboxConfig();
  const admin = createAdminClient();
  if (!config || !admin) return { status: "disabled", messages: 0, orders: 0, ignored: 0 };

  const client = new ImapFlow({ host: config.host, port: config.port, secure: config.port === 993, auth: { user: config.user, pass: config.pass }, logger: false });
  try {
    await client.connect();
  } catch (e) {
    const reason = e instanceof Error ? e.message : String(e);
    return { status: "imap_failed", imap: `${reason} (user: ${config.user})`, messages: 0, orders: 0, ignored: 0 };
  }

  const result: InboxRunResult = { status: "done", imap: "ok", messages: 0, orders: 0, ignored: 0 };
  const local = config.user.slice(0, config.user.lastIndexOf("@"));
  const lock = await client.getMailboxLock("INBOX");
  try {
    const found = await client.search({ seen: false, or: [{ to: `${local}+` }, { cc: `${local}+` }] }, { uid: true });
    const uids = (found || []).slice(0, MAX_MESSAGES_PER_RUN);
    if (uids.length > 0) {
      try {
        await client.mailboxCreate(PROCESSED_FOLDER);
      } catch {
        // Already exists.
      }
    }

    for (const uid of uids) {
      result.messages++;
      const msg = await client.fetchOne(String(uid), { source: true }, { uid: true });
      if (!msg || !msg.source) continue;
      const mail = await simpleParser(msg.source);
      const created = await importMessage(admin, config, mail);
      result.orders += created;
      if (created === 0) result.ignored++;
      await client.messageFlagsAdd(String(uid), ["\\Seen"], { uid: true });
      await client.messageMove(String(uid), PROCESSED_FOLDER, { uid: true });
    }
  } finally {
    lock.release();
    await client.logout().catch(() => undefined);
  }
  return result;
}

type Admin = NonNullable<ReturnType<typeof createAdminClient>>;

/** Records one forwarded email for the clinic its address names. Returns the number of orders created. */
async function importMessage(admin: Admin, config: InboxConfig, mail: ParsedMail): Promise<number> {
  const token = tokenFromRecipients(config.user, recipients(mail));
  if (!token) return 0;
  const { data: clinic } = await admin.from("clinics").select("id").eq("orders_inbox_token", token).maybeSingle();
  if (!clinic) return 0;

  const { data: billing } = await admin
    .from("clinic_billing")
    .select("plan, billing_cycle, status, trial_ends_at, current_period_end, cancel_at_period_end, ended_at, trial_used")
    .eq("clinic_id", clinic.id)
    .maybeSingle();
  const entitlement = resolveEntitlement(billing ?? null);
  if (!LIVE.has(entitlement.kind)) return 0;

  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);
  const { count } = await admin
    .from("supply_orders")
    .select("id", { count: "exact", head: true })
    .eq("clinic_id", clinic.id)
    .gte("created_at", monthStart.toISOString());
  const limit = entitlement.kind === "trialing" ? ORDER_LIMITS.trialing : ORDER_LIMITS.other;
  let room = limit - (count ?? 0);

  const parts = await orderParts(mail);
  const messageId = (mail.messageId ?? `${mail.date?.toISOString() ?? ""}:${mail.subject ?? ""}`).slice(0, 300);
  let created = 0;
  for (const [i, part] of parts.entries()) {
    if (room <= 0) break;
    const filePath = part.kind === "file" ? `${clinic.id}/${ORDER_FOLDER}/${crypto.randomUUID()}.${EXTENSIONS[part.mime]}` : null;
    const { data: order, error } = await admin
      .from("supply_orders")
      .insert({
        clinic_id: clinic.id,
        source: "email",
        created_by: null,
        email_message_id: `${messageId}#${i}`,
        email_from: mail.from?.value[0]?.address?.slice(0, 200) ?? null,
        email_subject: mail.subject?.slice(0, 300) ?? null,
        file_path: filePath,
        file_name: part.kind === "file" ? part.name?.slice(0, 255) ?? null : null,
        file_mime: part.kind === "file" ? part.mime : null,
        extraction_model: ORDER_EXTRACTION_MODEL,
      })
      .select("id, clinic_id")
      .single();
    if (error?.code === "23505") continue; // Already imported (a retried run).
    if (error || !order) throw new Error(`Failed to record an emailed order: ${error?.message}`);
    room--;
    created++;

    if (part.kind === "file") {
      const { error: uploadError } = await admin.storage.from("sds-files").upload(filePath!, part.bytes, { contentType: part.mime, upsert: false });
      if (uploadError) {
        await admin.from("supply_orders").update({ status: "failed", error: "The attachment could not be stored." }).eq("id", order.id);
        continue;
      }
      await readOrder(admin, order, { kind: "file", bytes: part.bytes, mime: part.mime });
    } else {
      await readOrder(admin, order, { kind: "text", text: part.text });
    }
  }
  return created;
}
