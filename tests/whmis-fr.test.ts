import { test } from "node:test";
import assert from "node:assert/strict";

import { citationFr, rulesInFrench, WHMIS_RULES_FR } from "../src/features/readiness/whmis-rules-fr.ts";
import { WHMIS_PROVINCES, WHMIS_RULES } from "../src/features/readiness/whmis-rules.ts";
import { DETAILS } from "../src/features/readiness/details.ts";

test("every WHMIS rule has its French text, with question and fix for manual rules", () => {
  for (const p of WHMIS_PROVINCES) {
    const ids = new Set(WHMIS_RULES[p].map((r) => r.id));
    for (const rule of WHMIS_RULES[p]) {
      const fr = WHMIS_RULES_FR[p][rule.id];
      assert.ok(fr, `${p}:${rule.id} has no French text`);
      assert.ok(fr.title && fr.requirement, `${p}:${rule.id} French text incomplete`);
      if (rule.kind === "manual") assert.ok(fr.question && fr.fix, `${p}:${rule.id} needs a French question and fix`);
    }
    for (const id of Object.keys(WHMIS_RULES_FR[p])) assert.ok(ids.has(id), `${p}:${id} French text has no rule`);
  }
});

test("French rules keep ids, versions and kinds, so answers carry over", () => {
  for (const p of WHMIS_PROVINCES) {
    const fr = rulesInFrench(WHMIS_RULES[p], p);
    assert.deepEqual(
      fr.map((r) => [r.id, r.version, r.kind, r.area]),
      WHMIS_RULES[p].map((r) => [r.id, r.version, r.kind, r.area]),
    );
  }
});

test("citations read the French way and link to the French text of Québec law", () => {
  assert.deepEqual(citationFr({ ref: "CQLR c S-2.1, r 8.1, s. 20", url: "https://www.legisquebec.gouv.qc.ca/en/document/cr/S-2.1,%20r.%208.1" }), {
    ref: "RLRQ, c. S-2.1, r. 8.1, art. 20",
    url: "https://www.legisquebec.gouv.qc.ca/fr/document/cr/S-2.1,%20r.%208.1",
  });
  assert.equal(citationFr({ ref: "OHSA (Ont.) s. 42(1)", url: "x" }).ref, "LSST (Ont.) art. 42(1)");
});

test("French result sentences agree in number", () => {
  assert.equal(DETAILS.fr.awaiting(1), "1 FDS attend votre vérification. Le personnel voit une FDS dans l'accès d'équipe dès que vous la confirmez.");
  assert.match(DETAILS.fr.awaiting(3), /^3 FDS attendent/);
  assert.equal(DETAILS.fr.ordersMissing(["A", "B"], 2), "Aucune FDS au dossier pour l'instant pour A, B et 2 autres.");
  assert.equal(DETAILS.en.ordersMissing(["A", "B"], 2), "No SDS on file yet for A, B and 2 more.");
});
