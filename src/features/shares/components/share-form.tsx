"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, Copy, Link2, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Messages } from "@/lib/i18n/messages";

import { createShare, type ShareFormState } from "../actions";
import { SHARE_DAYS } from "../share";

type M = Messages["share"];

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? <Loader2 data-icon="inline-start" className="animate-spin" /> : <Link2 data-icon="inline-start" />}
      {label}
    </Button>
  );
}

export function ShareForm({ m }: { m: Pick<M, "labelField" | "labelPlaceholder" | "daysField" | "create"> & { days: string[] } }) {
  const [state, action] = useActionState<ShareFormState, FormData>(createShare, { status: "idle" });
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.status === "ok") ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="flex flex-wrap items-end gap-3">
      <div className="min-w-56 flex-1 space-y-1.5">
        <Label htmlFor="share-label" className="text-slate-700">
          {m.labelField}
        </Label>
        <Input id="share-label" name="label" required maxLength={80} autoComplete="off" placeholder={m.labelPlaceholder} className="h-10 bg-white" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="share-days" className="text-slate-700">
          {m.daysField}
        </Label>
        <select
          id="share-days"
          name="days"
          defaultValue="14"
          className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none"
        >
          {SHARE_DAYS.map((d, i) => (
            <option key={d} value={d}>
              {m.days[i]}
            </option>
          ))}
        </select>
      </div>
      <Submit label={m.create} />
      {state.status === "error" ? (
        <p role="alert" className="flex w-full items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
          <AlertCircle className="size-4 shrink-0" />
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

export function CopyShareLink({ url, label, copiedLabel }: { url: string; label: string; copiedLabel: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={async () => {
        await navigator.clipboard.writeText(url);
        setCopied(true);
      }}
    >
      <Copy data-icon="inline-start" />
      {copied ? copiedLabel : label}
    </Button>
  );
}
