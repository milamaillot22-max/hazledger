import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { cache, Suspense } from "react";
import { MapPin, Phone, QrCode, ShieldAlert } from "lucide-react";

import { LogoMark } from "@/components/brand/logo";
import { siteConfig } from "@/config/site";
import { EmergencyAssistant } from "@/features/emergency/components/emergency-assistant";
import { staffLanguages, type GuideLanguage } from "@/features/emergency/guide";
import { POISON_LINES, POISON_SHORT_NAME, poisonRegion, type PoisonRegion } from "@/features/emergency/poison";
import { productsForArea, validArea } from "@/features/sds/rooms";
import { regionName } from "@/features/clinics/constants";
import { PublicLibrary } from "@/features/team-access/components/public-library";
import { StaffOffline } from "@/features/team-access/components/staff-offline";
import { pickStaffLanguage, STAFF_TEXT } from "@/features/team-access/staff-text";
import { getPublicSafetyLibrary } from "@/features/team-access/queries";
import { messagesFor } from "@/lib/i18n/messages";
import { hasAdminClient } from "@/lib/supabase/admin";

const PAGE_TITLE: Record<GuideLanguage, string> = {
  en: "Safety Data Sheets",
  es: "Hojas de datos de seguridad",
  fr: "Fiches de données de sécurité",
};

// One database read per request, shared by the title and the page.
const loadLibrary = cache(getPublicSafetyLibrary);

/** The tab title follows the language the page opens in. */
async function staffLanguageFor(token: string, requested: string | string[] | undefined) {
  const [library, h] = await Promise.all([loadLibrary(token), headers()]);
  const country = library?.clinic.country ?? "US";
  const lang = pickStaffLanguage(staffLanguages(country), {
    requested,
    province: country === "CA" ? library?.clinic.state : undefined,
    acceptLanguage: h.get("accept-language"),
  });
  return { library, country, lang };
}

export async function generateMetadata({ params, searchParams }: PageProps<"/c/[token]">): Promise<Metadata> {
  const [{ token }, sp] = await Promise.all([params, searchParams]);
  const { lang } = await staffLanguageFor(token, sp.lang);
  return {
    title: PAGE_TITLE[lang],
    robots: { index: false, follow: false },
    referrer: "no-referrer",
    // Staff can add the page to their home screen; it then opens even without internet.
    manifest: /^[A-Za-z0-9_-]{16,128}$/.test(token) ? `/c/${token}/app.webmanifest` : undefined,
    appleWebApp: { capable: true, title: "SDS", statusBarStyle: "default" },
  };
}

/** Login-free staff view opened by the team QR poster. */
export default function PublicSafetyPage({ params, searchParams }: PageProps<"/c/[token]">) {
  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto max-w-2xl px-4 pt-6 pb-16">
        <Suspense fallback={<PageSkeleton />}>
          <Library params={params} searchParams={searchParams} />
        </Suspense>
        <footer className="mt-12 flex items-center justify-center gap-1.5 text-xs text-slate-500">
          <LogoMark className="size-4" />
          {siteConfig.name}
        </footer>
      </div>
    </div>
  );
}

