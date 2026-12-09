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

export const metadata: Metadata = { title: "HazCom training" };

export default function TrainingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 print:max-w-none print:p-0">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">HazCom training</h1>
          <p className="mt-1 max-w-2xl text-[15px] text-slate-600">
            Who was trained on the chemicals in your practice, and when. OSHA requires training at initial assignment
            and whenever a new chemical hazard is introduced (29 CFR 1910.1200(h)).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <Button asChild>
            <Link href={routes.trainingModules}>
              <GraduationCap /> Micro-trainings (EN / ES)
            </Link>
          </Button>
          <PrintButton track={false} label="Print training log" />
        </div>
      </div>
      <Suspense fallback={<div aria-hidden="true" className="mt-6 h-96 animate-pulse rounded-2xl bg-slate-100" />}>
        <Training />
      </Suspense>
    </div>
  );
}

async function Training() {
  const { clinic } = await requirePlan();
  const overview = await getTrainingOverview(clinic.id);
  return (
    <TrainingView
      clinicName={clinic.name}
      canEdit={clinic.role === "owner" || clinic.role === "admin"}
      overview={overview}
      today={new Date().toISOString().slice(0, 10)}
    />
  );
}
