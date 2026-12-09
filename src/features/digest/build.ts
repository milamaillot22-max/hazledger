/**
 * The Monday email: what HazLedger recorded this week, the readiness score and
 * the next steps. Pure (no I/O) so its content is unit-tested.
 */

export type DigestInput = {
  clinicName: string;
  /** Monday of the week the email covers (YYYY-MM-DD). */
  weekOf: string;
  score: { met: number; applicable: number; percent: number };
  /** Score of the previous weekly snapshot, when there is one. */
  previousPercent: number | null;
  /** Titles of the checks to fix or confirm, most urgent first. */
  nextSteps: string[];
  activity: {
    sdsConfirmed: string[];
    sdsArchived: string[];
    trainingRecords: number;
    staffAdded: number;
    /** Order lines read from supply orders this week. */
    orderLines?: number;
    /** Hazardous chemicals bought with no SDS on file yet. */
    sdsMissing?: string[];
  };
  appUrl: string;
  readinessUrl: string;
  /** Rule set named in the email: OSHA HazCom (US) or WHMIS (Canada). Default HazCom. */
  program?: "HazCom" | "WHMIS";
  unsubscribeUrl: string;
};

export type Digest = { subject: string; text: string; html: string };

const MAX_STEPS = 5;
const MAX_NAMES = 6;

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function names(list: string[]) {
  const shown = list.slice(0, MAX_NAMES).join(", ");
  return list.length > MAX_NAMES ? `${shown} and ${list.length - MAX_NAMES} more` : shown;
}

function longDate(iso: string, program: "HazCom" | "WHMIS" = "HazCom") {
  if (program === "WHMIS") return iso.slice(0, 10);
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** Lines of "what happened this week", in plain words. */
export function activityLines(a: DigestInput["activity"]) {
  const lines: string[] = [];
  if (a.sdsConfirmed.length) lines.push(`${plural(a.sdsConfirmed.length, "SDS", "SDSs")} added to your library: ${names(a.sdsConfirmed)}.`);
  if (a.sdsArchived.length) lines.push(`${plural(a.sdsArchived.length, "product")} archived and kept on record: ${names(a.sdsArchived)}.`);
  if (a.trainingRecords) lines.push(`${plural(a.trainingRecords, "training record")} added.`);
  if (a.staffAdded) lines.push(`${plural(a.staffAdded, "employee")} added to your team.`);
  if (a.orderLines) lines.push(`${plural(a.orderLines, "line")} read from your supply orders.`);
  if (a.sdsMissing?.length) lines.push(`Bought, SDS still to get: ${names(a.sdsMissing)}.`);
  return lines;
}

export function trendLine(percent: number, previous: number | null) {
  if (previous === null || previous === percent) return null;
  return percent > previous ? `Up ${percent - previous} points from last week.` : `Down ${previous - percent} points from last week.`;
}

export function buildDigest(d: DigestInput): Digest {
  const allInOrder = d.nextSteps.length === 0;
  const subject = allInOrder
    ? `${d.clinicName}: every ${d.program ?? "HazCom"} point in order`
    : `${d.clinicName}: readiness ${d.score.percent}%, ${plural(d.nextSteps.length, "step")} to take`;

  const activity = activityLines(d.activity);
  const trend = trendLine(d.score.percent, d.previousPercent);
  const steps = d.nextSteps.slice(0, MAX_STEPS);
  const more = d.nextSteps.length - steps.length;

  const text = [
    `HazLedger weekly · ${d.clinicName} · week of ${longDate(d.weekOf, d.program)}`,
    "",
    `Inspection readiness: ${d.score.percent}% (${d.score.met} of ${d.score.applicable} points in order).${trend ? ` ${trend}` : ""}`,
    "",
    ...(allInOrder
      ? ["Every point of the Hazard Communication Standard is in order. Nothing to do this week."]
      : ["Next steps:", ...steps.map((s, i) => `${i + 1}. ${s}`), ...(more > 0 ? [`and ${more} more`] : []), "", `Open your inspection check: ${d.readinessUrl}`]),
    "",
    "This week in HazLedger:",
    ...(activity.length ? activity.map((l) => `- ${l}`) : ["- No changes to your library or training records."]),
    "",
    `HazLedger: ${d.appUrl}`,
    `Stop these weekly emails: ${d.unsubscribeUrl}`,
  ].join("\n");

  const e = escapeHtml;
  const li = (s: string) => `<li style="margin:0 0 6px">${e(s)}</li>`;
  const html = `<!doctype html>
<html lang="en"><body style="margin:0;background:#f8fafc;font-family:Inter,Segoe UI,Arial,sans-serif;color:#0f172a">
<div style="max-width:560px;margin:0 auto;padding:32px 20px">
  <p style="margin:0;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#64748b">HazLedger weekly · week of ${e(longDate(d.weekOf, d.program))}</p>
  <h1 style="margin:6px 0 20px;font-size:20px">${e(d.clinicName)}</h1>
  <div style="background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:20px 24px">
    <p style="margin:0;font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#64748b">Inspection readiness</p>
    <p style="margin:4px 0 0;font-size:36px;font-weight:600">${d.score.percent}%</p>
    <p style="margin:2px 0 0;font-size:14px;color:#475569">${d.score.met} of ${d.score.applicable} points in order${trend ? ` · ${e(trend)}` : ""}</p>
    ${
      allInOrder
        ? `<p style="margin:16px 0 0;font-size:15px;color:#047857">Every point of the Hazard Communication Standard is in order. Nothing to do this week.</p>`
        : `<p style="margin:16px 0 6px;font-size:15px;font-weight:600">Next steps</p><ol style="margin:0;padding-left:20px;font-size:15px;color:#334155">${steps.map(li).join("")}${more > 0 ? `<li style="list-style:none;color:#64748b">and ${more} more</li>` : ""}</ol>
    <p style="margin:18px 0 0"><a href="${e(d.readinessUrl)}" style="display:inline-block;background:#0284c7;color:#fff;text-decoration:none;font-weight:600;font-size:14px;padding:10px 18px;border-radius:8px">Open your inspection check</a></p>`
    }
  </div>
  <div style="background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:20px 24px;margin-top:16px">
    <p style="margin:0 0 8px;font-size:15px;font-weight:600">This week in HazLedger</p>
    <ul style="margin:0;padding-left:20px;font-size:14px;color:#334155">${(activity.length ? activity : ["No changes to your library or training records."]).map(li).join("")}</ul>
  </div>
  <p style="margin:24px 0 0;font-size:12px;color:#94a3b8">You receive this email as an owner or admin of ${e(d.clinicName)} on <a href="${e(d.appUrl)}" style="color:#64748b">HazLedger</a>. <a href="${e(d.unsubscribeUrl)}" style="color:#64748b">Stop these weekly emails</a>.</p>
</div></body></html>`;

  return { subject, text, html };
}

/** Monday (UTC) of the week containing `date`, as YYYY-MM-DD. */
export function mondayOf(date: Date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const offset = (d.getUTCDay() + 6) % 7; // Monday = 0
  d.setUTCDate(d.getUTCDate() - offset);
  return d.toISOString().slice(0, 10);
}
