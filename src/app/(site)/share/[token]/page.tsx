import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { AlertCircle, CheckCircle2, CircleDashed, FileText, Link2Off, ShieldCheck, Users } from "lucide-react";

import { LogoMark } from "@/components/brand/logo";
import { siteConfig } from "@/config/site";
import { DETAILS } from "@/features/readiness/details";
import type { CheckStatus } from "@/features/readiness/evaluate";
import { loadSharedFile } from "@/features/shares/queries";
import { messagesFor, type Messages } from "@/lib/i18n/messages";

export const metadata: Metadata = {
  title: "Compliance file",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** Read-only compliance file opened from a link the clinic shared (inspector, insurer, head office). */
export default function SharedFilePage({ params }: PageProps<"/share/[token]">) {
  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto max-w-4xl px-4 pt-8 pb-16 sm:px-6 print:max-w-none print:p-0">
        <Suspense fallback={<div aria-hidden="true" className="h-96 animate-pulse rounded-2xl bg-slate-100" />}>
          <SharedFile params={params} />
        </Suspense>
        <footer className="mt-12 flex items-center justify-center gap-1.5 text-xs text-slate-500">
          <LogoMark className="size-4" />
          <Link href="/" className="hover:text-primary">
            {siteConfig.name}
          </Link>
        </footer>
      </div>
    </div>
  );
}

const STATUS: Record<CheckStatus, { icon: typeof CheckCircle2; className: string }> = {
  met: { icon: CheckCircle2, className: "text-emerald-600" },
  action: { icon: AlertCircle, className: "text-amber-600" },
  unanswered: { icon: CircleDashed, className: "text-sky-600" },
  not_applicable: { icon: CircleDashed, className: "text-slate-400" },
};

/** Readiness details speak to the manager ("Answer this question…"); a visitor reads who still has to confirm it. */
function visitorDetail(detail: string, t: Messages) {
  return detail.replace(DETAILS.en.unanswered, t.share.unconfirmed).replace(DETAILS.fr.unanswered, t.share.unconfirmed);
}

async function SharedFile({ params }: { params: PageProps<"/share/[token]">["params"] }) {
  const [{ token }, h] = await Promise.all([params, headers()]);
  const file = await loadSharedFile(token, h.get("accept-language"));

  if (!file) {
    const m = messagesFor("en").share;
    return (
      <div className="mt-16 rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-lg shadow-slate-200/50">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
          <Link2Off className="size-6" />
        </span>
        <h1 className="mt-4 text-lg font-semibold text-slate-900">{m.invalidTitle}</h1>
        <p className="mt-1.5 text-sm text-slate-600">{m.invalid}</p>
      </div>
    );
  }

  const { t, clinic, readiness, checks, sds, training, share, language } = file;
  const m = t.share;
  const dateLocale = clinic.country === "CA" ? (language === "fr" ? "fr-CA" : "en-CA") : "en-US";
  const date = (iso: string) => new Date(iso).toLocaleDateString(dateLocale, { month: "long", day: "numeric", year: "numeric" });
  const shortDate = (iso: string | null) => (iso ? new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString(dateLocale) : "—");

  return (
    <div lang={language}>
      <header className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-lg shadow-slate-200/50 sm:p-8 print:shadow-none">
        <p className="flex items-center gap-2 text-sm font-semibold text-primary">
          <ShieldCheck className="size-4" /> {m.pageTitle}
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900 sm:text-3xl">{clinic.name}</h1>
        <p className="mt-1 text-sm text-slate-500">{m.sharedWith(share.label, date(share.expires_at))}</p>
        <div className="mt-6 flex flex-wrap items-center gap-6">
          <div>
            <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">{t.readiness.score}</p>
            <p className="font-heading text-5xl font-semibold tracking-tight text-slate-900 tabular-nums">{readiness.score.percent}%</p>
          </div>
          <p className="min-w-0 flex-1 text-[15px] text-slate-700">
            {t.readiness.pointsInOrder(readiness.score.met, readiness.score.applicable)}
            <br />
            <span className="text-sm text-slate-500">{m.live(clinic.name, date(new Date().toISOString()))}</span>
          </p>
        </div>
      </header>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-slate-900">{m.checksTitle}</h2>
        <ul className="mt-3 space-y-2">
          {checks.map((c) => {
            const s = STATUS[c.status];
            const Icon = s.icon;
            return (
              <li key={c.rule.id} className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 print:break-inside-avoid">
                <Icon className={`mt-0.5 size-5 shrink-0 ${s.className}`} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <h3 className="text-[15px] font-medium text-slate-900">{c.rule.title}</h3>
                    <span className={`text-xs font-semibold ${s.className}`}>{t.readiness.status[c.status]}</span>
                  </div>
                  <p className="mt-0.5 text-sm text-slate-600">{visitorDetail(c.detail, t)}</p>
                  <p className="mt-1 text-xs">
                    {c.rule.citations.map((ci, i) => (
                      <span key={ci.ref}>
                        {i > 0 && " · "}
                        <a href={ci.url} target="_blank" rel="noopener noreferrer" className="font-medium text-sky-700 hover:underline">
                          {ci.ref}
                        </a>
                      </span>
                    ))}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
          <Users className="size-5 text-slate-400" /> {m.trainingTitle}
        </h2>
        <p className="mt-2 text-[15px] text-slate-700">{m.trainingLine(training.upToDate, training.active)}</p>
        <p className="mt-1 text-sm text-slate-500">{m.noNames}</p>
      </section>

      <section className="mt-10">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
          <FileText className="size-5 text-slate-400" /> {m.sdsTitle(sds.length)}
        </h2>
        <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-2.5">{m.colProduct}</th>
                <th className="px-4 py-2.5">{m.colMaker}</th>
                <th className="px-4 py-2.5">{m.colRevision}</th>
                <th className="px-4 py-2.5">{m.colCas}</th>
                <th className="px-4 py-2.5 print:hidden">
                  <span className="sr-only">{m.pdf}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sds.map((d) => (
                <tr key={d.id} className="align-top">
                  <td className="px-4 py-2.5 font-medium text-slate-900">{d.product_name ?? "—"}</td>
                  <td className="px-4 py-2.5 text-slate-600">{d.manufacturer ?? "—"}</td>
                  <td className="px-4 py-2.5 whitespace-nowrap text-slate-600 tabular-nums">{shortDate(d.revision_date)}</td>
                  <td className="px-4 py-2.5 text-slate-600 tabular-nums">{d.cas_numbers.length ? d.cas_numbers.join(", ") : "—"}</td>
                  <td className="px-4 py-2.5 print:hidden">
                    <a href={`/share/${token}/sds/${d.id}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline">
                      {m.pdf}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
