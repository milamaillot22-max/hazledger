/**
 * The clinic's data export: what goes in each file, in the clinic's language.
 * Pure (no I/O) so it is unit-tested in tests/export.test.ts; the route
 * (app/(site)/(app)/dashboard/export/route.ts) loads the rows and streams the ZIP.
 *
 * Why it matters: the clinic owns its records (Terms, "Your data"); SDS and
 * exposure records are kept for 30 years (29 CFR 1910.1020(d)(1)(ii)(B)) and
 * Québec's private-sector privacy act gives a right to portability (LPRPSP,
 * art. 27). The export works with or without an active subscription.
 */

import { toCsv, type Cell } from "../../lib/csv.ts";

export type ExportLanguage = "en" | "fr";

export type ExportSds = {
  id: string;
  product_name: string | null;
  manufacturer: string | null;
  manufacturer_phone: string | null;
  emergency_phone: string | null;
  cas_numbers: string[];
  revision_date: string | null;
  signal_word: string | null;
  hazard_statements: unknown;
  pictograms: string[];
  ppe: string[];
  document_type: string | null;
  status: string;
  reviewed_at: string | null;
  archived_at: string | null;
  archive_reason: string | null;
  last_used_on: string | null;
  source_name: string | null;
  source_path: string;
  source_mime: string;
};

export type ExportStaff = { id: string; full_name: string; job_title: string | null; started_on: string | null; left_on: string | null };
export type ExportTraining = { staff_member_id: string; topic: string; trained_on: string; trainer: string | null; notes: string | null };
export type ExportAnswer = { rule_id: string; answer: string; rule_version: number; answered_at: string };
export type ExportSharps = { occurred_on: string; device_type: string; device_brand: string | null; work_area: string; description: string };
export type ExportHbv = { staff_member_id: string; status: string; offered_on: string | null; declination_signed_on: string | null };
export type ExportBbpTraining = {
  trained_on: string;
  kind: string;
  content_summary: string | null;
  trainer_name: string | null;
  trainer_qualifications: string | null;
  /** Names of the employees who attended. */
  attendees: string[];
};

const EXT: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** A file name that is safe on Windows, macOS and Linux, unique by the SDS id. */
export function sdsFileName(doc: Pick<ExportSds, "id" | "product_name" | "source_mime" | "source_path">): string {
  const base =
    (doc.product_name ?? "sds")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^A-Za-z0-9 ._-]+/g, " ")
      .trim()
      .replace(/\s+/g, "-")
      .slice(0, 60) || "sds";
  const ext = EXT[doc.source_mime] ?? doc.source_path.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") ?? "bin";
  // The full id keeps every name unique in the archive.
  return `sds/${base}-${doc.id}.${ext}`;
}

function hazards(v: unknown): string {
  if (!Array.isArray(v)) return "";
  return v
    .map((s) => {
      const { code, text } = (s ?? {}) as { code?: unknown; text?: unknown };
      return [typeof code === "string" ? code : "", typeof text === "string" ? text : ""].filter(Boolean).join(" ");
    })
    .filter(Boolean)
    .join(" | ");
}

const day = (iso: string | null | undefined) => (iso ? iso.slice(0, 10) : "");

