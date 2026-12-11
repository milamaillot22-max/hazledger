/**
 * Which library products call for emergency eye and skin washing, read from
 * the hazard statements (H-codes) and pictograms of their confirmed SDS.
 * Pure, unit-tested in tests/readiness.test.ts.
 *
 * H-codes come first: GHS05 (corrosion) is also used for H290, corrosive to
 * metals, which does not call for an eyewash. The pictogram counts only when
 * no hazard code could be read from the SDS.
 */

/**
 * corrosive: 29 CFR 1910.151(c), "injurious corrosive materials".
 * qc_severe: RSST art. 75 para. 1 (Québec): corrosive, or toxic and rapidly
 *   absorbed through the skin or eyes.
 * qc_irritant: RSST art. 75 para. 2: other eye or skin hazards (rinsing near
 *   the workstation), for products not already in qc_severe.
 * eye_skin: BC OHS Reg. 5.85: harmful, corrosive or irritating to eyes or skin.
 */
export type HazardTrigger = "corrosive" | "qc_severe" | "qc_irritant" | "eye_skin";

export type HazardDoc = {
  product_name: string | null;
  pictograms?: string[] | null;
  hazard_statements?: unknown;
};

const CORROSIVE = ["H314", "H318"];
const RAPID_SKIN_TOXICITY = ["H310", "H311"];
const IRRITANT = ["H312", "H315", "H319", "H320"];

/** Every H-code on the SDS, from the code field or the statement text ("H302+H312"). */
export function hazardCodes(doc: HazardDoc): Set<string> {
  const codes = new Set<string>();
  const list = Array.isArray(doc.hazard_statements) ? doc.hazard_statements : [];
  for (const s of list) {
    if (!s || typeof s !== "object") continue;
    const { code, text } = s as { code?: unknown; text?: unknown };
    for (const v of [code, text]) {
      if (typeof v === "string") for (const m of v.toUpperCase().matchAll(/\bH\d{3}\b/g)) codes.add(m[0]);
    }
  }
  return codes;
}

function hasAny(codes: Set<string>, list: string[]) {
  return list.some((c) => codes.has(c));
}

export function triggers(doc: HazardDoc, trigger: HazardTrigger): boolean {
  const codes = hazardCodes(doc);
  const corrosionPictogram = codes.size === 0 && (doc.pictograms ?? []).includes("GHS05");
  const corrosive = hasAny(codes, CORROSIVE) || corrosionPictogram;
  switch (trigger) {
    case "corrosive":
      return corrosive;
    case "qc_severe":
      return corrosive || hasAny(codes, RAPID_SKIN_TOXICITY);
    case "qc_irritant":
      return !triggers(doc, "qc_severe") && hasAny(codes, IRRITANT);
    case "eye_skin":
      return corrosive || hasAny(codes, RAPID_SKIN_TOXICITY) || hasAny(codes, IRRITANT);
  }
}
