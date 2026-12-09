import "server-only";

import { createClient } from "@/lib/supabase/server";

import type { UiLocale } from "./messages";

/**
 * Stores the user's language on their account (user_metadata.language), so
 * the sign-in email arrives in that language: the Supabase magic-link
 * template branches on {{ .Data.language }}. Best effort: a failure only
 * means the next email uses the previous language.
 */
export async function rememberEmailLanguage(locale: UiLocale) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user || data.user.user_metadata?.language === locale) return;
  await supabase.auth.updateUser({ data: { language: locale } });
}
