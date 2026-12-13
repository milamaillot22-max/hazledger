"use server";

import { z } from "zod";

import { withAiClinic } from "@/lib/ai-clinic";
import { requireClinic } from "@/lib/auth/dal";
import { getMessages } from "@/lib/i18n/locale";
import { createClient } from "@/lib/supabase/server";
import { hasFeature } from "@/features/billing/entitlement";
import { getBillingState } from "@/features/billing/server";

import { AssistantError, askLibrary } from "./ask";
import { checkedAnswer, libraryContext, MAX_DOCS, MAX_QUESTION, resolveSources, type Answer, type LibrarySds, type Source } from "./context";

export type AskState =
  | { status: "idle" }
  | { status: "answer"; question: string; answer: Answer; sources: Source[] }
  | { status: "error"; question: string; message: string };

const questionSchema = z.string().trim().min(3).max(MAX_QUESTION);

/** Any member of the clinic can ask; answers come only from the clinic's confirmed SDSs. */
export async function askAction(_prev: AskState, formData: FormData): Promise<AskState> {
  const { clinic } = await requireClinic();
  const { locale, t } = await getMessages();
  const m = t.ask;
  const raw = String(formData.get("question") ?? "");
  const q = questionSchema.safeParse(raw);
  if (!q.success) return { status: "error", question: raw.slice(0, MAX_QUESTION), message: m.tooShort };

  const billing = await getBillingState(clinic.id);
  if (billing.entitlement.kind === "none" || billing.entitlement.kind === "ended") return { status: "error", question: q.data, message: m.noPlan };
  if (!hasFeature(billing.entitlement, "assistant")) return { status: "error", question: q.data, message: t.upgrade.error(t.billing.planNames.pro) };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sds_documents")
    .select("id, product_name, manufacturer, revision_date, signal_word, pictograms, hazard_statements, ppe, sections, document_type")
    .eq("clinic_id", clinic.id)
    .eq("status", "current")
    .is("archived_at", null)
    .order("product_name")
    .limit(MAX_DOCS);
  if (error) return { status: "error", question: q.data, message: m.unavailable };
  const docs = (data ?? []) as LibrarySds[];
  if (docs.length === 0) return { status: "error", question: q.data, message: m.emptyLibrary };

  const { text, keys } = libraryContext(docs);
  const country = clinic.country === "CA" ? "CA" : "US";
  try {
    const answer = await withAiClinic(clinic.id, () => askLibrary(q.data, text, country, country === "CA" && locale === "fr" ? "fr" : "en"));
    const sources = resolveSources(answer, keys);
    return { status: "answer", question: q.data, answer: checkedAnswer(answer, sources), sources };
  } catch (e) {
    if (!(e instanceof AssistantError) || e.code !== "refused") console.error("[assistant] failed", e instanceof Error ? e.message : e);
    return { status: "error", question: q.data, message: e instanceof AssistantError && e.code === "refused" ? m.refused : m.unavailable };
  }
}
