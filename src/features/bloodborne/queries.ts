import "server-only";

import { evaluateBbp, type BbpProgram, type ExposureJob, type HbvStatus } from "@/features/bloodborne/check";
import { createClient } from "@/lib/supabase/server";

export type BbpStaffRow = {
  id: string;
  full_name: string;
  job_title: string | null;
  left_on: string | null;
  bbp_exposure: boolean | null;
};

export type BbpOverview = Awaited<ReturnType<typeof getBbpOverview>>;

function toJobs(value: unknown): ExposureJob[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((j) => j as Partial<ExposureJob>)
    .filter((j) => typeof j.title === "string")
    .map((j) => ({
      title: String(j.title),
      exposure: j.exposure === "some" ? "some" : "all",
      tasks: Array.isArray(j.tasks) ? j.tasks.map(String) : [],
    }));
}

/**
 * Everything the Bloodborne pathogens page needs. The HBV statuses and the
 * sharps log are readable by owners and admins only (RLS); other members get
 * empty lists for them.
 */
export async function getBbpOverview(clinicId: string, practiceType: string) {
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);

  const [programRes, staffRes, hbvRes, sessionsRes, attendeesRes, devicesRes, sharpsRes] = await Promise.all([
    supabase.from("bbp_programs").select("*").eq("clinic_id", clinicId).maybeSingle(),
    supabase
      .from("staff_members")
      .select("id, full_name, job_title, left_on, bbp_exposure")
      .eq("clinic_id", clinicId)
      .order("full_name"),
    supabase.from("bbp_hbv_status").select("staff_member_id, status, offered_on, declination_signed_on").eq("clinic_id", clinicId),
    supabase
      .from("bbp_training_sessions")
      .select("id, trained_on, kind, content_summary, trainer_name, trainer_qualifications")
      .eq("clinic_id", clinicId)
      .order("trained_on", { ascending: false })
      .limit(200),
    supabase.from("bbp_training_attendees").select("session_id, staff_member_id, job_title").eq("clinic_id", clinicId),
    supabase
      .from("bbp_device_reviews")
      .select("id, reviewed_on, devices_considered, devices_selected, employee_input, notes")
      .eq("clinic_id", clinicId)
      .order("reviewed_on", { ascending: false })
      .limit(50),
    supabase
      .from("bbp_sharps_injuries")
      .select("id, occurred_on, device_type, device_brand, work_area, description")
      .eq("clinic_id", clinicId)
      .order("occurred_on", { ascending: false })
      .limit(200),
  ]);
  for (const r of [programRes, staffRes, hbvRes, sessionsRes, attendeesRes, devicesRes, sharpsRes]) {
    if (r.error) throw new Error(`Failed to load bloodborne pathogens records: ${r.error.message}`);
  }

  const p = programRes.data;
  const program: BbpProgram | null = p
    ? {
        applies: p.applies,
        exposure_jobs: toJobs(p.exposure_jobs),
        engineering_controls: p.engineering_controls,
        work_practices: p.work_practices,
        ppe: p.ppe,
        housekeeping: p.housekeeping,
        hbv_provider: p.hbv_provider,
        post_exposure_provider: p.post_exposure_provider,
        plan_location: p.plan_location,
        reviewed_on: p.reviewed_on,
      }
    : null;

  const staff = (staffRes.data ?? []) as BbpStaffRow[];
  const hbvRows = hbvRes.data ?? [];
  const hbv = new Map(hbvRows.map((h) => [h.staff_member_id, h.status as HbvStatus]));
  const sessions = sessionsRes.data ?? [];
  const attendees = attendeesRes.data ?? [];
  const sessionDate = new Map(sessions.map((s) => [s.id, s.trained_on]));
  const lastTraining = new Map<string, string>();
  for (const a of attendees) {
    const d = sessionDate.get(a.session_id);
    if (d && (!lastTraining.has(a.staff_member_id) || d > lastTraining.get(a.staff_member_id)!)) lastTraining.set(a.staff_member_id, d);
  }
  const devices = devicesRes.data ?? [];

  const check = evaluateBbp({
    practiceType,
    program,
    staff,
    hbv,
    lastTraining,
    lastDeviceReview: devices[0]?.reviewed_on ?? null,
    today,
  });

  return {
    today,
    program,
    staff,
    hbvRows,
    sessions: sessions.map((s) => ({
      ...s,
      attendees: attendees
        .filter((a) => a.session_id === s.id)
        .map((a) => ({ ...a, full_name: staff.find((x) => x.id === a.staff_member_id)?.full_name ?? "—" })),
    })),
    lastTraining,
    devices,
    sharps: sharpsRes.data ?? [],
    check,
  };
}
