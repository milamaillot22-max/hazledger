/**
 * Multi-location overview: one line per location, worst first. Pure, tested
 * in tests/locations.test.ts.
 */
import type { Readiness } from "../readiness/evaluate.ts";

export type LocationLine = {
  id: string;
  name: string;
  country: string;
  state: string;
  role: string;
  percent: number;
  /** Rules marked "action" (something to fix). */
  toFix: number;
  /** Manager questions not answered yet. */
  toAnswer: number;
  /** The first thing to do there, if any. */
  nextStep: string | null;
  sdsInReview: number;
  sdsMissing: number;
  newerVersions: number;
};

type Inputs = {
  clinic: { id: string; name: string; country: string; state: string; role: string };
  readiness: Readiness;
  docs: { status: string; archived_at: string | null }[];
  sdsMissing: number;
  newerVersions: number;
};

export function locationLine({ clinic, readiness, docs, sdsMissing, newerVersions }: Inputs): LocationLine {
  const action = readiness.checks.filter((c) => c.status === "action");
  const unanswered = readiness.checks.filter((c) => c.status === "unanswered");
  const next = action[0] ?? unanswered[0] ?? null;
  return {
    id: clinic.id,
    name: clinic.name,
    country: clinic.country,
    state: clinic.state,
    role: clinic.role,
    percent: readiness.score.percent,
    toFix: action.length,
    toAnswer: unanswered.length,
    nextStep: next ? next.rule.title : null,
    sdsInReview: docs.filter((d) => d.status === "needs_review" && !d.archived_at).length,
    sdsMissing,
    newerVersions,
  };
}

/** Lowest score first, then most to fix, then name. */
export function sortLines(lines: LocationLine[]): LocationLine[] {
  return [...lines].sort((a, b) => a.percent - b.percent || b.toFix - a.toFix || a.name.localeCompare(b.name));
}

export function totals(lines: LocationLine[]) {
  const n = lines.length;
  return {
    locations: n,
    averagePercent: n ? Math.round(lines.reduce((s, l) => s + l.percent, 0) / n) : 0,
    toFix: lines.reduce((s, l) => s + l.toFix, 0),
    sdsMissing: lines.reduce((s, l) => s + l.sdsMissing, 0),
    newerVersions: lines.reduce((s, l) => s + l.newerVersions, 0),
  };
}
