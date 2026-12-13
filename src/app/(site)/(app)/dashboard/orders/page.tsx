import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CheckCircle2, CircleAlert, Clock, ExternalLink, Mail, ScanLine, Search } from "lucide-react";

import { routes } from "@/config/site";
import { requirePlan } from "@/features/billing/server";
import { CopyButton } from "@/features/orders/components/copy-button";
import { AcceptSuggestions, DecisionButtons, LinkSds, UndoDecision } from "@/features/orders/components/order-controls";
import { OrderUploader } from "@/features/orders/components/order-uploader";
import { clinicInboxAddress } from "@/features/orders/inbox";
import { itemLabel, itemState, sdsFinderHref, sdsSearchUrl, type ItemState } from "@/features/orders/match";
import { getOrdersPage, type OrderItemRow } from "@/features/orders/queries";
import { jurisdictionOf, rulesFor } from "@/features/readiness/jurisdiction";
import { citationFr } from "@/features/readiness/whmis-rules-fr";
import { formatDay } from "@/lib/i18n/format";
import { getMessages } from "@/lib/i18n/locale";

// The AI call (Claude reads the document or writes the training) runs in this page's server action.
export const maxDuration = 120;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.orders.metaTitle };
}

const HCS_URL = "https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.1200";

export default async function OrdersPage() {
  const { t } = await getMessages();
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">{t.orders.title}</h1>
      <p className="mt-1 max-w-2xl text-[15px] text-slate-600">{t.orders.intro}</p>
      <Suspense fallback={<div aria-hidden="true" className="mt-6 h-96 animate-pulse rounded-2xl bg-slate-100" />}>
        <Orders />
      </Suspense>
    </div>
  );
}

const SUGGESTION_STYLE: Record<string, string> = {
  chemical: "bg-amber-50 text-amber-800 ring-amber-200",
  not_chemical: "bg-slate-50 text-slate-600 ring-slate-200",
  unsure: "bg-sky-50 text-sky-800 ring-sky-200",
};

const HPA_URL = { en: "https://laws-lois.justice.gc.ca/eng/acts/H-3/page-1.html", fr: "https://laws-lois.justice.gc.ca/fra/lois/H-3/page-1.html" };

