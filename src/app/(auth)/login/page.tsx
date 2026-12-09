import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthForm, AuthFormSkeleton } from "@/features/auth/auth-form";
import { getMessages, getUiLocale } from "@/lib/i18n/locale";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.auth.signInTitle };
}

export default function LoginPage() {
  return (
    <Suspense fallback={<AuthFormSkeleton />}>
      <LocalizedForm />
    </Suspense>
  );
}

async function LocalizedForm() {
  const locale = await getUiLocale();
  return (
    <div lang={locale}>
      <AuthForm mode="login" locale={locale} />
    </div>
  );
}
