"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";

import { PictogramImage } from "@/components/marketing/ghs-pictogram";
import type { WhmisProvince } from "@/features/readiness/whmis-rules";
import { QuizAndSign } from "@/features/training/components/training-flow";
import { UI_TEXT } from "@/features/training/module";
import { WHMIS_PICTOGRAMS, whmisCourse, type CourseLanguage } from "@/features/training/whmis-course";
import { cn } from "@/lib/utils";

type Props = {
  /** Absent in the manager's preview: the quiz shows its answers and nothing is signed. */
  token?: string;
  clinicName: string;
  staffName?: string;
  practiceNotes: string | null;
  province: WhmisProvince;
  initialLanguage: CourseLanguage;
};

const NATIVE_NAMES: Record<CourseLanguage, string> = { en: "English", fr: "Français" };
/** The SDS sections workers use most (hazards, first aid, handling, protection). */
const KEY_SECTIONS = new Set([2, 4, 7, 8]);

/** The general WHMIS course, completed by each worker on a phone (quiz and signature). */
export function WhmisCourseFlow(p: Props) {
  const [lang, setLang] = useState<CourseLanguage>(p.initialLanguage);
  const c = whmisCourse(lang, p.province);
  const [answers, setAnswers] = useState<(number | null)[]>(() => c.quiz.map(() => null));
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <div className="mt-10 rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center" lang={lang}>
        <CheckCircle2 className="mx-auto size-10 text-emerald-600" />
        <p className="mt-3 text-lg font-semibold text-emerald-900">{UI_TEXT[lang].done}</p>
      </div>
    );
  }

  return (
    <div className="mt-6" lang={lang}>
      <div role="radiogroup" aria-label="Language" className="inline-flex rounded-full bg-slate-100 p-1">
        {(["en", "fr"] as const).map((l) => (
          <button
            key={l}
            type="button"
            role="radio"
            lang={l}
            aria-checked={lang === l}
            onClick={() => setLang(l)}
            className={cn("rounded-full px-4 py-1.5 text-sm font-semibold", lang === l ? "bg-white text-slate-900 shadow-sm" : "text-slate-500")}
          >
            {NATIVE_NAMES[l]}
          </button>
        ))}
      </div>

      <h1 className="mt-5 text-2xl font-semibold text-slate-900">{c.title}</h1>
      <p className="mt-1 text-sm text-slate-500">
        {p.clinicName}
        {p.staffName && ` · ${p.staffName}`}
      </p>
      <p className="mt-4 text-[15px] text-slate-700">{c.intro}</p>

      <Section title={c.whatIs.heading}>
        {c.whatIs.text.map((x, i) => (
          <p key={i} className="mt-2">
            {x}
          </p>
        ))}
      </Section>

      <Section title={c.pictograms.heading}>
        <p className="mt-2">{c.pictograms.text}</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {WHMIS_PICTOGRAMS.map((code) => (
            <li key={code} className="flex gap-3 rounded-xl bg-white p-3 ring-1 ring-slate-200">
              <PictogramImage code={code} label={c.pictograms.items[code].name} className="size-14" />
              <span>
                <span className="block font-semibold text-slate-900">{c.pictograms.items[code].name}</span>
                <span className="mt-0.5 block text-sm text-slate-700">{c.pictograms.items[code].meaning}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">{c.pictograms.noPictogram}</p>
        <p className="mt-2 flex items-center gap-3 text-sm text-slate-600">
          <PictogramImage code="GHS09" label="" className="size-10" />
          {c.pictograms.environment}
        </p>
      </Section>

      <Section title={c.signalWords.heading}>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>{c.signalWords.danger}</li>
          <li>{c.signalWords.warning}</li>
        </ul>
      </Section>

      <Section title={c.supplierLabel.heading}>
        <p className="mt-2">{c.supplierLabel.text}</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          {c.supplierLabel.items.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ol>
        <p className="mt-2">{c.supplierLabel.languages}</p>
      </Section>

      <Section title={c.workplaceLabel.heading}>
        <p className="mt-2">{c.workplaceLabel.text}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {c.workplaceLabel.when.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ul>
        <p className="mt-3">{c.workplaceLabel.contains}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {c.workplaceLabel.items.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ul>
        <p className="mt-2 text-sm text-slate-600">{c.workplaceLabel.exception}</p>
      </Section>

      <Section title={c.sds.heading}>
        <p className="mt-2">{c.sds.text}</p>
        <ol className="mt-3 divide-y divide-slate-100 rounded-xl bg-white ring-1 ring-slate-200">
          {c.sds.sections.map((s, i) => (
            <li key={i} className={cn("flex gap-3 px-3 py-2", KEY_SECTIONS.has(i + 1) && "bg-sky-50/70")}>
              <span className="w-6 shrink-0 text-right font-semibold text-slate-500 tabular-nums">{i + 1}</span>
              <span>
                <span className="font-medium text-slate-900">{s.title}</span>
                <span className="block text-sm text-slate-600">{s.what}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-sm text-slate-600">{c.sds.optional}</p>
        <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700 ring-1 ring-slate-200/70">{c.sds.where}</p>
      </Section>

      {p.practiceNotes && (
        <Section title={c.practice.heading}>
          <p className="mt-2">{c.practice.text}</p>
          <p className="mt-2 whitespace-pre-line">{p.practiceNotes}</p>
        </Section>
      )}

      {p.token ? (
        <QuizAndSign token={p.token} lang={lang} quiz={c.quiz} answers={answers} setAnswers={setAnswers} onDone={() => setDone(true)} />
      ) : (
        <Section title={UI_TEXT[lang].quiz}>
          <ol className="mt-2 space-y-3">
            {c.quiz.map((q, i) => (
              <li key={i}>
                <p className="font-medium text-slate-900">
                  {i + 1}. {q.question}
                </p>
                <ul className="mt-1 pl-4 text-sm">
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
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-7 text-[15px] text-slate-700">
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      {children}
    </section>
  );
}
