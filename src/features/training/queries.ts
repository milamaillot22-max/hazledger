import "server-only";

import { createClient } from "@/lib/supabase/server";

/** Staff, their training records, and the dates SDSs were confirmed (new-hazard signal). */
export async function getTrainingOverview(clinicId: string) {
  const supabase = await createClient();
  const [staff, records, products] = await Promise.all([
    supabase
      .from("staff_members")
      .select("id, full_name, job_title, started_on, left_on, created_at")
      .eq("clinic_id", clinicId)
      .order("full_name", { ascending: true })
      .limit(500),
    supabase
      .from("training_records")
      .select("id, staff_member_id, topic, trained_on, trainer, notes, created_at")
      .eq("clinic_id", clinicId)
      .order("trained_on", { ascending: false })
      .limit(5000),
    supabase
      .from("sds_documents")
      .select("reviewed_at")
      .eq("clinic_id", clinicId)
      .eq("status", "current")
      .not("reviewed_at", "is", null)
      .limit(2000),
  ]);
  if (staff.error) throw new Error(`Failed to load staff: ${staff.error.message}`);
  if (records.error) throw new Error(`Failed to load training records: ${records.error.message}`);
  return {
    staff: staff.data,
    records: records.data,
    productsAddedOn: (products.data ?? []).map((p) => (p.reviewed_at as string).slice(0, 10)),
  };
}

export type TrainingOverview = Awaited<ReturnType<typeof getTrainingOverview>>;
export type StaffRow = TrainingOverview["staff"][number];
export type TrainingRow = TrainingOverview["records"][number];

/** For the onboarding checklist: has any training been recorded yet? */
export async function hasTrainingOnRecord(clinicId: string) {
  const supabase = await createClient();
  const { count } = await supabase
    .from("training_records")
    .select("id", { count: "exact", head: true })
    .eq("clinic_id", clinicId);
  return (count ?? 0) > 0;
}
