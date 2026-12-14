import "server-only";

import { routes } from "@/config/site";
import { hasFeature, resolveEntitlement } from "@/features/billing/entitlement";
import { evaluateReadiness, nextActions } from "@/features/readiness/evaluate";
import { loadReadinessInput } from "@/features/readiness/queries";
import { RULES_REVIEWED_ON } from "@/features/readiness/rules";
import { env, getServerEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

import { buildDigest, digestLanguage, mondayOf, type DigestLanguage } from "./build";
import { getDigestConfig } from "./mailer";
import { unsubscribeQuery } from "./unsubscribe";

const DAY_MS = 86_400_000;

export type DigestRunResult = {
  status: "disabled" | "smtp_failed" | "done";
  /** Result of signing in to the mail server before sending anything. */
  smtp?: "ok" | string;
  weekOf?: string;
  sent: number;
  skipped: number;
  failed: { clinicId: string; error: string }[];
};

/**
 * Weekly job: for every clinic with a live plan, saves this week's readiness
 * score and emails the owners and admins who did not unsubscribe.
 * Idempotent per clinic and week (digest_sends), so a retry never sends twice.
 */
export async function runWeeklyDigest(now: Date = new Date()): Promise<DigestRunResult> {
  const config = getDigestConfig();
  const admin = createAdminClient();
  if (!config || !admin) return { status: "disabled", sent: 0, skipped: 0, failed: [] };

  // Sign in to the mail server first: a wrong password stops the run before any clinic is claimed.
  try {
    await config.transport.verify();
  } catch (e) {
    // Names the account tried (never the password), so a wrong address is visible in the logs.
    const user = getServerEnv().SMTP_USER;
    const reason = e instanceof Error ? e.message : String(e);
    return { status: "smtp_failed", smtp: `${reason} (user: ${user})`, sent: 0, skipped: 0, failed: [] };
  }

  const weekOf = mondayOf(now);
  const today = now.toISOString().slice(0, 10);
  const since = new Date(now.getTime() - 7 * DAY_MS).toISOString();
  const result: DigestRunResult = { status: "done", smtp: "ok", weekOf, sent: 0, skipped: 0, failed: [] };

  // Two links lead from clinic_billing to clinics (clinic_id and covered_by), so the
  // embed names the clinic_id one; without it the database refuses the query as ambiguous.
  const { data: billing, error } = await admin
    .from("clinic_billing")
    .select("clinic_id, plan, billing_cycle, status, trial_ends_at, current_period_end, cancel_at_period_end, ended_at, trial_used, clinics!clinic_billing_clinic_id_fkey ( name, country, state )")
    .limit(10000);
  if (error) throw new Error(`Failed to load clinics: ${error.message}`);

  for (const row of billing ?? []) {
    // Live plan that includes the Monday email (Clinic and Group).
    if (!hasFeature(resolveEntitlement(row, now), "weeklyDigest")) {
      result.skipped++;
      continue;
    }
    const clinicId = row.clinic_id;
    const clinic = row.clinics as { name: string; country: string | null; state: string | null } | null;
    // Clinic default: French in Québec (the interface default there), English elsewhere.
    // Each Canadian recipient then gets the language they chose in the app (user_metadata.language).
    const language = digestLanguage(clinic?.country ?? null, clinic?.state ?? null, null);

    // Claim the week first: a second run for the same week stops here.
    const claim = await admin.from("digest_sends").insert({ clinic_id: clinicId, week_of: weekOf, recipient_count: 0 });
    if (claim.error) {
      if (claim.error.code === "23505") result.skipped++;
      else result.failed.push({ clinicId, error: claim.error.message });
      continue;
    }

    try {
      const input = await loadReadinessInput(admin, clinicId, today, language);
      const readiness = evaluateReadiness(input);
      // Next steps in the other language, loaded only when a recipient reads it.
      const steps = new Map<DigestLanguage, string[]>([[language, nextActions(readiness).map((c) => c.rule.title)]]);
      const stepsIn = async (lang: DigestLanguage) => {
        if (!steps.has(lang)) {
          const other = evaluateReadiness(await loadReadinessInput(admin, clinicId, today, lang));
          steps.set(lang, nextActions(other).map((c) => c.rule.title));
        }
        return steps.get(lang)!;
      };

      const [previous, confirmed, archived, training, staff, members, ordered] = await Promise.all([
        admin.from("readiness_snapshots").select("percent").eq("clinic_id", clinicId).lt("taken_on", today).order("taken_on", { ascending: false }).limit(1).maybeSingle(),
        admin.from("sds_documents").select("product_name").eq("clinic_id", clinicId).eq("status", "current").gte("reviewed_at", since).limit(200),
        admin.from("sds_documents").select("product_name").eq("clinic_id", clinicId).gte("archived_at", since).limit(200),
        admin.from("training_records").select("id", { count: "exact", head: true }).eq("clinic_id", clinicId).gte("created_at", since),
        admin.from("staff_members").select("id", { count: "exact", head: true }).eq("clinic_id", clinicId).gte("created_at", since),
        admin.from("clinic_members").select("user_id").eq("clinic_id", clinicId).in("role", ["owner", "admin"]).eq("weekly_digest", true),
        admin.from("supply_order_items").select("id", { count: "exact", head: true }).eq("clinic_id", clinicId).gte("created_at", since),
      ]);

      await admin.from("readiness_snapshots").upsert(
        { clinic_id: clinicId, taken_on: today, ...readiness.score, rules_reviewed_on: input.reviewedOn ?? RULES_REVIEWED_ON },
        { onConflict: "clinic_id,taken_on" }
      );

      const named = (rows: { product_name: string | null }[] | null, lang: DigestLanguage) =>
        (rows ?? []).map((r) => r.product_name?.trim() || (lang === "fr" ? "Produit sans nom" : "Unnamed product"));
      const base = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
      let sentHere = 0;

      for (const m of members.data ?? []) {
        const { data: u } = await admin.auth.admin.getUserById(m.user_id);
        const to = u?.user?.email;
        if (!to) continue;
        const lang = digestLanguage(clinic?.country ?? null, clinic?.state ?? null, u.user?.user_metadata?.language);
        const clinicName = clinic?.name ?? (lang === "fr" ? "Votre clinique" : "Your clinic");
        const query = unsubscribeQuery(config.signingSecret, clinicId, m.user_id);
        const digest = buildDigest({
          clinicName,
          program: input.dateStyle === "iso" ? "WHMIS" : "HazCom",
          language: lang,
          weekOf,
          score: readiness.score,
          previousPercent: previous.data?.percent ?? null,
          nextSteps: await stepsIn(lang),
          activity: {
            sdsConfirmed: named(confirmed.data, lang),
            sdsArchived: named(archived.data, lang),
            trainingRecords: training.count ?? 0,
            staffAdded: staff.count ?? 0,
            orderLines: ordered.count ?? 0,
            sdsMissing: input.orders?.sdsMissing ?? [],
          },
          appUrl: `${base}${routes.dashboard}`,
          readinessUrl: `${base}${routes.readiness}`,
          unsubscribeUrl: `${base}/digest/unsubscribe?${query}${lang === "fr" ? "&l=fr" : ""}`,
        });
        await config.transport.sendMail({
          from: config.from,
          to,
          subject: digest.subject,
          text: digest.text,
          html: digest.html,
          headers: {
            "List-Unsubscribe": `<${base}/api/digest/unsubscribe?${query}>`,
            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
          },
        });
        sentHere++;
        result.sent++;
        // Recorded after each email, so a failure later in the loop never re-sends this one.
        await admin.from("digest_sends").update({ recipient_count: sentHere, sent_at: new Date().toISOString() }).eq("clinic_id", clinicId).eq("week_of", weekOf);
      }
    } catch (e) {
      // Release the claim only when nothing went out, so a retry can send.
      const { data: sent } = await admin.from("digest_sends").select("recipient_count").eq("clinic_id", clinicId).eq("week_of", weekOf).maybeSingle();
      if (!sent?.recipient_count) await admin.from("digest_sends").delete().eq("clinic_id", clinicId).eq("week_of", weekOf);
      result.failed.push({ clinicId, error: e instanceof Error ? e.message : String(e) });
    }
  }
  return result;
}
