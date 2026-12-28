import { test } from "node:test";
import assert from "node:assert/strict";

import { CANADA_TEXT, PROVINCE_ORDER, PROVINCE_SLUGS, canadaPath, provinceFromSlug } from "../src/features/canada/content.ts";
import { trainingAnswers, trainingHeading } from "../src/features/canada/training-answers.ts";
import { WHMIS_PROVINCES } from "../src/features/readiness/whmis-rules.ts";

test("every covered province has a page in both languages, with unique slugs", () => {
  assert.deepEqual([...PROVINCE_ORDER].sort(), [...WHMIS_PROVINCES].sort());
  for (const locale of ["en", "fr"] as const) {
    const slugs = PROVINCE_ORDER.map((p) => PROVINCE_SLUGS[locale][p]);
    assert.equal(new Set(slugs).size, slugs.length);
    for (const p of PROVINCE_ORDER) {
      assert.equal(provinceFromSlug(locale, PROVINCE_SLUGS[locale][p]), p);
      assert.ok(CANADA_TEXT[locale].provinces[p].metaTitle.length <= 50, `${locale} ${p} title too long`);
      assert.ok(CANADA_TEXT[locale].provinces[p].metaDescription.length <= 200);
    }
  }
  for (const locale of ["en", "fr"] as const) assert.ok(CANADA_TEXT[locale].hub.metaTitle.length <= 50);
  assert.equal(provinceFromSlug("fr", "british-columbia"), null);
  assert.equal(canadaPath("fr", "BC"), "/fr/colombie-britannique");
  assert.equal(canadaPath("en"), "/ca");
});

test("French text follows Québec typography", () => {
  const json = JSON.stringify(CANADA_TEXT.fr);
  assert.ok(!/ [?!;]/.test(json), "no space before ? ! ;");
  assert.ok(!/\S:(?!\/\/)\s/.test(json.replace(/"[a-zA-Z]+":/g, "")), "a space before :");
});

test("every province page answers the training questions, with citations", () => {
  for (const locale of ["en", "fr"] as const) {
    for (const p of PROVINCE_ORDER) {
      const answers = trainingAnswers(locale, p);
      assert.equal(answers.length, 4);
      for (const { q, a, citations } of answers) {
        assert.ok(q.endsWith("?") && a.length > 40, `${locale} ${p}: ${q}`);
        assert.ok(citations.length > 0 && citations.every((c) => c.url.startsWith("https://")), `${locale} ${p}: ${q}`);
        if (locale === "fr") assert.ok(!/ [?!;]/.test(q + a), `${p}: no space before ? ! ;`);
      }
    }
  }
  const reviewCited = PROVINCE_ORDER.filter((p) => trainingAnswers("en", p)[1].citations.length > 1);
  assert.deepEqual(reviewCited, PROVINCE_ORDER.filter((p) => p !== "AB"), "every province but Alberta cites its yearly review");
  assert.equal(trainingHeading("en", "PE"), "WHMIS training in PEI");
  assert.equal(trainingHeading("fr", "NB"), "La formation SIMDUT au Nouveau-Brunswick");
});
