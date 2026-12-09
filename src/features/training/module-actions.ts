"use server";

import { randomBytes } from "node:crypto";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { publicTrainingPath, routes } from "@/config/site";
import { ScannerError } from "@/features/sds/extract";
import { jurisdictionOf } from "@/features/readiness/jurisdiction";
import { generateModuleContent, MODULE_MODEL } from "@/features/training/generate";
import {
  ASSIGNMENT_VALID_DAYS,
  assignmentOpen,
  gradeQuiz,
  LANGUAGE_NAMES,
  LANGUAGES,
  StoredModuleSchema,
  signatureMatches,
  UI_TEXT,
} from "@/features/training/module";
import { requireClinic } from "@/lib/auth/dal";
import { env } from "@/lib/env";
import type { Json } from "@/lib/supabase/database.types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

async function requireEditor() {
  const ctx = await requireClinic();
  if (ctx.clinic.role !== "owner" && ctx.clinic.role !== "admin") throw new Error("Only clinic owners and admins can manage trainings.");
  return ctx;
}

/** Writes (or rewrites) the micro-training of a confirmed SDS. A rewrite needs a new approval. */
export async function generateTrainingModule(input: { sdsId: string }): Promise<Result & { moduleId?: string }> {
  const { user, clinic } = await requireEditor();
  const sdsId = z.uuid().safeParse(input.sdsId);
  if (!sdsId.success) return { ok: false, error: "Invalid request." };
  const supabase = await createClient();
  const { data: sds } = await supabase
    .from("sds_documents")
    .select("id, status, archived_at, reviewed_at, product_name, manufacturer, signal_word, pictograms, hazard_statements, ppe, sections, ingredients, recommended_use")
    .eq("clinic_id", clinic.id)
    .eq("id", sdsId.data)
    .maybeSingle();
  if (!sds || sds.status !== "current" || sds.archived_at || !sds.reviewed_at || !sds.product_name) {
    return { ok: false, error: "Confirm this SDS in your library first: trainings are written from confirmed SDSs only." };
  }

  try {
    const { content, model } = await generateModuleContent({
      product_name: sds.product_name,
      manufacturer: sds.manufacturer,
      signal_word: sds.signal_word,
      pictograms: sds.pictograms,
      hazard_statements: sds.hazard_statements,
      ppe: sds.ppe,
      sections: sds.sections,
      ingredients: sds.ingredients,
      recommended_use: sds.recommended_use,
    }, jurisdictionOf(clinic.country, clinic.state));
    const { data, error } = await supabase
      .from("training_modules")
      .upsert(
        {
          clinic_id: clinic.id,
          sds_id: sds.id,
          sds_reviewed_at: sds.reviewed_at,
          content: content as unknown as Json,
          status: "draft",
          approved_by: null,
          approved_at: null,
          model: model ?? MODULE_MODEL,
          created_by: user.id,
        },
        { onConflict: "clinic_id,sds_id" }
      )
      .select("id")
      .single();
    if (error || !data) return { ok: false, error: "We couldn't save this training. Please try again." };
    revalidatePath(routes.trainingModules);
    return { ok: true, moduleId: data.id };
  } catch (e) {
    if (e instanceof ScannerError) return { ok: false, error: e.message };
    console.error("[training] generation failed", e);
    return { ok: false, error: "Something went wrong while writing this training. Please try again." };
  }
}

const approveSchema = z.object({ id: z.uuid(), practiceNotes: z.string().trim().max(1000) });

/** The manager read both languages and approves the module for the team. */
export async function approveTrainingModule(input: z.input<typeof approveSchema>): Promise<Result> {
  const { user, clinic } = await requireEditor();
  const parsed = approveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Practice notes are limited to 1,000 characters." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("training_modules")
    .update({ status: "approved", approved_by: user.id, approved_at: new Date().toISOString(), practice_notes: parsed.data.practiceNotes || null })
    .eq("clinic_id", clinic.id)
    .eq("id", parsed.data.id);
  if (error) return { ok: false, error: "We couldn't approve this training. Please try again." };
  revalidatePath(routes.trainingModules);
  return { ok: true };
}

const assignSchema = z.object({ moduleId: z.uuid(), staffIds: z.array(z.uuid()).min(1).max(200) });

export type AssignResult = { ok: true; links: { name: string; url: string }[] } | { ok: false; error: string };

