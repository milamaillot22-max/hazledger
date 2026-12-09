"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { TRAINING_TOPICS, type TrainingTopic } from "@/features/training/status";
import { requireClinic } from "@/lib/auth/dal";
import { getMessages } from "@/lib/i18n/locale";
import { createClient } from "@/lib/supabase/server";

export type FormState = { status: "idle" | "ok" | "error"; message?: string };

async function requireEditor() {
  const ctx = await requireClinic();
  const { t } = await getMessages();
  const e = t.training.errors;
  if (ctx.clinic.role !== "owner" && ctx.clinic.role !== "admin") throw new Error(e.editorsOnly);
  return { ...ctx, e };
}

type Errors = Awaited<ReturnType<typeof getMessages>>["t"]["training"]["errors"];
const ISSUE_CODES = ["fullName", "attendees", "topic", "date", "notes"] as const;

/** The schemas carry message codes; this turns the first one into the user's language. */
function issueMessage(error: z.ZodError, e: Errors): string {
  const code = error.issues[0]?.message as (typeof ISSUE_CODES)[number] | undefined;
  return code && ISSUE_CODES.includes(code) ? e[code] : e.checkFields;
}

const today = () => new Date().toISOString().slice(0, 10);
const isoDate = z.union([z.iso.date(), z.literal("")]).optional();

const staffSchema = z.object({
  full_name: z.string().trim().min(2, "fullName").max(120),
  job_title: z.string().trim().max(80).optional(),
  started_on: isoDate,
});

export async function addStaffMember(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user, clinic, e } = await requireEditor();
  const parsed = staffSchema.safeParse({
    full_name: formData.get("full_name"),
    job_title: formData.get("job_title") ?? undefined,
    started_on: formData.get("started_on") ?? undefined,
  });
  if (!parsed.success) return { status: "error", message: issueMessage(parsed.error, e) };
  const v = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("staff_members").insert({
    clinic_id: clinic.id,
    full_name: v.full_name,
    job_title: v.job_title || null,
    started_on: v.started_on || null,
    created_by: user.id,
  });
  if (error) return { status: "error", message: e.cantAdd };
  refresh();
  return { status: "ok", message: e.added(v.full_name) };
}

const topicKeys = Object.keys(TRAINING_TOPICS) as [TrainingTopic, ...TrainingTopic[]];

const sessionSchema = z.object({
  staff_ids: z.array(z.uuid()).min(1, "attendees"),
  topic: z.enum(topicKeys, { error: "topic" }),
  trained_on: z.iso.date({ error: "date" }),
  trainer: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(1000, "notes").optional(),
});

/** One training session, recorded for everyone who attended. */
export async function recordTrainingSession(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user, clinic, e } = await requireEditor();
  const parsed = sessionSchema.safeParse({
    staff_ids: formData.getAll("staff_ids"),
    topic: formData.get("topic") ?? undefined,
    trained_on: formData.get("trained_on"),
    trainer: formData.get("trainer") ?? undefined,
    notes: formData.get("notes") ?? undefined,
  });
  if (!parsed.success) return { status: "error", message: issueMessage(parsed.error, e) };
  const v = parsed.data;
  if (v.trained_on > today()) return { status: "error", message: e.future };

  const supabase = await createClient();
  const { error } = await supabase.from("training_records").insert(
    [...new Set(v.staff_ids)].map((staff_member_id) => ({
      clinic_id: clinic.id,
      staff_member_id,
      topic: v.topic,
      trained_on: v.trained_on,
      trainer: v.trainer || null,
      notes: v.notes || null,
      created_by: user.id,
    })),
  );
  if (error) return { status: "error", message: e.cantSave };
  refresh();
  const n = v.staff_ids.length;
  return { status: "ok", message: e.recorded(n) };
}

/** Someone left the practice: kept with their training history, hidden from active staff. */
export async function markStaffLeft(formData: FormData) {
  const { clinic } = await requireEditor();
  const id = z.uuid().parse(formData.get("id"));
  const supabase = await createClient();
  await supabase.from("staff_members").update({ left_on: today() }).eq("id", id).eq("clinic_id", clinic.id);
  refresh();
}

export async function markStaffReturned(formData: FormData) {
  const { clinic } = await requireEditor();
  const id = z.uuid().parse(formData.get("id"));
  const supabase = await createClient();
  await supabase.from("staff_members").update({ left_on: null }).eq("id", id).eq("clinic_id", clinic.id);
  refresh();
}

/** Corrects a record entered by mistake. */
export async function deleteTrainingRecord(formData: FormData) {
  const { clinic } = await requireEditor();
  const id = z.uuid().parse(formData.get("id"));
  const supabase = await createClient();
  await supabase.from("training_records").delete().eq("id", id).eq("clinic_id", clinic.id);
  refresh();
}
