/**
 * The Monday email: what HazLedger recorded this week, the readiness score and
 * the next steps. Pure (no I/O) so its content is unit-tested.
 */

export type DigestLanguage = "en" | "fr";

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
  /** Email language. French is used only for Canadian (WHMIS) clinics. Default en. */
  language?: DigestLanguage;
};

export type Digest = { subject: string; text: string; html: string };

/**
 * Language of one recipient's email. French exists for Canadian clinics only:
 * the language the user chose in the app wins (user_metadata.language, kept in
 * sync by the language switch), otherwise French in Québec, English elsewhere.
 */
export function digestLanguage(country: string | null, state: string | null, chosen: unknown): DigestLanguage {
  if (country !== "CA") return "en";
  if (chosen === "fr" || chosen === "en") return chosen;
  return state === "QC" ? "fr" : "en";
}

const MAX_STEPS = 5;
const MAX_NAMES = 6;

type Program = "HazCom" | "WHMIS";

const many = (n: number, one: string, other: string) => `${n} ${n === 1 ? one : other}`;
const plural = (n: number, one: string, other = `${one}s`) => many(n, one, other);
/** French: singular for 0 and 1. */
const pluriel = (n: number, one: string, other = `${one}s`) => `${n} ${n > 1 ? other : one}`;

const TEXT = {
  en: {
    and: (shown: string, n: number) => `${shown} and ${n} more`,
    sdsConfirmed: (n: number, list: string) => `${plural(n, "SDS", "SDSs")} added to your library: ${list}.`,
    sdsArchived: (n: number, list: string) => `${plural(n, "product")} archived and kept on record: ${list}.`,
    training: (n: number) => `${plural(n, "training record")} added.`,
    staff: (n: number) => `${plural(n, "employee")} added to your team.`,
    orderLines: (n: number) => `${plural(n, "line")} read from your supply orders.`,
    sdsMissing: (list: string) => `Bought, SDS still to get: ${list}.`,
    up: (n: number) => `Up ${plural(n, "point")} from last week.`,
    down: (n: number) => `Down ${plural(n, "point")} from last week.`,
    percent: (p: number) => `${p}%`,
    subjectDone: (clinic: string, program: Program) => `${clinic}: every ${program} point in order`,
    subjectSteps: (clinic: string, p: number, n: number) => `${clinic}: readiness ${p}%, ${plural(n, "step")} to take`,
    header: "HazLedger weekly",
    weekOf: (date: string) => `week of ${date}`,
    readiness: "Inspection readiness",
    pointsInOrder: (met: number, total: number) => `${met} of ${total} points in order`,
    allInOrder: (program: Program) =>
      `${program === "WHMIS" ? "Every WHMIS point is in order" : "Every point of the Hazard Communication Standard is in order"}. Nothing to do this week.`,
    nextSteps: "Next steps",
    more: (n: number) => `and ${n} more`,
    openCheck: "Open your inspection check",
    thisWeek: "This week in HazLedger",
    quiet: "No changes to your library or training records.",
    stop: "Stop these weekly emails",
    footer: (clinic: string) => `You receive this email as an owner or admin of ${clinic} on`,
  },
  fr: {
    and: (shown: string, n: number) => `${shown} et ${n} ${n > 1 ? "autres" : "autre"}`,
    sdsConfirmed: (n: number, list: string) => `${pluriel(n, "FDS ajoutée", "FDS ajoutées")} à votre bibliothèque : ${list}.`,
    sdsArchived: (n: number, list: string) => `${pluriel(n, "produit archivé et conservé", "produits archivés et conservés")} au dossier : ${list}.`,
    training: (n: number) => `${pluriel(n, "formation inscrite", "formations inscrites")}.`,
    staff: (n: number) => `${pluriel(n, "travailleur ajouté", "travailleurs ajoutés")} à votre équipe.`,
    orderLines: (n: number) => `${pluriel(n, "ligne lue", "lignes lues")} dans vos commandes de fournitures.`,
    sdsMissing: (list: string) => `Produits achetés dont la FDS reste à obtenir : ${list}.`,
    up: (n: number) => `En hausse de ${pluriel(n, "point")} depuis la semaine dernière.`,
    down: (n: number) => `En baisse de ${pluriel(n, "point")} depuis la semaine dernière.`,
    percent: (p: number) => `${p} %`,
    subjectDone: (clinic: string) => `${clinic} : chaque point SIMDUT est en règle`,
    subjectSteps: (clinic: string, p: number, n: number) =>
      `${clinic} : état de préparation ${p} %, ${pluriel(n, "étape", "étapes")} à faire`,
    header: "HazLedger, bilan de la semaine",
    weekOf: (date: string) => `semaine du ${date}`,
    readiness: "État de préparation",
    pointsInOrder: (met: number, total: number) => `${met} ${met > 1 ? "points" : "point"} sur ${total} en règle`,
    allInOrder: () => "Chaque point SIMDUT est en règle. Rien à faire cette semaine.",
    nextSteps: "Prochaines étapes",
    more: (n: number) => `et ${n} ${n > 1 ? "autres" : "autre"}`,
    openCheck: "Ouvrir votre vérification d'inspection",
    thisWeek: "Cette semaine dans HazLedger",
    quiet: "Aucun changement à votre bibliothèque ni à vos dossiers de formation.",
    stop: "Ne plus recevoir ces courriels hebdomadaires",
    footer: (clinic: string) => `Vous recevez ce courriel à titre de propriétaire ou d'administrateur de ${clinic} sur`,
  },
} as const;

function names(list: string[], language: DigestLanguage) {
  const shown = list.slice(0, MAX_NAMES).join(", ");
  return list.length > MAX_NAMES ? TEXT[language].and(shown, list.length - MAX_NAMES) : shown;
}

