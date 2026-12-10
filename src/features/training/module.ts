import { z } from "zod";

/**
 * Micro-trainings: one short training per product, written from its
 * confirmed SDS in English and Spanish (US) or English and French (Canada),
 * approved by the manager, then completed by each employee with a
 * 3-question quiz and a signature.
 *
 * Pure (no I/O): schema, fixed texts and checks, tested in
 * tests/micro-training.test.ts.
 */

export const LANGUAGES = ["en", "es", "fr"] as const;
export type Language = (typeof LANGUAGES)[number];

/** Languages of a clinic's trainings: Spanish in the US; French in Canada (training documents must be in French in Québec, Charter of the French language, CQLR c C-11, s. 41 para. 1 (4)(c)). */
export function moduleLanguages(country: string | undefined): readonly ["en", "es"] | readonly ["en", "fr"] {
  return country === "CA" ? (["en", "fr"] as const) : (["en", "es"] as const);
}

export const LANGUAGE_NAMES: Record<Language, string> = { en: "English", es: "Spanish", fr: "French" };

export const QUIZ_LENGTH = 3;
/** Days an employee's private link stays valid. */
export const ASSIGNMENT_VALID_DAYS = 30;

const bullets = (what: string) => z.array(z.string()).describe(what);

const ModuleLanguageSchema = z.object({
  title: z.string().describe("'<Product>: what you need to know', in this language."),
  summary: z.string().describe("Two sentences: what the product is used for in the practice and its main hazard, from the SDS."),
  hazards: bullets("2 to 6 short sentences: the physical and health hazards stated on the SDS (hazard statements, classification), in plain words."),
  signs: bullets("1 to 4 short sentences: how to notice the product or a release (appearance, odor) and the symptoms of exposure, only as stated on the SDS. Empty if the SDS gives none."),
  protect: bullets("2 to 6 short sentences: protective equipment and safe handling and storage, from the SDS (sections 7 and 8)."),
  emergency: bullets("2 to 6 short sentences: first aid by route of exposure and what to do after a spill, from the SDS (sections 4 and 6)."),
  quiz: z
    .array(
      z.object({
        question: z.string(),
        options: z.array(z.string()).describe("Exactly 3 options."),
        answer: z.number().int().describe("Index (0, 1 or 2) of the correct option."),
        explanation: z.string().describe("One sentence citing what the SDS says."),
      })
    )
    .describe("Exactly 3 questions on the hazards, the protection and the emergency steps above."),
});

export const ModuleContentSchema = z.object({
  en: ModuleLanguageSchema.describe("The training in plain English, for a clinic employee."),
  es: ModuleLanguageSchema.describe(
    "The same training in neutral Latin American Spanish: same facts, same order, same quiz with the same correct answer index."
  ),
});

/** Canadian clinics: English and French. */
export const ModuleContentSchemaCa = z.object({
  en: ModuleLanguageSchema.describe("The training in plain English, for a clinic worker."),
  fr: ModuleLanguageSchema.describe(
    "The same training in Canadian French as written in Québec: same facts, same order, same quiz with the same correct answer index."
  ),
});

/** A stored module: English plus Spanish (US) or French (Canada). */
export const StoredModuleSchema = z
  .object({ en: ModuleLanguageSchema, es: ModuleLanguageSchema.optional(), fr: ModuleLanguageSchema.optional() })
  .refine((c) => !!c.es || !!c.fr, "a second language is required");

export type ModuleLanguage = z.infer<typeof ModuleLanguageSchema>;
export type ModuleContent = z.infer<typeof StoredModuleSchema>;

/** The module's languages, English first. */
export function contentLanguages(c: ModuleContent): Language[] {
  return (["en", "es", "fr"] as const).filter((l) => !!c[l]);
}

