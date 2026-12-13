import type { LibrarySds } from "../../src/features/assistant/context.ts";

/** A small, invented clinic library used by the assistant tests and evaluation. */
export const LIBRARY: LibrarySds[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    product_name: "CaviCide",
    manufacturer: "Metrex",
    revision_date: "2023-04-12",
    signal_word: "Warning",
    pictograms: ["GHS02", "GHS07"],
    hazard_statements: [{ code: "H226", text: "Flammable liquid and vapor." }, { code: "H319", text: "Causes serious eye irritation." }],
    ppe: ["Nitrile gloves", "Safety glasses"],
    sections: [
      { number: 4, title: "First-aid measures", summary: "Eyes: rinse cautiously with water for several minutes; remove contact lenses; if irritation persists get medical attention." },
      { number: 7, title: "Handling and storage", summary: "Keep away from heat, sparks and open flames. Store in a cool, well-ventilated place." },
      { number: 10, title: "Stability and reactivity", summary: "Incompatible with strong oxidizers." },
    ],
    document_type: "sds",
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    product_name: "Clorox Healthcare Bleach Germicidal Cleaner",
    manufacturer: "Clorox",
    revision_date: "2022-09-01",
    signal_word: "Danger",
    pictograms: ["GHS05"],
    hazard_statements: [{ code: "H314", text: "Causes severe skin burns and eye damage." }],
    ppe: ["Rubber or nitrile gloves", "Goggles"],
    sections: [
      { number: 7, title: "Handling and storage", summary: "Store away from ammonia and acids." },
      { number: 10, title: "Stability and reactivity", summary: "Do not mix with ammonia or acids: releases chlorine or chloramine gas." },
    ],
    document_type: "sds",
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    product_name: "Ultra-Etch 35% Phosphoric Acid",
    manufacturer: "Ultradent",
    revision_date: "2024-01-20",
    signal_word: "Danger",
    pictograms: ["GHS05"],
    hazard_statements: [{ code: "H314", text: "Causes severe skin burns and eye damage." }],
    ppe: ["Protective gloves", "Eye protection"],
    sections: [{ number: 7, title: "Handling and storage", summary: "Store at room temperature, tightly closed." }],
    document_type: "sds",
  },
];
