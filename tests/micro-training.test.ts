import { test } from "node:test";
import assert from "node:assert/strict";

import {
  assignmentOpen,
  contentLanguages,
  gradeQuiz,
  LANGUAGE_NAMES,
  LANGUAGES,
  moduleLanguages,
  moduleOutdated,
  moduleProblems,
  PICTOGRAM_NAMES,
  SIGNAL_WORDS,
  signatureMatches,
  StoredModuleSchema,
  UI_TEXT,
  type ModuleContent,
  type ModuleLanguage,
} from "../src/features/training/module.ts";

const lang = (over: Partial<ModuleLanguage> = {}): ModuleLanguage => ({
  title: "CaviCide: what you need to know",
  summary: "A surface disinfectant. It irritates the eyes.",
  hazards: ["Causes serious eye irritation."],
  signs: ["Clear liquid with an alcohol odor."],
  protect: ["Wear gloves and eye protection."],
  emergency: ["Eyes: rinse with water for several minutes."],
  quiz: [
    { question: "Q1", options: ["a", "b", "c"], answer: 0, explanation: "SDS section 2." },
    { question: "Q2", options: ["a", "b", "c"], answer: 2, explanation: "SDS section 8." },
    { question: "Q3", options: ["a", "b", "c"], answer: 1, explanation: "SDS section 4." },
  ],
  ...over,
});
const content = (en = lang(), es = lang()): ModuleContent => ({ en, es });

test("a complete module in both languages passes", () => {
  assert.deepEqual(moduleProblems(content()), []);
});

test("incomplete or inconsistent modules are rejected", () => {
  assert.ok(moduleProblems(content(lang({ hazards: [] }))).includes("en: no hazards"));
  assert.ok(moduleProblems(content(lang(), lang({ emergency: [] }))).includes("es: no emergency steps"));
  assert.ok(moduleProblems(content(lang({ quiz: lang().quiz.slice(0, 2) }))).some((p) => p.includes("3 questions")));
  const badAnswer = lang({ quiz: [{ ...lang().quiz[0], answer: 3 }, ...lang().quiz.slice(1)] });
  assert.ok(moduleProblems(content(badAnswer)).some((p) => p.includes("no valid answer")));
  const dupe = lang({ quiz: [{ ...lang().quiz[0], options: ["a", "A", "c"] }, ...lang().quiz.slice(1)] });
  assert.ok(moduleProblems(content(dupe)).some((p) => p.includes("repeats an option")));
  const shifted = lang({ quiz: lang().quiz.map((q) => ({ ...q, answer: (q.answer + 1) % 3 })) });
  assert.ok(moduleProblems(content(lang(), shifted)).some((p) => p.includes("same correct answers")));
});

test("the quiz passes only with every answer right", () => {
  assert.deepEqual(gradeQuiz(lang(), [0, 2, 1]), { correct: 3, total: 3, passed: true });
  assert.equal(gradeQuiz(lang(), [0, 2, 0]).passed, false);
  assert.equal(gradeQuiz(lang(), [0, 2]).passed, false);
});

test("the signature must be the employee's registered name", () => {
  assert.ok(signatureMatches("  maría  GÓMEZ ", "María Gómez"));
  assert.ok(signatureMatches("Maria Gomez", "María Gómez"));
  assert.equal(signatureMatches("Maria", "María Gómez"), false);
  assert.equal(signatureMatches("x", "X"), false);
});

test("links expire, and a re-reviewed SDS makes the module outdated", () => {
  const now = new Date("2026-12-09T12:00:00Z");
  assert.ok(assignmentOpen({ completed_at: null, expires_at: "2026-12-10T00:00:00Z" }, now));
  assert.equal(assignmentOpen({ completed_at: null, expires_at: "2026-12-09T11:00:00Z" }, now), false);
  assert.equal(assignmentOpen({ completed_at: "2026-12-01T00:00:00Z", expires_at: "2027-01-01T00:00:00Z" }, now), false);
  assert.ok(moduleOutdated({ sds_reviewed_at: "2026-11-01T00:00:00Z" }, { reviewed_at: "2026-12-01T00:00:00Z" }));
  assert.equal(moduleOutdated({ sds_reviewed_at: "2026-12-01T00:00:00Z" }, { reviewed_at: "2026-12-01T00:00:00Z" }), false);
});

test("fixed texts exist in every language, with the signal words used on Spanish and French labels", () => {
  for (const l of LANGUAGES) {
    assert.deepEqual(Object.keys(UI_TEXT[l]).sort(), Object.keys(UI_TEXT.en).sort());
    assert.equal(Object.keys(PICTOGRAM_NAMES[l]).length, 9);
  }
  assert.deepEqual(SIGNAL_WORDS.es, { Danger: "Peligro", Warning: "Atención" });
  // WHMIS French signal words (Hazardous Products Regulations, French version).
  assert.deepEqual(SIGNAL_WORDS.fr, { Danger: "Danger", Warning: "Attention" });
});

test("Canadian modules are written in English and French, US modules in English and Spanish", () => {
  assert.deepEqual(moduleLanguages("CA"), ["en", "fr"]);
  assert.deepEqual(moduleLanguages("US"), ["en", "es"]);
  const ca: ModuleContent = { en: lang(), fr: lang() };
  assert.deepEqual(moduleProblems(ca), []);
  assert.deepEqual(contentLanguages(ca), ["en", "fr"]);
  assert.deepEqual(contentLanguages(content()), ["en", "es"]);
  const shifted = lang({ quiz: lang().quiz.map((q) => ({ ...q, answer: (q.answer + 1) % 3 })) });
  assert.ok(moduleProblems({ en: lang(), fr: shifted }).some((p) => p.includes("French quiz")));
  assert.ok(moduleProblems({ en: lang(), fr: lang({ hazards: [] }) }).includes("fr: no hazards"));
  assert.equal(LANGUAGE_NAMES.fr, "French");
});

test("a stored module needs English and a second language", () => {
  assert.ok(StoredModuleSchema.safeParse({ en: lang(), es: lang() }).success);
  assert.ok(StoredModuleSchema.safeParse({ en: lang(), fr: lang() }).success);
  assert.equal(StoredModuleSchema.safeParse({ en: lang() }).success, false);
  assert.equal(StoredModuleSchema.safeParse({ fr: lang() }).success, false);
  assert.deepEqual(moduleProblems({ en: lang() }), ["a second language is required"]);
});
