/**
 * Room map: which products are used or stored in which work area.
 * SDSs must be readily accessible "in their work area(s)" (29 CFR 1910.1200(g)(8));
 * the chemical list may be kept per work area ((e)(1)(i)).
 * Pure (no I/O): tested in tests/rooms.test.ts.
 */

export type WorkArea = { id: string; name: string };

/** Products for one room. Products not yet placed in any room are kept, so nothing is ever hidden. */
export function productsForArea<T extends { area_ids?: string[] | null }>(docs: T[], areaId: string | null): T[] {
  if (!areaId) return docs;
  return docs.filter((d) => !d.area_ids || d.area_ids.length === 0 || d.area_ids.includes(areaId));
}

/** A room id from the URL, kept only if the clinic has that room. */
export function validArea(areas: WorkArea[], raw: string | string[] | undefined): WorkArea | null {
  const id = Array.isArray(raw) ? raw[0] : raw;
  return areas.find((a) => a.id === id) ?? null;
}

export function roomCoverage(docs: { id: string; area_ids: string[] }[], areas: WorkArea[]) {
  const unplaced = docs.filter((d) => d.area_ids.length === 0).length;
  const counts = new Map(areas.map((a) => [a.id, docs.filter((d) => d.area_ids.includes(a.id)).length]));
  const emptyRooms = areas.filter((a) => (counts.get(a.id) ?? 0) === 0);
  return { unplaced, counts, emptyRooms };
}

export const ROOM_SUGGESTIONS = {
  dental: ["Operatory 1", "Operatory 2", "Sterilization", "Lab", "X-ray", "Storage"],
  veterinary: ["Exam room", "Surgery", "Treatment", "Lab", "Pharmacy", "Kennel", "Storage"],
  medical: ["Exam room 1", "Exam room 2", "Procedure room", "Lab", "Sterilization", "Storage"],
} as const;

export function roomSuggestions(
  practiceType: string,
  names: Record<keyof typeof ROOM_SUGGESTIONS, readonly string[]> = ROOM_SUGGESTIONS
): readonly string[] {
  if (["dental", "orthodontics", "oral_surgery"].includes(practiceType)) return names.dental;
  if (practiceType === "veterinary") return names.veterinary;
  return names.medical;
}
