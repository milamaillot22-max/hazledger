import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";

import { routes } from "@/config/site";
import { requirePlan } from "@/features/billing/server";
import { UpgradeNotice } from "@/features/billing/components/upgrade-notice";
import { hasFeature } from "@/features/billing/entitlement";
import { ShelfScanner } from "@/features/shelf/components/shelf-scanner";
import { getMessages } from "@/lib/i18n/locale";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.shelf.metaTitle };
}

/** The shelf scan reads up to 4 photos in one AI call. */
export const maxDuration = 120;

export default async function ShelfPage() {
  const { t } = await getMessages();
  const m = t.shelf;
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <Link href={routes.sdsLibrary} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-primary">
        <ArrowLeft className="size-4" />
        {m.back}
      </Link>
      <h1 className="mt-4 text-2xl font-semibold text-slate-900 sm:text-3xl">{m.title}</h1>
      <p className="mt-2 max-w-2xl text-[15px] text-slate-600">{m.intro}</p>
      <div className="mt-8">
        <Suspense fallback={<div className="h-48 animate-pulse rounded-2xl bg-slate-100" />}>
          <Gate />
        </Suspense>
      </div>
    </div>
  );
}

async function Gate() {
  const [{ clinic, billing }, { locale, t }] = await Promise.all([requirePlan(), getMessages()]);
  if (!hasFeature(billing.entitlement, "shelfScan")) return <UpgradeNotice feature="shelfScan" t={t} country={clinic.country} />;
  if (clinic.role !== "owner" && clinic.role !== "admin") {
    return <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-sm text-slate-600">{t.shelf.editorsOnly}</div>;
  }
  return <ShelfScanner clinicId={clinic.id} locale={locale} />;
}
