import type { Metadata } from "next";
import { Suspense } from "react";

import { AskBox } from "@/features/assistant/components/ask-box";
import { requirePlan } from "@/features/billing/server";
import { getMessages } from "@/lib/i18n/locale";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.ask.metaTitle };
}

export const maxDuration = 120;

export default async function AskPage() {
  const { t } = await getMessages();
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">{t.ask.title}</h1>
      <p className="mt-2 max-w-2xl text-[15px] text-slate-600">{t.ask.intro}</p>
      <div className="mt-8">
        <Suspense fallback={<div className="h-48 animate-pulse rounded-2xl bg-slate-100" />}>
          <Box />
        </Suspense>
      </div>
    </div>
  );
}

async function Box() {
  const [, { locale }] = await Promise.all([requirePlan(), getMessages()]);
  return <AskBox locale={locale} />;
}
