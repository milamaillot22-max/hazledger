/**
 * Library search and status filter. Pure (no I/O), unit-tested in
 * tests/sds-filter.test.ts.
 */

export const SDS_STATUS_FILTERS = ["current", "needs_review", "failed"] as const;
export type SdsStatusFilter = (typeof SDS_STATUS_FILTERS)[number];

type Filterable = {
  status: string;
  product_name: string | null;
  manufacturer: string | null;
  cas_numbers: string[];
};

/** Lowercase, accents removed, so "désinfectant" matches "desinfectant". */
export function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

export function parseStatusFilter(value: unknown): SdsStatusFilter | null {
  return typeof value === "string" && (SDS_STATUS_FILTERS as readonly string[]).includes(value) ? (value as SdsStatusFilter) : null;
}

/** Reads the search box: a string of at most 100 characters, or "". */
export function parseQuery(value: unknown): string {
  return typeof value === "string" ? value.slice(0, 100).trim() : "";
}

/**
 * Keeps the SDSs whose product name, manufacturer or CAS number contains
 * every word of the query, and whose status matches the filter.
 */
export function filterSds<T extends Filterable>(docs: readonly T[], query: string, status: SdsStatusFilter | null): T[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return docs.filter((d) => {
    if (status && d.status !== status) return false;
    if (!words.length) return true;
    const haystack = normalize([d.product_name ?? "", d.manufacturer ?? "", ...d.cas_numbers].join(" "));
    return words.every((w) => haystack.includes(w));
  });
}
