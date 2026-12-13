import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Building2, Plus, UserRound, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { cancelInvitation, switchClinic } from "@/features/team/actions";
import { CopyLinkButton, InviteForm } from "@/features/team/components/invite-form";
import { RemoveMemberButton } from "@/features/team/components/remove-button";
import { teamMessages } from "@/features/team/messages";
import { getTeam } from "@/features/team/queries";
import { regionName } from "@/features/clinics/constants";
import { listMyClinics, requireClinic } from "@/lib/auth/dal";
import { env } from "@/lib/env";
import { getUiLocale } from "@/lib/i18n/locale";
import { messagesFor } from "@/lib/i18n/messages";

export async function generateMetadata(): Promise<Metadata> {
  return { title: teamMessages(await getUiLocale()).metaTitle };
}

export default function TeamPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-slate-100" />}>
        <Team />
      </Suspense>
    </div>
  );
}

async function Team() {
  const [{ user, clinic }, locale, clinics] = await Promise.all([requireClinic(), getUiLocale(), listMyClinics()]);
  const m = teamMessages(locale);
  const canManage = clinic.role === "owner" || clinic.role === "admin";
  const { members, pending } = await getTeam(clinic.id);
  const base = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const day = (iso: string) =>
    new Date(iso).toLocaleDateString(clinic.country === "CA" ? (locale === "fr" ? "fr-CA" : "en-CA") : "en-US", { month: "long", day: "numeric" });

  return (
    <>
      <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">{m.title}</h1>
      <p className="mt-1 max-w-2xl text-[15px] text-slate-600">{m.intro}</p>

      <section className="card-soft mt-8 rounded-2xl p-6">
        <h2 className="text-lg font-semibold text-slate-900">{m.membersTitle}</h2>
        <ul className="mt-4 divide-y divide-slate-100">
          {members.map((p) => {
            const self = p.userId === user.id;
            return (
              <li key={p.userId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <UserRound className="size-5 shrink-0 text-slate-400" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {p.email ?? "—"} {self ? <span className="font-normal text-slate-500">({m.you})</span> : null}
                    </p>
                    <p className="text-xs text-slate-500">{m.roles[p.role] ?? p.role}</p>
                  </div>
                </div>
                {p.role !== "owner" && (self || canManage) ? (
                  <RemoveMemberButton
                    userId={p.userId}
                    label={self ? m.leave : m.remove}
                    confirm={m.confirmRemove(p.email ?? "")}
                  />
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>

      {canManage ? (
        <section className="card-soft mt-6 rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-slate-900">{m.inviteTitle}</h2>
          <div className="mt-4">
            <InviteForm locale={locale} />
          </div>
          <h3 className="mt-8 text-sm font-semibold text-slate-900">{m.pendingTitle}</h3>
          {pending.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">{m.pendingNone}</p>
          ) : (
            <ul className="mt-2 divide-y divide-slate-100">
              {pending.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <p className="text-sm text-slate-800">
                    {i.email} <span className="text-slate-500">· {m.expires(day(i.expiresAt))}</span>
                  </p>
                  <div className="flex items-center gap-2">
                    <CopyLinkButton link={`${base}/invite/${i.token}`} locale={locale} />
                    <form action={cancelInvitation}>
                      <input type="hidden" name="id" value={i.id} />
                      <Button type="submit" variant="ghost" size="sm">
                        <X data-icon="inline-start" />
                        {m.cancel}
                      </Button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <p className="mt-6 text-sm text-slate-500">{m.editorsOnly}</p>
      )}

      <section className="card-soft mt-6 rounded-2xl p-6">
        <h2 className="text-lg font-semibold text-slate-900">{m.locationsTitle}</h2>
        <p className="mt-1 text-sm text-slate-600">{m.locationsHelp}</p>
        <ul className="mt-4 divide-y divide-slate-100">
          {clinics.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <Building2 className="size-5 shrink-0 text-slate-400" />
                <p className="truncate text-sm font-medium text-slate-900">
                  {c.name} <span className="font-normal text-slate-500">· {regionName(c.country, c.state)}</span>
                </p>
              </div>
              {c.id === clinic.id ? (
                <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-sky-700">{m.current}</span>
              ) : (
                <form action={switchClinic}>
                  <input type="hidden" name="clinic_id" value={c.id} />
                  <Button type="submit" variant="outline" size="sm">
                    {m.switchTo}
                  </Button>
                </form>
              )}
            </li>
          ))}
        </ul>
        {clinics.length > 1 ? (
          <Button asChild size="lg" className="mt-4 mr-2">
            <Link href={routes.locations}>{messagesFor(locale).locations.link}</Link>
          </Button>
        ) : null}
        <Button asChild variant="outline" size="lg" className="mt-4">
          <Link href={`${routes.onboarding}?new=1`}>
            <Plus data-icon="inline-start" />
            {m.addLocation}
          </Link>
        </Button>
      </section>
    </>
  );
}