const TEXT = {
  en: {
    chemicals: [
      "Product identifier", "Manufacturer", "Manufacturer phone", "Emergency phone", "CAS numbers", "SDS revision date",
      "Signal word", "Hazard statements", "Pictograms", "PPE", "Document type", "Status", "Work areas", "Confirmed on",
      "Archived on", "Archive reason", "Last used on", "File in this export",
    ],
    status: { current: "Current", needs_review: "Awaiting review", processing: "Processing", archived: "Archived" } as Record<string, string>,
    staff: ["Name", "Job title", "Started on", "Left on"],
    training: ["Name", "Topic", "Date", "Trainer", "Notes"],
    answers: ["Check", "Answer", "Rule version", "Answered on"],
    answer: { yes: "Yes", no: "No", na: "Not applicable" } as Record<string, string>,
    sharps: ["Date", "Device type", "Brand", "Work area", "How the injury occurred"],
    hbv: ["Name", "Hepatitis B vaccination status", "Offered on", "Declination signed on"],
    bbpTraining: ["Date", "Type", "Content", "Trainer", "Trainer qualifications", "Attendees"],
    bbpRetention:
      "Hepatitis B vaccination records are part of each employee's medical record: keep them confidential, for the duration of employment plus 30 years (29 CFR 1910.1030(h)(1), 1910.1020(d)(1)(i)). Keep bloodborne pathogens training records for 3 years (29 CFR 1910.1030(h)(2)).",
    readme: (clinic: string, date: string, files: string[]) =>
      [
        `HazLedger export for ${clinic}, created ${date}.`,
        "",
        "Files:",
        ...files,
        "",
        "Open the CSV files with Excel, Numbers or Google Sheets. The sds folder holds each safety data sheet exactly as it was scanned.",
        "Keep the chemical list, including archived products, for at least 30 years (29 CFR 1910.1020(d)(1)(ii)(B)).",
      ].join("\r\n"),
    files: {
      chemicals: "chemical-list.csv: every product, including archived ones, with its SDS data and work areas.",
      sds: "sds/: the original SDS files.",
      staff: "staff.csv: your employees.",
      training: "training-log.csv: every training recorded.",
      answers: "inspection-check-answers.csv: your answers to the inspection check.",
      sharps: "sharps-injury-log.csv: your sharps injury log.",
      hbv: "hepatitis-b-vaccination.csv: each employee's hepatitis B vaccination status (confidential medical record).",
      bbpTraining: "bloodborne-pathogens-training.csv: every bloodborne pathogens training session and who attended.",
    },
  },
  fr: {
    chemicals: [
      "Identificateur du produit", "Fabricant", "Téléphone du fabricant", "Téléphone d'urgence", "Numéros CAS",
      "Date de révision de la FDS", "Mention d'avertissement", "Mentions de danger", "Pictogrammes", "EPI", "Type de document",
      "Statut", "Aires de travail", "Confirmée le", "Archivée le", "Motif d'archivage", "Dernière utilisation", "Fichier dans cet export",
    ],
    status: { current: "À jour", needs_review: "En attente de vérification", processing: "En traitement", archived: "Archivée" } as Record<string, string>,
    staff: ["Nom", "Poste", "Arrivée", "Départ"],
    training: ["Nom", "Sujet", "Date", "Formateur ou formatrice", "Notes"],
    answers: ["Point de vérification", "Réponse", "Version de la règle", "Répondu le"],
    answer: { yes: "Oui", no: "Non", na: "Sans objet" } as Record<string, string>,
    sharps: ["Date", "Type de dispositif", "Marque", "Aire de travail", "Circonstances de la blessure"],
    hbv: ["Nom", "Vaccination contre l'hépatite B", "Offerte le", "Refus signé le"],
    bbpTraining: ["Date", "Type", "Contenu", "Formateur ou formatrice", "Qualifications", "Participants et participantes"],
    bbpRetention:
      "Le dossier de vaccination contre l'hépatite B fait partie du dossier médical de chaque personne : gardez-le confidentiel pendant toute la durée de l'emploi, plus 30 ans.",
    readme: (clinic: string, date: string, files: string[]) =>
      [
        `Export HazLedger de ${clinic}, créé le ${date}.`,
        "",
        "Fichiers :",
        ...files,
        "",
        "Ouvrez les fichiers CSV avec Excel, Numbers ou Google Sheets. Le dossier sds contient chaque fiche de données de sécurité telle qu'elle a été numérisée.",
        "Conservez la liste des produits, y compris les produits archivés, selon les durées prévues par votre réglementation.",
      ].join("\r\n"),
    files: {
      chemicals: "liste-des-produits.csv : chaque produit, y compris les produits archivés, avec les données de sa FDS et ses aires de travail.",
      sds: "sds/ : les fichiers originaux des FDS.",
      staff: "personnel.csv : votre personnel.",
      training: "registre-de-formation.csv : chaque formation inscrite.",
      answers: "reponses-verification.csv : vos réponses à la vérification d'inspection.",
      sharps: "registre-piqures.csv : votre registre des blessures par objets piquants ou tranchants.",
      hbv: "vaccination-hepatite-b.csv : la vaccination contre l'hépatite B de chaque personne (dossier médical confidentiel).",
      bbpTraining: "formation-pathogenes-sang.csv : chaque séance de formation sur les pathogènes transmissibles par le sang.",
    },
  },
} as const;

export const EXPORT_FILES = {
  en: { chemicals: "chemical-list.csv", staff: "staff.csv", training: "training-log.csv", answers: "inspection-check-answers.csv", sharps: "sharps-injury-log.csv", hbv: "hepatitis-b-vaccination.csv", bbpTraining: "bloodborne-pathogens-training.csv", readme: "README.txt" },
  fr: { chemicals: "liste-des-produits.csv", staff: "personnel.csv", training: "registre-de-formation.csv", answers: "reponses-verification.csv", sharps: "registre-piqures.csv", hbv: "vaccination-hepatite-b.csv", bbpTraining: "formation-pathogenes-sang.csv", readme: "LISEZ-MOI.txt" },
} as const;

