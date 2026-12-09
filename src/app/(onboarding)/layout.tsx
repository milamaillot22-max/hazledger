import type { Metadata } from "next";
import { Suspense } from "react";

import { Logo } from "@/components/brand/logo";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { getMessages } from "@/lib/i18n/locale";

export const metadata: Metadata = {
  title: "Set up your clinic",
  robots: { index: false },
};

export default function OnboardingLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b border-slate-200/70 bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <Suspense fallback={null}>
            <LocalizedSignOut />
          </Suspense>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}

async function LocalizedSignOut() {
  const { locale, t } = await getMessages();
  return (
    <div lang={locale}>
      <SignOutButton label={t.shell.signOut} />
    </div>
  );
}
