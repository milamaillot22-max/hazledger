"use client";

import { useActionState } from "react";

import { cn } from "@/lib/utils";

import { answerReadinessCheck, type AnswerState } from "../actions";

type Option = { value: "yes" | "no" | "na"; label: string };

/** Yes / No (/ Not applicable) for one check. The current answer is highlighted. */
export function AnswerButtons({
  ruleId,
  current,
  options,
  disabled,
}: {
  ruleId: string;
  current: "yes" | "no" | "na" | null;
  options: Option[];
  disabled?: boolean;
}) {
  const [state, action, pending] = useActionState<AnswerState, FormData>(answerReadinessCheck, { status: "idle" });
  return (
    <form action={action} className="flex flex-wrap items-center gap-2 print:hidden">
      <input type="hidden" name="rule_id" value={ruleId} />
      {options.map((o) => (
        <button
          key={o.value}
          type="submit"
          name="answer"
          value={o.value}
          disabled={disabled || pending}
          aria-pressed={current === o.value}
          className={cn(
            "h-9 rounded-md border px-3.5 text-sm font-medium transition-colors disabled:opacity-60",
            current === o.value
              ? o.value === "no"
                ? "border-amber-300 bg-amber-50 text-amber-800"
                : "border-emerald-300 bg-emerald-50 text-emerald-800"
              : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
          )}
        >
          {o.label}
        </button>
      ))}
      {state.status === "error" && (
        <p role="alert" className="text-sm text-red-700">
          {state.message}
        </p>
      )}
    </form>
  );
}