export type ExportData = {
  clinicName: string;
  today: string;
  sds: ExportSds[];
  /** Work area names by SDS id. */
  areasBySds: Map<string, string[]>;
  /** SDS ids whose original file is in the archive. */
  filesIncluded: Set<string>;
  staff: ExportStaff[];
  training: ExportTraining[];
  answers: ExportAnswer[];
  /** Training topic labels in the export language, by topic key. */
  topicLabels: Record<string, string>;
  /** Sharps injury log (US clinics); omitted when null. */
  sharps: ExportSharps[] | null;
  /** Hepatitis B vaccination status by employee (US clinics); omitted when null. */
  hbv: ExportHbv[] | null;
  /** Hepatitis B status labels, by status key. */
  hbvLabels?: Record<string, string>;
  /** Bloodborne pathogens training sessions (US clinics); omitted when null. */
  bbpTraining: ExportBbpTraining[] | null;
  /** Bloodborne pathogens training type labels, by kind key. */
  bbpKindLabels?: Record<string, string>;
};

/** The text files of the export, by path. */
export function exportTextFiles(d: ExportData, lang: ExportLanguage): { name: string; text: string }[] {
  const T = TEXT[lang];
  const F = EXPORT_FILES[lang];
  const sorted = [...d.sds].sort((a, b) => (a.product_name ?? "").localeCompare(b.product_name ?? "", lang));
  const chemicals: Cell[][] = sorted.map((s) => [
    s.product_name,
    s.manufacturer,
    s.manufacturer_phone,
    s.emergency_phone,
    s.cas_numbers.join("; "),
    day(s.revision_date),
    s.signal_word,
    hazards(s.hazard_statements),
    s.pictograms.join("; "),
    s.ppe.join("; "),
    s.document_type,
    s.archived_at ? T.status.archived : (T.status[s.status] ?? s.status),
    (d.areasBySds.get(s.id) ?? []).join("; "),
    day(s.reviewed_at),
    day(s.archived_at),
    s.archive_reason,
    day(s.last_used_on),
    d.filesIncluded.has(s.id) ? sdsFileName(s) : "",
  ]);
  const names = new Map(d.staff.map((s) => [s.id, s.full_name]));
  const training = [...d.training]
    .sort((a, b) => b.trained_on.localeCompare(a.trained_on))
    .map((r) => [names.get(r.staff_member_id) ?? "", d.topicLabels[r.topic] ?? r.topic, r.trained_on, r.trainer, r.notes]);
  const staff = [...d.staff].sort((a, b) => a.full_name.localeCompare(b.full_name, lang)).map((s) => [s.full_name, s.job_title, s.started_on, s.left_on]);
  const answers = d.answers.map((a) => [a.rule_id, T.answer[a.answer] ?? a.answer, a.rule_version, day(a.answered_at)]);

  const files = [
    { name: F.chemicals, text: toCsv([...T.chemicals], chemicals), describe: T.files.chemicals },
    ...(d.filesIncluded.size > 0 ? [{ name: "", text: "", describe: T.files.sds }] : []),
    { name: F.staff, text: toCsv([...T.staff], staff), describe: T.files.staff },
    { name: F.training, text: toCsv([...T.training], training), describe: T.files.training },
    { name: F.answers, text: toCsv([...T.answers], answers), describe: T.files.answers },
    ...(d.sharps
      ? [
          {
            name: F.sharps,
            text: toCsv(
              [...T.sharps],
              d.sharps.map((x) => [x.occurred_on, x.device_type, x.device_brand, x.work_area, x.description])
            ),
            describe: T.files.sharps,
          },
        ]
      : []),
    ...(d.hbv
      ? [
          {
            name: F.hbv,
            text: toCsv(
              [...T.hbv],
              d.hbv
                .map((h) => [names.get(h.staff_member_id) ?? "", d.hbvLabels?.[h.status] ?? h.status, day(h.offered_on), day(h.declination_signed_on)])
                .sort((a, b) => String(a[0]).localeCompare(String(b[0]), lang))
            ),
            describe: T.files.hbv,
          },
        ]
      : []),
    ...(d.bbpTraining
      ? [
          {
            name: F.bbpTraining,
            text: toCsv(
              [...T.bbpTraining],
              [...d.bbpTraining]
                .sort((a, b) => b.trained_on.localeCompare(a.trained_on))
                .map((x) => [
                  day(x.trained_on),
                  d.bbpKindLabels?.[x.kind] ?? x.kind,
                  x.content_summary,
                  x.trainer_name,
                  x.trainer_qualifications,
                  x.attendees.join("; "),
                ])
            ),
            describe: T.files.bbpTraining,
          },
        ]
      : []),
  ];
  const readmeText = T.readme(d.clinicName, d.today, files.map((f) => `- ${f.describe}`)) + (d.hbv || d.bbpTraining ? `\r\n${T.bbpRetention}` : "");
  const readme = { name: F.readme, text: readmeText + "\r\n" };
  return [readme, ...files.filter((f) => f.name).map(({ name, text }) => ({ name, text }))];
}

/** The archive's file name, e.g. hazledger-export-smile-dental-2026-12-10.zip */
export function exportArchiveName(clinicName: string, today: string): string {
  const slug =
    clinicName
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "clinic";
  return `hazledger-export-${slug}-${today}.zip`;
}
