"use server";

import { randomBytes } from "node:crypto";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { publicTrainingPath, routes } from "@/config/site";
import { ScannerError } from "@/features/sds/extract";
import { jurisdictionOf } from "@/features/readiness/jurisdiction";
import { WHMIS_COURSE_VERSION, whmisCourse } from "@/features/training/whmis-course";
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
import { withAiClinic } from "@/lib/ai-clinic";
import { requireClinic } from "@/lib/auth/dal";
import { getMessages } from "@/lib/i18n/locale";
import { env } from "@/lib/env";
import type { Json } from "@/lib/supabase/database.types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

async function requireEditor() {
  const ctx = await requireClinic();
  const { locale, t } = await getMessages();
  const e = t.modules.errors;
  if (ctx.clinic.role !== "owner" && ctx.clinic.role !== "admin") throw new Error(e.editorsOnly);
  return { ...ctx, e, locale, t };
}

/** Writes (or rewrites) the micro-training of a confirmed SDS. A rewrite needs a new approval. */
export async function generateTrainingModule(input: { sdsId: string }): Promise<Result & { moduleId?: string }> {
  const { user, clinic, e: m, locale, t } = await requireEditor();
  const sdsId = z.uuid().safeParse(input.sdsId);
  if (!sdsId.success) return { ok: false, error: m.invalid };
  const supabase = await createClient();
  const { data: sds } = await supabase
    .from("sds_documents")
    .select("id, status, archived_at, reviewed_at, product_name, manufacturer, signal_word, pictograms, hazard_statements, ppe, sections, ingredients, recommended_use")
    .eq("clinic_id", clinic.id)
    .eq("id", sdsId.data)
    .maybeSingle();
  if (!sds || sds.status !== "current" || sds.archived_at || !sds.reviewed_at || !sds.product_name) {
    return { ok: false, error: m.confirmSds };
  }

  const productName = sds.product_name; // narrowed above; closures lose the narrowing
  try {
    const { content, model } = await withAiClinic(clinic.id, () => generateModuleContent({
      product_name: productName,
      manufacturer: sds.manufacturer,
      signal_word: sds.signal_word,
      pictograms: sds.pictograms,
      hazard_statements: sds.hazard_statements,
      ppe: sds.ppe,
      sections: sds.sections,
      ingredients: sds.ingredients,
      recommended_use: sds.recommended_use,
    }, jurisdictionOf(clinic.country, clinic.state)));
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
    if (error || !data) return { ok: false, error: m.cantSave };
    revalidatePath(routes.trainingModules);
    return { ok: true, moduleId: data.id };
  } catch (e) {
    if (e instanceof ScannerError) {
      return { ok: false, error: locale === "en" ? e.message : (t.sdsErrors.scanner[e.code] ?? m.writeFailed) };
    }
    console.error("[training] generation failed", e);
    return { ok: false, error: m.writeFailed };
  }
}

/** Opens the clinic's general WHMIS course (Canadian clinics), as a draft to read and approve. */
export async function startWhmisCourse(): Promise<Result> {
  const { user, clinic, e } = await requireEditor();
  if (clinic.country !== "CA") return { ok: false, error: e.caOnly };
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("training_modules")
    .select("id")
    .eq("clinic_id", clinic.id)
    .eq("kind", "whmis_general")
    .maybeSingle();
  if (!existing) {
    const { error } = await supabase.from("training_modules").insert({
      clinic_id: clinic.id,
      kind: "whmis_general",
      course_version: WHMIS_COURSE_VERSION,
      // The course text lives in the application (whmis-course.ts), by version.
      content: { course: "whmis_general", version: WHMIS_COURSE_VERSION },
      status: "draft",
      created_by: user.id,
    });
    if (error) return { ok: false, error: e.cantOpen };
  }
  revalidatePath(routes.trainingWhmis);
  return { ok: true };
}

const approveSchema = z.object({ id: z.uuid(), practiceNotes: z.string().trim().max(1000) });

/** The manager read both languages and approves the module for the team. */
export async function approveTrainingModule(input: z.input<typeof approveSchema>): Promise<Result> {
  const { user, clinic, e } = await requireEditor();
  const parsed = approveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: e.notesTooLong };
  const supabase = await createClient();
  const { error } = await supabase
    .from("training_modules")
    .update({ status: "approved", approved_by: user.id, approved_at: new Date().toISOString(), practice_notes: parsed.data.practiceNotes || null })
    .eq("clinic_id", clinic.id)
    .eq("id", parsed.data.id);
  if (error) return { ok: false, error: e.cantApprove };
  revalidatePath(routes.trainingModules);
  revalidatePath(routes.trainingWhmis);
  return { ok: true };
}

const assignSchema = z.object({ moduleId: z.uuid(), staffIds: z.array(z.uuid()).min(1).max(200) });

export type AssignResult = { ok: true; links: { name: string; url: string }[] } | { ok: false; error: string };

