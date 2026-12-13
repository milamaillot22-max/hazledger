"use client";

import Link from "next/link";
import { useActionState, useRef } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, AlertTriangle, BookOpen, CheckCircle2, HelpCircle, Loader2, Send, Siren } from "lucide-react";

import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { askAction, type AskState } from "@/features/assistant/actions";
import { MAX_QUESTION } from "@/features/assistant/context";
import { messagesFor, type UiLocale } from "@/lib/i18n/messages";

const TONE: Record<string, { box: string; icon: React.ReactNode }> = {
  answered: { box: "border-emerald-200 bg-white", icon: <CheckCircle2 className="size-4 text-emerald-600" /> },
  partial: { box: "border-amber-200 bg-white", icon: <AlertTriangle className="size-4 text-amber-600" /> },
  not_in_sds: { box: "border-slate-200 bg-white", icon: <HelpCircle className="size-4 text-slate-500" /> },
  emergency: { box: "border-red-300 bg-red-50/60", icon: <Siren className="size-4 text-red-600" /> },
  off_topic: { box: "border-slate-200 bg-white", icon: <HelpCircle className="size-4 text-slate-500" /> },
};

function SendButton({ label, busy }: { label: string; busy: string }) {
  const { pending } = useFormStatus();
  return (
    <div className="flex items-center gap-3">
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? <Loader2 data-icon="inline-start" className="animate-spin" /> : <Send data-icon="inline-start" />}
        {label}
      </Button>
      {pending ? <span className="text-sm text-slate-500" role="status">{busy}</span> : null}
    </div>
  );
}

export function AskBox({ locale = "en" }: { locale?: UiLocale }) {
  const m = messagesFor(locale).ask;
  const [state, action] = useActionState<AskState, FormData>(askAction, { status: "idle" });
  const box = useRef<HTMLTextAreaElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const question = state.status === "idle" ? "" : state.question;

  return (
    <div className="space-y-6">
      <form ref={form} action={action} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-lg shadow-slate-200/50">
        <label htmlFor="ask-question" className="text-sm font-semibold text-slate-900">{m.label}</label>
        <textarea
          ref={box}
          id="ask-question"
          name="question"
          required
          minLength={3}
          maxLength={MAX_QUESTION}
          rows={3}
          defaultValue={question}
          key={question}
          placeholder={m.placeholder}
          className="mt-2 w-full resize-y rounded-xl border border-slate-200 px-3.5 py-2.5 text-[15px] shadow-xs outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-sky-100"
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) form.current?.requestSubmit();
          }}
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <SendButton label={m.send} busy={m.thinking} />
        </div>
        <div className="mt-4">
          <p className="text-xs font-medium text-slate-500">{m.tryOne}</p>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {m.examples.map((ex) => (
              <button
                key={ex}
                type="button"
                className="rounded-full bg-slate-50 px-3 py-1 text-sm text-slate-700 ring-1 ring-slate-200 hover:bg-brand-soft hover:text-sky-800"
                onClick={() => {
                  if (box.current) box.current.value = ex;
                  form.current?.requestSubmit();
                }}
              >
                {ex}
              </button>
            ))}
          </div>
        </div>
      </form>

      {state.status === "error" ? (
        <p role="alert" className="flex items-center gap-1.5 text-sm text-red-700">
          <AlertCircle className="size-4" /> {state.message}
        </p>
      ) : null}

      {state.status === "answer" ? (
        <section aria-live="polite" className={`rounded-2xl border p-5 ${TONE[state.answer.status]?.box ?? ""}`}>
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            {TONE[state.answer.status]?.icon}
            {m.status[state.answer.status]}
          </p>
          <div className="mt-2 text-[15px] leading-relaxed whitespace-pre-line text-slate-800">{state.answer.answer}</div>
          {state.answer.gaps ? (
            <p className="mt-3 text-sm text-slate-600">
              <span className="font-medium">{m.gaps}{locale === "fr" ? "\u00a0: " : ": "}</span>
              {state.answer.gaps}
            </p>
          ) : null}
          {state.sources.length > 0 ? (
            <div className="mt-4 border-t border-slate-100 pt-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                <BookOpen className="size-3.5" /> {m.sources}
              </p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {state.sources.map((s) => (
                  <li key={s.id}>
                    <Link
                      href={`${routes.sdsLibrary}/${s.id}`}
                      className="inline-flex rounded-lg bg-slate-50 px-2.5 py-1 text-sm text-slate-700 ring-1 ring-slate-200 hover:text-primary"
                    >
                      {s.product_name ?? "SDS"} · {s.sections.length ? m.sections(s.sections.join(", ")) : m.headerOnly}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}
      <p className="text-xs text-slate-500">{m.disclaimer}</p>
    </div>
  );
}
