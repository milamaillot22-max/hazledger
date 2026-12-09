"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireClinic } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

import { CONFIRMABLE_AUTO_RULES, jurisdictionOf, rulesFor } from "./jurisdiction";

export type AnswerState = { status: "idle" | "ok" | "error"; message?: string };

const schema = z.object({
  rule_id: z.string().regex(/^[a-z0-9_]{2,60}$/),
  answer: z.enum(["yes", "no", "na"]),
});

/** Saves the manager's answer to one readiness check, stamped with the rule's current version. */
export async function answerReadinessCheck(_prev: AnswerState, formData: FormData): Promise<AnswerState> {
  const { user, clinic } = await requireClinic();
  if (clinic.role !== "owner" && clinic.role !== "admin") {
    return { status: "error", message: "Only clinic owners and admins can answer the inspection check." };
  }
  const parsed = schema.safeParse({ rule_id: formData.get("rule_id"), answer: formData.get("answer") });
  if (!parsed.success) return { status: "error", message: "Choose an answer." };

  const rule = rulesFor(jurisdictionOf(clinic.country, clinic.state)).find((r) => r.id === parsed.data.rule_id);
  const confirmable =
    !!rule && CONFIRMABLE_AUTO_RULES.has(rule.id) && rule.newProduct !== "training_required" && parsed.data.answer === "yes";
  if (!rule || (rule.kind !== "manual" && !confirmable)) return { status: "error", message: "This check can't be answered." };
  if (parsed.data.answer === "na" && !(rule.kind === "manual" && rule.allowNotApplicable)) {
    return { status: "error", message: "This requirement applies to every clinic." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("readiness_answers").upsert(
    {
      clinic_id: clinic.id,
      rule_id: rule.id,
      answer: parsed.data.answer,
      rule_version: rule.version,
      answered_by: user.id,
      answered_at: new Date().toISOString(),
    },
    { onConflict: "clinic_id,rule_id" }
  );
  if (error) return { status: "error", message: "We couldn't save your answer. Please try again." };
  refresh();
  return { status: "ok" };
}
