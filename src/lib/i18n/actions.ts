"use server";

import { cookies } from "next/headers";
import { refresh } from "next/cache";

import { UI_LOCALE_COOKIE, UI_LOCALE_COOKIE_OPTIONS } from "./cookie";
import { rememberEmailLanguage } from "./email-language";

/** Remembers the user's interface language on this device for a year, and on their account for emails. */
export async function setUiLanguage(locale: "en" | "fr") {
  if (locale !== "en" && locale !== "fr") return;
  (await cookies()).set(UI_LOCALE_COOKIE, locale, UI_LOCALE_COOKIE_OPTIONS);
  await rememberEmailLanguage(locale);
  refresh();
}
