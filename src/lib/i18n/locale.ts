import "server-only";

import { cookies } from "next/headers";
import { cache } from "react";

import { getActiveClinic } from "@/lib/auth/dal";

import { messagesFor, type Messages, type UiLocale } from "./messages";

export type { UiLocale };
export const UI_LOCALE_COOKIE = "hz_lang";

/**
 * Interface language: English, or French for Canadian clinics. Québec
 * clinics open in French (Charter of the French language, CQLR c C-11,
 * s. 41: written communications to staff); any Canadian user can switch.
 */
export const getUiLocale = cache(async (): Promise<UiLocale> => {
  const clinic = await getActiveClinic();
  if (!clinic || clinic.country !== "CA") return "en";
  const chosen = (await cookies()).get(UI_LOCALE_COOKIE)?.value;
  if (chosen === "en" || chosen === "fr") return chosen;
  return clinic.state === "QC" ? "fr" : "en";
});

export async function getMessages(): Promise<{ locale: UiLocale; t: Messages }> {
  const locale = await getUiLocale();
  return { locale, t: messagesFor(locale) };
}
