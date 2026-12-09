import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, CheckCircle2 } from "lucide-react";

import { routes } from "@/config/site";
import { requirePlan } from "@/features/billing/server";
import { ApproveModule, AssignModule, GenerateModuleButton, WithdrawLink } from "@/features/training/components/module-controls";
import { jurisdictionOf, trainingSource } from "@/features/readiness/jurisdiction";
import { assignmentOpen, contentLanguages, LANGUAGE_NAMES, moduleOutdated, UI_TEXT, type Language, type ModuleLanguage } from "@/features/training/module";
import { getTrainingModule } from "@/features/training/module-queries";

export const metadata: Metadata = { title: "Micro-training" };

export default function TrainingModulePage({ params }: PageProps<"/dashboard/training/modules/[id]">) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Link href={routes.trainingModules} className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-primary">
        <ArrowLeft className="size-4" /> Micro-trainings
      </Link>
      <Suspense fallback={<div aria-hidden="true" className="mt-6 h-96 animate-pulse rounded-2xl bg-slate-100" />}>
        <Module params={params} />
      </Suspense>
    </div>
  );
}

/** US clinics read MM/DD/YYYY; Canadian clinics read YYYY-MM-DD, unambiguous in English and French. */
function formatDate(iso: string, country: string) {
  if (country === "CA") return iso.slice(0, 10);
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${m}/${d}/${y}`;
}

async function Module({ params }: { params: PageProps<"/dashboard/training/modules/[id]">["params"] }) {
  const { id } = await params;
  const { clinic } = await requirePlan();
  const canEdit = clinic.role === "owner" || clinic.role === "admin";
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const data = await getTrainingModule(clinic.id, id);
  if (!data || !data.sds) notFound();
  const { mod, sds, staff, assignments } = data;
  const outdated = moduleOutdated(mod, sds);
  const approved = mod.status === "approved";
  const today = new Date().toISOString().slice(0, 10);
  const active = staff.filter((s) => !s.left_on || s.left_on > today);
  const doneBy = new Set(assignments.filter((a) => a.completed_at).map((a) => a.staff_member_id));
  const name = new Map(staff.map((s) => [s.id, s.full_name]));
  const usDate = (iso: string) => formatDate(iso, clinic.country);
  const j = jurisdictionOf(clinic.country, clinic.state);
  const languages = contentLanguages(mod.content);

  return (
    <>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">{sds.product_name}</h1>
          <p className="mt-1 text-sm text-slate-500">
            Written from the SDS confirmed on {usDate(mod.sds_reviewed_at)} ·{" "}
            {approved ? `approved ${usDate(mod.approved_at!)}` : "draft, not yet shown to employees"}
          </p>
        </div>
        {canEdit && <GenerateModuleButton sdsId={sds.id} label="Write it again" />}
      </div>

      {outdated && (
        <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          This product&apos;s SDS was reviewed again after this training was written. Write it again so it matches the current SDS.
        </p>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {languages.map((l) => (
          <Preview key={l} lang={l} m={mod.content[l]!} />
        ))}
      </div>

      <section className="mt-8 rounded-2xl border border-slate-200/80 bg-white p-5">
        <h2 className="text-lg font-semibold text-slate-900">{approved ? "Approved" : "Approve"}</h2>
        <p className="mt-1 text-sm text-slate-600">
          Check that both versions match the SDS and your practice. Add your own procedures below (where the product is used,
          who to tell, where the eyewash is):{" "}
          {j.kind === "osha" ? (
            "they are part of what employees must learn under 29 CFR 1910.1200(h)(3)(iii)."
          ) : (
            <>
              workplace-specific procedures are part of the training your province requires (
              <a href={trainingSource(j).url} target="_blank" rel="noopener noreferrer" className="font-medium text-sky-700 hover:underline">
                {trainingSource(j).cite}
              </a>
              ).
              {j.province === "QC" &&
                " Write them in French: training documents produced for your staff are in French (Charter of the French language, CQLR c C-11, s. 41)."}
            </>
          )}
        </p>
        <div className="mt-4">
          <ApproveModule id={mod.id} notes={mod.practice_notes ?? ""} approved={approved} disabled={!canEdit || outdated} />
        </div>
      </section>

      {approved && !outdated && (
        <section className="mt-8 rounded-2xl border border-slate-200/80 bg-white p-5">
          <h2 className="text-lg font-semibold text-slate-900">Assign to employees</h2>
          <p className="mt-1 text-sm text-slate-600">Each person gets a private link. Completing it records a new-hazard training in your training log.</p>
          <div className="mt-4">
            <AssignModule
              moduleId={mod.id}
              staff={active.map((s) => ({ id: s.id, name: s.full_name, suggested: !doneBy.has(s.id) }))}
              disabled={!canEdit}
            />
          </div>
        </section>
      )}

      {assignments.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900">Links sent</h2>
          <ul className="mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white text-sm">
            {assignments.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                <span className="font-medium text-slate-800">{name.get(a.staff_member_id) ?? "Former employee"}</span>
                {a.completed_at ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <CheckCircle2 className="size-4" /> Completed {usDate(a.completed_at)} ({LANGUAGE_NAMES[a.language as Language] ?? a.language}, quiz {a.quiz_correct}/{a.quiz_total})
                  </span>
                ) : assignmentOpen(a) ? (
                  <span className="flex items-center gap-3 text-slate-500">
                    Open until {usDate(a.expires_at)} {canEdit && <WithdrawLink id={a.id} />}
                  </span>
                ) : (
                  <span className="text-slate-400">Expired {usDate(a.expires_at)}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

const NATIVE_NAMES: Record<Language, string> = { en: "English", es: "Español", fr: "Français" };

function Preview({ lang, m }: { lang: Language; m: ModuleLanguage }) {
  const list = (title: string, items: string[]) =>
    items.length > 0 && (
      <div className="mt-3">
        <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">{title}</p>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">
          {items.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ul>
      </div>
    );
  const t = UI_TEXT[lang];
  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-5" lang={lang}>
      <p className="text-xs font-semibold text-primary">{NATIVE_NAMES[lang]}</p>
      <h3 className="mt-1 text-base font-semibold text-slate-900">{m.title}</h3>
      <p className="mt-1 text-sm text-slate-700">{m.summary}</p>
      {list(t.hazards, m.hazards)}
      {list(t.signs, m.signs)}
      {list(t.protect, m.protect)}
      {list(t.emergency, m.emergency)}
      <div className="mt-3">
        <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">{t.quiz}</p>
        <ol className="mt-1 space-y-2 text-sm text-slate-700">
          {m.quiz.map((q, i) => (
            <li key={i}>
              <p className="font-medium">
                {i + 1}. {q.question}
              </p>
              <ul className="mt-0.5 pl-4">
                {q.options.map((o, j) => (
                  <li key={j} className={j === q.answer ? "font-semibold text-emerald-700" : ""}>
                    {j === q.answer ? "✓ " : "· "}
                    {o}
                  </li>
                ))}
              </ul>
              <p className="text-xs text-slate-500">{q.explanation}</p>
            </li>
          ))}
        </ol>
      </div>
    </article>
  );
}
