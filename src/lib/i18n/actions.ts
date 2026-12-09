"use server";

import { cookies } from "next/headers";
import { refresh } from "next/cache";

import { UI_LOCALE_COOKIE } from "./locale";

/** Remembers the user's interface language on this device for a year. */
export async function setUiLanguage(locale: "en" | "fr") {
  if (locale !== "en" && locale !== "fr") return;
  (await cookies()).set(UI_LOCALE_COOKIE, locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", httpOnly: true, secure: true });
  refresh();
}