function longDate(iso: string, program: Program = "HazCom") {
  if (program === "WHMIS") return iso.slice(0, 10);
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** Lines of "what happened this week", in plain words. */
export function activityLines(a: DigestInput["activity"], language: DigestLanguage = "en") {
  const T = TEXT[language];
  const lines: string[] = [];
  if (a.sdsConfirmed.length) lines.push(T.sdsConfirmed(a.sdsConfirmed.length, names(a.sdsConfirmed, language)));
  if (a.sdsArchived.length) lines.push(T.sdsArchived(a.sdsArchived.length, names(a.sdsArchived, language)));
  if (a.trainingRecords) lines.push(T.training(a.trainingRecords));
  if (a.staffAdded) lines.push(T.staff(a.staffAdded));
  if (a.orderLines) lines.push(T.orderLines(a.orderLines));
  if (a.sdsMissing?.length) lines.push(T.sdsMissing(names(a.sdsMissing, language)));
  return lines;
}

export function trendLine(percent: number, previous: number | null, language: DigestLanguage = "en") {
  if (previous === null || previous === percent) return null;
  const T = TEXT[language];
  return percent > previous ? T.up(percent - previous) : T.down(previous - percent);
}

export function buildDigest(d: DigestInput): Digest {
  const program: Program = d.program ?? "HazCom";
  // French is offered to Canadian clinics only (the US program text is English).
  const language: DigestLanguage = program === "WHMIS" && d.language === "fr" ? "fr" : "en";
  const T = TEXT[language];
  const allInOrder = d.nextSteps.length === 0;
  const subject = allInOrder
    ? T.subjectDone(d.clinicName, program)
    : T.subjectSteps(d.clinicName, d.score.percent, d.nextSteps.length);

  const activity = activityLines(d.activity, language);
  const trend = trendLine(d.score.percent, d.previousPercent, language);
  const steps = d.nextSteps.slice(0, MAX_STEPS);
  const more = d.nextSteps.length - steps.length;
  const week = T.weekOf(longDate(d.weekOf, program));
  const colon = language === "fr" ? " :" : ":";
  const percent = T.percent(d.score.percent);
  const points = T.pointsInOrder(d.score.met, d.score.applicable);

  const text = [
    `${T.header} · ${d.clinicName} · ${week}`,
    "",
    `${T.readiness}${colon} ${percent} (${points}).${trend ? ` ${trend}` : ""}`,
    "",
    ...(allInOrder
      ? [T.allInOrder(program)]
      : [`${T.nextSteps}${colon}`, ...steps.map((s, i) => `${i + 1}. ${s}`), ...(more > 0 ? [T.more(more)] : []), "", `${T.openCheck}${colon} ${d.readinessUrl}`]),
    "",
    `${T.thisWeek}${colon}`,
    ...(activity.length ? activity.map((l) => `- ${l}`) : [`- ${T.quiet}`]),
    "",
    `HazLedger${colon} ${d.appUrl}`,
    `${T.stop}${colon} ${d.unsubscribeUrl}`,
  ].join("\n");

  const e = escapeHtml;
  const li = (s: string) => `<li style="margin:0 0 6px">${e(s)}</li>`;
  const html = `<!doctype html>
<html lang="${language === "fr" ? "fr-CA" : program === "WHMIS" ? "en-CA" : "en-US"}"><body style="margin:0;background:#f8fafc;font-family:Inter,Segoe UI,Arial,sans-serif;color:#0f172a">
<div style="max-width:560px;margin:0 auto;padding:32px 20px">
  <p style="margin:0;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#64748b">${e(T.header)} · ${e(week)}</p>
  <h1 style="margin:6px 0 20px;font-size:20px">${e(d.clinicName)}</h1>
  <div style="background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:20px 24px">
    <p style="margin:0;font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#64748b">${e(T.readiness)}</p>
    <p style="margin:4px 0 0;font-size:36px;font-weight:600">${e(percent)}</p>
    <p style="margin:2px 0 0;font-size:14px;color:#475569">${e(points)}${trend ? ` · ${e(trend)}` : ""}</p>
    ${
      allInOrder
        ? `<p style="margin:16px 0 0;font-size:15px;color:#047857">${e(T.allInOrder(program))}</p>`
        : `<p style="margin:16px 0 6px;font-size:15px;font-weight:600">${e(T.nextSteps)}</p><ol style="margin:0;padding-left:20px;font-size:15px;color:#334155">${steps.map(li).join("")}${more > 0 ? `<li style="list-style:none;color:#64748b">${e(T.more(more))}</li>` : ""}</ol>
    <p style="margin:18px 0 0"><a href="${e(d.readinessUrl)}" style="display:inline-block;background:#0284c7;color:#fff;text-decoration:none;font-weight:600;font-size:14px;padding:10px 18px;border-radius:8px">${e(T.openCheck)}</a></p>`
    }
  </div>
  <div style="background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:20px 24px;margin-top:16px">
    <p style="margin:0 0 8px;font-size:15px;font-weight:600">${e(T.thisWeek)}</p>
    <ul style="margin:0;padding-left:20px;font-size:14px;color:#334155">${(activity.length ? activity : [T.quiet]).map(li).join("")}</ul>
  </div>
  <p style="margin:24px 0 0;font-size:12px;color:#94a3b8">${e(T.footer(d.clinicName))} <a href="${e(d.appUrl)}" style="color:#64748b">HazLedger</a>. <a href="${e(d.unsubscribeUrl)}" style="color:#64748b">${e(T.stop)}</a>.</p>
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
