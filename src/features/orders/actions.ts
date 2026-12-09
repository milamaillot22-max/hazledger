"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { routes } from "@/config/site";
import { getBillingState } from "@/features/billing/server";
import { ORDER_EXTRACTION_MODEL } from "@/features/orders/extract";
import { readOrder } from "@/features/orders/record";
import { ORDER_FOLDER, ORDER_LIMITS } from "@/features/orders/schema";
import { ACCEPTED_MIME_TYPES, MAX_UPLOAD_BYTES } from "@/features/sds/schema";
import { requireClinic } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

const EDITOR_ROLES = new Set(["owner", "admin"]);
const LIVE = new Set(["trialing", "subscribed", "past_due"]);

async function requireEditor() {
  const ctx = await requireClinic();
  if (!EDITOR_ROLES.has(ctx.clinic.role)) throw new Error("Only clinic owners and admins can import orders.");
  return ctx;
}

const uploadSchema = z.object({
  path: z.string().min(1).max(300),
  name: z.string().max(255).optional(),
  size: z.number().int().positive().max(MAX_UPLOAD_BYTES),
  mime: z.enum(ACCEPTED_MIME_TYPES),
});

export type OrderUploadResult = { ok: true; items: number } | { ok: false; error: string };

/** Called after the browser uploaded the file to `sds-files/<clinic_id>/orders/…`. */
export async function processOrderUpload(input: z.input<typeof uploadSchema>): Promise<OrderUploadResult> {
  const { clinic } = await requireEditor();
  const parsed = uploadSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Use a PDF, JPEG, PNG or WebP file under 20 MB." };
  const { path, name, mime } = parsed.data;
  if (!path.startsWith(`${clinic.id}/${ORDER_FOLDER}/`) || path.includes("..")) return { ok: false, error: "Invalid upload location." };

  const billing = await getBillingState(clinic.id);
  if (!LIVE.has(billing.entitlement.kind)) return { ok: false, error: "Importing orders requires an active plan. Open Billing to continue." };

  const supabase = await createClient();
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);
  const { count } = await supabase
    .from("supply_orders")
    .select("id", { count: "exact", head: true })
    .eq("clinic_id", clinic.id)
    .gte("created_at", monthStart.toISOString());
  const limit = billing.entitlement.kind === "trialing" ? ORDER_LIMITS.trialing : ORDER_LIMITS.other;
  if ((count ?? 0) >= limit) return { ok: false, error: `You have imported ${limit} orders this month, the limit for your plan. Contact us if you need more.` };

  const { data: order, error } = await supabase
    .from("supply_orders")
    .insert({ clinic_id: clinic.id, source: "upload", file_path: path, file_name: name ?? null, file_mime: mime, extraction_model: ORDER_EXTRACTION_MODEL })
    .select("id, clinic_id")
    .single();
  if (error || !order) return { ok: false, error: "We couldn't record this order. Please try again." };

  const { data: file, error: downloadError } = await supabase.storage.from("sds-files").download(path);
  if (downloadError || !file) {
    await supabase.from("supply_orders").update({ status: "failed", error: "We couldn't read the uploaded file." }).eq("id", order.id);
    return { ok: false, error: "We couldn't read the uploaded file." };
  }
  const result = await readOrder(supabase, order, { kind: "file", bytes: Buffer.from(await file.arrayBuffer()), mime });
  revalidatePath(routes.orders);
  return result;
}

const decisionSchema = z.object({
  ids: z.array(z.uuid()).min(1).max(300),
  decision: z.enum(["needs_sds", "not_hazardous"]).nullable(),
});

/** The manager's decision on one or more order lines (null = undo). */
export async function decideOrderItems(input: z.input<typeof decisionSchema>): Promise<{ ok: boolean; error?: string }> {
  const { user, clinic } = await requireEditor();
  const parsed = decisionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request." };
  const { ids, decision } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase
    .from("supply_order_items")
    .update(
      decision
        ? { decision, decided_by: user.id, decided_at: new Date().toISOString() }
        : { decision: null, decided_by: null, decided_at: null, sds_id: null }
    )
    .eq("clinic_id", clinic.id)
    .in("id", ids);
  if (error) return { ok: false, error: "We couldn't save this decision. Please try again." };
  revalidatePath(routes.orders);
  return { ok: true };
}

/** Accept the AI suggestions for every undecided line where it was sure. "unsure" lines stay for the manager. */
export async function acceptOrderSuggestions(): Promise<{ ok: boolean; error?: string }> {
  const { user, clinic } = await requireEditor();
  const supabase = await createClient();
  const now = new Date().toISOString();
  for (const [suggestion, decision] of [
    ["chemical", "needs_sds"],
    ["not_chemical", "not_hazardous"],
  ] as const) {
    const { error } = await supabase
      .from("supply_order_items")
      .update({ decision, decided_by: user.id, decided_at: now })
      .eq("clinic_id", clinic.id)
      .is("decision", null)
      .eq("suggestion", suggestion);
    if (error) return { ok: false, error: "We couldn't save these decisions. Please try again." };
  }
  revalidatePath(routes.orders);
  return { ok: true };
}

const linkSchema = z.object({ id: z.uuid(), sdsId: z.uuid().nullable() });

/** Tie an ordered product to the SDS already in the library that covers it. */
export async function linkOrderItem(input: z.input<typeof linkSchema>): Promise<{ ok: boolean; error?: string }> {
  const { user, clinic } = await requireEditor();
  const parsed = linkSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("supply_order_items")
    .update({ sds_id: parsed.data.sdsId, decision: "needs_sds", decided_by: user.id, decided_at: new Date().toISOString() })
    .eq("clinic_id", clinic.id)
    .eq("id", parsed.data.id);
  if (error) return { ok: false, error: "We couldn't link this SDS. Please try again." };
  revalidatePath(routes.orders);
  return { ok: true };
}
