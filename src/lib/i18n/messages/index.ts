import { en, type Messages } from "./en";
import { fr } from "./fr";

export type UiLocale = "en" | "fr";
export type { Messages };

/** The interface dictionary for a locale (usable in server and client components). */
export function messagesFor(locale: UiLocale): Messages {
  return locale === "fr" ? fr : en;
}
