/**
 * SDS scanner evaluation on real, public Safety Data Sheets (US, Canada, French).
 * Downloads each PDF in fixtures.json, extracts its text with pdftotext, runs the
 * production scanner (extractSds) on it and scores the result (score.ts).
 *
 *   node --import ./scripts/sds-eval/hooks.mjs scripts/sds-eval/run.ts            # full run (needs ANTHROPIC_API_KEY)
 *   node --import ./scripts/sds-eval/hooks.mjs scripts/sds-eval/run.ts --download-only
 *
 * Writes sds-eval-report.md and sds-eval-report.json; exits 1 when the scanner
 * invents a value, misses a known ingredient, or too few documents could be checked.
 */
import { execFileSync } from "node:child_process";
import { appendFileSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { scoreExtraction, section3, casNumbersIn, type Fixture, type Score } from "./score.ts";

const MIN_DOCUMENTS = 15;
const CONCURRENCY = 3;

const fixtures: Fixture[] = JSON.parse(readFileSync(new URL("./fixtures.json", import.meta.url), "utf8"));
const downloadOnly = process.argv.includes("--download-only") || !process.env.ANTHROPIC_API_KEY?.trim();
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
const dir = mkdtempSync(path.join(tmpdir(), "sds-eval-"));

type Result = {
  fixture: Fixture;
  status: "scored" | "downloaded" | "download_failed" | "scanner_error";
  error?: string;
  textChars?: number;
  score?: Score;
  seconds?: number;
  model?: string;
};

async function download(f: Fixture): Promise<Buffer> {
  const res = await fetch(f.url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; sds-eval; +https://github.com)", Accept: "application/pdf,*/*" },
    signal: AbortSignal.timeout(60_000),
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.subarray(0, 5).toString() !== "%PDF-") throw new Error(`not a PDF (${res.headers.get("content-type")})`);
  return bytes;
}

async function evaluate(f: Fixture): Promise<Result> {
  let bytes: Buffer;
  try {
    bytes = await download(f);
  } catch (error) {
    return { fixture: f, status: "download_failed", error: String((error as Error).message ?? error) };
  }
  const file = path.join(dir, `${f.id}.pdf`);
  writeFileSync(file, bytes);
  const text = execFileSync("pdftotext", ["-layout", "-enc", "UTF-8", file, "-"], { maxBuffer: 50_000_000 }).toString();
  if (downloadOnly) {
    const s3 = section3(text);
    return {
      fixture: f,
      status: "downloaded",
      textChars: text.length,
      error: `${bytes.length} bytes, ${text.replace(/\s/g, "").length} text chars; section 3 ${
        s3
          ? `found, ${casNumbersIn(s3).length} CAS`
          : `not found (${text.split("\n").filter((l) => /composition|ingr[eé]dients/i.test(l)).slice(0, 3).map((l) => JSON.stringify(l.trim().slice(0, 60))).join(" / ") || "no composition heading"})`
      }; ${casNumbersIn(text).length} CAS in the whole text`,
    };
  }
  const { extractSds } = await import("../../src/features/sds/extract.ts");
  const started = Date.now();
  try {
    const { extraction, model } = await extractSds(bytes, "application/pdf", { country: f.country, language: f.language });
    writeFileSync(path.join(dir, `${f.id}.json`), JSON.stringify(extraction, null, 2));
    return {
      fixture: f,
      status: "scored",
      textChars: text.length,
      score: scoreExtraction(extraction, text, f),
      seconds: Math.round((Date.now() - started) / 1000),
      model,
    };
  } catch (error) {
    return { fixture: f, status: "scanner_error", error: String((error as Error).message ?? error) };
  }
}

async function pool<T extends { id: string }, R>(items: T[], size: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
        console.error(`[${i + 1}/${items.length}] ${items[i].id}: done`);
      }
    })
  );
  return out;
}

const selected = only ? fixtures.filter((f) => only.split(",").includes(f.id)) : fixtures;
const results = await pool(selected, CONCURRENCY, evaluate);

const lines: string[] = [];
const scored = results.filter((r) => r.status === "scored");
if (downloadOnly) {
  lines.push(`# SDS scanner evaluation: download check only`, "", "No ANTHROPIC_API_KEY, so the scanner was not called.", "");
  lines.push("| Document | Country | Result |", "|---|---|---|");
  for (const r of results) lines.push(`| ${r.fixture.id} | ${r.fixture.country}/${r.fixture.language} | ${r.status === "downloaded" ? "✅" : "❌"} ${r.error ?? ""} |`);
} else {
  const critical = scored.flatMap((r) => r.score!.checks.filter((c) => !c.ok && c.severity === "critical"));
  const major = scored.flatMap((r) => r.score!.checks.filter((c) => !c.ok && c.severity === "major"));
  const recalls = scored.map((r) => r.score!.casRecall).filter((x): x is number => x !== null);
  const totalChecks = scored.reduce((n, r) => n + r.score!.checks.length, 0);
  lines.push(`# SDS scanner evaluation`, "");
  lines.push(`- Documents scored: **${scored.length} / ${results.length}** (model ${scored[0]?.model ?? "n/a"})`);
  lines.push(`- Documents with every check passed: **${scored.filter((r) => r.score!.passed).length} / ${scored.length}**`);
  lines.push(`- Checks passed: **${totalChecks - critical.length - major.length} / ${totalChecks}**`);
  lines.push(`- Invented values or missed known ingredients (critical): **${critical.length}**`);
  lines.push(`- Other misses (major): **${major.length}**`);
  if (recalls.length) lines.push(`- Section 3 CAS recall: **${Math.round((100 * recalls.reduce((a, b) => a + b, 0)) / recalls.length)} %** over ${recalls.length} documents`);
  lines.push("", "| Document | Country | Sections | Seconds | Result |", "|---|---|---|---|---|");
  for (const r of results) {
    if (r.status !== "scored") {
      lines.push(`| ${r.fixture.id} | ${r.fixture.country}/${r.fixture.language} | | | ⚠️ ${r.status}: ${r.error} |`);
      continue;
    }
    const failed = r.score!.checks.filter((c) => !c.ok);
    const verdict = failed.length === 0 ? "✅" : failed.map((c) => `${c.severity === "critical" ? "❌" : "⚠️"} ${c.name}: ${c.detail}`).join("<br>");
    const scan = r.score!.grounded ? "" : " (scanned PDF: values not checked against text)";
    lines.push(`| ${r.fixture.id} | ${r.fixture.country}/${r.fixture.language} | ${r.score!.sections} | ${r.seconds} | ${verdict}${scan} |`);
  }
}
const report = lines.join("\n") + "\n";
writeFileSync("sds-eval-report.md", report);
writeFileSync("sds-eval-report.json", JSON.stringify(results, null, 2));
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
console.log(report);
console.error(`extractions and PDFs kept in ${dir}`);

const checked = downloadOnly ? results.filter((r) => r.status === "downloaded").length : scored.length;
const anyCritical = scored.some((r) => r.score!.checks.some((c) => !c.ok && c.severity === "critical"));
const enough = only ? checked === selected.length : checked >= MIN_DOCUMENTS;
process.exit(anyCritical || !enough ? 1 : 0);