/** Problems that make a generated module unusable (it is then not saved). */
export function moduleProblems(c: ModuleContent): string[] {
  const problems: string[] = [];
  const second = c.fr ? "fr" : c.es ? "es" : null;
  if (!second) return ["a second language is required"];
  for (const lang of ["en", second] as const) {
    const m = c[lang]!;
    if (!m.title.trim()) problems.push(`${lang}: missing title`);
    if (m.hazards.length === 0) problems.push(`${lang}: no hazards`);
    if (m.protect.length === 0) problems.push(`${lang}: no protective measures`);
    if (m.emergency.length === 0) problems.push(`${lang}: no emergency steps`);
    if (m.quiz.length !== QUIZ_LENGTH) problems.push(`${lang}: quiz must have ${QUIZ_LENGTH} questions`);
    m.quiz.forEach((q, i) => {
      if (q.options.length !== 3) problems.push(`${lang}: question ${i + 1} must have 3 options`);
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) problems.push(`${lang}: question ${i + 1} has no valid answer`);
      if (new Set(q.options.map((o) => o.trim().toLowerCase())).size !== q.options.length) problems.push(`${lang}: question ${i + 1} repeats an option`);
    });
  }
  const other = c[second]!;
  if (c.en.quiz.length === other.quiz.length && c.en.quiz.some((q, i) => q.answer !== other.quiz[i].answer)) {
    problems.push(`the ${LANGUAGE_NAMES[second]} quiz must have the same correct answers as the English one`);
  }
  return problems;
}

/** Every answer must be right; the employee may retry a wrong one after reading the explanation. */
export function gradeQuiz(mod: { quiz: { answer: number }[] }, answers: number[]) {
  const correct = mod.quiz.filter((q, i) => answers[i] === q.answer).length;
  return { correct, total: mod.quiz.length, passed: answers.length === mod.quiz.length && correct === mod.quiz.length };
}

/** A module is outdated when its SDS was reviewed again after it was written. */
export function moduleOutdated(mod: { sds_reviewed_at: string }, sds: { reviewed_at: string | null }) {
  return !!sds.reviewed_at && Date.parse(sds.reviewed_at) > Date.parse(mod.sds_reviewed_at);
}

export function assignmentOpen(a: { completed_at: string | null; expires_at: string }, now: Date = new Date()) {
  return a.completed_at === null && Date.parse(a.expires_at) > now.getTime();
}

/** The signature must name the employee the link was made for (accents, case and extra spaces ignored). */
export function signatureMatches(typed: string, fullName: string) {
  const norm = (s: string) =>
    s
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z]+/g, " ")
      .trim();
  return norm(typed).length >= 2 && norm(typed) === norm(fullName);
}

