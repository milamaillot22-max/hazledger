import "server-only";

import { jurisdictionOf, trainingSource } from "@/features/readiness/jurisdiction";
import type { WhmisProvince } from "@/features/readiness/whmis-rules";
import { StoredModuleSchema, type ModuleContent } from "@/features/training/module";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type ModuleListRow = {
  sdsId: string;
  productName: string;
  reviewedAt: string | null;
  mod: { id: string; status: string; sds_reviewed_at: string; approved_at: string | null } | null;
  assigned: number;
  completed: number;
};

/** Confirmed SDSs with the state of their micro-training. */
export async function listTrainingModules(clinicId: string): Promise<ModuleListRow[]> {
  const supabase = await createClient();
  const [sds, modules, assignments] = await Promise.all([
    supabase
      .from("sds_documents")
      .select("id, product_name, reviewed_at")
      .eq("clinic_id", clinicId)
      .eq("status", "current")
      .is("archived_at", null)
      .order("reviewed_at", { ascending: false })
      .limit(1000),
    supabase.from("training_modules").select("id, sds_id, status, sds_reviewed_at, approved_at").eq("clinic_id", clinicId).eq("kind", "product").limit(1000),
    supabase.from("training_assignments").select("module_id, completed_at").eq("clinic_id", clinicId).limit(10000),
  ]);
  for (const r of [sds, modules, assignments]) if (r.error) throw new Error(`Failed to load trainings: ${r.error.message}`);
  const bySds = new Map((modules.data ?? []).map((m) => [m.sds_id, m]));
  return (sds.data ?? []).map((d) => {
    const mod = bySds.get(d.id) ?? null;
    const mine = mod ? (assignments.data ?? []).filter((a) => a.module_id === mod.id) : [];
    return {
      sdsId: d.id,
      productName: d.product_name?.trim() || "Unnamed product",
      reviewedAt: d.reviewed_at,
      // Product modules always have their SDS review date (training_modules_kind_shape).
      mod: mod && { id: mod.id, status: mod.status, sds_reviewed_at: mod.sds_reviewed_at!, approved_at: mod.approved_at },
      assigned: mine.length,
      completed: mine.filter((a) => a.completed_at).length,
    };
  });
}

export async function getTrainingModule(clinicId: string, id: string) {
  const supabase = await createClient();
  const { data: mod } = await supabase
    .from("training_modules")
    .select("id, sds_id, status, content, practice_notes, sds_reviewed_at, approved_at, created_at")
    .eq("clinic_id", clinicId)
    .eq("id", id)
    .eq("kind", "product")
    .maybeSingle();
  // Product modules always have their SDS (training_modules_kind_shape).
  if (!mod || !mod.sds_id || !mod.sds_reviewed_at) return null;
  const content = StoredModuleSchema.safeParse(mod.content);
  if (!content.success) return null;
  const [sds, staff, assignments] = await Promise.all([
    supabase.from("sds_documents").select("id, product_name, signal_word, pictograms, reviewed_at").eq("id", mod.sds_id).single(),
    supabase.from("staff_members").select("id, full_name, left_on").eq("clinic_id", clinicId).order("full_name").limit(500),
    supabase
      .from("training_assignments")
      .select("id, staff_member_id, token, created_at, expires_at, completed_at, language, quiz_correct, quiz_total")
      .eq("module_id", mod.id)
      .order("created_at", { ascending: false })
      .limit(500),
  ]);
  return { mod: { ...mod, sds_id: mod.sds_id, sds_reviewed_at: mod.sds_reviewed_at, content: content.data }, sds: sds.data, staff: staff.data ?? [], assignments: assignments.data ?? [] };
}

export type PublicProductTraining = {
  kind: "product";
  productName: string;
  clinicName: string;
  staffName: string;
  signalWord: string | null;
  pictograms: string[];
  content: ModuleContent;
  practiceNotes: string | null;
  /** Province (Canada) or state (US), to open Québec trainings in French. */
  region: string;
  /** The training rule shown at the foot of the page. */
  cite: string;
};

