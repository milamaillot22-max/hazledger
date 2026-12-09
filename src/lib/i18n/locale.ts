import "server-only";

import { cookies } from "next/headers";
import { cache } from "react";

import { getActiveClinic } from "@/lib/auth/dal";

import { messagesFor, type Messages, type UiLocale } from "./messages";

import { UI_LOCALE_COOKIE } from "./cookie";

export type { UiLocale };
export { UI_LOCALE_COOKIE };

/**
 * Interface language: English, or French for Canadian clinics. Québec
 * clinics open in French (Charter of the French language, CQLR c C-11,
 * s. 41: written communications to staff); any Canadian user can switch.
 * Before a clinic exists (sign-in, onboarding), the language chosen on this
 * device applies, set by a French page's link (?lang=fr, see proxy.ts).
 */
export const getUiLocale = cache(async (): Promise<UiLocale> => {
  const clinic = await getActiveClinic();
  const chosen = (await cookies()).get(UI_LOCALE_COOKIE)?.value;
  if (!clinic) return chosen === "fr" ? "fr" : "en";
  if (clinic.country !== "CA") return "en";
  if (chosen === "en" || chosen === "fr") return chosen;
  return clinic.state === "QC" ? "fr" : "en";
});

export async function getMessages(): Promise<{ locale: UiLocale; t: Messages }> {
  const locale = await getUiLocale();
  return { locale, t: messagesFor(locale) };
}
