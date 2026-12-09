import type { Messages } from "./en";

/**
 * Interface text in French, as written in Québec workplaces (OQLF usage:
 * « FDS », « courriel », vouvoiement; a non-breaking space before « : »).
 */
export const fr: Messages = {
  shell: {
    nav: {
      overview: "Accueil",
      sds: "Bibliothèque de FDS",
      orders: "Commandes",
      training: "Formation",
      bloodborne: "Pathogènes",
      readiness: "Vérification",
      teamQr: "QR de l'équipe",
      billing: "Facturation",
    },
    navLabel: "Application",
    scan: "Numériser",
    scanSds: "Numériser une FDS",
    signOut: "Déconnexion",
    language: "Langue",
  },
  practiceTypes: {
    dental: "Dentisterie",
    orthodontics: "Orthodontie",
    oral_surgery: "Chirurgie buccale",
    veterinary: "Médecine vétérinaire",
    dermatology: "Dermatologie",
    med_spa: "Médecine esthétique",
    primary_care: "Médecine familiale",
    urgent_care: "Clinique sans rendez-vous",
    optometry: "Optométrie",
    podiatry: "Podiatrie",
    physical_therapy: "Physiothérapie",
    chiropractic: "Chiropratique",
    other: "Autre",
  },
  dashboard: {
    title: "Tableau de bord",
    trial: (daysLeft, maxSds, noRenew) =>
      `Essai gratuit${daysLeft ? ` : ${daysLeft} jour${daysLeft === 1 ? "" : "s"} restant${daysLeft === 1 ? "" : "s"}` : ""} — jusqu'à ${maxSds} FDS incluses.${noRenew ? " Votre forfait ne sera pas renouvelé." : ""}`,
    endedQrUntil: (date) => `Votre abonnement a pris fin. L'accès au QR de l'équipe reste actif jusqu'au ${date}.`,
    endedPaused: "Votre abonnement a pris fin et l'accès au QR de l'équipe est suspendu. Choisissez un forfait pour le réactiver.",
    pastDue: "Votre dernier paiement n'a pas été accepté. Mettez à jour votre carte pour conserver votre forfait.",
    updatePayment: "Mettre à jour le paiement",
    choosePlan: "Choisir un forfait",
    billing: "Facturation",
    setupTitle: "Soyez prêt pour une inspection",
    stepsDone: (done, total) => `${done} étape${done === 1 ? "" : "s"} sur ${total} terminée${done === 1 ? "" : "s"}`,
    steps: {
      clinic: { title: "Créer votre clinique", body: "C'est fait : vous en êtes le propriétaire." },
      poster: { title: "Imprimer l'affiche QR de l'équipe", body: "Le personnel la lit pour accéder aux FDS et aux mesures d'urgence." },
      scan: { title: "Numériser votre première FDS", body: "Une photo de l'étiquette ou le PDF." },
      confirm: { title: "La confirmer pour votre équipe", body: "Les FDS vérifiées deviennent accessibles par l'affiche." },
      training: { title: "Consigner la formation de l'équipe", bodyUs: "Qui a été formé à HazCom, et quand.", bodyCa: "Qui a été formé au SIMDUT, et quand." },
    },
    start: "Commencer",
    emptyTitle: "Votre bibliothèque de FDS est vide",
    emptyBody: "Numérisez votre première fiche de données de sécurité : nous en extrayons automatiquement les 16 rubriques.",
    scanAnSds: "Numériser une FDS",
    stats: { current: "FDS à jour", toReview: "En attente de votre vérification", total: "Total numérisé" },
    paperworkTitle: (program) => (program === "WHMIS" ? "Vos documents SIMDUT" : "Vos documents HazCom"),
    paperworkBody: "Produits à partir de votre bibliothèque et toujours à jour. Imprimez ce que l'inspecteur demande.",
    docs: {
      program: { title: "Programme écrit", body: "Ébauche 1910.1200(e)(1) avec votre liste de produits" },
      labels: { title: "Étiquettes du lieu de travail", body: "Pour les vaporisateurs, les plateaux et les autres contenants" },
      report: { title: "Rapport d'inspection", body: "Index daté des FDS avec les points à vérifier" },
    },
  },
};