/** Fixed texts of the employee page, in both languages. */
export const UI_TEXT: Record<Language, Record<string, string>> = {
  en: {
    intro: "Read this short training, answer 3 questions, then sign. It takes about 3 minutes.",
    hazards: "The hazards",
    signs: "How to notice it",
    protect: "How to protect yourself",
    emergency: "In an emergency",
    practice: "In our practice",
    findSds: "The full safety data sheet is one scan away: use the QR poster in your work area. Every container keeps its label: read the signal word and the pictograms before use.",
    quiz: "Quick check",
    retry: "Not quite. Read the explanation and choose again.",
    sign: "Type your full name to sign",
    confirm: "I completed this training and I understand it.",
    submit: "Sign and finish",
    done: "Thank you. Your training is recorded.",
    expired: "This link has expired or was already used. Ask your manager for a new one.",
    nameMismatch: "Type your name exactly as your manager registered it.",
    incomplete: "Answer every question, sign and confirm.",
    failed: "Something went wrong. Please try again.",
    signalWord: "Signal word",
    pictograms: "Pictograms",
    privacyNotice: "Your answers and signature go to {clinic}, which keeps them in its training records. HazLedger hosts them on its behalf, including in the United States.",
    privacyLink: "Privacy policy",
  },
  es: {
    intro: "Lea esta breve capacitación, responda 3 preguntas y firme. Toma unos 3 minutos.",
    hazards: "Los peligros",
    signs: "Cómo reconocerlo",
    protect: "Cómo protegerse",
    emergency: "En caso de emergencia",
    practice: "En nuestra clínica",
    findSds: "La hoja de datos de seguridad completa está a un escaneo: use el póster QR de su área de trabajo. Cada envase conserva su etiqueta: lea la palabra de advertencia y los pictogramas antes de usarlo.",
    quiz: "Verificación rápida",
    retry: "No exactamente. Lea la explicación y elija de nuevo.",
    sign: "Escriba su nombre completo para firmar",
    confirm: "Completé esta capacitación y la entiendo.",
    submit: "Firmar y terminar",
    done: "Gracias. Su capacitación quedó registrada.",
    expired: "Este enlace venció o ya fue usado. Pida uno nuevo a su gerente.",
    nameMismatch: "Escriba su nombre exactamente como lo registró su gerente.",
    incomplete: "Responda todas las preguntas, firme y confirme.",
    failed: "Ocurrió un error. Inténtelo de nuevo.",
    signalWord: "Palabra de advertencia",
    pictograms: "Pictogramas",
    privacyNotice: "Sus respuestas y su firma se envían a {clinic}, que las conserva en su registro de capacitación. HazLedger las aloja por su cuenta, incluso en los Estados Unidos.",
    privacyLink: "Política de privacidad",
  },
  fr: {
    intro: "Lisez cette courte formation, répondez à 3 questions, puis signez. Comptez environ 3 minutes.",
    hazards: "Les dangers",
    signs: "Comment le reconnaître",
    protect: "Comment vous protéger",
    emergency: "En cas d'urgence",
    practice: "Dans notre clinique",
    findSds: "La fiche de données de sécurité (FDS) complète est à portée de main : lisez avec votre téléphone le code QR de l'affiche de votre zone de travail. Chaque contenant garde son étiquette : lisez la mention d'avertissement et les pictogrammes avant d'utiliser le produit.",
    quiz: "Vérification rapide",
    retry: "Pas tout à fait. Lisez l'explication et choisissez de nouveau.",
    sign: "Tapez votre nom complet pour signer",
    confirm: "J'ai suivi cette formation et je la comprends.",
    submit: "Signer et terminer",
    done: "Merci. Votre formation est enregistrée.",
    expired: "Ce lien a expiré ou a déjà été utilisé. Demandez-en un nouveau à votre gestionnaire.",
    nameMismatch: "Inscrivez votre nom exactement comme votre gestionnaire l'a enregistré.",
    incomplete: "Répondez à toutes les questions, signez et confirmez.",
    failed: "Une erreur est survenue. Veuillez réessayer.",
    signalWord: "Mention d'avertissement",
    pictograms: "Pictogrammes",
    privacyNotice: "Vos réponses et votre signature sont transmises à {clinic}, qui les conserve dans son registre de formation. HazLedger les héberge pour son compte, notamment aux États-Unis.",
    privacyLink: "Politique de confidentialité",
  },
};

/** GHS signal words, as used on Spanish- and French-language labels. */
export const SIGNAL_WORDS: Record<Language, Record<"Danger" | "Warning", string>> = {
  en: { Danger: "Danger", Warning: "Warning" },
  es: { Danger: "Peligro", Warning: "Atención" },
  fr: { Danger: "Danger", Warning: "Attention" },
};

/** GHS pictogram names. */
export const PICTOGRAM_NAMES: Record<Language, Record<string, string>> = {
  en: {
    GHS01: "Exploding bomb (explosive)",
    GHS02: "Flame (flammable)",
    GHS03: "Flame over circle (oxidizer)",
    GHS04: "Gas cylinder (gas under pressure)",
    GHS05: "Corrosion (corrosive)",
    GHS06: "Skull and crossbones (acute toxicity)",
    GHS07: "Exclamation mark (irritant, harmful)",
    GHS08: "Health hazard",
    GHS09: "Environment",
  },
  es: {
    GHS01: "Bomba explotando (explosivo)",
    GHS02: "Llama (inflamable)",
    GHS03: "Llama sobre un círculo (comburente)",
    GHS04: "Cilindro de gas (gas a presión)",
    GHS05: "Corrosión (corrosivo)",
    GHS06: "Calavera y tibias cruzadas (toxicidad aguda)",
    GHS07: "Signo de exclamación (irritante, nocivo)",
    GHS08: "Peligro para la salud",
    GHS09: "Medio ambiente",
  },
  // WHMIS names, as published by CCOHS (cchst.ca, "Pictogrammes du SIMDUT").
  fr: {
    GHS01: "Bombe explosant (explosif)",
    GHS02: "Flamme (inflammable)",
    GHS03: "Flamme sur un cercle (comburant)",
    GHS04: "Bouteille à gaz (gaz sous pression)",
    GHS05: "Corrosion (corrosif)",
    GHS06: "Tête de mort sur deux tibias (toxicité aiguë)",
    GHS07: "Point d'exclamation (irritant, nocif)",
    GHS08: "Danger pour la santé",
    GHS09: "Environnement",
  },
};