/** One private link per employee, valid ASSIGNMENT_VALID_DAYS days. */
export async function assignTrainingModule(input: z.input<typeof assignSchema>): Promise<AssignResult> {
  const { user, clinic } = await requireEditor();
  const parsed = assignSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Choose at least one employee." };
  const supabase = await createClient();
  const { data: mod } = await supabase
    .from("training_modules")
    .select("id, status")
    .eq("clinic_id", clinic.id)
    .eq("id", parsed.data.moduleId)
    .maybeSingle();
  if (!mod || mod.status !== "approved") return { ok: false, error: "Approve this training before assigning it." };

  const { data: staff } = await supabase
    .from("staff_members")
    .select("id, full_name, left_on")
    .eq("clinic_id", clinic.id)
    .in("id", parsed.data.staffIds);
  const active = (staff ?? []).filter((s) => !s.left_on || s.left_on > new Date().toISOString().slice(0, 10));
  if (active.length === 0) return { ok: false, error: "Choose at least one current employee." };

  const expires = new Date(Date.now() + ASSIGNMENT_VALID_DAYS * 86_400_000).toISOString();
  const rows = active.map((s) => ({
    clinic_id: clinic.id,
    module_id: mod.id,
    staff_member_id: s.id,
    token: randomBytes(24).toString("base64url"),
    created_by: user.id,
    expires_at: expires,
  }));
  const { error } = await supabase.from("training_assignments").insert(rows);
  if (error) return { ok: false, error: "We couldn't create the links. Please try again." };
  revalidatePath(routes.trainingModules);
  const base = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  return { ok: true, links: active.map((s, i) => ({ name: s.full_name, url: `${base}${publicTrainingPath(rows[i].token)}` })) };
}

export async function withdrawAssignment(input: { id: string }): Promise<Result> {
  const { clinic } = await requireEditor();
  const id = z.uuid().safeParse(input.id);
  if (!id.success) return { ok: false, error: "Invalid request." };
  const supabase = await createClient();
  const { error } = await supabase.from("training_assignments").delete().eq("clinic_id", clinic.id).eq("id", id.data).is("completed_at", null);
  if (error) return { ok: false, error: "We couldn't withdraw this link." };
  revalidatePath(routes.trainingModules);
  return { ok: true };
}

const completeSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{32,64}$/),
  language: z.enum(LANGUAGES),
  answers: z.array(z.number().int().min(0).max(2)).max(10),
  signature: z.string().trim().min(2).max(120),
  confirmed: z.literal(true),
});

/**
 * Employee side (no account): checks the private link, the quiz and the
 * signature, then records a new-hazard training for that employee.
 */
export async function completeTraining(input: z.input<typeof completeSchema>): Promise<Result> {
  const parsed = completeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Answer every question, sign and confirm." };
  const { token, language, answers, signature } = parsed.data;
  const t = UI_TEXT[language];
  const admin = createAdminClient();
  if (!admin) return { ok: false, error: t.expired };

  const { data: a } = await admin
    .from("training_assignments")
    .select("id, clinic_id, module_id, staff_member_id, created_by, completed_at, expires_at")
    .eq("token", token)
    .maybeSingle();
  if (!a || !assignmentOpen(a)) return { ok: false, error: t.expired };

  const [{ data: mod }, { data: person }] = await Promise.all([
    admin.from("training_modules").select("id, status, content, sds_id").eq("id", a.module_id).maybeSingle(),
    admin.from("staff_members").select("full_name").eq("id", a.staff_member_id).maybeSingle(),
  ]);
  if (!mod || mod.status !== "approved" || !person) return { ok: false, error: t.expired };
  const content = StoredModuleSchema.safeParse(mod.content);
  if (!content.success) return { ok: false, error: t.expired };
  const version = content.data[language];
  if (!version) return { ok: false, error: t.expired };

  const grade = gradeQuiz(version, answers);
  if (!grade.passed) return { ok: false, error: t.retry };
  if (!signatureMatches(signature, person.full_name)) return { ok: false, error: t.nameMismatch };

  const { data: sds } = await admin.from("sds_documents").select("product_name").eq("id", mod.sds_id).maybeSingle();
  const now = new Date();
  const { data: record, error: recordError } = await admin
    .from("training_records")
    .insert({
      clinic_id: a.clinic_id,
      staff_member_id: a.staff_member_id,
      topic: "new_hazard",
      trained_on: now.toISOString().slice(0, 10),
      trainer: "HazLedger micro-training",
      notes: `${sds?.product_name ?? "Product"} (${LANGUAGE_NAMES[language]}). Quiz ${grade.correct}/${grade.total}. Signed "${signature}" on ${now.toISOString().slice(0, 16).replace("T", " ")} UTC.`.slice(0, 1000),
      created_by: a.created_by,
    })
    .select("id")
    .single();
  if (recordError || !record) return { ok: false, error: "Something went wrong. Please try again." };

  const { error } = await admin
    .from("training_assignments")
    .update({ completed_at: now.toISOString(), language, quiz_correct: grade.correct, quiz_total: grade.total, signature, training_record_id: record.id })
    .eq("id", a.id)
    .is("completed_at", null);
  if (error) return { ok: false, error: "Something went wrong. Please try again." };
  return { ok: true };
}
