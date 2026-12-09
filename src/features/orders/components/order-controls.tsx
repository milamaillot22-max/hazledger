"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, Undo2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { acceptOrderSuggestions, decideOrderItems, linkOrderItem } from "@/features/orders/actions";
import { messagesFor, type UiLocale } from "@/lib/i18n/messages";

function useAction(locale: UiLocale) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) setError(r.error ?? messagesFor(locale).orders.controls.failed);
    });
  return { pending, error, run };
}

export function DecisionButtons({
  id,
  disabled,
  locale = "en",
  ca = false,
}: {
  id: string;
  disabled?: boolean;
  locale?: UiLocale;
  ca?: boolean;
}) {
  const { pending, error, run } = useAction(locale);
  const m = messagesFor(locale).orders;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" disabled={disabled || pending} onClick={() => run(() => decideOrderItems({ ids: [id], decision: "needs_sds" }))}>
        {ca ? m.controls.needsSdsCa : m.controls.needsSds}
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={disabled || pending}
        onClick={() => run(() => decideOrderItems({ ids: [id], decision: "not_hazardous" }))}
      >
        {ca ? m.notHazardousCa : m.notHazardous}
      </Button>
      {pending && <Loader2 className="size-4 animate-spin text-slate-400" />}
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}

export function UndoDecision({ id, disabled, locale = "en" }: { id: string; disabled?: boolean; locale?: UiLocale }) {
  const { pending, run } = useAction(locale);
  return (
    <button
      type="button"
      disabled={disabled || pending}
      onClick={() => run(() => decideOrderItems({ ids: [id], decision: null }))}
      className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-primary disabled:opacity-50"
    >
      <Undo2 className="size-3.5" /> {messagesFor(locale).orders.controls.change}
    </button>
  );
}

export function AcceptSuggestions({ count, disabled, locale = "en" }: { count: number; disabled?: boolean; locale?: UiLocale }) {
  const { pending, error, run } = useAction(locale);
  return (
    <div className="flex items-center gap-2">
      <Button size="sm" variant="outline" disabled={disabled || pending || count === 0} onClick={() => run(acceptOrderSuggestions)}>
        {pending ? <Loader2 className="animate-spin" /> : <Check />} {messagesFor(locale).orders.controls.accept(count)}
      </Button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}

export function LinkSds({
  id,
  options,
  disabled,
  locale = "en",
}: {
  id: string;
  options: { id: string; name: string }[];
  disabled?: boolean;
  locale?: UiLocale;
}) {
  const { pending, error, run } = useAction(locale);
  const m = messagesFor(locale).orders.controls;
  if (options.length === 0) return null;
  return (
    <label className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
      {m.alreadyIn}
      <select
        defaultValue=""
        disabled={disabled || pending}
        onChange={(e) => e.target.value && run(() => linkOrderItem({ id, sdsId: e.target.value }))}
        className="h-7 max-w-56 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700"
      >
        <option value="">{m.chooseSds}</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
      {pending && <Loader2 className="size-3.5 animate-spin text-slate-400" />}
      {error && <span className="text-red-600">{error}</span>}
    </label>
  );
}
