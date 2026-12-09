import { z } from "zod";

/**
 * Emergency assistant: per-situation steps for one product, written only from
 * its SDS Sections 4 (first aid), 5 (fire), 6 (spills) and 8 (protection).
 * 29 CFR 1910.1200(g)(2), (g)(10), (h)(3)(iii).
 */

export const SITUATIONS = ["eyes", "skin", "inhaled", "swallowed", "spill", "fire"] as const;
export type Situation = (typeof SITUATIONS)[number];
export type GuideLanguage = "en" | "es";

/** Where the steps for each situation come from on the SDS. */
export const SITUATION_SECTION: Record<Situation, number> = {
  eyes: 4,
  skin: 4,
  inhaled: 4,
  swallowed: 4,
  spill: 6,
  fire: 5,
};

const situationSchema = z.object({
  steps: z
    .array(z.string())
    .max(6)
    .describe("Ordered actions, each one short imperative sentence, taken from the SDS. Empty when the SDS gives none."),
  medical: z
    .enum(["call_911", "poison_center", "doctor_if_symptoms", "doctor", "none_stated"])
    .describe("The strongest medical follow-up the SDS states for this situation; none_stated when it states none."),
});

const languageSchema = z.object(Object.fromEntries(SITUATIONS.map((s) => [s, situationSchema])) as Record<Situation, typeof situationSchema>);

export const EmergencyGuideSchema = z.object({
  en: languageSchema,
  es: languageSchema,
});

export type EmergencyGuide = z.infer<typeof EmergencyGuideSchema>;
export type SituationGuide = z.infer<typeof situationSchema>;

/** Checks a generated guide before it is stored. Returns a list of problems (empty = fine). */
export function guideProblems(g: EmergencyGuide): string[] {
  const problems: string[] = [];
  for (const s of SITUATIONS) {
    const en = g.en[s];
    const es = g.es[s];
    if (en.steps.length !== es.steps.length) problems.push(`${s}: English and Spanish have a different number of steps`);
    if (en.medical !== es.medical) problems.push(`${s}: English and Spanish medical follow-up differ`);
    for (const step of [...en.steps, ...es.steps]) {
      if (step.trim().length < 3) problems.push(`${s}: empty step`);
      if (step.length > 240) problems.push(`${s}: step too long`);
    }
  }
  return problems;
}

/** Steps to show for a product, or null when nothing specific is available. */
export function situationSteps(guide: EmergencyGuide | null | undefined, situation: Situation, lang: GuideLanguage): SituationGuide | null {
  const s = guide?.[lang]?.[situation];
  if (!s || s.steps.length === 0) return null;
  return s;
}

/** Products ordered for a situation: those whose SDS gives specific steps first, then by name. */
export function rankProducts<T extends { product_name: string | null; emergency_guide?: EmergencyGuide | null }>(
  docs: T[],
  situation: Situation
): T[] {
  return [...docs].sort((a, b) => {
    const ha = situationSteps(a.emergency_guide, situation, "en") ? 0 : 1;
    const hb = situationSteps(b.emergency_guide, situation, "en") ? 0 : 1;
    if (ha !== hb) return ha - hb;
    return (a.product_name ?? "").localeCompare(b.product_name ?? "");
  });
}

/** GHS05 (corrosive) on the label: eyewash/drench facilities within the work area, 29 CFR 1910.151(c). */
export function needsEyewash(pictograms: string[]): boolean {
  return pictograms.includes("GHS05");
}

export const EMERGENCY_TEXT: Record<GuideLanguage, Record<string, string>> = {
  en: {
    title: "What happened?",
    subtitle: "Tap the situation, then the product. You get the steps from its safety data sheet.",
    eyes: "In the eyes",
    skin: "On the skin",
    inhaled: "Breathed in",
    swallowed: "Swallowed",
    spill: "Spill or leak",
    fire: "Fire",
    whichProduct: "Which product?",
    search: "Search a product",
    back: "Back",
    other: "Not sure / not in the list",
    steps: "What to do now",
    fromSds: "From the safety data sheet",
    section: "Section",
    noSteps: "This SDS gives no specific instruction for this situation. Call Poison Help and keep the product container or label with you.",
    unknownProduct: "Call Poison Help: they can help even if you do not know the product. Bring the container or its label.",
    call_911: "The SDS says to call emergency services: call 911.",
    poison_center: "The SDS says to call a poison center or a doctor.",
    doctor_if_symptoms: "The SDS says to get medical attention if symptoms appear or persist.",
    doctor: "The SDS says to get medical attention.",
    none_stated: "If you are worried about the person, call Poison Help.",
    eyewash: "Corrosive product: use the eyewash or drench station in your work area right away.",
    wear: "Wear before you clean up",
    tellManager: "Then tell your manager what happened.",
    manufacturer: "Manufacturer emergency",
    call911: "Call 911",
    poisonHelp: "Poison Help",
    openSds: "Open the full SDS",
    startOver: "Start over",
  },
  es: {
    title: "¿Qué pasó?",
    subtitle: "Toque la situación y luego el producto. Verá los pasos de su hoja de datos de seguridad.",
    eyes: "En los ojos",
    skin: "En la piel",
    inhaled: "Lo respiró",
    swallowed: "Lo tragó",
    spill: "Derrame o fuga",
    fire: "Incendio",
    whichProduct: "¿Qué producto?",
    search: "Buscar un producto",
    back: "Atrás",
    other: "No sé / no está en la lista",
    steps: "Qué hacer ahora",
    fromSds: "De la hoja de datos de seguridad",
    section: "Sección",
    noSteps: "Esta hoja de datos no da instrucciones específicas para esta situación. Llame a Poison Help y tenga a mano el envase o la etiqueta del producto.",
    unknownProduct: "Llame a Poison Help: pueden ayudar aunque no sepa qué producto es. Lleve el envase o su etiqueta.",
    call_911: "La hoja de datos indica llamar a los servicios de emergencia: llame al 911.",
    poison_center: "La hoja de datos indica llamar a un centro de toxicología o a un médico.",
    doctor_if_symptoms: "La hoja de datos indica buscar atención médica si aparecen síntomas o si continúan.",
    doctor: "La hoja de datos indica buscar atención médica.",
    none_stated: "Si le preocupa la persona, llame a Poison Help.",
    eyewash: "Producto corrosivo: use de inmediato la estación lavaojos o la ducha de su área de trabajo.",
    wear: "Use esto antes de limpiar",
    tellManager: "Después, avise a su gerente de lo que pasó.",
    manufacturer: "Emergencias del fabricante",
    call911: "Llame al 911",
    poisonHelp: "Poison Help",
    openSds: "Abrir la hoja de datos completa",
    startOver: "Empezar de nuevo",
  },
};
