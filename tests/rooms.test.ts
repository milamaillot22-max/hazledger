import { test } from "node:test";
import assert from "node:assert/strict";

import { productsForArea, roomCoverage, roomSuggestions, validArea } from "../src/features/sds/rooms.ts";

const areas = [
  { id: "op1", name: "Operatory 1" },
  { id: "lab", name: "Lab" },
];
const docs = [
  { id: "a", area_ids: ["op1"] },
  { id: "b", area_ids: ["lab"] },
  { id: "c", area_ids: [] },
];

test("a room shows its products plus the ones not placed yet, never fewer", () => {
  assert.deepEqual(productsForArea(docs, "op1").map((d) => d.id), ["a", "c"]);
  assert.deepEqual(productsForArea(docs, null).map((d) => d.id), ["a", "b", "c"]);
});

test("only the clinic's own rooms are accepted from the URL", () => {
  assert.equal(validArea(areas, "lab")?.name, "Lab");
  assert.equal(validArea(areas, "other"), null);
  assert.equal(validArea(areas, undefined), null);
  assert.equal(validArea(areas, ["op1", "lab"])?.id, "op1");
});

test("coverage counts unplaced products and empty rooms", () => {
  const c = roomCoverage(docs, [...areas, { id: "xr", name: "X-ray" }]);
  assert.equal(c.unplaced, 1);
  assert.equal(c.counts.get("op1"), 1);
  assert.deepEqual(c.emptyRooms.map((a) => a.id), ["xr"]);
});

test("room suggestions follow the practice type", () => {
  assert.ok(roomSuggestions("orthodontics").includes("Sterilization"));
  assert.ok(roomSuggestions("veterinary").includes("Kennel"));
  assert.ok(roomSuggestions("primary_care").includes("Exam room 1"));
});
