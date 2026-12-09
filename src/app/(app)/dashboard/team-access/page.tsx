import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AlertTriangle, CheckCircle2, ExternalLink, Printer, QrCode, ShieldCheck, Smartphone } from "lucide-react";

import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { listSdsDocuments } from "@/features/sds/queries";
import { CopyLinkButton } from "@/features/team-access/components/copy-link-button";
import { RotateTokenButton } from "@/features/team-access/components/rotate-button";
import { PrintDurabilityTips } from "@/features/team-access/components/print-durability-tips";
import { getTeamAccess, renderQrSvg } from "@/features/team-access/queries";
import { requirePlan } from "@/features/billing/server";
import { formatDay } from "@/lib/i18n/format";
import { getMessages } from "@/lib/i18n/locale";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.teamAccess.metaTitle };
}

export default async function TeamAccessPage({ searchParams }: PageProps<"/dashboard/team-access">) {
  const { t } = await getMessages();
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">{t.teamAccess.title}</h1>
      <p className="mt-1 max-w-2xl text-[15px] text-slate-600">{t.teamAccess.intro}</p>
      <Suspense fallback={<div className="mt-8 h-96 animate-pulse rounded-2xl bg-slate-100" />}>
        <TeamAccess searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function TeamAccess({ searchParams }: { searchParams: PageProps<"/dashboard/team-access">["searchParams"] }) {
  const [{ clinic, billing }, params, { locale, t }] = await Promise.all([requirePlan(), searchParams, getMessages()]);
  const m = t.teamAccess;
  const ca = clinic.country === "CA";
  const longDate = (d: Date) =>
    d.toLocaleDateString(ca ? (locale === "fr" ? "fr-CA" : "en-CA") : "en-US", { month: "long", day: "numeric" });
  const [access, docs] = await Promise.all([getTeamAccess(clinic.id), listSdsDocuments(clinic.id)]);
  const svg = await renderQrSvg(access.url);
  const visible = docs.filter((d) => d.status === "current").length;
  const pending = docs.filter((d) => d.status === "needs_review").length;
  const canManage = clinic.role === "owner" || clinic.role === "admin";
  const e = billing.entitlement;

  return (
    <>
      {e.kind === "ended" ? (
        <div role="alert" className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
          <p className="font-medium">
            {e.qrLive && e.qrUntil ? m.endedUntil(longDate(e.qrUntil)) : m.paused}
          </p>
          <Link href={routes.billing} className="font-semibold underline underline-offset-2">
            {m.choosePlan}
          </Link>
        </div>
      ) : null}

      {params.welcome === "1" ? (
        <div className="mt-6 overflow-hidden rounded-2xl border border-sky-100 bg-gradient-to-r from-sky-50 via-white to-sky-100 p-6 shadow-lg shadow-slate-200/50">
          <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
            <CheckCircle2 className="size-4" />
            {m.setUp(clinic.name)}
          </p>
          <h2 className="mt-2 text-xl font-semibold text-slate-900">{m.lastStep}</h2>
          <p className="mt-1 max-w-2xl text-[15px] text-slate-600">
            {m.lastStepBody}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild size="xl">
              <Link href={routes.teamAccessPrint}>
                <Printer data-icon="inline-start" />
                {m.printMine}
              </Link>
            </Button>
            <Button asChild size="xl" variant="outline" className="border-slate-200 bg-white text-slate-700">
              <Link href={routes.sdsScan}>{m.scanFirst}</Link>
            </Button>
          </div>
        </div>
      ) : null}

      {params.rotated === "1" ? (
        <div role="status" className="mt-6 flex items-center gap-2 rounded-xl border border-emerald-100 bg-success-soft px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="size-4" />
          {m.rotated}
        </div>
      ) : null}

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        {/* QR card */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-lg shadow-slate-200/50 sm:p-8">
          <div className="mx-auto max-w-xs rounded-2xl border border-slate-100 bg-white p-5 text-center">
            <p className="text-sm font-semibold text-slate-900">{clinic.name}</p>
            <div
              className="mx-auto mt-4 w-full max-w-[240px] [&>svg]:h-auto [&>svg]:w-full"
              role="img"
              aria-label={m.qrAria(access.url)}
              dangerouslySetInnerHTML={{ __html: svg }}
            />
            <p className="mt-4 text-xs text-slate-500">{m.scanFor}</p>
          </div>

          <div className="mt-6">
            <label htmlFor="access-url" className="text-xs font-medium text-slate-500">{m.teamLink}</label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="access-url"
                readOnly
                value={access.url}
                className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 tabular outline-none"
              />
              <CopyLinkButton url={access.url} locale={locale} />
            </div>
          </div>

          <p className="mt-6 text-sm text-slate-600">
            {m.perRoomStart}
            <Link href={routes.sdsRooms} className="font-medium text-primary underline">
              {m.roomMap}
            </Link>
            {m.perRoomEnd}
          </p>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="xl" className="flex-1">
              <Link href={routes.teamAccessPrint}>
                <Printer data-icon="inline-start" />
                {m.printPoster}
              </Link>
            </Button>
            <Button asChild size="xl" variant="outline" className="flex-1 border-slate-200 bg-white text-slate-700">
              <a href={access.url} target="_blank" rel="noreferrer">
                <ExternalLink data-icon="inline-start" />
                {m.preview}
              </a>
            </Button>
          </div>
          <PrintDurabilityTips compact className="mt-6" t={t} />
        </section>

        <div className="space-y-6">
          {access.isLocalUrl ? (
            <Warning title={m.devLink}>{m.devBody(new URL(access.url).host)}</Warning>
          ) : null}
          {visible === 0 ? (
            <Warning title={m.nothingYet}>
              {m.onlyConfirmed} {pending > 0 ? m.waiting(pending) : m.scanToStart}{" "}
              <Link href={pending > 0 ? routes.sdsLibrary : routes.sdsScan} className="font-semibold underline-offset-4 hover:underline">
                {pending > 0 ? m.reviewNow : m.scanAnSds}
              </Link>
            </Warning>
          ) : null}

          <section className="rounded-2xl border border-slate-200/80 bg-white p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900">{m.whatTeamSees}</h2>
              <span className="rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100 tabular">
                {m.live(visible)}
              </span>
            </div>
            <ul className="mt-4 space-y-4">
              {[
                { icon: Smartphone, ...(ca ? m.points.phoneCa : m.points.phoneUs) },
                { icon: ShieldCheck, ...m.points.confirmed },
                { icon: QrCode, ...m.points.upToDate },
              ].map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-primary">
                    <Icon className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-slate-900">{title}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {canManage ? (
            <section className="rounded-2xl border border-red-100 bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">{m.lost}</h2>
              <p className="mt-1 text-sm text-slate-600">
                {m.lostBody}
                {access.rotatedAt ? m.lastRotated(formatDay(access.rotatedAt, clinic.country)) : ""}
              </p>
              <div className="mt-4">
                <RotateTokenButton locale={locale} />
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </>
  );
}

function Warning({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 text-sm text-amber-900">
      <p className="flex items-center gap-2 font-semibold text-amber-800">
        <AlertTriangle className="size-4" />
        {title}
      </p>
      <p className="mt-1.5 leading-relaxed">{children}</p>
    </div>
  );
}
