/**
 * SDS finder evaluation: for real products used in clinics, the production
 * finder (findSdsOnline) searches the web, the top result is downloaded with
 * the production downloader, and the production scanner reads it. A product
 * passes when the document it finds names the same product.
 *
 *   node --import ./scripts/sds-eval/hooks.mjs scripts/sds-finder-eval/run.ts   # needs ANTHROPIC_API_KEY
 *
 * Writes sds-finder-report.md; exits 1 when a wrong product is returned or
 * fewer than MIN_FOUND products are found. Without a key it exits 0 and says so.
 */
import { appendFileSync, writeFileSync } from "node:fs";

import { sameProduct } from "../../src/features/orders/match.ts";
import { downloadPdf } from "../../src/features/sds/finder/download.ts";
import { findSdsOnline } from "../../src/features/sds/finder/search.ts";
import { extractSds } from "../../src/features/sds/extract.ts";

type Case = { product: string; manufacturer: string; country: "US" | "CA"; language: "en" | "fr" };

const CASES: Case[] = [
  { product: "CaviCide", manufacturer: "Metrex", country: "US", language: "en" },
  { product: "CaviWipes", manufacturer: "Metrex", country: "US", language: "en" },
  { product: "Clorox Healthcare Bleach Germicidal Wipes", manufacturer: "Clorox", country: "US", language: "en" },
  { product: "Cidex OPA", manufacturer: "ASP", country: "US", language: "en" },
  { product: "Virkon S", manufacturer: "LANXESS", country: "US", language: "en" },
  { product: "Rescue Disinfectant Wipes", manufacturer: "Virox", country: "CA", language: "en" },
  { product: "PREempt RTU", manufacturer: "Virox", country: "CA", language: "fr" },
];
const MIN_FOUND = 5;

if (!process.env.ANTHROPIC_API_KEY?.trim()) {
  console.log("ANTHROPIC_API_KEY is not set: nothing to evaluate.");
  process.exit(0);
}

type Row = { c: Case; status: "match" | "wrong_product" | "not_found" | "download_failed" | "error"; url?: string; found?: string | null; revision?: string | null; seconds: number; error?: string };
const rows: Row[] = [];

for (const c of CASES) {
  const start = Date.now();
  const secs = () => Math.round((Date.now() - start) / 1000);
  try {
    const found = await findSdsOnline(c);
    if (found.length === 0) {
      rows.push({ c, status: "not_found", seconds: secs() });
      continue;
    }
    let file: { bytes: Buffer; url: string } | null = null;
    let lastError = "";
    for (const f of found) {
      try {
        file = await downloadPdf(f.url);
        break;
      } catch (e) {
        lastError = (e as Error).message;
      }
    }
    if (!file) {
      rows.push({ c, status: "download_failed", url: found[0].url, seconds: secs(), error: lastError });
      continue;
    }
    const { extraction } = await extractSds(file.bytes, "application/pdf", { country: c.country, language: c.language });
    const name = extraction.product_name;
    rows.push({
      c,
      status: name && sameProduct(c.product, name) ? "match" : "wrong_product",
      url: file.url,
      found: name,
      revision: extraction.revision_date,
      seconds: secs(),
    });
  } catch (e) {
    rows.push({ c, status: "error", seconds: secs(), error: (e as Error).message });
  }
  console.log(JSON.stringify(rows.at(-1)));
}

const matched = rows.filter((r) => r.status === "match").length;
const wrong = rows.filter((r) => r.status === "wrong_product").length;
const lines = [
  "# SDS finder evaluation",
  "",
  `${matched} of ${rows.length} products found and confirmed (minimum ${MIN_FOUND}); ${wrong} wrong product(s).`,
  "",
  "| Product | Country | Result | Document names | Revision | Source | Seconds |",
  "|---|---|---|---|---|---|---|",
  ...rows.map((r) => `| ${r.c.product} (${r.c.manufacturer}) | ${r.c.country} | ${r.status}${r.error ? `: ${r.error.slice(0, 80)}` : ""} | ${r.found ?? ""} | ${r.revision ?? ""} | ${r.url ? new URL(r.url).hostname : ""} | ${r.seconds} |`),
];
writeFileSync("sds-finder-report.md", `${lines.join("\n")}\n`);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join("\n")}\n`);
console.log(lines.join("\n"));
process.exit(wrong > 0 || matched < MIN_FOUND ? 1 : 0);
