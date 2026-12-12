/**
 * The sentences that state each readiness check's result, in English and in
 * French (Canadian clinics). Pure data, used by evaluate.ts.
 */

import type { HazardTrigger } from "./hazards.ts";

export type DetailLanguage = "en" | "fr";

const list = (names: string[], more: number, and: string) => names.join(", ") + (more > 0 ? ` ${and} ${more}` : "");

const en = {
  emptyList: "Your chemical list is empty. Scan the SDS of each product you use to build it.",
  unnamed: (n: number) =>
    `${n} confirmed ${n === 1 ? "SDS has" : "SDSs have"} no product identifier. Open ${n === 1 ? "it" : "them"} and add the product name shown on the SDS.`,
  listed: (n: number) => `${n} ${n === 1 ? "product" : "products"} listed by the product identifier on ${n === 1 ? "its" : "their"} SDS.`,
  noSds: "No SDS on file yet. Scan the SDS of each product you use.",
  labelsOnly: (n: number) =>
    `${n} ${n === 1 ? "product has" : "products have"} only a label on file. Get the full SDS from the supplier or the manufacturer's website and scan it.`,
  fullSds: (n: number) => `A full SDS is on file for all ${n} ${n === 1 ? "product" : "products"}.`,
  noOrders: "No supply order imported yet. Import your orders to check every purchase against your SDS library.",
  ordersToSort: (n: number) => `${n} ${n === 1 ? "product" : "products"} from your orders to sort: chemical or not.`,
  ordersMissing: (names: string[], more: number) => `No SDS on file yet for ${list(names, more, "and")}${more > 0 ? " more" : ""}.`,
  ordersInReview: (n: number) =>
    `${n} ordered ${n === 1 ? "product has its" : "products have their"} SDS awaiting your review.`,
  ordersOk: (n: number) => `Every hazardous chemical in your ${n} imported order ${n === 1 ? "line" : "lines"} has a confirmed SDS.`,
  awaiting: (n: number) =>
    `${n} ${n === 1 ? "SDS awaits" : "SDSs await"} your review. Staff see an SDS in the team view once you confirm it.`,
  allConfirmed: (n: number) => `All ${n} ${n === 1 ? "SDS" : "SDSs"} confirmed and shown to staff.`,
  qrOff: "Team QR access is turned off. Turn it on so staff can open the SDSs on every shift.",
  qrPoster: "Print the team QR poster and post it in each work area where chemicals are used.",
  qrOk: (date: string) => `Team QR access is on; poster printed ${date}.`,
  addStaff: "Add your employees on the Training page and record their initial training.",
  noInitial: (names: string[]) => `No initial training on record for ${names.join(", ")}.`,
  allInitial: (n: number) => `All ${n} active ${n === 1 ? "employee" : "employees"} have initial training on record.`,
  addStaffNewHazard: "Add your employees on the Training page to track new-hazard training.",
  allTrainedAfter: "Every employee was trained after the latest product was added.",
  trainBeforeUse: (names: string[]) =>
    `Products were added after the last training of ${names.join(", ")}. Train them on these products before they use them, then record the session.`,
  informedConfirmed: (date: string) =>
    `You confirmed on ${date} that your workers were informed of the hazards of the products added since the last training, shown their labels and SDSs, and instructed on any new handling or emergency procedure.`,
  noNewHazardConfirmed: (date: string) =>
    `You confirmed on ${date} that the products added since the last training bring no hazard your team was not trained on.`,
  informedAction: (names: string[]) =>
    `Products were added after the last training of ${names.join(", ")}. Record a training, or confirm that your workers were informed of these products' hazards, shown their labels and SDSs, and instructed on any new handling or emergency procedure.`,
  noNewHazardAction: (names: string[]) =>
    `Products were added after the last training of ${names.join(", ")}. Record a new-hazard training, or confirm that these products bring no hazard your team was not trained on.`,
  unnamedProduct: "Unnamed product",
  allRecent: "Every confirmed SDS was revised less than 3 years ago.",
  supplierConfirmed: (date: string) =>
    `You confirmed on ${date} that the supplier confirmed in writing that the older SDSs are unchanged, or that an update cannot be obtained and any new data was added.`,
  stale: (n: number, names: string[], more: number, unobtainable = false) =>
    `${n} ${n === 1 ? "SDS" : "SDSs"} 3 years old or more: ${list(names, more, "and")}${more > 0 ? " more" : ""}. Ask the supplier for the current version and scan it, ${
      unobtainable ? "or, if none can be obtained, add any significant new data you know of to the SDS." : "or keep the supplier's written confirmation that it is unchanged."
    }`,
  undated: (n: number) =>
    `${n} confirmed ${n === 1 ? "SDS has" : "SDSs have"} no revision date. Open ${n === 1 ? "it" : "them"} and add the date shown on the SDS.`,
  confirmedOn: (date: string) => `Confirmed on ${date}.`,
  naOn: (date: string) => `Marked not applicable on ${date}.`,
  expired: (date: string) =>
    `Last confirmed on ${date}. Confirm it again: each answer is renewed every year and whenever the requirement changes.`,
  unanswered: "Answer this question to complete your check.",
  annualDue: (names: string[]) => `More than 12 months since the last training of ${names.join(", ")}. Hold a refresher and record it.`,
  annualOk: "Every trained employee had a training within the last 12 months.",
  noTriggerProduct: {
    corrosive: "No confirmed SDS in your library lists a corrosive hazard (H314, H318). This check applies once one does.",
    qc_severe:
      "No confirmed SDS in your library lists a corrosive hazard (H314, H318) or a toxic hazard through the skin (H310, H311). This check applies once one does.",
    qc_irritant: "No other confirmed SDS lists an eye or skin hazard (H312, H315, H319, H320). This check applies once one does.",
    eye_skin: "No confirmed SDS in your library lists an eye or skin hazard. This check applies once one does.",
  } as Record<HazardTrigger, string>,
  triggerProducts: (names: string[], more: number) => `Products concerned: ${list(names, more, "and")}${more > 0 ? " more" : ""}.`,
  triggerAdded: (names: string[], more: number) =>
    `Added since your last answer: ${list(names, more, "and")}${more > 0 ? " more" : ""}. Confirm again that these products are covered.`,
};

