import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, Camera, FileText, Tag } from "lucide-react";

import { routes } from "@/config/site";
import { canAddSds, hasFeature } from "@/features/billing/entitlement";
import { requirePlan } from "@/features/billing/server";
import { SdsFinder } from "@/features/sds/components/sds-finder";
import { SdsUploader } from "@/features/sds/components/sds-uploader";
import { getMessages } from "@/lib/i18n/locale";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.scan.metaTitle };
}

/** Server Actions on this page run the AI extraction (PDFs can take ~60s) and the web search for an SDS. */
export const maxDuration = 300;

const TIP_ICONS = [FileText, Camera, Tag];

export default async function ScanPage({ searchParams }: PageProps<"/dashboard/sds/scan">) {
  const { t } = await getMessages();
  const m = t.scan;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Link href={routes.sdsLibrary} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-primary">
        <ArrowLeft className="size-4" />
        {m.back}
      </Link>
      <h1 className="mt-4 text-2xl font-semibold text-slate-900 sm:text-3xl">{m.title}</h1>
      <p className="mt-2 max-w-2xl text-[15px] text-slate-600">{m.intro}</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-slate-100" />}>
          <UploaderGate searchParams={searchParams} />
        </Suspense>
        <aside className="rounded-2xl border border-slate-200/80 bg-white p-6">
          <h2 className="text-sm font-semibold text-slate-900">{m.tipsTitle}</h2>
          <ul className="mt-4 space-y-4">
            {m.tips.map(({ title, body }, i) => {
              const Icon = TIP_ICONS[i];
              return (
                <li key={title} className="flex gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-primary">
                    <Icon className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-slate-900">{title}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{body}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    </div>
  );
}

async function UploaderGate({ searchParams }: { searchParams: PageProps<"/dashboard/sds/scan">["searchParams"] }) {
  const [{ clinic, billing }, { locale, t }] = await Promise.all([requirePlan(), getMessages()]);
  if (clinic.role !== "owner" && clinic.role !== "admin") {
    return (
      <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-sm text-slate-600">
        {t.scan.editorsOnly}
      </div>
    );
  }
  const check = canAddSds(billing.entitlement, billing.usage, t.entitlement);
  if (!check.allowed) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-8">
        <p className="text-[15px] font-semibold text-amber-900">{t.scan.paused}</p>
        <p className="mt-1.5 text-sm leading-relaxed text-amber-900/80">{check.message}</p>
        <Link
          href={routes.billing}
          className="mt-5 inline-flex h-10 items-center rounded-md btn-glow bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          {t.scan.seePlans}
        </Link>
      </div>
    );
  }
  const params = await searchParams;
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v.slice(0, 200) : "");
  return (
    <div className="flex flex-col gap-6">
      <SdsUploader clinicId={clinic.id} locale={locale} />
      {hasFeature(billing.entitlement, "sdsFinder") ? (
        <SdsFinder locale={locale} country={clinic.country} product={one(params.find)} manufacturer={one(params.maker)} />
      ) : null}
    </div>
  );
}
