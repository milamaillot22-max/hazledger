import { NextResponse, type NextRequest } from "next/server";

import { UI_LOCALE_COOKIE, UI_LOCALE_COOKIE_OPTIONS } from "@/lib/i18n/cookie";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  // A French page links to /signup?lang=fr: remember the language on this
  // device, then continue on the clean URL.
  const lang = request.nextUrl.searchParams.get("lang");
  if (lang === "fr" || lang === "en") {
    const url = request.nextUrl.clone();
    url.searchParams.delete("lang");
    const response = NextResponse.redirect(url);
    response.cookies.set(UI_LOCALE_COOKIE, lang, UI_LOCALE_COOKIE_OPTIONS);
    return response;
  }
  return updateSession(request);
}

export const config = {
  // Only routes that read the session. The marketing site stays fully static.
  matcher: [
    "/dashboard/:path*",
    "/onboarding/:path*",
    "/login",
    "/signup",
    "/invite/:path*",
  ],
};
