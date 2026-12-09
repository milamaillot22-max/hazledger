"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { HBV_STATUSES, TRAINING_KINDS, type BbpTrainingKind, type HbvStatus } from "@/features/bloodborne/check";
import { requireClinic } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

export type BbpFormState = { status: "idle" | "ok" | "error"; message?: string };

async function requireEditor() {
  const ctx = await requireClinic();
  if (ctx.clinic.role !== "owner" && ctx.clinic.role !== "admin") {
    throw new Error("Only clinic owners and admins can change bloodborne pathogens records.");
  }
  // OSHA-only module: it records hepatitis B vaccination status (health
  // information). Canadian clinics never store it (privacy assessment, s. 17).
  if (ctx.clinic.country !== "US") {
    throw new Error("The bloodborne pathogens module is available to US clinics only.");
  }
  return ctx;
}

const today = () => new Date().toISOString().slice(0, 10);
const text = (max: number) => z.string().trim().max(max).optional();
const pastDate = z.iso.date().refine((d) => d <= today(), "The date cannot be in the future.");
const fail = (message: string): BbpFormState => ({ status: "error", message });

const jobSchema = z.object({
  title: z.string().trim().min(2).max(80),
  exposure: z.enum(["all", "some"]),
  tasks: z.array(z.string().trim().min(2).max(200)).max(20),
});

const programSchema = z.object({
  applies: z.boolean(),
  exposure_jobs: z.array(jobSchema).max(30),
  engineering_controls: text(2000),
  work_practices: text(2000),
  ppe: text(2000),
  housekeeping: text(2000),
  hbv_provider: text(300),
  post_exposure_provider: text(300),
  plan_location: text(300),
});

export async function saveBbpProgram(_prev: BbpFormState, formData: FormData): Promise<BbpFormState> {
  const { user, clinic } = await requireEditor();
  let jobs: unknown = [];
  try {
    jobs = JSON.parse(String(formData.get("exposure_jobs") ?? "[]"));
  } catch {
    return fail("The job list could not be read. Please try again.");
  }
  const parsed = programSchema.safeParse({
    applies: formData.get("applies") === "on",
    exposure_jobs: Array.isArray(jobs)
      ? jobs.map((j) => ({ ...j, tasks: (j?.tasks ?? []).filter((t: string) => String(t).trim()) })).filter((j) => String(j?.title ?? "").trim())
      : [],
    engineering_controls: formData.get("engineering_controls") ?? undefined,
    work_practices: formData.get("work_practices") ?? undefined,
    ppe: formData.get("ppe") ?? undefined,
    housekeeping: formData.get("housekeeping") ?? undefined,
    hbv_provider: formData.get("hbv_provider") ?? undefined,
    post_exposure_provider: formData.get("post_exposure_provider") ?? undefined,
    plan_location: formData.get("plan_location") ?? undefined,
  });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the highlighted fields.");
  const v = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("bbp_programs").upsert(
    {
      clinic_id: clinic.id,
      applies: v.applies,
      exposure_jobs: v.exposure_jobs,
      engineering_controls: v.engineering_controls || null,
      work_practices: v.work_practices || null,
      ppe: v.ppe || null,
      housekeeping: v.housekeeping || null,
      hbv_provider: v.hbv_provider || null,
      post_exposure_provider: v.post_exposure_provider || null,
      plan_location: v.plan_location || null,
      updated_by: user.id,
    },
    { onConflict: "clinic_id" }
  );
  if (error) return fail("We couldn't save your plan. Please try again.");
  refresh();
  return { status: "ok", message: "Plan saved." };
}

/** (c)(1)(iv): the manager confirms the plan was reviewed and is up to date. */
export async function markBbpPlanReviewed(): Promise<BbpFormState> {
  const { user, clinic } = await requireEditor();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bbp_programs")
    .update({ reviewed_on: today(), reviewed_by: user.id, updated_by: user.id })
    .eq("clinic_id", clinic.id)
    .select("clinic_id");
  if (error || !data?.length) return fail("Save the plan first, then record the review.");
  refresh();
  return { status: "ok", message: "Review recorded for today." };
}

export async function setStaffExposure(input: { staffId: string; exposure: boolean }): Promise<BbpFormState> {
  const { clinic } = await requireEditor();
  const v = z.object({ staffId: z.uuid(), exposure: z.boolean() }).parse(input);
  const supabase = await createClient();
  const { error } = await supabase
    .from("staff_members")
    .update({ bbp_exposure: v.exposure })
    .eq("id", v.staffId)
    .eq("clinic_id", clinic.id);
  if (error) return fail("We couldn't save this. Please try again.");
  refresh();
  return { status: "ok" };
}

const hbvKeys = Object.keys(HBV_STATUSES) as [HbvStatus, ...HbvStatus[]];

export async function setHbvStatus(_prev: BbpFormState, formData: FormData): Promise<BbpFormState> {
  const { user, clinic } = await requireEditor();
  const parsed = z
    .object({
      staffId: z.uuid(),
      status: z.enum(hbvKeys, { error: "Choose a status." }),
      offered_on: z.union([pastDate, z.literal("")]).optional(),
      declination_signed_on: z.union([pastDate, z.literal("")]).optional(),
    })
    .safeParse({
      staffId: formData.get("staffId"),
      status: formData.get("status"),
      offered_on: formData.get("offered_on") ?? undefined,
      declination_signed_on: formData.get("declination_signed_on") ?? undefined,
    });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the fields.");
  const v = parsed.data;
  if (v.status === "declined" && !v.declination_signed_on) {
    return fail("Enter the date the employee signed the declination statement (Appendix A).");
  }
  const supabase = await createClient();
  const { error } = await supabase.from("bbp_hbv_status").upsert(
    {
      staff_member_id: v.staffId,
      clinic_id: clinic.id,
      status: v.status,
      offered_on: v.offered_on || null,
      declination_signed_on: v.status === "declined" ? v.declination_signed_on || null : null,
      updated_by: user.id,
    },
    { onConflict: "staff_member_id" }
  );
  if (error) return fail("We couldn't save this status. Please try again.");
  refresh();
  return { status: "ok", message: "Status saved." };
}