/** One private link per employee, valid ASSIGNMENT_VALID_DAYS days. */
export async function assignTrainingModule(input: z.input<typeof assignSchema>): Promise<AssignResult> {
  const { user, clinic, e } = await requireEditor();
  const parsed = assignSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: e.chooseEmployee };
  const supabase = await createClient();
  const { data: mod } = await supabase
    .from("training_modules")
    .select("id, status")
    .eq("clinic_id", clinic.id)
    .eq("id", parsed.data.moduleId)
    .maybeSingle();
  if (!mod || mod.status !== "approved") return { ok: false, error: e.approveFirst };

  const { data: staff } = await supabase
    .from("staff_members")
    .select("id, full_name, left_on")
    .eq("clinic_id", clinic.id)
    .in("id", parsed.data.staffIds);
  const active = (staff ?? []).filter((s) => !s.left_on || s.left_on > new Date().toISOString().slice(0, 10));
  if (active.length === 0) return { ok: false, error: e.chooseCurrent };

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
  if (error) return { ok: false, error: e.cantCreateLinks };
  revalidatePath(routes.trainingModules);
  revalidatePath(routes.trainingWhmis);
  const base = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  return { ok: true, links: active.map((s, i) => ({ name: s.full_name, url: `${base}${publicTrainingPath(rows[i].token)}` })) };
}

export async function withdrawAssignment(input: { id: string }): Promise<Result> {
  const { clinic, e } = await requireEditor();
  const id = z.uuid().safeParse(input.id);
  if (!id.success) return { ok: false, error: e.invalid };
  const supabase = await createClient();
  const { error } = await supabase.from("training_assignments").delete().eq("clinic_id", clinic.id).eq("id", id.data).is("completed_at", null);
  if (error) return { ok: false, error: e.cantWithdraw };
  revalidatePath(routes.trainingModules);
  revalidatePath(routes.trainingWhmis);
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
  if (!parsed.success) {
    const lang = LANGUAGES.find((l) => l === input.language) ?? "en";
    return { ok: false, error: UI_TEXT[lang].incomplete };
  }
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

  const [{ data: mod }, { data: person }, { data: clinic }] = await Promise.all([
    admin.from("training_modules").select("id, kind, status, content, sds_id, course_version").eq("id", a.module_id).maybeSingle(),
    admin.from("staff_members").select("full_name").eq("id", a.staff_member_id).maybeSingle(),
    admin.from("clinics").select("country, state").eq("id", a.clinic_id).maybeSingle(),
  ]);
  if (!mod || mod.status !== "approved" || !person || !clinic) return { ok: false, error: t.expired };

  // What was taken: the general WHMIS course (initial training) or a product's micro-training (new hazard).
  let quiz: { quiz: { answer: number }[] };
  let topic: "initial" | "new_hazard";
  let subject: string;
  let trainer: string;
  if (mod.kind === "whmis_general") {
    const j = jurisdictionOf(clinic.country, clinic.state);
    if (j.kind !== "whmis" || mod.course_version !== WHMIS_COURSE_VERSION || (language !== "en" && language !== "fr")) return { ok: false, error: t.expired };
    quiz = whmisCourse(language, j.province);
    topic = "initial";
    subject = `WHMIS general course v${WHMIS_COURSE_VERSION}`;
    trainer = "HazLedger WHMIS course";
  } else {
    const content = StoredModuleSchema.safeParse(mod.content);
    if (!content.success || !mod.sds_id) return { ok: false, error: t.expired };
    const version = content.data[language];
    if (!version) return { ok: false, error: t.expired };
    quiz = version;
    topic = "new_hazard";
    const { data: sds } = await admin.from("sds_documents").select("product_name").eq("id", mod.sds_id).maybeSingle();
    subject = sds?.product_name ?? "Product";
    trainer = "HazLedger micro-training";
  }

  const grade = gradeQuiz(quiz, answers);
  if (!grade.passed) return { ok: false, error: t.retry };
  if (!signatureMatches(signature, person.full_name)) return { ok: false, error: t.nameMismatch };

  const now = new Date();
  const { data: record, error: recordError } = await admin
    .from("training_records")
    .insert({
      clinic_id: a.clinic_id,
      staff_member_id: a.staff_member_id,
      topic,
      trained_on: now.toISOString().slice(0, 10),
      trainer,
      notes: `${subject} (${LANGUAGE_NAMES[language]}). Quiz ${grade.correct}/${grade.total}. Signed "${signature}" on ${now.toISOString().slice(0, 16).replace("T", " ")} UTC.`.slice(0, 1000),
      created_by: a.created_by,
    })
    .select("id")
    .single();
  if (recordError || !record) return { ok: false, error: t.failed };

  const { error } = await admin
    .from("training_assignments")
    .update({ completed_at: now.toISOString(), language, quiz_correct: grade.correct, quiz_total: grade.total, signature, training_record_id: record.id })
    .eq("id", a.id)
    .is("completed_at", null);
  if (error) return { ok: false, error: t.failed };
  return { ok: true };
}
