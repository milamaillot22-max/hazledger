import { z } from "zod";

/** Photos analysed together in one shelf scan. */
export const MAX_SHELF_PHOTOS = 4;
export const SHELF_FOLDER = "shelf";

export const CONTAINER_KINDS = ["original", "secondary_labeled", "secondary_unlabeled"] as const;

/**
 * Structured output for a photo of a shelf, cabinet or cart. Every field is
 * required-or-nullable so the model states "not readable" explicitly.
 */
export const ShelfExtractionSchema = z.object({
  products: z
    .array(
      z.object({
        product_name: z
          .string()
          .nullable()
          .describe("The trade name exactly as readable on the label (e.g. 'CaviCide', 'Opalescence Boost'), without size. Null if the name cannot be read."),
        manufacturer: z.string().nullable().describe("Manufacturer or brand if readable on the label. Never guessed."),
        visible_text: z.string().describe("The words actually readable on this container, as printed (max ~20 words)."),
        kind: z
          .enum(["chemical", "not_chemical", "unsure"])
          .describe(
            "chemical: a liquid, gas, powder, paste, aerosol, or wipes impregnated with a chemical (disinfectants, cleaners, etchants, cements, bonding agents, developer/fixer, alcohol, bleach, compressed gases, reagents). not_chemical: gloves, gauze, instruments, paper goods, empty containers. unsure: anything else, including medicines."
          ),
        container: z
          .enum(CONTAINER_KINDS)
          .describe(
            "original: the supplier's own container with its label. secondary_labeled: a bottle or tub the practice filled, with a workplace label naming the product. secondary_unlabeled: a filled spray bottle, tub or jar with no readable product name or hazard label."
          ),
        count: z.number().int().min(1).max(99).describe("How many identical containers of this product are visible."),
        photo: z.number().int().min(1).describe("Which photo (1-based) shows it best."),
        confidence: z.number().min(0).max(1).describe("How sure you are of the product name (0-1)."),
      })
    )
    .describe("Every distinct product container visible, one entry per product (identical containers grouped)."),
  notes: z.string().nullable().describe("Anything to double-check: blurry areas, labels facing away, items partly hidden, a photo that is not of products."),
});

export type ShelfExtraction = z.infer<typeof ShelfExtractionSchema>;
export type ShelfProduct = ShelfExtraction["products"][number];
