"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, ArrowRight, Loader2, MailCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { routes, siteConfig } from "@/config/site";
import {
  sendMagicLink,
  signInWithGoogle,
  type MagicLinkState,
} from "@/features/auth/actions";
import { GoogleIcon } from "@/features/auth/google-icon";
import { messagesFor, type Messages, type UiLocale } from "@/lib/i18n/messages";

type Mode = "login" | "signup";

export function AuthForm({ mode, locale = "en" }: { mode: Mode; locale?: UiLocale }) {
  const m = messagesFor(locale).auth;
  // Remounting the form resets the action state ("use a different email").
  const [formKey, setFormKey] = useState(0);
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? routes.dashboard;
  const urlError = m.urlErrors[searchParams.get("error") ?? ""];
  const prefillEmail = searchParams.get("email") ?? undefined;
  const source = searchParams.get("source") ?? undefined;
  const plan = searchParams.get("plan") ?? undefined;
  const billing = searchParams.get("billing") ?? undefined;

  return (
    <EmailFlow
      key={formKey}
      mode={mode}
      m={m}
      locale={locale}
      next={next}
      urlError={urlError}
      prefillEmail={prefillEmail}
      source={source}
      plan={plan}
      billing={billing}
      onReset={() => setFormKey((k) => k + 1)}
    />
  );
}

function EmailFlow({
  mode,
  m,
  locale,
  next,
  urlError,
  prefillEmail,
  source,
  plan,
  billing,
  onReset,
}: {
  mode: Mode;
  m: Messages["auth"];
  locale: UiLocale;
  next: string;
  urlError?: string;
  prefillEmail?: string;
  source?: string;
  plan?: string;
  billing?: string;
  onReset: () => void;
}) {
  const [state, formAction] = useActionState<MagicLinkState, FormData>(
    sendMagicLink,
    { status: "idle" }
  );
  const copy =
    mode === "login" ? m.login : { ...m.signup, subtitle: m.signup.subtitle(siteConfig.trialDays) };

  if (state.status === "sent") {
    return <CheckInbox email={state.email} onReset={onReset} m={m} />;
  }

  const error = state.status === "error" ? state.message : urlError;

  return (
    <div>
      <h1 className="text-2xl font-semibold text-slate-900">{copy.title}</h1>
      <p className="mt-2 text-[15px] text-slate-600">{copy.subtitle}</p>

      {error ? (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2.5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <p>{error}</p>
        </div>
      ) : null}

      {siteConfig.googleSignIn ? (
        <>
          <form action={signInWithGoogle} className="mt-8">
            <input type="hidden" name="next" value={next} />
            <GoogleButton label={m.google} />
          </form>

          <div className="my-7 flex items-center gap-3 text-xs font-medium text-slate-400">
            <span className="h-px flex-1 bg-slate-200" />
            {m.orEmail}
            <span className="h-px flex-1 bg-slate-200" />
          </div>
        </>
      ) : null}

      <form action={formAction} className={siteConfig.googleSignIn ? "space-y-5" : "mt-8 space-y-5"} noValidate>
        <input type="hidden" name="next" value={next} />
        <input type="hidden" name="lang" value={locale} />
        {source ? <input type="hidden" name="source" value={source} /> : null}
        {plan ? <input type="hidden" name="plan" value={plan} /> : null}
        {billing ? <input type="hidden" name="billing" value={billing} /> : null}
        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-slate-700">{m.workEmail}</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder={m.emailPlaceholder}
            defaultValue={state.status === "error" ? state.email : prefillEmail}
            aria-invalid={state.status === "error" || undefined}
            className="h-12 rounded-xl border-slate-200 bg-white px-4 text-[15px] shadow-xs placeholder:text-slate-400 focus-visible:border-primary focus-visible:ring-sky-100"
            required
            autoFocus
          />
        </div>
        <SubmitButton label={copy.cta} sending={m.sending} />
      </form>

      {mode === "signup" ? (
        <p className="mt-4 text-center text-xs leading-relaxed text-slate-500">
          {m.agreePrefix(siteConfig.name)}
          <Link href={locale === "fr" ? routes.termsFr : routes.terms} className="underline underline-offset-2 hover:text-slate-700">
            {m.terms}
          </Link>
          {m.and}
          <Link href={locale === "fr" ? routes.privacyFr : routes.privacy} className="underline underline-offset-2 hover:text-slate-700">
            {m.privacy}
          </Link>
          .
        </p>
      ) : null}

      <p className="mt-8 border-t border-slate-100 pt-6 text-center text-sm text-slate-600">
        {mode === "signup" ? m.haveAccount : m.newTo(siteConfig.name)}
        <Link
          href={mode === "signup" ? routes.login : routes.signup}
          className="font-semibold text-primary underline-offset-4 hover:underline"
        >
          {mode === "signup" ? m.signIn : m.startTrial}
        </Link>
      </p>
    </div>
  );
}

function GoogleButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="outline"
      size="xl"
      disabled={pending}
      className="w-full border-slate-200 bg-white font-medium text-slate-700 shadow-xs hover:bg-slate-50"
    >
      {pending ? (
        <Loader2 data-icon="inline-start" className="animate-spin" />
      ) : (
        <GoogleIcon className="size-4" />
      )}
      {label}
    </Button>
  );
}

function SubmitButton({ label, sending }: { label: string; sending: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="xl" disabled={pending} className="w-full">
      {pending ? (
        <>
          <Loader2 data-icon="inline-start" className="animate-spin" />
          {sending}
        </>
      ) : (
        <>
          {label}
          <ArrowRight data-icon="inline-end" />
        </>
      )}
    </Button>
  );
}

function CheckInbox({ email, onReset, m }: { email: string; onReset: () => void; m: Messages["auth"] }) {
  return (
    <div role="status" aria-live="polite">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-success-soft ring-1 ring-emerald-100">
        <MailCheck className="size-6 text-success" />
      </span>
      <h1 className="mt-6 text-2xl font-semibold text-slate-900">{m.checkInbox}</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
        {m.sentTo} <span className="font-semibold text-slate-900">{email}</span>
        {m.expires}
      </p>
      <div className="mt-8 rounded-xl bg-brand-soft p-4 text-sm leading-relaxed text-sky-900 ring-1 ring-sky-100">
        {m.notThere}
      </div>
      <Button
        type="button"
        variant="ghost"
        size="lg"
        onClick={onReset}
        className="mt-6 -ml-2.5 text-muted-foreground"
      >
        {m.differentEmail}
      </Button>
    </div>
  );
}

/** Static placeholder shown in the prerendered shell while search params resolve. */
export function AuthFormSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse">
      <div className="h-7 w-2/3 rounded-md bg-slate-200/70" />
      <div className="mt-3 h-4 w-5/6 rounded bg-slate-200/60" />
      <div className="mt-8 h-12 rounded-xl bg-slate-100" />
      <div className="my-6 h-px bg-border" />
      <div className="h-4 w-24 rounded bg-slate-200/60" />
      <div className="mt-2 h-12 rounded-xl bg-slate-100" />
      <div className="mt-5 h-12 rounded-xl bg-slate-200/70" />
    </div>
  );
}