export type DetailText = typeof en;

const s = (n: number) => (n > 1 ? "s" : "");

const fr: DetailText = {
  emptyList: "Votre liste de produits est vide. Numérisez la FDS de chaque produit que vous utilisez pour la constituer.",
  unnamed: (n) =>
    `${n} FDS confirmée${s(n)} ${n > 1 ? "n'ont" : "n'a"} pas d'identificateur de produit. Ouvrez-${n > 1 ? "les" : "la"} et ajoutez le nom du produit indiqué sur la FDS.`,
  listed: (n) => `${n} produit${s(n)} ${n > 1 ? "inscrits" : "inscrit"} selon l'identificateur de produit de ${n > 1 ? "leur" : "sa"} FDS.`,
  noSds: "Aucune FDS au dossier pour l'instant. Numérisez la FDS de chaque produit que vous utilisez.",
  labelsOnly: (n) =>
    `${n} produit${s(n)} ${n > 1 ? "n'ont" : "n'a"} qu'une étiquette au dossier. Obtenez la FDS complète auprès du fournisseur ou sur le site du fabricant, puis numérisez-la.`,
  fullSds: (n) => `Une FDS complète est au dossier pour ${n > 1 ? `les ${n} produits` : "le produit"}.`,
  noOrders: "Aucune commande importée pour l'instant. Importez vos commandes pour vérifier chaque achat par rapport à votre bibliothèque de FDS.",
  ordersToSort: (n) => `${n} produit${s(n)} de vos commandes à trier : produit chimique ou non.`,
  ordersMissing: (names, more) =>
    `Aucune FDS au dossier pour l'instant pour ${names.join(", ")}${more > 0 ? ` et ${more} autre${s(more)}` : ""}.`,
  ordersInReview: (n) => `${n} produit${s(n)} ${n > 1 ? "commandés ont leur" : "commandé a sa"} FDS en attente de votre vérification.`,
  ordersOk: (n) =>
    `Chaque produit dangereux de vos ${n > 1 ? `${n} lignes de commande importées` : "ligne de commande importée"} a une FDS confirmée.`,
  awaiting: (n) =>
    `${n} FDS ${n > 1 ? "attendent" : "attend"} votre vérification. Le personnel voit une FDS dans l'accès d'équipe dès que vous la confirmez.`,
  allConfirmed: (n) => `${n > 1 ? `Les ${n} FDS sont confirmées et présentées` : "La FDS est confirmée et présentée"} au personnel.`,
  qrOff: "L'accès QR de l'équipe est désactivé. Activez-le pour que le personnel puisse ouvrir les FDS à chaque quart de travail.",
  qrPoster: "Imprimez l'affiche QR de l'équipe et posez-la dans chaque aire de travail où des produits dangereux sont utilisés.",
  qrOk: (date) => `L'accès QR de l'équipe est activé; affiche imprimée le ${date}.`,
  addStaff: "Ajoutez votre personnel à la page Formation et inscrivez sa formation initiale.",
  noInitial: (names) => `Aucune formation initiale au dossier pour ${names.join(", ")}.`,
  allInitial: (n) =>
    n > 1
      ? `Les ${n} membres du personnel actif ont une formation initiale au dossier.`
      : "Le membre du personnel actif a une formation initiale au dossier.",
  addStaffNewHazard: "Ajoutez votre personnel à la page Formation pour suivre la formation sur les nouveaux produits.",
  allTrainedAfter: "Chaque membre du personnel a été formé après l'ajout du dernier produit.",
  trainBeforeUse: (names) =>
    `Des produits ont été ajoutés après la dernière formation de ${names.join(", ")}. Formez ces personnes sur ces produits avant qu'elles les utilisent, puis inscrivez la séance.`,
  informedConfirmed: (date) =>
    `Vous avez confirmé le ${date} que vos travailleurs ont été informés des dangers des produits ajoutés depuis la dernière formation, qu'on leur a montré leurs étiquettes et leurs FDS, et qu'ils ont reçu des directives sur toute nouvelle procédure de manutention ou d'urgence.`,
  noNewHazardConfirmed: (date) =>
    `Vous avez confirmé le ${date} que les produits ajoutés depuis la dernière formation ne présentent aucun danger sur lequel votre équipe n'a pas été formée.`,
  informedAction: (names) =>
    `Des produits ont été ajoutés après la dernière formation de ${names.join(", ")}. Inscrivez une formation, ou confirmez que vos travailleurs ont été informés des dangers de ces produits, qu'on leur a montré leurs étiquettes et leurs FDS, et qu'ils ont reçu des directives sur toute nouvelle procédure de manutention ou d'urgence.`,
  noNewHazardAction: (names) =>
    `Des produits ont été ajoutés après la dernière formation de ${names.join(", ")}. Inscrivez une formation sur un nouveau danger, ou confirmez que ces produits ne présentent aucun danger sur lequel votre équipe n'a pas été formée.`,
  unnamedProduct: "Produit sans nom",
  allRecent: "Chaque FDS confirmée a été révisée il y a moins de 3 ans.",
  supplierConfirmed: (date) =>
    `Vous avez confirmé le ${date} que le fournisseur a confirmé par écrit que les FDS plus anciennes sont inchangées, ou qu'une mise à jour ne peut être obtenue et que toute nouvelle donnée a été ajoutée.`,
  stale: (n, names, more, unobtainable = false) =>
    `${n} FDS ${n > 1 ? "datent" : "date"} de 3 ans ou plus : ${names.join(", ")}${more > 0 ? ` et ${more} autre${s(more)}` : ""}. Demandez la version à jour au fournisseur et numérisez-la, ${
      unobtainable ? "ou, si aucune ne peut être obtenue, ajoutez à la FDS toute nouvelle donnée importante dont vous avez connaissance." : "ou conservez la confirmation écrite du fournisseur qu'elle est inchangée."
    }`,
  undated: (n) =>
    `${n} FDS confirmée${s(n)} ${n > 1 ? "n'ont" : "n'a"} pas de date de révision. Ouvrez-${n > 1 ? "les" : "la"} et ajoutez la date indiquée sur la FDS.`,
  confirmedOn: (date) => `Confirmé le ${date}.`,
  naOn: (date) => `Marqué sans objet le ${date}.`,
  expired: (date) =>
    `Dernière confirmation le ${date}. Confirmez de nouveau : chaque réponse est renouvelée chaque année et chaque fois que l'exigence change.`,
  unanswered: "Répondez à cette question pour terminer votre vérification.",
  annualDue: (names) => `Plus de 12 mois depuis la dernière formation de ${names.join(", ")}. Donnez une séance de mise à jour et inscrivez-la.`,
  annualOk: "Chaque membre du personnel formé a reçu une formation au cours des 12 derniers mois.",
  noTriggerProduct: {
    corrosive: "Aucune FDS confirmée de votre bibliothèque n'indique de danger corrosif (H314, H318). Cette vérification s'applique dès qu'une FDS en indique un.",
    qc_severe:
      "Aucune FDS confirmée de votre bibliothèque n'indique de danger corrosif (H314, H318) ni de toxicité par contact cutané (H310, H311). Cette vérification s'applique dès qu'une FDS en indique un.",
    qc_irritant:
      "Aucune autre FDS confirmée n'indique de danger pour les yeux ou la peau (H312, H315, H319, H320). Cette vérification s'applique dès qu'une FDS en indique un.",
    eye_skin: "Aucune FDS confirmée de votre bibliothèque n'indique de danger pour les yeux ou la peau. Cette vérification s'applique dès qu'une FDS en indique un.",
  },
  triggerProducts: (names, more) => `Produits visés : ${names.join(", ")}${more > 0 ? ` et ${more} autre${s(more)}` : ""}.`,
  triggerAdded: (names, more) =>
    `Ajouté${names.length + more > 1 ? "s" : ""} depuis votre dernière réponse : ${names.join(", ")}${more > 0 ? ` et ${more} autre${s(more)}` : ""}. Confirmez de nouveau que ces produits sont couverts.`,
};

export const DETAILS: Record<DetailLanguage, DetailText> = { en, fr };
