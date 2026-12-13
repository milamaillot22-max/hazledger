/**
 * Supply orders: match ordered products against the SDS library and work out
 * what each line still needs. Pure (no I/O), tested in tests/orders.test.ts.
 */

/** Sizes and pack counts printed on order lines ("24 oz", "160 ct", "case of 12"). */
const SIZE = /\b\d+(?:[.,]\d+)?\s*(?:fl\.?\s*oz|oz|ml|l|ltr|liter|litre|gal|gallon|gallons|qt|quart|lb|lbs|kg|g|gm|ct|count|pk|pack|pcs|pc|ea|each|bx|box|cs|case|cases|bottles?|cans?|tubs?|canisters?|refills?)\b/gi;

/** Pack notations ("2/cs", "12 / pk"). */
const PACK = /\b\d+\s*\/\s*[a-z]{1,6}\b/gi;

/** Words that never identify a product on their own. */
const GENERIC = new Set([
  "a", "an", "and", "the", "of", "for", "with", "by", "in", "to", "per",
  "x", "ea", "each", "pk", "pack", "case", "cs", "box", "bx", "ct", "count", "bottle", "bottles", "can", "cans", "tub", "canister", "refill", "refills",
  "liquid", "spray", "solution", "gel", "foam", "wipes", "wipe", "towelettes", "cleaner", "disinfectant", "disinfecting", "surface",
  "concentrate", "ready", "use", "rtu", "large", "small", "medium", "regular", "new", "formula", "unscented", "scented",
  "inc", "llc", "co", "corp", "company", "brand",
]);

