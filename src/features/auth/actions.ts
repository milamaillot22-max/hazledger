"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { routes, siteConfig } from "@/config/site";
import { safeNextPath } from "@/lib/auth/redirect";
import { env } from "@/lib/env";
import { messagesFor } from "@/lib/i18n/messages";
import { createClient } from "@/lib/supabase/server";

export type MagicLinkState =
  | { status: "idle" }
  | { status: "sent"; email: string }
  | { status: "error"; message: string; email?: string };

const emailSchema = z.object({
  email: z.email("invalid_email").trim().toLowerCase(),
  next: z.string().optional(),
  /** Acquisition source (e.g. "dental-compliance"), stored on new accounts. */
  source: z
    .string()
    .regex(/^[a-z0-9-]{1,48}$/)
    .optional()
    .catch(undefined),
  plan: z.enum(["starter", "essential", "pro", "group"]).optional().catch(undefined),
  billing: z.enum(["monthly", "annual"]).optional().catch(undefined),
  /** Interface language of the form; stored on new accounts. */
  lang: z.enum(["en", "fr"]).optional().catch(undefined),
});

async function getOrigin() {
  const h = await headers();
  return h.get("origin") ?? env.NEXT_PUBLIC_SITE_URL;
}

function callbackUrl(origin: string, next: string) {
  const url = new URL(routes.authCallback, origin);
  url.searchParams.set("next", safeNextPath(next));
  return url.toString();
}

export async function sendMagicLink(
  _prev: MagicLinkState,
  formData: FormData
): Promise<MagicLinkState> {
  const parsed = emailSchema.safeParse({
    email: formData.get("email"),
    next: formData.get("next") ?? undefined,
    source: formData.get("source") ?? undefined,
    plan: formData.get("plan") ?? undefined,
    billing: formData.get("billing") ?? undefined,
    lang: formData.get("lang") ?? undefined,
  });
  const e = messagesFor(formData.get("lang") === "fr" ? "fr" : "en").auth.errors;
  if (!parsed.success) {
    return {
      status: "error",
      message: e.invalidEmail,
      email: String(formData.get("email") ?? ""),
    };
  }

  const { email, next, source, plan, billing, lang } = parsed.data;
  const signupData = Object.fromEntries(
    Object.entries({ signup_source: source, selected_plan: plan, selected_billing: billing, language: lang }).filter(([, v]) => v)
  );
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: callbackUrl(await getOrigin(), next ?? routes.dashboard),
      shouldCreateUser: true,
      // Only applied when the account is created.
      data: Object.keys(signupData).length ? signupData : undefined,
    },
  });

  if (error) {
    const baseCode = (error as { code?: string }).code ?? (error.status ? `http_${error.status}` : error.name);
    // Network-level failures: include the (key-redacted) cause so it can be diagnosed from a screenshot.
    const code =
      error.name === "AuthRetryableFetchError"
        ? `${baseCode}: ${error.message.replace(/eyJ[\w.-]+|sb_[\w-]+/g, "[key]").slice(0, 120)}`
        : baseCode;
    // Visible in Vercel → Logs; the reason code is also shown to help support.
    console.error("Magic link failed", { code, status: error.status, message: error.message });
    const message =
      error.status === 429 || code === "over_email_send_rate_limit"
        ? e.rateLimited
        : code === "email_address_not_authorized"
          ? e.notAuthorized(siteConfig.contactEmail)
          : e.failed(siteConfig.contactEmail, code);
    return { status: "error", message, email };
  }

  return { status: "sent", email };
}

export async function signInWithGoogle(formData: FormData) {
  const next = String(formData.get("next") ?? routes.dashboard);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: callbackUrl(await getOrigin(), next),
      queryParams: { prompt: "select_account" },
    },
  });

  if (error || !data.url) {
    redirect(`${routes.login}?error=oauth`);
  }
  redirect(data.url);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(routes.login);
}
