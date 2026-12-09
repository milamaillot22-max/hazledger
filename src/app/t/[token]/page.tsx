import type { Metadata } from "next";
import { Suspense } from "react";
import { GraduationCap } from "lucide-react";

import { LogoMark } from "@/components/brand/logo";
import { siteConfig } from "@/config/site";
import { TrainingFlow } from "@/features/training/components/training-flow";
import { UI_TEXT } from "@/features/training/module";
import { getPublicTraining } from "@/features/training/module-queries";

export const metadata: Metadata = {
  title: "HazCom training",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** Login-free micro-training opened from an employee's private link. */
export default function PublicTrainingPage({ params }: PageProps<"/t/[token]">) {
  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto max-w-2xl px-4 pt-6 pb-16">
        <Suspense fallback={<div aria-hidden="true" className="mt-6 h-96 animate-pulse rounded-2xl bg-slate-100" />}>
          <Training params={params} />
        </Suspense>
        <footer className="mt-12 flex items-center justify-center gap-1.5 text-xs text-slate-400">
          <LogoMark className="size-4" />
          {siteConfig.name} · OSHA HazCom 29 CFR 1910.1200(h)
        </footer>
      </div>
    </div>
  );
}

async function Training({ params }: { params: PageProps<"/t/[token]">["params"] }) {
  const { token } = await params;
  const training = await getPublicTraining(token);
  if (!training) {
    return (
      <div className="mt-16 rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-lg shadow-slate-200/50">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
          <GraduationCap className="size-6" />
        </span>
        <p className="mt-4 text-[15px] text-slate-700">{UI_TEXT.en.expired}</p>
        <p className="mt-2 text-[15px] text-slate-700" lang="es">
          {UI_TEXT.es.expired}
        </p>
      </div>
    );
  }
  return <TrainingFlow token={token} {...training} />;
}
