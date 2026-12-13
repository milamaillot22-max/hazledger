import "server-only";

import { listMyClinics } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { evaluateReadiness } from "@/features/readiness/evaluate";
import { loadReadinessInput } from "@/features/readiness/queries";

import { locationLine, sortLines, type LocationLine } from "./overview";

/** Locations shown at once (a DSO with more uses the export for now). */
export const MAX_LOCATIONS = 30;

/** Every location the user belongs to, with its inspection check computed live (member session, RLS). */
export async function getLocationsOverview(locale: "en" | "fr"): Promise<{ lines: LocationLine[]; more: number }> {
  const clinics = await listMyClinics();
  const shown = clinics.slice(0, MAX_LOCATIONS);
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);

  const [newer, ...inputs] = await Promise.all([
    supabase
      .from("sds_documents")
      .select("clinic_id")
      .in("clinic_id", shown.map((c) => c.id))
      .eq("status", "current")
      .is("archived_at", null)
      .not("newer_version", "is", null)
      .limit(5000),
    ...shown.map((c) => loadReadinessInput(supabase, c.id, today, locale === "fr" && c.country === "CA" ? "fr" : "en")),
  ]);
  const newerBy = new Map<string, number>();
  for (const r of newer.data ?? []) newerBy.set(r.clinic_id, (newerBy.get(r.clinic_id) ?? 0) + 1);

  const lines = shown.map((c, i) => {
    const input = inputs[i];
    return locationLine({
      clinic: { id: c.id, name: c.name, country: c.country, state: c.state, role: c.role },
      readiness: evaluateReadiness(input),
      docs: input.docs as { status: string; archived_at: string | null }[],
      sdsMissing: input.orders?.sdsMissing.length ?? 0,
      newerVersions: newerBy.get(c.id) ?? 0,
    });
  });
  return { lines: sortLines(lines), more: clinics.length - shown.length };
}
