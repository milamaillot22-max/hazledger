/**
 * Words of the login-free staff page (team QR), in each language offered:
 * English and Spanish in the US, English and French in Canada (French is
 * required in Québec: labels and SDSs, CQLR c S-2.1, s. 62.4; communications to staff, CQLR c C-11, s. 41).
 */

import type { GuideLanguage } from "@/features/emergency/guide";

export const STAFF_TEXT: Record<GuideLanguage, Record<string, string>> = {
  en: {
    offlineReady: "Saved on this phone: this page also opens without internet.",
    offlineBanner: "No internet: you are seeing the copy saved on this phone ({date}). In an emergency, call 911.",
    heading: "Safety Data Sheets & emergency procedures",
    inEmergency: "In an emergency",
    call911: "Call 911",
    allRooms: "All rooms",
    rooms: "Rooms",
    noDocs: "No Safety Data Sheets have been published yet. Ask your practice manager.",
    inactiveTitle: "This QR code is no longer active",
    inactiveBody: "Ask your practice manager for the current poster.",
    pausedTitle: "Access to this SDS library is paused",
    pausedBody: "Ask your practice manager for the Safety Data Sheets. The manager can switch this poster back on.",
    search: "Search a product or manufacturer",
    searchLabel: "Search products",
    count: "{n} of {total} products",
    countOne: "{n} of 1 product",
    noMatch: "No product matches “{q}”.",
    manufacturerEmergency: "Manufacturer emergency",
    wear: "Wear",
    hazards: "Hazards",
    labelOnly: "From the product label. Ask your manager for the full SDS.",
    openFull: "Open the full Safety Data Sheet",
    printFull: "Open and print the full Safety Data Sheet",
    unnamed: "Unnamed product",
    language: "Language",
    sourceLanguage: "As written on the SDS",
    danger: "Danger",
    warning: "Warning",
  },
  es: {
    offlineReady: "Guardada en este teléfono: esta página también se abre sin internet.",
    offlineBanner: "Sin internet: está viendo la copia guardada en este teléfono ({date}). En una emergencia, llame al 911.",
    heading: "Hojas de datos de seguridad y procedimientos de emergencia",
    inEmergency: "En una emergencia",
    call911: "Llame al 911",
    allRooms: "Todas las salas",
    rooms: "Salas",
    noDocs: "Todavía no se ha publicado ninguna hoja de datos de seguridad. Pregunte a su gerente.",
    inactiveTitle: "Este código QR ya no está activo",
    inactiveBody: "Pida a su gerente el cartel actual.",
    pausedTitle: "El acceso a esta biblioteca de hojas de datos está en pausa",
    pausedBody: "Pida a su gerente las hojas de datos de seguridad. Su gerente puede volver a activar este cartel.",
    search: "Buscar un producto o fabricante",
    searchLabel: "Buscar productos",
    count: "{n} de {total} productos",
    countOne: "{n} de 1 producto",
    noMatch: "Ningún producto coincide con «{q}».",
    manufacturerEmergency: "Emergencias del fabricante",
    wear: "Use",
    hazards: "Peligros",
    labelOnly: "Según la etiqueta del producto. Pida a su gerente la hoja de datos completa.",
    openFull: "Abrir la hoja de datos de seguridad completa",
    printFull: "Abrir e imprimir la hoja de datos de seguridad completa",
    unnamed: "Producto sin nombre",
    language: "Idioma",
    sourceLanguage: "Tal como figura en la hoja de datos",
    danger: "Peligro",
    warning: "Atención",
  },
  fr: {
    offlineReady: "Enregistrée sur ce téléphone : cette page s'ouvre aussi sans Internet.",
    offlineBanner: "Pas d'Internet : vous voyez la copie enregistrée sur ce téléphone ({date}). En cas d'urgence, composez le 911.",
    heading: "Fiches de données de sécurité et mesures d'urgence",
    inEmergency: "En cas d'urgence",
    call911: "Composez le 911",
    allRooms: "Toutes les salles",
    rooms: "Salles",
    noDocs: "Aucune fiche de données de sécurité n'est encore publiée. Adressez-vous à votre gestionnaire.",
    inactiveTitle: "Ce code QR n'est plus actif",
    inactiveBody: "Demandez l'affiche à jour à votre gestionnaire.",
    pausedTitle: "L'accès à cette bibliothèque de fiches est suspendu",
    pausedBody: "Demandez les fiches de données de sécurité à votre gestionnaire, qui peut réactiver cette affiche.",
    search: "Chercher un produit ou un fabricant",
    searchLabel: "Chercher des produits",
    count: "{n} sur {total} produits",
    countOne: "{n} sur 1 produit",
    noMatch: "Aucun produit ne correspond à « {q} ».",
    manufacturerEmergency: "Urgence du fabricant",
    wear: "À porter",
    hazards: "Dangers",
    labelOnly: "D'après l'étiquette du produit. Demandez la fiche complète à votre gestionnaire.",
    openFull: "Ouvrir la fiche de données de sécurité complète",
    printFull: "Ouvrir et imprimer la fiche de données de sécurité complète",
    unnamed: "Produit sans nom",
    language: "Langue",
    sourceLanguage: "Tel qu'écrit dans la fiche",
    danger: "Danger",
    warning: "Attention",
  },
};

/** "3 of 12 products" in the page language. */
export function countText(lang: GuideLanguage, n: number, total: number) {
  return STAFF_TEXT[lang][total === 1 ? "countOne" : "count"].replace("{n}", String(n)).replace("{total}", String(total));
}

/**
 * Page language: an explicit ?lang= choice, else French for Québec clinics,
 * else the phone's preferred language when offered, else English.
 */
export function pickStaffLanguage(
  offered: readonly GuideLanguage[],
  opts: { requested?: string | string[]; province?: string; acceptLanguage?: string | null }
): GuideLanguage {
  const req = Array.isArray(opts.requested) ? opts.requested[0] : opts.requested;
  if (req && (offered as readonly string[]).includes(req)) return req as GuideLanguage;
  if (opts.province === "QC" && offered.includes("fr")) return "fr";
  const accept = (opts.acceptLanguage ?? "").toLowerCase();
  const first = accept.split(",")[0]?.trim().slice(0, 2);
  if (first && (offered as readonly string[]).includes(first)) return first as GuideLanguage;
  return "en";
}