async function Orders() {
  const [{ clinic }, { locale, t }] = await Promise.all([requirePlan(), getMessages()]);
  const m = t.orders;
  const fr = locale === "fr";
  const j = jurisdictionOf(clinic.country, clinic.state);
  const ca = j.kind === "whmis";
  const day = (iso: string) => formatDay(iso, clinic.country);
  // Canada: the province's rule requiring an SDS for each hazardous product.
  const sdsCites = ca
    ? (rulesFor(j).find((r) => r.id === "full_sds_each_product")?.citations ?? []).map((c) => (fr ? citationFr(c) : c))
    : [{ ref: "29 CFR 1910.1200(g)(1)", url: HCS_URL }];
  const canEdit = clinic.role === "owner" || clinic.role === "admin";
  const { orders, inboxToken, items, library } = await getOrdersPage(clinic.id);
  const address = inboxToken ? clinicInboxAddress(inboxToken) : null;

  const withState = items.map((item) => ({ item, ...itemState(item, library) }));
  const by = (s: ItemState) => withState.filter((x) => x.state === s);
  const toReview = by("to_review");
  const missing = by("sds_missing");
  const inReview = by("sds_in_review");
  const covered = by("covered");
  const notHazardous = by("not_hazardous");
  const sure = toReview.filter((x) => x.item.suggestion !== "unsure").length;
  const libraryOptions = library
    .filter((d) => d.archived_at === null && d.product_name && (d.status === "current" || d.status === "needs_review"))
    .map((d) => ({ id: d.id, name: d.product_name! }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const orderName = new Map(orders.map((o) => [o.id, o.supplier ?? o.file_name ?? o.email_subject ?? m.order]));

  return (
    <>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <OrderUploader clinicId={clinic.id} disabled={!canEdit} locale={locale} />
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Mail className="size-4 text-primary" /> {m.forward}
          </p>
          {address ? (
            <>
              <p className="mt-1 text-sm text-slate-600">{m.forwardBody}</p>
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 ring-1 ring-slate-200/70">
                <code className="min-w-0 flex-1 truncate text-sm text-slate-800">{address}</code>
                <CopyButton value={address} locale={locale} />
              </div>
              <p className="mt-2 text-xs text-slate-500">{m.forwardTip}</p>
            </>
          ) : (
            <p className="mt-1 text-sm text-slate-600">{m.forwardPending}</p>
          )}
        </div>
      </div>

      <Section
        title={m.toSort}
        count={toReview.length}
        nothing={m.nothing}
        description={ca ? m.toSortCa : m.toSortUs}
        cites={
          ca
            ? [{ ref: m.hpaCite, url: fr ? HPA_URL.fr : HPA_URL.en }]
            : [
                { ref: "29 CFR 1910.1200(b)(6)(v)", url: HCS_URL },
                { ref: "(b)(6)(vii)", url: HCS_URL },
              ]
        }
        action={canEdit && toReview.length > 0 ? <AcceptSuggestions count={sure} locale={locale} /> : null}
      >
        {toReview.map(({ item, sds }) => (
          <Line key={item.id} item={item} order={orderName.get(item.order_id)}>
            <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${SUGGESTION_STYLE[item.suggestion]}`}>
              {m.suggestion[item.suggestion]}
            </span>
            {item.suggestion_reason && <span className="text-xs text-slate-500">{item.suggestion_reason}</span>}
            {sds && <span className="text-xs text-emerald-700">{m.sdsInLibrary(sds.product_name ?? "")}</span>}
            <div className="mt-2 w-full">
              <DecisionButtons id={item.id} disabled={!canEdit} locale={locale} ca={ca} />
            </div>
          </Line>
        ))}
      </Section>

      <Section
        title={m.sdsNeeded}
        count={missing.length}
        nothing={m.nothing}
        description={ca ? m.sdsNeededCa : m.sdsNeededUs}
        cites={sdsCites}
      >
        {missing.map(({ item }) => (
          <Line key={item.id} item={item} order={orderName.get(item.order_id)}>
            <div className="flex w-full flex-wrap items-center gap-x-4 gap-y-2">
              <Link href={routes.sdsScan} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                <ScanLine className="size-4" /> {m.scanSds}
              </Link>
              {canEdit ? (
                <Link href={sdsFinderHref(routes.sdsScan, item)} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                  <Search className="size-4" /> {t.finder.orderFind}
                </Link>
              ) : (
                <a href={sdsSearchUrl(item)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-primary">
                  <ExternalLink className="size-4" /> {m.findOnline}
                </a>
              )}
              <LinkSds id={item.id} options={libraryOptions} disabled={!canEdit} locale={locale} />
              {canEdit && <UndoDecision id={item.id} locale={locale} />}
            </div>
          </Line>
        ))}
      </Section>

      {inReview.length > 0 && (
        <Section title={m.inReview} count={inReview.length} nothing={m.nothing} description={m.inReviewBody}>
          {inReview.map(({ item, sds }) => (
            <Line key={item.id} item={item} order={orderName.get(item.order_id)}>
              <Link href={`${routes.sdsLibrary}/${sds!.id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                <Clock className="size-4" /> {m.review(sds!.product_name ?? "")}
              </Link>
            </Line>
          ))}
        </Section>
      )}

      {(covered.length > 0 || notHazardous.length > 0) && (
        <details className="mt-10 rounded-2xl border border-slate-200/80 bg-white p-5">
          <summary className="cursor-pointer text-sm font-semibold text-slate-900">
            {m.done(covered.length, notHazardous.length)}
          </summary>
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {[...covered, ...notHazardous].map(({ item, state, sds }) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="text-slate-800">{itemLabel(item)}</span>
                <span className="flex items-center gap-3 text-xs text-slate-500">
                  {state === "covered" ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <CheckCircle2 className="size-3.5" /> {m.sdsLabel(sds?.product_name ?? "")}
                    </span>
                  ) : (
                    ca ? m.notHazardousCa : m.notHazardous
                  )}
                  {canEdit && <UndoDecision id={item.id} locale={locale} />}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-slate-900">{m.imported}</h2>
        {orders.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">{m.noOrder}</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white text-sm">
            {orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <span className="min-w-0">
                  <span className="font-medium text-slate-800">{o.supplier ?? o.file_name ?? o.email_subject ?? m.order}</span>
                  {o.order_number && <span className="ml-2 text-slate-500">#{o.order_number}</span>}
                  <span className="ml-2 text-slate-400">
                    {o.order_date ? day(o.order_date) : day(o.created_at)} · {o.source === "email" ? m.byEmail : m.uploaded}
                  </span>
                </span>
                {o.status === "failed" ? (
                  <span className="inline-flex items-center gap-1 text-xs text-red-700">
                    <CircleAlert className="size-3.5" /> {o.error}
                  </span>
                ) : o.status === "processing" ? (
                  <span className="text-xs text-slate-500">{m.reading}</span>
                ) : (
                  <span className="text-xs text-slate-500">{m.lines(items.filter((i) => i.order_id === o.id).length)}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Section({
  title,
  count,
  description,
  cites,
  action,
  nothing,
  children,
}: {
  title: string;
  count: number;
  nothing: string;
  description: string;
  cites?: { ref: string; url: string }[];
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {title} <span className="ml-1 text-sm font-normal text-slate-400">{count}</span>
          </h2>
          <p className="mt-0.5 max-w-3xl text-sm text-slate-600">
            {description}{" "}
            {cites?.map((c, i) => (
              <span key={c.ref}>
                {i > 0 && ", "}
                <a href={c.url} target="_blank" rel="noopener noreferrer" className="font-medium whitespace-nowrap text-sky-700 hover:underline">
                  {c.ref}
                </a>
              </span>
            ))}
          </p>
        </div>
        {action}
      </div>
      {count === 0 ? (
        <p className="mt-3 flex items-center gap-2 text-sm text-emerald-700">
          <CheckCircle2 className="size-4" /> {nothing}
        </p>
      ) : (
        <ul className="mt-3 space-y-2">{children}</ul>
      )}
    </section>
  );
}

function Line({ item, order, children }: { item: OrderItemRow; order?: string; children: React.ReactNode }) {
  return (
    <li className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <p className="text-[15px] font-semibold text-slate-900">{itemLabel(item)}</p>
        <p className="text-xs text-slate-400">
          {[item.manufacturer, item.quantity, order].filter(Boolean).join(" · ")}
        </p>
      </div>
      {item.product_name && item.description !== item.product_name && <p className="mt-0.5 text-xs text-slate-500">{item.description}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-2">{children}</div>
    </li>
  );
}
