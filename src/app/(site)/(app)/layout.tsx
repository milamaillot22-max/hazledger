import type { Metadata } from "next";
import { Suspense } from "react";

import Link from "next/link";
import { ScanLine } from "lucide-react";

import { AppNav } from "@/components/app/app-nav";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { regionName } from "@/features/clinics/constants";
import { LanguageSwitch } from "@/components/app/language-switch";
import { getActiveClinic, getUser } from "@/lib/auth/dal";
import { getMessages, getUiLocale } from "@/lib/i18n/locale";

export const metadata: Metadata = {
  robots: { index: false },
};

/**
 * Authenticated shell. The session read lives inside <Suspense> (Cache
 * Components); each page enforces access itself via requireClinic().
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col bg-background print:bg-white">
      <header className="border-b border-slate-200/70 bg-white print:hidden">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-4">
            <Logo />
            <span className="hidden h-5 w-px bg-border sm:block" />
            <Suspense fallback={<div className="h-4 w-32 animate-pulse rounded bg-slate-200/70" />}>
              <ClinicBadge />
            </Suspense>
          </div>
          <Suspense fallback={null}>
            <HeaderActions />
          </Suspense>
        </div>
        <div className="mx-auto flex h-11 max-w-6xl items-center px-3 sm:px-5">
          <Suspense fallback={null}>
            <ClinicNav />
          </Suspense>
        </div>
      </header>
      <Suspense fallback={<div className="flex-1" />}>
        <LangScope>{children}</LangScope>
      </Suspense>
    </div>
  );
}

/** The page content, marked with the interface language. */
async function LangScope({ children }: { children: React.ReactNode }) {
  const locale = await getUiLocale();
  return (
    <div className="flex-1" lang={locale}>
      {children}
    </div>
  );
}

async function HeaderActions() {
  const [clinic, { locale, t }] = await Promise.all([getActiveClinic(), getMessages()]);
  return (
    <div className="flex items-center gap-1" lang={locale}>
      <UserEmail />
      {clinic?.country === "CA" && (
        <span className="ml-2">
          <LanguageSwitch locale={locale} label={t.shell.language} />
        </span>
      )}
      <Button asChild size="lg" className="ml-2 rounded-lg px-3">
        <Link href={routes.sdsScan}>
          <ScanLine data-icon="inline-start" />
          <span className="sm:hidden">{t.shell.scan}</span>
          <span className="hidden sm:inline">{t.shell.scanSds}</span>
        </Link>
      </Button>
      <SignOutButton label={t.shell.signOut} />
    </div>
  );
}

/** OSHA-only pages (Bloodborne) are hidden for clinics outside the United States. */
async function ClinicNav() {
  const [clinic, { locale, t }] = await Promise.all([getActiveClinic(), getMessages()]);
  return (
    <div lang={locale} className="min-w-0">
      <AppNav country={clinic?.country ?? "US"} labels={t.shell.nav} navLabel={t.shell.navLabel} />
    </div>
  );
}

async function ClinicBadge() {
  const clinic = await getActiveClinic();
  if (!clinic) return null;
  return (
    <Link href={routes.team} className="hidden min-w-0 items-center gap-2 rounded-md hover:opacity-80 sm:flex">
      <span className="truncate text-sm font-medium text-foreground">{clinic.name}</span>
      <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-sky-700 ring-1 ring-sky-100">
        {clinic.state}
      </span>
      <span className="sr-only">{regionName(clinic.country, clinic.state)}</span>
    </Link>
  );
}

async function UserEmail() {
  const user = await getUser();
  if (!user?.email) return null;
  return <span className="hidden text-sm text-muted-foreground md:block">{user.email}</span>;
}
