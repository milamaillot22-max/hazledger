"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, Copy, Loader2, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { inviteColleague, type InviteState } from "../actions";
import { teamMessages, type TeamLocale } from "../messages";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending}>
      {pending ? <Loader2 data-icon="inline-start" className="animate-spin" /> : <Send data-icon="inline-start" />}
      {label}
    </Button>
  );
}

export function CopyLinkButton({ link, locale }: { link: string; locale: TeamLocale }) {
  const m = teamMessages(locale);
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={async () => {
        await navigator.clipboard.writeText(link);
        setCopied(true);
      }}
    >
      <Copy data-icon="inline-start" />
      {copied ? m.copied : m.copyLink}
    </Button>
  );
}

export function InviteForm({ locale }: { locale: TeamLocale }) {
  const m = teamMessages(locale);
  const [state, action] = useActionState<InviteState, FormData>(inviteColleague, { status: "idle" });
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.status === "ok") ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="invite-email" className="text-slate-700">
          {m.emailLabel}
        </Label>
        <Input
          id="invite-email"
          name="email"
          type="email"
          required
          maxLength={320}
          autoComplete="off"
          placeholder={m.emailPlaceholder}
          className="h-11 max-w-md rounded-xl border-slate-200 bg-white px-3.5 text-[15px]"
        />
        <p className="text-sm text-slate-500">{m.inviteHelp}</p>
      </div>
      {state.status !== "idle" && state.message ? (
        <div
          role={state.status === "ok" ? "status" : "alert"}
          className={
            state.status === "ok"
              ? "space-y-2 rounded-xl bg-brand-soft px-3 py-2 text-sm text-sky-800"
              : "rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800"
          }
        >
          <p className="flex items-center gap-2">
            {state.status === "ok" ? <CheckCircle2 className="size-4 shrink-0" /> : <AlertCircle className="size-4 shrink-0" />}
            {state.message}
          </p>
          {state.link ? (
            <div className="flex flex-wrap items-center gap-2">
              <code className="max-w-full truncate rounded bg-white px-2 py-1 text-xs text-slate-700">{state.link}</code>
              <CopyLinkButton link={state.link} locale={locale} />
            </div>
          ) : null}
        </div>
      ) : null}
      <Submit label={m.send} />
    </form>
  );
}
