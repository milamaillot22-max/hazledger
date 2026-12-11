import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { Users } from "lucide-react";

import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { signOut } from "@/features/auth/actions";
import { acceptInvitation } from "@/features/team/actions";
import { invitationState } from "@/features/team/invitation";
import { teamMessages, type TeamLocale } from "@/features/team/messages";
import { getUser } from "@/lib/auth/dal";
import { UI_LOCALE_COOKIE } from "@/lib/i18n/cookie";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Invitation",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** Opened from an invitation email: shows the clinic, then joins it with the signed-in account. */
export default function InvitePage({ params, searchParams }: PageProps<"/invite/[token]">) {
  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto max-w-lg px-4 pt-16 pb-16">
        <Suspense fallback={<div aria-hidden="true" className="h-72 animate-pulse rounded-2xl bg-slate-100" />}>
          <Invitation params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function Invitation({ params, searchParams }: { params: PageProps<"/invite/[token]">["params"]; searchParams: PageProps<"/invite/[token]">["searchParams"] }) {
  const [{ token }, query, user, jar] = await Promise.all([params, searchParams, getUser(), cookies()]);
  const admin = createAdminClient();
  const valid = /^[A-Za-z0-9_-]{32,64}$/.test(token);
  const { data: inv } =
    valid && admin
      ? await admin
          .from("clinic_invitations")
          .select("email, accepted_at, expires_at, invited_by, clinics ( name, country, state )")
          .eq("token", token)
          .maybeSingle()
      : { data: null };

  const clinic = inv?.clinics as { name: string; country: string; state: string } | null | undefined;
  const chosen = jar.get(UI_LOCALE_COOKIE)?.value;
  const locale: TeamLocale =
    clinic?.country === "CA" ? (chosen === "en" || chosen === "fr" ? chosen : clinic.state === "QC" ? "fr" : "en") : "en";
  const m = teamMessages(locale).accept;

  const card = (body: React.ReactNode) => (
    <div lang={locale} className="card-soft rounded-3xl p-8 text-center">
      <LogoMark className="mx-auto size-10" />
      {body}
    </div>
  );

  if (!inv || !clinic || invitationState(inv) !== "open" || query.error) {
    return card(
      <>
        <h1 className="mt-6 text-[15px] font-normal text-slate-700">{m.invalid}</h1>
        <Button asChild variant="outline" size="lg" className="mt-6">
          <Link href={routes.dashboard}>HazLedger</Link>
        </Button>
      </>
    );
  }

  const { data: inviter } = await admin!.auth.admin.getUserById(inv.invited_by);
  const header = (
    <>
      <h1 className="mt-6 text-2xl font-semibold text-slate-900">{m.title(clinic.name)}</h1>
      <p className="mt-2 text-[15px] text-slate-600">{m.body(inviter?.user?.email ?? clinic.name)}</p>
    </>
  );

  if (!user) {
    const next = `/invite/${token}`;
    return card(
      <>
        {header}
        <p className="mt-4 text-sm text-slate-500">{m.signInAs(inv.email)}</p>
        <Button asChild size="lg" className="mt-6">
          <Link href={`${routes.login}?next=${encodeURIComponent(next)}&email=${encodeURIComponent(inv.email)}${locale === "fr" ? "&lang=fr" : ""}`}>
            <Users data-icon="inline-start" />
            {m.signIn}
          </Link>
        </Button>
      </>
    );
  }

  if ((user.email ?? "").toLowerCase() !== inv.email) {
    return card(
      <>
        {header}
        <p role="alert" className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {m.wrongEmail(inv.email, user.email ?? "")}
        </p>
        <form action={signOut} className="mt-6">
          <Button type="submit" variant="outline" size="lg">
            {m.signOut}
          </Button>
        </form>
      </>
    );
  }

  return card(
    <>
      {header}
      <form action={acceptInvitation} className="mt-6">
        <input type="hidden" name="token" value={token} />
        <Button type="submit" size="lg">
          <Users data-icon="inline-start" />
          {m.join}
        </Button>
      </form>
    </>
  );
}