export async function recordDeviceReview(_prev: BbpFormState, formData: FormData): Promise<BbpFormState> {
  const { user, clinic } = await requireEditor();
  const parsed = z
    .object({
      reviewed_on: pastDate,
      devices_considered: z.string().trim().min(3, "List the devices you looked at.").max(2000),
      devices_selected: text(2000),
      employee_input: z.string().trim().min(3, "Name the front-line employees who gave input and what they said.").max(2000),
      notes: text(2000),
    })
    .safeParse({
      reviewed_on: formData.get("reviewed_on"),
      devices_considered: formData.get("devices_considered"),
      devices_selected: formData.get("devices_selected") ?? undefined,
      employee_input: formData.get("employee_input"),
      notes: formData.get("notes") ?? undefined,
    });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the fields.");
  const v = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("bbp_device_reviews").insert({
    clinic_id: clinic.id,
    reviewed_on: v.reviewed_on,
    devices_considered: v.devices_considered,
    devices_selected: v.devices_selected || null,
    employee_input: v.employee_input,
    notes: v.notes || null,
    created_by: user.id,
  });
  if (error) return fail("We couldn't save this review. Please try again.");
  refresh();
  return { status: "ok", message: "Safer device review recorded." };
}

const kindKeys = Object.keys(TRAINING_KINDS) as [BbpTrainingKind, ...BbpTrainingKind[]];

export async function recordBbpTraining(_prev: BbpFormState, formData: FormData): Promise<BbpFormState> {
  const { user, clinic } = await requireEditor();
  const parsed = z
    .object({
      trained_on: pastDate,
      kind: z.enum(kindKeys),
      content_summary: z.string().trim().min(3, "Summarize what the training covered.").max(2000),
      trainer_name: z.string().trim().min(2, "Enter the trainer's name.").max(120),
      trainer_qualifications: z.string().trim().min(2, "Enter the trainer's qualifications.").max(500),
      attendees: z.array(z.uuid()).min(1, "Select who attended."),
    })
    .safeParse({
      trained_on: formData.get("trained_on"),
      kind: formData.get("kind"),
      content_summary: formData.get("content_summary"),
      trainer_name: formData.get("trainer_name"),
      trainer_qualifications: formData.get("trainer_qualifications"),
      attendees: formData.getAll("attendees"),
    });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the fields.");
  const v = parsed.data;
  const supabase = await createClient();

  const { data: staff, error: staffError } = await supabase
    .from("staff_members")
    .select("id, job_title")
    .eq("clinic_id", clinic.id)
    .in("id", v.attendees);
  if (staffError || (staff ?? []).length !== v.attendees.length) return fail("Some attendees could not be found. Reload the page.");

  const { data: session, error } = await supabase
    .from("bbp_training_sessions")
    .insert({
      clinic_id: clinic.id,
      trained_on: v.trained_on,
      kind: v.kind,
      content_summary: v.content_summary,
      trainer_name: v.trainer_name,
      trainer_qualifications: v.trainer_qualifications,
      created_by: user.id,
    })
    .select("id")
    .single();
  if (error || !session) return fail("We couldn't record this training. Please try again.");
  const { error: attError } = await supabase.from("bbp_training_attendees").insert(
    (staff ?? []).map((s) => ({ session_id: session.id, staff_member_id: s.id, clinic_id: clinic.id, job_title: s.job_title }))
  );
  if (attError) return fail("The session was saved but the attendees were not. Please contact support.");
  refresh();
  return { status: "ok", message: `Training recorded for ${v.attendees.length} ${v.attendees.length === 1 ? "person" : "people"}.` };
}

export async function addSharpsInjury(_prev: BbpFormState, formData: FormData): Promise<BbpFormState> {
  const { user, clinic } = await requireEditor();
  const parsed = z
    .object({
      occurred_on: pastDate,
      device_type: z.string().trim().min(2, "Enter the type of device.").max(200),
      device_brand: text(200),
      work_area: z.string().trim().min(2, "Enter the work area where it happened.").max(200),
      description: z.string().trim().min(3, "Explain how the incident happened.").max(2000),
    })
    .safeParse({
      occurred_on: formData.get("occurred_on"),
      device_type: formData.get("device_type"),
      device_brand: formData.get("device_brand") ?? undefined,
      work_area: formData.get("work_area"),
      description: formData.get("description"),
    });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the fields.");
  const v = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("bbp_sharps_injuries").insert({
    clinic_id: clinic.id,
    occurred_on: v.occurred_on,
    device_type: v.device_type,
    device_brand: v.device_brand || null,
    work_area: v.work_area,
    description: v.description,
    created_by: user.id,
  });
  if (error) return fail("We couldn't add this entry. Please try again.");
  refresh();
  return { status: "ok", message: "Entry added to the sharps injury log." };
}
