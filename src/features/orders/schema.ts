import { z } from "zod";

/**
 * Structured output contract for reading a supply order, invoice or order
 * confirmation. Every field is required-or-nullable so the model states
 * "not present" explicitly.
 */

export const ITEM_SUGGESTIONS = ["chemical", "not_chemical", "unsure"] as const;

export const OrderExtractionSchema = z.object({
  is_order_document: z
    .boolean()
    .describe("True when the document is an order confirmation, invoice, packing slip or receipt listing purchased products."),
  supplier: z.string().nullable().describe("The seller or distributor, as printed (e.g. Henry Schein, Patterson, Covetrus, MWI, Amazon Business)."),
  order_number: z.string().nullable().describe("Order, invoice or confirmation number, as printed."),
  order_date: z.string().nullable().describe("Order or invoice date as YYYY-MM-DD. Null if not printed."),
  items: z
    .array(
      z.object({
        description: z.string().describe("The line item exactly as printed, without price columns."),
        product_name: z
          .string()
          .nullable()
          .describe("The product's trade name as it would appear on its label or SDS, without size, pack count or catalog number. Null if unclear."),
        manufacturer: z.string().nullable().describe("The manufacturer or brand, if printed or part of the description. Never guessed."),
        supplier_sku: z.string().nullable().describe("The supplier's item or catalog number, as printed."),
        quantity: z.string().nullable().describe("Quantity and unit as printed, e.g. '2 CS'."),
        suggestion: z
          .enum(ITEM_SUGGESTIONS)
          .describe(
            "chemical: a liquid, gas, powder, paste, aerosol, or a wipe or material impregnated with a chemical (disinfectants, cleaners, etchants, cements, bonding agents, impression materials, developer and fixer, alcohol, bleach, anesthetic gases, compressed gases, lab reagents). not_chemical: an article or equipment with a fixed shape and no free chemical (gloves, gauze, syringes, needles, instruments, paper goods, cotton rolls, bibs, sharps containers), or a service, shipping or fee line. unsure: anything else, including drugs and products you cannot identify."
          ),
        reason: z.string().describe("One short sentence explaining the suggestion."),
      })
    )
    .describe("Every purchased product line, in document order. Exclude subtotals, taxes, shipping and payment lines."),
  notes: z.string().nullable().describe("Anything the manager should double-check: illegible lines, missing pages, a document that is not an order."),
});

export type OrderExtraction = z.infer<typeof OrderExtractionSchema>;

/** Order documents are read from the same private bucket as SDSs, under <clinic>/orders/. */
export const ORDER_FOLDER = "orders";

export const MAX_ORDER_ITEMS = 300;

/** Orders read per calendar month (fair use; the trial gets fewer). */
export const ORDER_LIMITS = { trialing: 20, other: 200 } as const;
