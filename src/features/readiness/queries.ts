import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

import { summarizeOrders, type OrderItem } from "@/features/orders/match";

import { evaluateReadiness, type AnswerRow, type ReadinessInput } from "./evaluate";
import type { DetailLanguage } from "./details";
import { jurisdictionOf, reviewedOn, rulesFor } from "./jurisdiction";
import { rulesInFrench } from "./whmis-rules-fr";

type Db = SupabaseClient<Database>;

/**
 * Everything the readiness rules read, for one clinic. Takes the client so the
 * page (member session, RLS) and the weekly job (service role) share one loader.
 */
export async function loadReadinessInput(
  supabase: Db,
  clinicId: string,
  today: string,
  language: DetailLanguage = "en"
): Promise<ReadinessInput> {
  const [docs, clinic, staff, records, answers, orderItems] = await Promise.all([
    supabase
      .from("sds_documents")
      .select("id, status, document_type, product_name, revision_date, archived_at, reviewed_at, pictograms, hazard_statements")
      .eq("clinic_id", clinicId)
      .neq("status", "failed")
      .limit(5000),
    supabase.from("clinics").select("public_access_enabled, qr_poster_printed_at, country, state").eq("id", clinicId).single(),
    supabase.from("staff_members").select("id, full_name, left_on").eq("clinic_id", clinicId).limit(500),
    supabase.from("training_records").select("staff_member_id, topic, trained_on").eq("clinic_id", clinicId).limit(5000),
    supabase.from("readiness_answers").select("rule_id, answer, rule_version, answered_at").eq("clinic_id", clinicId),
    supabase
      .from("supply_order_items")
      .select("id, description, product_name, manufacturer, suggestion, decision, sds_id")
      .eq("clinic_id", clinicId)
      .limit(5000),
  ]);
  for (const r of [docs, clinic, staff, records, answers, orderItems]) {
    if (r.error) throw new Error(`Failed to load readiness data: ${r.error.message}`);
  }
  const docRows = docs.data ?? [];
  const jurisdiction = jurisdictionOf(clinic.data!.country, clinic.data!.state);
  // French is offered to Canadian clinics only (WHMIS rules have their French text).
  const french = language === "fr" && jurisdiction.kind === "whmis";
  return {
    docs: docRows,
    teamAccess: { enabled: clinic.data!.public_access_enabled, posterPrintedAt: clinic.data!.qr_poster_printed_at },
    staff: staff.data ?? [],
    records: records.data ?? [],
    productsAddedOn: docRows
      .filter((d) => d.status === "current" && d.reviewed_at)
      .map((d) => (d.reviewed_at as string).slice(0, 10)),
    answers: (answers.data ?? []) as AnswerRow[],
    orders: summarizeOrders((orderItems.data ?? []) as OrderItem[], docRows),
    today,
    rules: french && jurisdiction.kind === "whmis" ? rulesInFrench(rulesFor(jurisdiction), jurisdiction.province) : rulesFor(jurisdiction),
    language: french ? "fr" : "en",
    reviewedOn: reviewedOn(jurisdiction),
    dateStyle: jurisdiction.kind === "whmis" ? "iso" : "us",
  };
}

export async function getReadiness(clinicId: string, language: DetailLanguage = "en") {
  const today = new Date().toISOString().slice(0, 10);
  const supabase = await createClient();
  const input = await loadReadinessInput(supabase, clinicId, today, language);
  return evaluateReadiness(input);
}