export function normalizeName(raw: string): string {
  return raw
    // Before NFKD, which turns "™" into the letters "TM" ("Virkon™ S" → "virkontm s").
    .replace(/[®™©℠]/g, "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(PACK, " ")
    .replace(SIZE, " ")
    .toLowerCase()
    .replace(/([a-z])(\d)/g, "$1 $2")
    .replace(/(\d)([a-z])/g, "$1 $2")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

/** The words that identify a product: generic words and catalog numbers removed. */
export function nameTokens(raw: string): string[] {
  const words = normalizeName(raw).split(" ").filter(Boolean);
  // Catalog numbers (4+ digits) belong to the supplier, not to the product name.
  const distinctive = words.filter((w) => !GENERIC.has(w) && !/^\d{4,}$/.test(w));
  return [...new Set(distinctive)];
}

/**
 * Two names refer to the same product when every distinctive word of the
 * shorter one appears in the longer one, with at least one real word (not a
 * number) among them. "CaviCide" matches "CaviCide Surface Disinfectant 24 oz";
 * "CaviWipes" never matches "CaviWipes 1".
 */
export function sameProduct(a: string, b: string): boolean {
  const ta = nameTokens(a);
  const tb = nameTokens(b);
  if (ta.length === 0 || tb.length === 0) return false;
  const [short, long] = ta.length <= tb.length ? [ta, tb] : [tb, ta];
  const longSet = new Set(long);
  if (!short.every((t) => longSet.has(t))) return false;
  if (!short.some((t) => /[a-z]{3,}/.test(t))) return false;
  // Numbers in the longer name that the shorter one lacks mean another product ("CaviWipes 1").
  const shortSet = new Set(short);
  return !long.some((t) => /^\d+$/.test(t) && !shortSet.has(t));
}

export type LibraryDoc = {
  id: string;
  product_name: string | null;
  status: string;
  archived_at: string | null;
};

/** The library SDS for an ordered product, if any (confirmed first, then awaiting review). */
export function findInLibrary(names: (string | null)[], library: LibraryDoc[]): LibraryDoc | null {
  const live = library.filter((d) => d.archived_at === null && d.product_name && (d.status === "current" || d.status === "needs_review"));
  const candidates = names.filter((n): n is string => !!n && n.trim().length > 0);
  for (const status of ["current", "needs_review"]) {
    for (const d of live.filter((x) => x.status === status)) {
      if (candidates.some((n) => sameProduct(n, d.product_name!))) return d;
    }
  }
  return null;
}

export type OrderItem = {
  id: string;
  description: string;
  product_name: string | null;
  manufacturer: string | null;
  suggestion: "chemical" | "not_chemical" | "unsure";
  decision: "needs_sds" | "not_hazardous" | null;
  sds_id: string | null;
};

/**
 * to_review: the manager has not decided yet.
 * not_hazardous: confirmed as not a hazardous chemical.
 * covered: a confirmed SDS is in the library.
 * sds_in_review: an SDS was scanned and awaits confirmation.
 * sds_missing: a hazardous chemical with no SDS on file.
 */
export type ItemState = "to_review" | "not_hazardous" | "covered" | "sds_in_review" | "sds_missing";

export function itemState(item: OrderItem, library: LibraryDoc[]): { state: ItemState; sds: LibraryDoc | null } {
  if (item.decision === null) return { state: "to_review", sds: findInLibrary([item.product_name, item.description], library) };
  if (item.decision === "not_hazardous") return { state: "not_hazardous", sds: null };
  const linked = item.sds_id ? library.find((d) => d.id === item.sds_id && d.archived_at === null) ?? null : null;
  const sds = linked ?? findInLibrary([item.product_name, item.description], library);
  if (!sds) return { state: "sds_missing", sds: null };
  if (sds.status === "current") return { state: "covered", sds };
  if (sds.status === "needs_review") return { state: "sds_in_review", sds };
  return { state: "sds_missing", sds: null };
}

export type OrdersSummary = {
  /** Line items ever imported. */
  total: number;
  toReview: number;
  sdsInReview: number;
  /** Product names of hazardous chemicals with no SDS on file. */
  sdsMissing: string[];
};

/** Distinct product label for a line. */
export function itemLabel(item: Pick<OrderItem, "product_name" | "description">) {
  return (item.product_name?.trim() || item.description.trim()).slice(0, 120);
}

export function summarizeOrders(items: OrderItem[], library: LibraryDoc[]): OrdersSummary {
  let toReview = 0;
  let sdsInReview = 0;
  const missing = new Map<string, string>();
  for (const item of items) {
    const { state } = itemState(item, library);
    if (state === "to_review") toReview++;
    else if (state === "sds_in_review") sdsInReview++;
    else if (state === "sds_missing") {
      const label = itemLabel(item);
      missing.set(normalizeName(label), label);
    }
  }
  return { total: items.length, toReview, sdsInReview, sdsMissing: [...missing.values()] };
}

/** A web search for the manufacturer's SDS (the manager picks the official source). */
export function sdsSearchUrl(item: Pick<OrderItem, "product_name" | "description" | "manufacturer">) {
  const q = [item.manufacturer, itemLabel(item), "safety data sheet"].filter(Boolean).join(" ");
  return `https://www.google.com/search?q=${encodeURIComponent(q)}`;
}

/** The SDS finder, prefilled with the ordered product (it searches the web and keeps only PDFs it opened). */
export function sdsFinderHref(scanRoute: string, item: Pick<OrderItem, "product_name" | "description" | "manufacturer">) {
  const params = new URLSearchParams({ find: itemLabel(item).slice(0, 200) });
  if (item.manufacturer) params.set("maker", item.manufacturer.slice(0, 200));
  return `${scanRoute}?${params.toString()}#sds-finder-title`;
}

/** The clinic's forwarding address: orders+<token>@domain (plus addressing lands in the same mailbox). */
export function inboxAddress(mailbox: string, token: string) {
  const at = mailbox.lastIndexOf("@");
  if (at < 1) return null;
  return `${mailbox.slice(0, at)}+${token}@${mailbox.slice(at + 1)}`;
}

/** The clinic token from any recipient address of an email (orders+<token>@domain). */
export function tokenFromRecipients(mailbox: string, recipients: string[]): string | null {
  const at = mailbox.lastIndexOf("@");
  if (at < 1) return null;
  const local = mailbox.slice(0, at).toLowerCase();
  const domain = mailbox.slice(at + 1).toLowerCase();
  for (const r of recipients) {
    const m = r.trim().toLowerCase().match(/^([^@\s<>]+)@([^@\s<>]+)$/);
    if (!m || m[2] !== domain) continue;
    const [base, tag] = m[1].split("+", 2);
    if (base === local && tag && /^[a-z0-9]{12}$/.test(tag)) return tag;
  }
  return null;
}
