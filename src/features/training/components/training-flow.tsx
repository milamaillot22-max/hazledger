"use client";

import { useState, useTransition } from "react";
import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";

import { PictogramImage } from "@/components/marketing/ghs-pictogram";
import { Button } from "@/components/ui/button";
import type { GhsPictogram } from "@/features/sds/types";
import { completeTraining } from "@/features/training/module-actions";
import {
  contentLanguages,
  PICTOGRAM_NAMES,
  SIGNAL_WORDS,
  UI_TEXT,
  type Language,
  type ModuleContent,
} from "@/features/training/module";
import { cn } from "@/lib/utils";

type Props = {
  token: string;
  content: ModuleContent;
  practiceNotes: string | null;
  productName: string;
  clinicName: string;
  staffName: string;
  signalWord: string | null;
  pictograms: string[];
  /** The language the page opens in (French in Québec). */
  initialLanguage: Language;
};

const NATIVE_NAMES: Record<Language, string> = {
  en: "English",
  es: "Español",
  fr: "Français",
};

export function TrainingFlow(p: Props) {
  const languages = contentLanguages(p.content);
  const [lang, setLang] = useState<Language>(
    languages.includes(p.initialLanguage) ? p.initialLanguage : "en",
  );
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    p.content.en.quiz.map(() => null),
  );
  const [done, setDone] = useState(false);

  const m = p.content[lang] ?? p.content.en;
  const t = UI_TEXT[lang];
  // French typography: a non-breaking space before the colon.
  const colon = lang === "fr" ? "\u00a0:" : ":";

  if (done) {
    return (
      <div className="mt-10 rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
        <CheckCircle2 className="mx-auto size-10 text-emerald-600" />
        <p className="mt-3 text-lg font-semibold text-emerald-900">{t.done}</p>
      </div>
    );
  }

  return (
    <div className="mt-6" lang={lang}>
      <div
        role="radiogroup"
        aria-label="Language"
        className="inline-flex rounded-full bg-slate-100 p-1"
      >
        {languages.map((l) => (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={lang === l}
            lang={l}
            onClick={() => setLang(l)}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-semibold",
              lang === l
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500",
            )}
          >
            {NATIVE_NAMES[l]}
          </button>
        ))}
      </div>

      <h1 className="mt-5 text-2xl font-semibold text-slate-900">{m.title}</h1>
      <p className="mt-1 text-sm text-slate-500">
        {p.clinicName} · {p.staffName}
      </p>
      <p className="mt-4 text-[15px] text-slate-700">{t.intro}</p>
      <p className="mt-3 text-[15px] text-slate-800">{m.summary}</p>

      {(p.signalWord || p.pictograms.length > 0) && (
        <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
          {p.signalWord &&
            (p.signalWord === "Danger" || p.signalWord === "Warning") && (
              <p>
                {t.signalWord}
                {colon} <strong>{SIGNAL_WORDS[lang][p.signalWord]}</strong>
              </p>
            )}
          {p.pictograms.length > 0 && (
            <div className="mt-2">
              <p>
                {t.pictograms}
                {colon}
              </p>
              <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-2">
                {p.pictograms.map((g) => (
                  <li key={g} className="flex items-center gap-2">
                    {/^GHS0[1-9]$/.test(g) && <PictogramImage code={g as GhsPictogram} label="" className="size-10" />}
                    {PICTOGRAM_NAMES[lang][g] ?? g}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <Block title={t.hazards} items={m.hazards} tone="amber" />
      <Block title={t.signs} items={m.signs} />
      <Block title={t.protect} items={m.protect} />
      <Block title={t.emergency} items={m.emergency} tone="red" />
      {p.practiceNotes && (
        <section className="mt-6">
          <h2 className="text-base font-semibold text-slate-900">
            {t.practice}
          </h2>
          <p className="mt-1 text-[15px] whitespace-pre-line text-slate-700">
            {p.practiceNotes}
          </p>
        </section>
      )}
      <p className="mt-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-700 ring-1 ring-slate-200/70">
        {t.findSds}
      </p>

      <QuizAndSign
        token={p.token}
        lang={lang}
        quiz={m.quiz}
        answers={answers}
        setAnswers={setAnswers}
        onDone={() => setDone(true)}
      />
    </div>
  );
}

type QuizQuestion = {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
};

/** The quiz (every answer right), then the signature; shared by product trainings and the WHMIS course. */
export function QuizAndSign({
  token,
  lang,
  quiz,
  answers,
  setAnswers,
  onDone,
}: {
  token: string;
  lang: Language;
  quiz: QuizQuestion[];
  answers: (number | null)[];
  setAnswers: (update: (a: (number | null)[]) => (number | null)[]) => void;
  onDone: () => void;
}) {
  const t = UI_TEXT[lang];
  const [signature, setSignature] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const allRight = quiz.every((q, i) => answers[i] === q.answer);
  return (
    <>
      <section className="mt-8">
        <h2 className="text-base font-semibold text-slate-900">{t.quiz}</h2>
        <ol className="mt-3 space-y-5">
          {quiz.map((q, i) => {
            const picked = answers[i];
            const wrong = picked !== null && picked !== q.answer;
            return (
              <li key={i}>
                <p className="text-[15px] font-medium text-slate-900">
                  {i + 1}. {q.question}
                </p>
                <div className="mt-2 grid gap-2">
                  {q.options.map((o, j) => (
                    <button
                      key={j}
                      type="button"
                      onClick={() =>
                        setAnswers((a) => a.map((x, k) => (k === i ? j : x)))
                      }
                      className={cn(
                        "rounded-xl px-4 py-3 text-left text-[15px] ring-1",
                        picked === j &&
                          j === q.answer &&
                          "bg-emerald-50 text-emerald-900 ring-emerald-300",
                        picked === j &&
                          j !== q.answer &&
                          "bg-red-50 text-red-900 ring-red-300",
                        picked !== j &&
                          "bg-white text-slate-800 ring-slate-200",
                      )}
                    >
                      {o}
                    </button>
                  ))}
                </div>
                {wrong && (
                  <p className="mt-2 flex gap-1.5 text-sm text-red-800">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" />{" "}
                    {t.retry} {q.explanation}
                  </p>
                )}
                {picked === q.answer && (
                  <p className="mt-2 text-sm text-emerald-800">
                    {q.explanation}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      {allRight && (
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5">
          <label className="block text-sm font-medium text-slate-800">
            {t.sign}
            <input
              value={signature}
              onChange={(e) => setSignature(e.target.value)}
              autoComplete="name"
              maxLength={120}
              className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base"
            />
          </label>
          <label className="mt-3 flex items-start gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-0.5"
            />
            {t.confirm}
          </label>
          <Button
            size="xl"
            className="mt-4 w-full"
            disabled={pending || !confirmed || signature.trim().length < 2}
            onClick={() =>
              start(async () => {
                setError(null);
                const r = await completeTraining({
                  token,
                  language: lang,
                  answers: answers.map((a) => a ?? -1).filter((a) => a >= 0),
                  signature,
                  confirmed: true,
                });
                if (r.ok) onDone();
                else setError(r.error);
              })
            }
          >
            {pending && <Loader2 className="animate-spin" />} {t.submit}
          </Button>
          {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
        </section>
      )}
    </>
  );
}

function Block({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone?: "amber" | "red";
}) {
  if (items.length === 0) return null;
  return (
    <section className="mt-6">
      <h2
        className={cn(
          "text-base font-semibold",
          tone === "red"
            ? "text-red-800"
            : tone === "amber"
              ? "text-amber-800"
              : "text-slate-900",
        )}
      >
        {title}
      </h2>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] text-slate-700">
        {items.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ul>
    </section>
  );
}
