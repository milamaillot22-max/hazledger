import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GraduationCap } from "lucide-react";

import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { requirePlan } from "@/features/billing/server";
import { PrintButton } from "@/features/team-access/components/print-button";
import { TrainingView } from "@/features/training/components/training-view";
import { getTrainingOverview } from "@/features/training/queries";
import { getMessages } from "@/lib/i18n/locale";
import type { WhmisProvince } from "@/features/readiness/whmis-rules";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.training.metaTitle };
}

export default function TrainingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 print:max-w-none print:p-0">
      <Suspense fallback={<div aria-hidden="true" className="mt-6 h-96 animate-pulse rounded-2xl bg-slate-100" />}>
        <Training />
      </Suspense>
    </div>
  );
}

async function Training() {
  const [{ clinic }, { locale, t }] = await Promise.all([requirePlan(), getMessages()]);
  const m = t.training;
  const ca = clinic.country === "CA";
  const intro = ca ? (m.intro[clinic.state as WhmisProvince] ?? m.intro.ON) : m.intro.US;
  const overview = await getTrainingOverview(clinic.id);
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">{ca ? m.titleCa : m.titleUs}</h1>
          <p className="mt-1 max-w-2xl text-[15px] text-slate-600">{intro}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {ca && (
            <Button asChild>
              <Link href={routes.trainingWhmis}>
                <GraduationCap /> {m.whmisCourse}
              </Link>
            </Button>
          )}
          <Button asChild variant={ca ? "outline" : "default"}>
            <Link href={routes.trainingModules}>
              <GraduationCap /> {ca ? m.microCa : m.microUs}
            </Link>
          </Button>
          <PrintButton track={false} label={m.printLog} />
        </div>
      </div>
      <TrainingView
        clinicName={clinic.name}
        canEdit={clinic.role === "owner" || clinic.role === "admin"}
        overview={overview}
        today={new Date().toISOString().slice(0, 10)}
        country={clinic.country}
        practiceType={clinic.practiceType}
        annualRefresher={clinic.country === "US" && clinic.state === "MN"}
        t={t}
        locale={locale}
      />
    </>
  );
}
