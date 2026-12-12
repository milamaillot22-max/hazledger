import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { toCsv } from "../src/lib/csv.ts";
import { crc32, zipStream } from "../src/lib/zip.ts";
import { exportArchiveName, exportTextFiles, sdsFileName, type ExportData } from "../src/features/export/content.ts";

test("CSV escapes quotes, commas and line breaks, and neutralizes formulas", () => {
  const csv = toCsv(["a", "b"], [["x,y", 'say "hi"'], ["=HYPERLINK(1)", "line\nbreak"], [-5, null]]);
  assert.ok(csv.startsWith("﻿"));
  assert.equal(csv.slice(1), 'a,b\r\n"x,y","say ""hi"""\r\n\'=HYPERLINK(1),"line\nbreak"\r\n-5,\r\n');
});

test("CRC-32 matches the standard check value", () => {
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
});

test("the ZIP opens and every file reads back intact (checked with Python's zipfile)", async () => {
  const files = [
    { name: "README.txt", data: new TextEncoder().encode("hello") },
    { name: "sds/Étiquette-1.pdf", data: new Uint8Array(70_000).map((_, i) => i % 251) },
    { name: "empty.csv", data: new Uint8Array(0) },
  ];
  const bytes = new Uint8Array(await new Response(zipStream(files)).arrayBuffer());
  const dir = mkdtempSync(join(tmpdir(), "zip-"));
  const path = join(dir, "t.zip");
  writeFileSync(path, bytes);
  const out = execFileSync("python3", [
    "-I",
    "-c",
    "import sys,zipfile,hashlib;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;print('\\n'.join(f'{i.filename}:{i.file_size}:{hashlib.sha1(z.read(i)).hexdigest()}' for i in z.infolist()))",
    path,
  ]).toString().trim().split("\n");
  const sha1 = (d: Uint8Array) => createHash("sha1").update(d).digest("hex");
  assert.deepEqual(out, files.map((f) => `${f.name}:${f.data.length}:${sha1(f.data)}`));
});

const data: ExportData = {
  clinicName: "Clinique Dentaire Côté",
  today: "2026-12-10",
  sds: [
    {
      id: "11111111-2222-3333-4444-555555555555",
      product_name: "Etch/Rite: 38%",
      manufacturer: "Pulpdent",
      manufacturer_phone: null,
      emergency_phone: "+1 800 424 9300",
      cas_numbers: ["7664-38-2"],
      revision_date: "2024-05-01",
      signal_word: "Danger",
      hazard_statements: [{ code: "H314", text: "Causes severe skin burns and eye damage." }],
      pictograms: ["GHS05"],
      ppe: ["Gloves"],
      document_type: "sds",
      status: "current",
      reviewed_at: "2026-01-02T10:00:00Z",
      archived_at: null,
      archive_reason: null,
      last_used_on: null,
      source_name: "etch.pdf",
      source_path: "c/etch.pdf",
      source_mime: "application/pdf",
    },
  ],
  areasBySds: new Map([["11111111-2222-3333-4444-555555555555", ["Op 1", "Lab"]]]),
  filesIncluded: new Set(["11111111-2222-3333-4444-555555555555"]),
  topicLabels: { initial: "Formation SIMDUT initiale" },
  staff: [{ id: "s1", full_name: "Ana", job_title: "Hygiéniste dentaire", started_on: null, left_on: null }],
  training: [{ staff_member_id: "s1", topic: "initial", trained_on: "2026-02-01", trainer: null, notes: null }],
  answers: [{ rule_id: "qc_eyewash", answer: "yes", rule_version: 1, answered_at: "2026-12-01T10:00:00Z" }],
  sharps: null,
  hbv: null,
  bbpTraining: null,
};

test("SDS file names are safe on every system and unique by id", () => {
  assert.equal(sdsFileName(data.sds[0]), "sds/Etch-Rite-38-11111111-2222-3333-4444-555555555555.pdf");
  assert.equal(exportArchiveName("Clinique Dentaire Côté", "2026-12-10"), "hazledger-export-clinique-dentaire-cote-2026-12-10.zip");
});

test("the French export names its files in French and lists the SDS data", () => {
  const files = exportTextFiles(data, "fr");
  assert.deepEqual(files.map((f) => f.name), ["LISEZ-MOI.txt", "liste-des-produits.csv", "personnel.csv", "registre-de-formation.csv", "reponses-verification.csv"]);
  const list = files[1].text;
  assert.match(list, /Identificateur du produit/);
  assert.match(list, /H314 Causes severe skin burns/);
  assert.match(list, /Op 1; Lab/);
  assert.match(list, /À jour/);
  assert.match(files[3].text, /Ana,Formation SIMDUT initiale,2026-02-01/);
  assert.match(files[4].text, /qc_eyewash,Oui,1,2026-12-01/);
  assert.match(files[0].text, /sds\/ : les fichiers originaux/);
});

test("the US export adds the sharps injury log", () => {
  const files = exportTextFiles({ ...data, sharps: [{ occurred_on: "2026-03-03", device_type: "Needle", device_brand: null, work_area: "Op 2", description: "Recapping" }] }, "en");
  assert.ok(files.some((f) => f.name === "sharps-injury-log.csv" && f.text.includes("2026-03-03,Needle,,Op 2,Recapping")));
  assert.match(files[0].text, /30 years/);
});

test("the US export adds hepatitis B status and bloodborne pathogens training, with names", () => {
  const files = exportTextFiles(
    {
      ...data,
      hbv: [{ staff_member_id: "s1", status: "declined", offered_on: "2026-02-01", declination_signed_on: "2026-02-03" }],
      hbvLabels: { declined: "Declined (signed Appendix A statement)" },
      bbpTraining: [{ trained_on: "2026-02-02", kind: "initial", content_summary: "All 14 elements", trainer_name: "Dr. Lee", trainer_qualifications: "RN", attendees: ["Ana"] }],
      bbpKindLabels: { initial: "Initial (before exposure tasks)" },
    },
    "en"
  );
  const hbv = files.find((f) => f.name === "hepatitis-b-vaccination.csv");
  assert.ok(hbv && hbv.text.includes("Ana,Declined (signed Appendix A statement),2026-02-01,2026-02-03"));
  const bbp = files.find((f) => f.name === "bloodborne-pathogens-training.csv");
  assert.ok(bbp && bbp.text.includes("2026-02-02,Initial (before exposure tasks),All 14 elements,Dr. Lee,RN,Ana"));
  assert.ok(files[0].text.includes("1910.1030(h)(1)"));
});
