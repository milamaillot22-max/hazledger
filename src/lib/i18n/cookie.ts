/** Interface language chosen on this device ("en" | "fr"). */
export const UI_LOCALE_COOKIE = "hz_lang";
export const UI_LOCALE_COOKIE_OPTIONS = { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", httpOnly: true, secure: true } as const;
