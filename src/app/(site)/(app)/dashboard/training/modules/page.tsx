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
import { getMessages } from "@/lib/i18n/locale";
import type { Messages } from "@/lib/i18n/messages";

// The AI call (Claude reads the document or writes the training) runs in this page's server action.
export const maxDuration = 120;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.modules.metaTitle };
}

export default async function TrainingModulesPage() {
  const { t } = await getMessages();
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <Link
        href={routes.training}
        className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-primary"
      >
        <ArrowLeft className="size-4" /> {t.modules.back}
      </Link>
      <h1 className="mt-3 text-2xl font-semibold text-slate-900 sm:text-3xl">
        {t.modules.title}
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

function Intro({ j, t }: { j: Jurisdiction; t: Messages }) {
  const m = t.modules;
  if (j.kind === "osha") {
    return (
      <p className="mt-1 max-w-3xl text-[15px] text-slate-600">
        {m.introUs}{" "}
        <a
          href="https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.1200"
          target="_blank"
          rel="noopener noreferrer"
          className={LINK}
        >
          29 CFR 1910.1200(h)(1), (h)(3)
        </a>{" "}
        · {m.languageNoteUs}{" "}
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
      {m.introCa}{" "}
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
  const [{ clinic }, { locale, t }] = await Promise.all([requirePlan(), getMessages()]);
  const m = t.modules;
  const canEdit = clinic.role === "owner" || clinic.role === "admin";
  const j = jurisdictionOf(clinic.country, clinic.state);
  const rows = await listTrainingModules(clinic.id);
  if (rows.length === 0) {
    return (
      <>
        <Intro j={j} t={t} />
        <p className="mt-8 text-sm text-slate-500">{m.confirmFirst}</p>
      </>
    );
  }
  return (
    <>
      <Intro j={j} t={t} />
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
                    m.noTraining
                  ) : outdated ? (
                    <span className="inline-flex items-center gap-1 text-amber-700">
                      <RefreshCw className="size-3.5" /> {m.outdated}
                    </span>
                  ) : r.mod.status === "approved" ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <CheckCircle2 className="size-3.5" />{" "}
                      {m.approvedCount(r.completed, r.assigned)}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-sky-700">
                      <CircleDashed className="size-3.5" /> {m.draft}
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
                    {r.mod.status === "approved" ? m.openAssign : m.review}
                  </Link>
                )}
                {(!r.mod || outdated) && (
                  <GenerateModuleButton
                    sdsId={r.sdsId}
                    disabled={!canEdit}
                    label={outdated ? m.writeAgain : m.write}
                    locale={locale}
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
