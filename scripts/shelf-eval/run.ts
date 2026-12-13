/**
 * Shelf scan evaluation with generated photos (labels drawn with sharp), so it
 * needs no private pictures: two labelled products, one filled spray bottle with no label
 * and a box of gloves. Checks that the production shelf reader finds the two
 * names, invents no other product name, and flags the unlabeled bottle.
 *
 *   node --import ./scripts/sds-eval/hooks.mjs scripts/shelf-eval/run.ts   # needs ANTHROPIC_API_KEY
 */
import { appendFileSync } from "node:fs";

import sharp from "sharp";

import { sameProduct } from "../../src/features/orders/match.ts";
import { extractShelf } from "../../src/features/shelf/extract.ts";

if (!process.env.ANTHROPIC_API_KEY?.trim()) {
  console.log("ANTHROPIC_API_KEY is not set: nothing to evaluate.");
  process.exit(0);
}

const bottle = (x: number, color: string, lines: string[]) => `
  <rect x="${x}" y="180" width="220" height="420" rx="30" fill="${color}" stroke="#333" stroke-width="3"/>
  <rect x="${x + 70}" y="120" width="80" height="70" fill="#eee" stroke="#333" stroke-width="3"/>
  ${lines.length ? `<rect x="${x + 15}" y="260" width="190" height="230" fill="#fff" stroke="#333"/>` : ""}
  ${lines.map((l, i) => `<text x="${x + 110}" y="${300 + i * 34}" font-family="Arial, sans-serif" font-size="${i === 0 ? 30 : 18}" font-weight="${i === 0 ? "bold" : "normal"}" text-anchor="middle" fill="#111">${l}</text>`).join("")}`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="700">
  <rect width="1400" height="700" fill="#d9cdb8"/>
  <rect y="600" width="1400" height="100" fill="#8a6d4b"/>
  ${bottle(40, "#f2f2f2", ["CaviCide", "Surface Disinfectant", "METREX", "WARNING", "Flammable liquid"])}
  ${bottle(320, "#fde68a", ["Virkon S", "Disinfectant", "LANXESS", "DANGER", "Causes serious", "eye damage"])}
  ${bottle(600, "#e0f2fe", [])}
  <rect x="603" y="330" width="214" height="267" rx="26" fill="#38bdf8" opacity="0.7"/>
  <path d="M670 120 L640 90 L760 90 L760 120 Z" fill="#555"/><rect x="620" y="84" width="40" height="14" fill="#555"/>
  <rect x="900" y="380" width="420" height="220" fill="#93c5fd" stroke="#333" stroke-width="3"/>
  <text x="1110" y="470" font-family="Arial, sans-serif" font-size="34" font-weight="bold" text-anchor="middle">NITRILE</text>
  <text x="1110" y="515" font-family="Arial, sans-serif" font-size="26" text-anchor="middle">EXAM GLOVES · 100</text>
</svg>`;

const png = await sharp(Buffer.from(svg)).png().toBuffer();
const { extraction } = await extractShelf([{ bytes: png, mime: "image/png" }], "US");
console.log(JSON.stringify(extraction, null, 2));

const names = extraction.products.filter((p) => p.kind !== "not_chemical" && p.product_name).map((p) => p.product_name!);
const found = (n: string) => names.some((x) => sameProduct(n, x));
const invented = names.filter((x) => !sameProduct("CaviCide", x) && !sameProduct("Virkon S", x));
const unlabeled = extraction.products.some((p) => p.container === "secondary_unlabeled");
const checks = [
  ["CaviCide read", found("CaviCide")],
  ["Virkon S read", found("Virkon S")],
  ["no invented product name", invented.length === 0],
  ["unlabeled bottle flagged", unlabeled],
] as const;
const lines = ["# Shelf scan evaluation", "", ...checks.map(([k, ok]) => `- ${ok ? "✅" : "❌"} ${k}`), invented.length ? `\nInvented: ${invented.join(", ")}` : ""];
console.log(lines.join("\n"));
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join("\n")}\n`);
process.exit(checks.every(([, ok]) => ok) ? 0 : 1);
