import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { ClipboardCheck, Clock3, QrCode, ShieldCheck } from "lucide-react";

import chairPhoto from "@/assets/images/clinic-dental-chair.webp";
import { Logo } from "@/components/brand/logo";
import { SectorMockup } from "@/components/product/sector-mockup";
import { SOLUTIONS } from "@/features/solutions/data";
import { getUiLocale } from "@/lib/i18n/locale";
import { messagesFor, type UiLocale } from "@/lib/i18n/messages";

export const metadata: Metadata = {
  robots: { index: false },
};

const BENEFIT_ICONS = [Clock3, QrCode, ClipboardCheck];

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {/* Form side */}
      <div className="flex flex-col px-4 py-8 sm:px-10">
        <Logo />
        <div className="flex flex-1 flex-col items-center justify-center py-10">
          <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-7 shadow-xl shadow-slate-200/50 sm:p-10">
            {children}
          </div>
          <Suspense fallback={<p className="mt-6 h-4" />}>
            <Trust />
          </Suspense>
        </div>
      </div>

      {/* Product panel */}
      <aside className="band-pearl relative hidden overflow-hidden border-l border-slate-200/70 lg:flex lg:flex-col lg:justify-center">
        <Suspense fallback={null}>
          <LocalizedPanel />
        </Suspense>
      </aside>
    </div>
  );
}

async function Trust() {
  const locale = await getUiLocale();
  const m = messagesFor(locale).auth;
  return (
    <p lang={locale} className="mt-6 flex items-center gap-1.5 text-xs text-slate-500">
      <ShieldCheck className="size-3.5 text-success" />
      {m.trust}
    </p>
  );
}

async function LocalizedPanel() {
  return <Panel locale={await getUiLocale()} />;
}

/** French visitors come from the Canadian pages: the panel names WHMIS (SIMDUT) instead of OSHA. */
function Panel({ locale }: { locale: UiLocale }) {
  const m = messagesFor(locale).auth;
  return (
    <div lang={locale} className="relative mx-auto w-full max-w-lg px-12 py-14">
      <p className="inline-flex items-center gap-2 border-b-[1.5px] border-current pb-0.5 text-[15px] font-semibold text-primary">
        {locale === "fr" ? m.panelBadgeCa : m.panelBadgeUs}
      </p>
      <h2 className="mt-5 font-heading text-[2.4rem] leading-[1.08] font-semibold tracking-[-0.035em] text-slate-900">
        {m.panelTitle}
        <span className="text-gradient-brand">{m.panelTitleAccent}</span>
      </h2>
      <p className="mt-4 text-[15px] leading-relaxed text-slate-500">{m.panelBody}</p>

      <div className="relative mt-10 mb-14 pb-32">
        <div className="relative aspect-[16/10] overflow-hidden rounded-3xl shadow-[0_30px_60px_-30px_rgb(15_23_42/0.3)] ring-1 ring-slate-200/70">
          <Image
            src={chairPhoto}
            alt={m.photoAlt}
            fill
            priority
            placeholder="blur"
            sizes="(min-width: 1024px) 512px, 0px"
            className="object-cover"
          />
        </div>
        <SectorMockup
          solution={SOLUTIONS[0]}
          rows={3}
          text={m.mockup}
          className="absolute inset-x-6 bottom-0"
        />
      </div>

      <ul className="space-y-5">
        {m.benefits.map(({ title, body }, i) => {
          const Icon = BENEFIT_ICONS[i];
          return (
            <li key={title} className="flex gap-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm text-primary ring-1 ring-slate-200/80">
                <Icon className="size-4" />
              </span>
              <div>
                <p className="text-[14px] font-semibold text-slate-900">{title}</p>
                <p className="mt-0.5 text-[13px] leading-relaxed text-slate-500">{body}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