async function Library({
  params,
  searchParams,
}: {
  params: PageProps<"/c/[token]">["params"];
  searchParams: PageProps<"/c/[token]">["searchParams"];
}) {
  const [{ token }, sp] = await Promise.all([params, searchParams]);
  const { library, country, lang } = await staffLanguageFor(token, sp.lang);
  const languages = staffLanguages(country);
  const t = STAFF_TEXT[lang];
  // Unknown token: the clinic's country is unknown, so only 911 is shown.
  const poison = library ? poisonRegion(country, library.clinic.state) : null;

  if (!library) {
    return (
      <div className="mt-16 rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-lg shadow-slate-200/50">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
          <QrCode className="size-6" />
        </span>
        <h1 className="mt-4 text-lg font-semibold text-slate-900">{t.inactiveTitle}</h1>
        <p className="mt-1.5 text-sm text-slate-600">{t.inactiveBody}</p>
        <EmergencyCard className="mt-6 text-left" lang={lang} poison={poison} />
      </div>
    );
  }

  if (library.suspended) {
    return (
      <div className="mt-16 rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-lg shadow-slate-200/50">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <QrCode className="size-6" />
        </span>
        <p className="mt-4 text-sm font-medium text-slate-500">{library.clinic.name}</p>
        <h1 className="mt-1 text-lg font-semibold text-slate-900">{t.pausedTitle}</h1>
        <p className="mt-1.5 text-sm text-slate-600">{t.pausedBody}</p>
        <EmergencyCard className="mt-6 text-left" lang={lang} poison={poison} />
      </div>
    );
  }

  const areas = library.areas ?? [];
  const room = validArea(areas, sp.area);
  const documents = productsForArea(library.documents, room?.id ?? null);
  const href = (area: string | null, l: GuideLanguage = lang) => {
    const q = new URLSearchParams();
    if (area) q.set("area", area);
    if (l !== "en" || sp.lang) q.set("lang", l);
    const qs = q.toString();
    return `/c/${token}${qs ? `?${qs}` : ""}`;
  };

  return (
    <div lang={lang}>
      <header>
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <MapPin className="size-3.5" />
            {lang === "fr" && country === "CA"
              ? (messagesFor("fr").provinces[library.clinic.state] ?? library.clinic.state)
              : regionName(country, library.clinic.state)}
          </p>
          <nav aria-label={t.language} className="flex shrink-0 rounded-full bg-slate-100 p-0.5 text-xs font-semibold">
            {languages.map((l) => (
              <Link
                key={l}
                href={href(room?.id ?? null, l)}
                hrefLang={l}
                aria-current={lang === l ? "true" : undefined}
                className={`rounded-full px-2.5 py-1 ${lang === l ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}
              >
                {l.toUpperCase()}
              </Link>
            ))}
          </nav>
        </div>
        <h1 className="mt-1 text-2xl font-semibold text-slate-900">{library.clinic.name}</h1>
        <p className="text-[15px] text-slate-600">{t.heading}</p>
        <StaffOffline ready={t.offlineReady} banner={t.offlineBanner} locale={lang === "es" ? "es-US" : country === "CA" ? `${lang}-CA` : "en-US"} />
        {areas.length > 0 && (
          <nav aria-label={t.rooms} className="mt-3 flex flex-wrap gap-1.5">
            <Link
              href={href(null)}
              aria-current={room ? undefined : "page"}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${room ? "bg-slate-100 text-slate-600" : "bg-primary text-white"}`}
            >
              {t.allRooms}
            </Link>
            {areas.map((a) => (
              <Link
                key={a.id}
                href={href(a.id)}
                aria-current={room?.id === a.id ? "page" : undefined}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${room?.id === a.id ? "bg-primary text-white" : "bg-slate-100 text-slate-600"}`}
              >
                {a.name}
              </Link>
            ))}
          </nav>
        )}
      </header>

      <EmergencyCard className="mt-5" lang={lang} poison={poison} />

      {documents.length > 0 && (
        <div className="mt-4">
          <EmergencyAssistant token={token} documents={documents} canOpenFiles={hasAdminClient()} lang={lang} poison={poisonRegion(country, library.clinic.state)} />
        </div>
      )}

      <div className="mt-6">
        {library.documents.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">{t.noDocs}</p>
        ) : (
          <PublicLibrary token={token} documents={documents} canOpenFiles={hasAdminClient()} lang={lang} />
        )}
      </div>
    </div>
  );
}

function EmergencyCard({ className, lang, poison }: { className?: string; lang: GuideLanguage; poison: PoisonRegion | null }) {
  const t = STAFF_TEXT[lang];
  const line = poison ? POISON_LINES[poison] : null;
  return (
    <div className={`rounded-2xl border border-red-100 bg-red-50 p-4 ${className ?? ""}`}>
      <p className="flex items-center gap-2 text-sm font-semibold text-red-800">
        <ShieldAlert className="size-4" />
        {t.inEmergency}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <a href="tel:911" className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-3 py-3 text-sm font-semibold text-white shadow-sm">
          <Phone className="size-4" />
          {t.call911}
        </a>
        {poison && line && (
          <a href={`tel:${line.tel}`} className="flex flex-col items-center justify-center rounded-xl bg-white px-3 py-2 text-center text-red-800 ring-1 ring-red-200">
            <span className="text-[11px] leading-tight font-medium">{POISON_SHORT_NAME[poison][lang]}</span>
            <span className="text-sm font-semibold tabular">{line.display}</span>
          </a>
        )}
      </div>
    </div>
  );
}

function PageSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse">
      <div className="h-4 w-24 rounded bg-slate-200/70" />
      <div className="mt-2 h-7 w-56 rounded bg-slate-200/70" />
      <div className="mt-5 h-28 rounded-2xl bg-red-50" />
      <div className="mt-6 h-13 rounded-2xl bg-slate-100" />
      <div className="mt-4 space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 rounded-2xl bg-slate-100" />
        ))}
      </div>
    </div>
  );
}
