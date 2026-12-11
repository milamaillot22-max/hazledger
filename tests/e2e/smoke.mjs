/**
 * Public-site smoke test, run in CI against `next start`.
 * Visits every page in the sitemap (plus sign-in, invalid-token and 404 pages)
 * on desktop and mobile, and fails on: a wrong HTTP status, a JavaScript error,
 * a failed same-origin request, a broken internal link, horizontal overflow on
 * mobile, a missing <h1> or lang attribute, or any WCAG 2 A/AA violation (axe).
 *
 *   BASE_URL=http://localhost:3000 node tests/e2e/smoke.mjs
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
if (pages.length < 10) throw new Error(`sitemap lists only ${pages.length} pages`);

const expected = new Map(pages.map((p) => [p, 200]));
for (const p of ["/login", "/signup"]) expected.set(p, 200);
// Invalid links must render a friendly page, not crash.
for (const p of ["/c/doesnotexist0000000000000000", "/t/doesnotexist0000000000000000000000", "/invite/doesnotexist00000000000000000000000"]) {
  expected.set(p, null);
}
expected.set("/this-page-does-not-exist", 404);

const IGNORED_REQUESTS = ["/_vercel/"];
const problems = [];
const linked = new Set();
const browser = await chromium.launch();

for (const device of ["desktop", "mobile"]) {
  for (const [path, status] of expected) {
    const context = await browser.newContext(
      device === "mobile" ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 900 } }
    );
    const page = await context.newPage();
    const report = (what) => problems.push(`${device} ${path}: ${what}`);
    page.on("pageerror", (e) => report(`JavaScript error: ${e.message.slice(0, 200)}`));
    page.on("console", (m) => {
      if (m.type() === "error" && !IGNORED_REQUESTS.some((i) => m.text().includes(i)) && !/Failed to load resource/.test(m.text())) {
        report(`console error: ${m.text().slice(0, 200)}`);
      }
    });
    page.on("response", (r) => {
      const url = r.url();
      if (url.startsWith(BASE) && r.status() >= 400 && url !== `${BASE}${path}` && !IGNORED_REQUESTS.some((i) => url.includes(i))) {
        report(`request failed: ${r.status()} ${url.slice(BASE.length)}`);
      }
    });
    try {
      const response = await page.goto(`${BASE}${path}`, { waitUntil: "networkidle", timeout: 45_000 });
      if (status !== null && response.status() !== status) report(`HTTP ${response.status()}, expected ${status}`);
      const info = await page.evaluate(() => ({
        lang: document.documentElement.lang,
        h1: document.querySelectorAll("h1").length,
        overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        links: [...document.querySelectorAll('a[href^="/"]')].map((a) => a.getAttribute("href").split(/[?#]/)[0]),
      }));
      if (!info.lang) report("no lang attribute on <html>");
      if (info.h1 < 1) report("no <h1>");
      if (device === "mobile" && info.overflow) report("page is wider than the phone screen");
      if (device === "desktop") {
        info.links.filter((l) => !l.startsWith("/dashboard") && !l.startsWith("/api/")).forEach((l) => linked.add(l));
        await page.addScriptTag({ content: axeSource });
        const violations = await page.evaluate(async () =>
          // eslint-disable-next-line no-undef
          (await axe.run(document, { runOnly: ["wcag2a", "wcag2aa"] })).violations.map((v) => `${v.id} (${v.nodes.length})`)
        );
        if (violations.length) report(`accessibility: ${violations.join(", ")}`);
      }
    } catch (error) {
      report(`could not load: ${error.message.slice(0, 200)}`);
    }
    await context.close();
  }
}

for (const link of linked) {
  if (expected.has(link)) continue;
  const res = await fetch(`${BASE}${link}`, { redirect: "manual" });
  if (res.status >= 400) problems.push(`broken internal link: ${link} (HTTP ${res.status})`);
}

await browser.close();
console.log(`${expected.size} pages × 2 devices, ${linked.size} internal links checked.`);
if (problems.length) {
  console.error(problems.map((p) => `✗ ${p}`).join("\n"));
  process.exit(1);
}
console.log("✓ no problems found");
