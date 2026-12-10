import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Check } from "lucide-react";

import { routes } from "@/config/site";
import { OnboardingForm } from "@/features/clinics/onboarding-form";
import { CANADA_SIGNUP_OPEN } from "@/features/clinics/constants";
import { openInvitationsFor } from "@/features/team/queries";
import { teamMessages } from "@/features/team/messages";
import { getActiveClinic, requireUser } from "@/lib/auth/dal";
import { getMessages } from "@/lib/i18n/locale";
import type { Messages } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";

const STEP_STATES = ["done", "current", "todo"] as const;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.onboarding.metaTitle };
}

export default function OnboardingPage({ searchParams }: PageProps<"/onboarding">) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <Suspense fallback={<HeaderSkeleton />}>
        <Header />
      </Suspense>

      <div className="mt-10 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-lg shadow-slate-200/50 sm:p-10">
        <Suspense fallback={<FormSkeleton />}>
          <OnboardingGate searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function Header() {
  const { locale, t } = await getMessages();
  return (
    <div lang={locale}>
      <StepsHeader m={t.onboarding} />
    </div>
  );
}

function StepsHeader({ m }: { m: Messages["onboarding"] }) {
  return (
    <>
      <ol className="flex items-center gap-2 text-sm" aria-label={m.progress}>
        {m.steps.map((label, i) => {
          const state = STEP_STATES[i];
          return (
            <li key={label} className="flex items-center gap-2">
              <span
                className={cn(
                  "flex size-6 items-center justify-center rounded-full text-xs font-semibold",
                  state === "done" && "bg-success text-white",
                  state === "current" && "bg-primary text-white ring-4 ring-sky-100",
                  state === "todo" && "bg-white text-slate-400 ring-1 ring-slate-200"
                )}
              >
                {state === "done" ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
              </span>
              <span
                className={cn("font-medium", state === "todo" ? "text-slate-400" : "text-slate-700")}
                aria-current={state === "current" ? "step" : undefined}
              >
                {label}
              </span>
              {i < m.steps.length - 1 ? (
                <span className="mx-1 h-px w-6 bg-slate-200 sm:w-10" aria-hidden="true" />
              ) : null}
            </li>
          );
        })}
      </ol>

      <h1 className="mt-8 text-3xl font-semibold text-slate-900 sm:text-[2.5rem] sm:leading-[1.15]">{m.title}</h1>
      <p className="mt-3 max-w-2xl text-lg leading-relaxed text-slate-600">
        {CANADA_SIGNUP_OPEN ? m.introCa : m.introUs}
      </p>
    </>
  );
}

function HeaderSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse">
      <div className="h-6 w-80 max-w-full rounded bg-slate-100" />
      <div className="mt-8 h-10 w-2/3 rounded-md bg-slate-200/70" />
      <div className="mt-4 h-5 w-full max-w-2xl rounded bg-slate-100" />
    </div>
  );
}

async function OnboardingGate({ searchParams }: { searchParams: PageProps<"/onboarding">["searchParams"] }) {
  const [user, params] = await Promise.all([requireUser(), searchParams]);
  // "Add a location" (team page) creates another clinic; otherwise one clinic is set up here.
  const addingLocation = params.new === "1";
  if (!addingLocation && (await getActiveClinic())) redirect(routes.dashboard);
  const { locale } = await getMessages();
  // Invited by colleagues: offer to join their clinic before creating a new one.
  const invitations = addingLocation ? [] : await openInvitationsFor(user.email);
  const m = teamMessages(locale).accept;
  return (
    <div lang={locale}>
      {invitations.map((i) => (
        <div key={i.token} className="mb-8 rounded-2xl border border-sky-200 bg-brand-soft p-5">
          <p className="font-semibold text-slate-900">{m.pendingOnOnboarding}</p>
          <p className="mt-1 text-sm text-slate-700">{m.pendingOnOnboardingBody}</p>
          <a href={`/invite/${i.token}`} className="mt-3 inline-block text-sm font-semibold text-primary underline underline-offset-2">
            {m.open} · {i.clinic}
          </a>
        </div>
      ))}
      <OnboardingForm locale={locale} addingLocation={addingLocation} />
    </div>
  );
}

function FormSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse">
      <div className="grid gap-5 sm:grid-cols-[1fr_240px]">
        <div className="h-[72px] rounded-xl bg-slate-100" />
        <div className="h-[72px] rounded-xl bg-slate-100" />
      </div>
      <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-32 rounded-2xl bg-slate-100" />
        ))}
      </div>
    </div>
  );
}
