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

export const metadata: Metadata = { title: "Training" };

/** What the law asks, in one sentence, for each jurisdiction (citations in the WHMIS rule set). */
const INTRO: Record<"US" | "ON" | "BC" | "QC", string> = {
  US: "Who was trained on the chemicals in your practice, and when. OSHA requires training at initial assignment and whenever a new chemical hazard is introduced (29 CFR 1910.1200(h)).",
  ON: "Who was trained on the hazardous products in your practice, and when. Every worker exposed or likely to be exposed receives WHMIS instruction and training, and is informed of each new product's hazards (OHSA s. 42(1), O. Reg. 860, s. 6(1), 7(1)).",
  BC: "Who was trained on the hazardous products in your practice, and when. Every worker receives WHMIS education and workplace-specific training on the products they work with (OHS Regulation, s. 5.6, 5.7).",
  QC: "Who was trained on the hazardous products in your practice, and when. Each new worker, and each worker before using a new hazardous product, is trained under your training and information program (RLRQ c S-2.1, r 8.1, art. 31, 32).",
};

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
  const { clinic } = await requirePlan();
  const ca = clinic.country === "CA";
  const intro = ca ? (INTRO[clinic.state as "ON" | "BC" | "QC"] ?? INTRO.ON) : INTRO.US;
  const overview = await getTrainingOverview(clinic.id);
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">{ca ? "WHMIS training" : "HazCom training"}</h1>
          <p className="mt-1 max-w-2xl text-[15px] text-slate-600">{intro}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {ca && (
            <Button asChild>
              <Link href={routes.trainingWhmis}>
                <GraduationCap /> WHMIS course (EN / FR)
              </Link>
            </Button>
          )}
          <Button asChild variant={ca ? "outline" : "default"}>
            <Link href={routes.trainingModules}>
              <GraduationCap /> Micro-trainings ({ca ? "EN / FR" : "EN / ES"})
            </Link>
          </Button>
          <PrintButton track={false} label="Print training log" />
        </div>
      </div>
      <TrainingView
        clinicName={clinic.name}
        canEdit={clinic.role === "owner" || clinic.role === "admin"}
        overview={overview}
        today={new Date().toISOString().slice(0, 10)}
        country={clinic.country}
      />
    </>
  );
}
