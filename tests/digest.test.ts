import { test } from "node:test";
import assert from "node:assert/strict";

import { activityLines, buildDigest, digestLanguage, mondayOf, trendLine, type DigestInput } from "../src/features/digest/build.ts";
import { signUnsubscribe, unsubscribeQuery, verifyUnsubscribe } from "../src/features/digest/unsubscribe.ts";

const base = (over: Partial<DigestInput> = {}): DigestInput => ({
  clinicName: "Bright Smiles Dental",
  weekOf: "2026-12-07",
  score: { met: 11, applicable: 13, percent: 84 },
  previousPercent: 76,
  nextSteps: ["Secondary containers are labeled", "Every employee was trained at initial assignment"],
  activity: { sdsConfirmed: ["Cavicide"], sdsArchived: [], trainingRecords: 2, staffAdded: 0 },
  appUrl: "https://gethazledger.com/dashboard",
  readinessUrl: "https://gethazledger.com/dashboard/readiness",
  unsubscribeUrl: "https://gethazledger.com/digest/unsubscribe?c=1&u=2&t=x",
  ...over,
});

test("subject gives the score and the number of steps, or says everything is in order", () => {
  assert.equal(buildDigest(base()).subject, "Bright Smiles Dental: readiness 84%, 2 steps to take");
  assert.equal(
    buildDigest(base({ nextSteps: [], score: { met: 13, applicable: 13, percent: 100 } })).subject,
    "Bright Smiles Dental: every HazCom point in order"
  );
});

test("text and html carry the score, the trend, the steps, the activity and the unsubscribe link", () => {
  const d = buildDigest(base());
  for (const body of [d.text, d.html]) {
    assert.match(body, /84%/);
    assert.match(body, /Up 8 points from last week/);
    assert.match(body, /Secondary containers are labeled/);
    assert.match(body, /1 SDS added to your library: Cavicide/);
    assert.match(body, /2 training records added/);
    assert.ok(body.includes("digest/unsubscribe"));
  }
});

test("html escapes clinic and product names", () => {
  const d = buildDigest(base({ clinicName: "A&B <Vet>", activity: { sdsConfirmed: ["<script>"], sdsArchived: [], trainingRecords: 0, staffAdded: 0 } }));
  assert.ok(!d.html.includes("<script>"));
  assert.ok(d.html.includes("A&amp;B &lt;Vet&gt;"));
});

test("a quiet week says so instead of an empty list", () => {
  const d = buildDigest(base({ activity: { sdsConfirmed: [], sdsArchived: [], trainingRecords: 0, staffAdded: 0 } }));
  assert.match(d.text, /No changes to your library or training records/);
});

test("long lists are shortened, steps capped at five", () => {
  const many = Array.from({ length: 9 }, (_, i) => `P${i + 1}`);
  assert.match(activityLines({ sdsConfirmed: many, sdsArchived: [], trainingRecords: 0, staffAdded: 0 })[0], /P6 and 3 more/);
  const d = buildDigest(base({ nextSteps: many }));
  assert.match(d.text, /5\. P5\nand 4 more/);
});

test("trend: none without a previous score or when unchanged", () => {
  assert.equal(trendLine(80, null), null);
  assert.equal(trendLine(80, 80), null);
  assert.equal(trendLine(70, 80), "Down 10 points from last week.");
  assert.equal(trendLine(81, 80), "Up 1 point from last week.");
});

test("WHMIS clinics: English names WHMIS, never the US standard", () => {
  const d = buildDigest(base({ program: "WHMIS", nextSteps: [], score: { met: 13, applicable: 13, percent: 100 } }));
  assert.equal(d.subject, "Bright Smiles Dental: every WHMIS point in order");
  assert.match(d.text, /Every WHMIS point is in order/);
  assert.ok(!d.text.includes("Hazard Communication"));
  assert.match(d.text, /week of 2026-12-07/);
});

test("Québec clinics get the email in French, with French typography", () => {
  const d = buildDigest(base({ program: "WHMIS", language: "fr", clinicName: "Clinique dentaire Laval" }));
  assert.equal(d.subject, "Clinique dentaire Laval : état de préparation 84\u00a0%, 2 étapes à faire");
  assert.match(d.text, /^HazLedger, bilan de la semaine · Clinique dentaire Laval · semaine du 2026-12-07/);
  assert.match(d.text, /État de préparation : 84\u00a0% \(11 points sur 13 en règle\)\. En hausse de 8 points depuis la semaine dernière\./);
  assert.match(d.text, /1 FDS ajoutée à votre bibliothèque : Cavicide\./);
  assert.match(d.text, /2 formations inscrites\./);
  assert.match(d.text, /Ne plus recevoir ces courriels hebdomadaires : /);
  assert.match(d.html, /<html lang="fr-CA">/);
  assert.match(d.html, /Ouvrir votre vérification d&#39;inspection/);
  const done = buildDigest(base({ program: "WHMIS", language: "fr", nextSteps: [] }));
  assert.equal(done.subject, "Bright Smiles Dental : chaque point SIMDUT est en règle");
  assert.match(done.text, /Chaque point SIMDUT est en règle\. Rien à faire cette semaine\./);
  assert.match(activityLines({ sdsConfirmed: [], sdsArchived: Array.from({ length: 7 }, (_, i) => `P${i}`), trainingRecords: 1, staffAdded: 1 }, "fr").join("\n"),
    /7 produits archivés et conservés au dossier : P0, P1, P2, P3, P4, P5 et 1 autre\.\n1 formation inscrite\.\n1 travailleur ajouté à votre équipe\./);
  assert.equal(trendLine(80, 81, "fr"), "En baisse de 1 point depuis la semaine dernière.");
});

test("French is never used for a US clinic", () => {
  assert.match(buildDigest(base({ language: "fr" })).subject, /readiness 84%/);
});

test("mondayOf returns the Monday of the week (UTC)", () => {
  assert.equal(mondayOf(new Date("2026-12-07T13:00:00Z")), "2026-12-07"); // Monday
  assert.equal(mondayOf(new Date("2026-12-13T23:00:00Z")), "2026-12-07"); // Sunday
  assert.equal(mondayOf(new Date("2026-12-09T09:00:00Z")), "2026-12-07"); // Wednesday
});

test("unsubscribe links are signed per clinic and user", () => {
  const t = signUnsubscribe("secret", "clinic-1", "user-1");
  assert.ok(verifyUnsubscribe("secret", "clinic-1", "user-1", t));
  assert.ok(!verifyUnsubscribe("secret", "clinic-1", "user-2", t));
  assert.ok(!verifyUnsubscribe("other", "clinic-1", "user-1", t));
  assert.ok(!verifyUnsubscribe("secret", "clinic-1", "user-1", "short"));
  assert.match(unsubscribeQuery("secret", "c", "u"), /^c=c&u=u&t=[\w-]+$/);
});

test("each recipient gets the email in the language they chose (Canada only)", () => {
  assert.equal(digestLanguage("CA", "QC", null), "fr");
  assert.equal(digestLanguage("CA", "QC", "en"), "en");
  assert.equal(digestLanguage("CA", "ON", null), "en");
  assert.equal(digestLanguage("CA", "ON", "fr"), "fr");
  assert.equal(digestLanguage("US", "NY", "fr"), "en");
  assert.equal(digestLanguage("CA", "BC", "es"), "en");
});
