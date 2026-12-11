import { HBV_STATUSES, TRAINING_KINDS } from "@/features/bloodborne/check";
import { requireClinic } from "@/lib/auth/dal";
import { getMessages } from "@/lib/i18n/locale";
import { createClient } from "@/lib/supabase/server";
import { zipStream, type ZipEntry } from "@/lib/zip";
import {
  exportArchiveName,
  exportTextFiles,
  sdsFileName,
  type ExportAnswer,
  type ExportHbv,
  type ExportSds,
  type ExportSharps,
  type ExportStaff,
  type ExportTraining,
} from "@/features/export/content";

export const maxDuration = 300;

/**
 * Everything the clinic keeps in HazLedger, as one ZIP: chemical list (with
 * archived products), original SDS files, staff, training log, inspection
 * check answers and, for US clinics, the bloodborne pathogens records (sharps
 * injury log, hepatitis B vaccination status, training sessions). Owners and
 * admins only; works with or without an active subscription.
 */
export async function GET() {
  const { clinic } = await requireClinic();
  if (clinic.role !== "owner" && clinic.role !== "admin") return new Response("Forbidden", { status: 403 });
  const { locale, t } = await getMessages();
  const lang = locale === "fr" ? "fr" : "en";
  const today = new Date().toISOString().slice(0, 10);
  const supabase = await createClient();

  const us = clinic.country === "US";
  const none = Promise.resolve({ data: null, error: null });
  const [sds, links, areas, staff, training, answers, sharps, hbv, bbpSessions, bbpAttendees] = await Promise.all([
    supabase
      .from("sds_documents")
      .select(
        "id, product_name, manufacturer, manufacturer_phone, emergency_phone, cas_numbers, revision_date, signal_word, hazard_statements, pictograms, ppe, document_type, status, reviewed_at, archived_at, archive_reason, last_used_on, source_name, source_path, source_mime"
      )
      .eq("clinic_id", clinic.id)
      .neq("status", "failed")
      .limit(10000),
    supabase.from("sds_work_areas").select("sds_id, area_id").eq("clinic_id", clinic.id).limit(20000),
    supabase.from("work_areas").select("id, name").eq("clinic_id", clinic.id).limit(1000),
    supabase.from("staff_members").select("id, full_name, job_title, started_on, left_on").eq("clinic_id", clinic.id).limit(5000),
    supabase.from("training_records").select("staff_member_id, topic, trained_on, trainer, notes").eq("clinic_id", clinic.id).limit(20000),
    supabase.from("readiness_answers").select("rule_id, answer, rule_version, answered_at").eq("clinic_id", clinic.id),
    clinic.country === "US"
      ? supabase.from("bbp_sharps_injuries").select("occurred_on, device_type, device_brand, work_area, description").eq("clinic_id", clinic.id).order("occurred_on")
      : Promise.resolve({ data: null, error: null }),
    us ? supabase.from("bbp_hbv_status").select("staff_member_id, status, offered_on, declination_signed_on").eq("clinic_id", clinic.id) : none,
    us
      ? supabase
          .from("bbp_training_sessions")
          .select("id, trained_on, kind, content_summary, trainer_name, trainer_qualifications")
          .eq("clinic_id", clinic.id)
          .limit(5000)
      : none,
    us ? supabase.from("bbp_training_attendees").select("session_id, staff_member_id").eq("clinic_id", clinic.id).limit(50000) : none,
  ]);
  for (const r of [sds, links, areas, staff, training, answers, sharps, hbv, bbpSessions, bbpAttendees]) {
    if (r.error) return new Response("Export failed. Please try again.", { status: 500 });
  }

  const areaName = new Map((areas.data ?? []).map((a) => [a.id, a.name]));
  const areasBySds = new Map<string, string[]>();
  for (const l of links.data ?? []) {
    const name = areaName.get(l.area_id);
    if (name) areasBySds.set(l.sds_id, [...(areasBySds.get(l.sds_id) ?? []), name]);
  }

  const docs = (sds.data ?? []) as ExportSds[];
  const staffName = new Map(((staff.data ?? []) as ExportStaff[]).map((s) => [s.id, s.full_name]));
  const attendeesBySession = new Map<string, string[]>();
  for (const a of (bbpAttendees.data ?? []) as { session_id: string; staff_member_id: string }[]) {
    const name = staffName.get(a.staff_member_id);
    if (name) attendeesBySession.set(a.session_id, [...(attendeesBySession.get(a.session_id) ?? []), name]);
  }
  type SessionRow = { id: string; trained_on: string; kind: string; content_summary: string | null; trainer_name: string | null; trainer_qualifications: string | null };
  const topics = t.training.topics[clinic.country === "CA" ? "CA" : "US"];
  // A file is listed in the chemical list only if it was actually read from storage.
  const filesIncluded = new Set<string>();

  async function* entries(): AsyncGenerator<ZipEntry> {
    const encoder = new TextEncoder();
    // SDS files first, streamed one at a time as they are read, to keep memory low.
    for (const doc of docs) {
      if (!doc.source_path) continue;
      const { data, error } = await supabase.storage.from("sds-files").download(doc.source_path);
      if (error || !data) continue;
      filesIncluded.add(doc.id);
      yield { name: sdsFileName(doc), data: new Uint8Array(await data.arrayBuffer()) };
    }
    const texts = exportTextFiles(
      {
        clinicName: clinic.name,
        today,
        sds: docs,
        areasBySds,
        filesIncluded,
        topicLabels: topics,
        staff: (staff.data ?? []) as ExportStaff[],
        training: (training.data ?? []) as ExportTraining[],
        answers: (answers.data ?? []) as ExportAnswer[],
        sharps: us ? ((sharps.data ?? []) as ExportSharps[]) : null,
        hbv: us ? ((hbv.data ?? []) as ExportHbv[]) : null,
        hbvLabels: HBV_STATUSES,
        bbpTraining: us
          ? ((bbpSessions.data ?? []) as SessionRow[]).map((x) => ({ ...x, attendees: attendeesBySession.get(x.id) ?? [] }))
          : null,
        bbpKindLabels: TRAINING_KINDS,
      },
      lang
    );
    for (const f of texts) yield { name: f.name, data: encoder.encode(f.text) };
  }

  return new Response(zipStream(entries()), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${exportArchiveName(clinic.name, today)}"`,
      "Cache-Control": "no-store",
    },
  });
}