export type PublicCourseTraining = {
  kind: "whmis_general";
  clinicName: string;
  staffName: string;
  practiceNotes: string | null;
  province: WhmisProvince;
  cite: string;
};

export type PublicTraining = PublicProductTraining | PublicCourseTraining;

/** The employee page: only an open link to an approved module is shown. */
export async function getPublicTraining(token: string): Promise<PublicTraining | null> {
  if (!/^[A-Za-z0-9_-]{32,64}$/.test(token)) return null;
  const admin = createAdminClient();
  if (!admin) return null;
  const { data: a } = await admin
    .from("training_assignments")
    .select("module_id, staff_member_id, clinic_id, completed_at, expires_at")
    .eq("token", token)
    .maybeSingle();
  if (!a || a.completed_at || Date.parse(a.expires_at) <= Date.now()) return null;
  const [{ data: mod }, { data: staff }, { data: clinic }] = await Promise.all([
    admin.from("training_modules").select("kind, status, content, practice_notes, sds_id").eq("id", a.module_id).maybeSingle(),
    admin.from("staff_members").select("full_name").eq("id", a.staff_member_id).maybeSingle(),
    admin.from("clinics").select("name, country, state").eq("id", a.clinic_id).maybeSingle(),
  ]);
  if (!mod || mod.status !== "approved" || !staff || !clinic) return null;
  const jurisdiction = jurisdictionOf(clinic.country, clinic.state);
  const cite = trainingSource(jurisdiction).cite;
  if (mod.kind === "whmis_general") {
    if (jurisdiction.kind !== "whmis") return null;
    return { kind: "whmis_general", clinicName: clinic.name, staffName: staff.full_name, practiceNotes: mod.practice_notes, province: jurisdiction.province, cite };
  }
  const content = StoredModuleSchema.safeParse(mod.content);
  if (!content.success || !mod.sds_id) return null;
  const { data: sds } = await admin.from("sds_documents").select("product_name, signal_word, pictograms").eq("id", mod.sds_id).maybeSingle();
  return {
    kind: "product",
    productName: sds?.product_name ?? "Product",
    clinicName: clinic.name,
    staffName: staff.full_name,
    signalWord: sds?.signal_word ?? null,
    pictograms: sds?.pictograms ?? [],
    content: content.data,
    practiceNotes: mod.practice_notes,
    region: clinic.state,
    cite,
  };
}

/** The clinic's general WHMIS course (null until opened), its team and its links. */
export async function getWhmisCourse(clinicId: string) {
  const supabase = await createClient();
  const [mod, staff, records] = await Promise.all([
    supabase
      .from("training_modules")
      .select("id, status, practice_notes, course_version, approved_at")
      .eq("clinic_id", clinicId)
      .eq("kind", "whmis_general")
      .maybeSingle(),
    supabase.from("staff_members").select("id, full_name, left_on").eq("clinic_id", clinicId).order("full_name").limit(500),
    supabase.from("training_records").select("staff_member_id").eq("clinic_id", clinicId).eq("topic", "initial").limit(5000),
  ]);
  for (const r of [mod, staff, records]) if (r.error) throw new Error(`Failed to load the WHMIS course: ${r.error.message}`);
  const assignments = mod.data
    ? await supabase
        .from("training_assignments")
        .select("id, staff_member_id, created_at, expires_at, completed_at, language, quiz_correct, quiz_total")
        .eq("module_id", mod.data.id)
        .order("created_at", { ascending: false })
        .limit(500)
    : null;
  if (assignments?.error) throw new Error(`Failed to load the WHMIS course: ${assignments.error.message}`);
  return {
    mod: mod.data,
    staff: staff.data ?? [],
    initialTrained: new Set((records.data ?? []).map((r) => r.staff_member_id)),
    assignments: assignments?.data ?? [],
  };
}
