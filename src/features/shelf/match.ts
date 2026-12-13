/**
 * Shelf scan: what each container seen on a photo still needs. Pure, tested
 * in tests/shelf.test.ts.
 *
 * Basis: 29 CFR 1910.1200(e)(1)(i) (list of hazardous chemicals present),
 * (g)(1) (an SDS for each), (f)(6) (workplace labels on secondary containers);
 * WHMIS: HPR s. 5 and provincial OHS rules for supplier SDSs and workplace labels.
 */
import { findInLibrary, type LibraryDoc } from "../orders/match.ts";

import type { ShelfProduct } from "./schema.ts";

export type ShelfState = "covered" | "in_review" | "missing" | "unlabeled" | "unreadable" | "not_chemical";

export type ShelfRow = { product: ShelfProduct; state: ShelfState; sds: LibraryDoc | null };

/** Below this, the name is too uncertain to search the library or the web with. */
export const MIN_NAME_CONFIDENCE = 0.5;

export function shelfRows(products: ShelfProduct[], library: LibraryDoc[]): ShelfRow[] {
  const rows = products.map((product): ShelfRow => {
    if (product.kind === "not_chemical") return { product, state: "not_chemical", sds: null };
    // A filled container with no product name or hazard label is a finding by itself, whatever is inside.
    if (product.container === "secondary_unlabeled") return { product, state: "unlabeled", sds: null };
    const name = product.product_name?.trim();
    if (!name || product.confidence < MIN_NAME_CONFIDENCE) return { product, state: "unreadable", sds: null };
    const sds = findInLibrary([name], library);
    if (!sds) return { product, state: "missing", sds: null };
    return { product, state: sds.status === "current" ? "covered" : "in_review", sds };
  });
  // What needs action first.
  const order: Record<ShelfState, number> = { unlabeled: 0, missing: 1, unreadable: 2, in_review: 3, covered: 4, not_chemical: 5 };
  return rows.sort((a, b) => order[a.state] - order[b.state]);
}

export function shelfSummary(rows: ShelfRow[]) {
  const count = (s: ShelfState) => rows.filter((r) => r.state === s).length;
  return {
    chemicals: rows.filter((r) => r.state !== "not_chemical").length,
    covered: count("covered"),
    inReview: count("in_review"),
    missing: count("missing"),
    unlabeled: count("unlabeled"),
    unreadable: count("unreadable"),
  };
}
