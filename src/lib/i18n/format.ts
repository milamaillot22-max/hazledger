/** A calendar date as each country reads it: MM/DD/YYYY (US), YYYY-MM-DD (Canada, unambiguous in English and French). */
export function formatDay(iso: string | null | undefined, country: string): string {
  if (!iso) return "—";
  if (country === "CA") return iso.slice(0, 10);
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${m}/${d}/${y}`;
}
