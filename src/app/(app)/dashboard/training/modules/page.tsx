import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, CheckCircle2, CircleDashed, RefreshCw } from "lucide-react";

import { routes } from "@/config/site";
import { requirePlan } from "@/features/billing/server";
import { GenerateModuleButton } from "@/features/training/components/module-controls";
import {
  jurisdictionOf,
  trainingSource,
  type Jurisdiction,
} from "@/features/readiness/jurisdiction";
import { moduleOutdated } from "@/features/training/module";
import { listTrainingModules } from "@/features/training/module-queries";

export const metadata: Metadata = { title: "Micro-trainings" };

export default function TrainingModulesPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <Link
        href={routes.training}
        className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-primary"
      >
        <ArrowLeft className="size-4" /> Training
      </Link>
      <h1 className="mt-3 text-2xl font-semibold text-slate-900 sm:text-3xl">
        Micro-trainings
      </h1>
      <Suspense
        fallback={
          <div
            aria-hidden="true"
            className="mt-6 h-96 animate-pulse rounded-2xl bg-slate-100"
          />
        }
      >
        <Modules />
      </Suspense>
    </div>
  );
}

const LINK = "font-medium whitespace-nowrap text-sky-700 hover:underline";

function Intro({ j }: { j: Jurisdiction }) {
  if (j.kind === "osha") {
    return (
      <p className="mt-1 max-w-3xl text-[15px] text-slate-600">
        A 3-minute training per product, written from its confirmed SDS, in
        English and Spanish. You read and approve it once; each employee
        completes it on a phone with 3 questions and a signature, and it is
        recorded in your training log as a new-hazard training.{" "}
        <a
          href="https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.1200"
          target="_blank"
          rel="noopener noreferrer"
          className={LINK}
        >
          29 CFR 1910.1200(h)(1), (h)(3)
        </a>{" "}
        · training in a language employees understand:{" "}
        <a
          href="https://www.osha.gov/laws-regs/standardinterpretations/2010-04-28"
          target="_blank"
          rel="noopener noreferrer"
          className={LINK}
        >
          OSHA Training Standards Policy Statement, 04/28/2010
        </a>
      </p>
    );
  }
  const source = trainingSource(j);
  return (
    <p className="mt-1 max-w-3xl text-[15px] text-slate-600">
      A 3-minute WHMIS training per product, written from its confirmed SDS, in
      English and French. You read and approve it once; each worker completes it
      on a phone with 3 questions and a signature, and it is recorded in your
      training log as a new-product training.{" "}
      <a
        href={source.url}
        target="_blank"
        rel="noopener noreferrer"
        className={LINK}
      >
        {source.cite}
      </a>
    </p>
  );
}

async function Modules() {
  const { clinic } = await requirePlan();
  const canEdit = clinic.role === "owner" || clinic.role === "admin";
  const j = jurisdictionOf(clinic.country, clinic.state);
  const rows = await listTrainingModules(clinic.id);
  if (rows.length === 0) {
    return (
      <>
        <Intro j={j} />
        <p className="mt-8 text-sm text-slate-500">
          Confirm SDSs in your library first: each confirmed product gets its
          training here.
        </p>
      </>
    );
  }
  return (
    <>
      <Intro j={j} />
      <ul className="mt-6 divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white">
        {rows.map((r) => {
          const outdated =
            r.mod && moduleOutdated(r.mod, { reviewed_at: r.reviewedAt });
          return (
            <li
              key={r.sdsId}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
            >
              <div className="min-w-0">
                <p className="font-medium text-slate-900">{r.productName}</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                  {!r.mod ? (
                    "No training yet"
                  ) : outdated ? (
                    <span className="inline-flex items-center gap-1 text-amber-700">
                      <RefreshCw className="size-3.5" /> The SDS was updated:
                      write the training again
                    </span>
                  ) : r.mod.status === "approved" ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <CheckCircle2 className="size-3.5" /> Approved ·{" "}
                      {r.completed} of {r.assigned} completed
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-sky-700">
                      <CircleDashed className="size-3.5" /> Draft: read and
                      approve it
                    </span>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {r.mod && (
                  <Link
                    href={`${routes.trainingModules}/${r.mod.id}`}
                    className="text-sm font-semibold text-primary hover:underline"
                  >
                    {r.mod.status === "approved" ? "Open and assign" : "Review"}
                  </Link>
                )}
                {(!r.mod || outdated) && (
                  <GenerateModuleButton
                    sdsId={r.sdsId}
                    disabled={!canEdit}
                    label={outdated ? "Write it again" : "Write the training"}
                  />
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
