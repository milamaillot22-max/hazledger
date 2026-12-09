import { Phone } from "lucide-react";

import { LogoMark } from "@/components/brand/logo";
import { siteConfig } from "@/config/site";
import { POISON_LINES, POISON_SHORT_NAME, poisonRegion } from "@/features/emergency/poison";

const EN = {
  badge: "OSHA Hazard Communication · 29 CFR 1910.1200",
  heading: "Safety Data Sheets & emergency procedures",
  scan: "Scan with your phone camera to access this clinic's Safety Data Sheets and emergency procedures.",
  available: "No app · No login · Available 24/7",
  emergency: "Emergency",
  cantScan: "Can't scan? Go to",
  posted: "Posted:",
  location: "Location:",
};
const FR = {
  heading: "Fiches de données de sécurité et mesures d'urgence",
  scan: "Balayez avec l'appareil photo de votre téléphone pour consulter les fiches de données de sécurité et les mesures d'urgence de la clinique.",
  available: "Sans application · Sans connexion · Accessible 24 h sur 24",
  emergency: "Urgence",
  cantScan: "Impossible de balayer ? Allez à",
  posted: "Affiché le :",
  location: "Emplacement :",
};

/**
 * US Letter poster for the team QR. Pure presentation — data comes from the
 * page. Canadian clinics get a bilingual poster (French first in Québec) with
 * their provincial poison centre.
 */
export function QrPoster({
  clinicName,
  qrSvg,
  url,
  room,
  country = "US",
  province,
}: {
  clinicName: string;
  qrSvg: string;
  url: string;
  room?: string;
  country?: "US" | "CA";
  province?: string;
}) {
  const shortUrl = url.replace(/^https?:\/\//, "").replace(/\?.*$/, "");
  const ca = country === "CA";
  const frFirst = ca && province === "QC";
  const region = poisonRegion(country, province ?? "");
  const line = POISON_LINES[region];
  /** One text, or both languages in the clinic's order. */
  const two = (en: string, fr: string) => (ca ? (frFirst ? [fr, en] : [en, fr]) : [en]);
  const badge = ca ? two("WHMIS", "SIMDUT").join(" · ") : EN.badge;
  return (
    <article className="poster mx-auto flex aspect-[8.5/11] w-full max-w-[8.5in] flex-col rounded-2xl border border-slate-200 bg-white px-[7%] py-[6%] text-center shadow-xl shadow-slate-200/60 print:aspect-auto print:h-[10in] print:max-w-none print:rounded-none print:border-0 print:shadow-none">
      <header className="flex items-center justify-center gap-2">
        <span className="rounded-full bg-success-soft px-3 py-1 text-[clamp(9px,1.6vw,13px)] font-semibold text-emerald-700 ring-1 ring-emerald-100 print:text-[12px]">
          {badge}
        </span>
      </header>

      <h1 className="mt-[5%] text-[clamp(22px,5vw,44px)] leading-tight font-bold text-slate-900 print:text-[40px]">
        {clinicName}
      </h1>
      {room && (
        <p className="mt-1 text-[clamp(15px,3vw,28px)] font-semibold text-slate-700 print:text-[26px]">{room}</p>
      )}
      {two(EN.heading, FR.heading).map((h, i) => (
        <p
          key={h}
          lang={ca && (i === 0) === frFirst ? "fr" : "en"}
          className={i === 0 ? "mt-2 text-[clamp(13px,2.4vw,22px)] font-semibold text-primary print:text-[20px]" : "text-[clamp(11px,1.9vw,17px)] font-semibold text-primary/80 print:text-[16px]"}
        >
          {h}
        </p>
      ))}

      <div className="mx-auto mt-[5%] w-[52%] rounded-3xl border-4 border-primary p-[3%] print:w-[3.9in]">
        <div className="[&>svg]:h-auto [&>svg]:w-full" role="img" aria-label="Team QR code" dangerouslySetInnerHTML={{ __html: qrSvg }} />
      </div>

      {two(EN.scan, FR.scan).map((txt, i) => (
        <p
          key={txt}
          className={
            i === 0
              ? `mx-auto mt-[5%] max-w-[85%] leading-snug font-semibold text-slate-900 ${ca ? "text-[clamp(13px,2.3vw,21px)] print:text-[20px]" : "text-[clamp(15px,2.8vw,26px)] print:text-[24px]"}`
              : "mx-auto mt-1.5 max-w-[85%] text-[clamp(11px,1.8vw,16px)] leading-snug text-slate-700 print:text-[15px]"
          }
        >
          {txt}
        </p>
      ))}
      <div className="mt-2 text-[clamp(11px,1.9vw,17px)] text-slate-600 print:text-[16px]">
        {two(EN.available, FR.available).map((a) => (
          <p key={a}>{a}</p>
        ))}
      </div>

      <div className="mx-auto mt-auto grid w-full max-w-[90%] grid-cols-2 gap-3 pt-[4%] text-left">
        <div className="flex items-center gap-2.5 rounded-2xl bg-red-50 px-4 py-3 ring-1 ring-red-100">
          <Phone className="size-5 shrink-0 text-red-700" />
          <div>
            <p className="text-[clamp(9px,1.5vw,12px)] font-semibold tracking-wide text-red-700 uppercase">
              {two(EN.emergency, FR.emergency).join(" · ")}
            </p>
            <p className="text-[clamp(14px,2.6vw,22px)] font-bold text-red-800 print:text-[22px]">911</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 rounded-2xl bg-red-50 px-4 py-3 ring-1 ring-red-100">
          <Phone className="size-5 shrink-0 text-red-700" />
          <div>
            <p className="text-[clamp(9px,1.5vw,12px)] leading-tight font-semibold tracking-wide text-red-700 uppercase">
              {frFirst ? POISON_SHORT_NAME[region].fr : POISON_SHORT_NAME[region].en}
            </p>
            <p className="text-[clamp(14px,2.6vw,22px)] font-bold text-red-800 tabular print:text-[22px]">{line.display}</p>
          </div>
        </div>
      </div>

      <footer className="mt-[4%] flex items-center justify-between gap-4 border-t border-slate-200 pt-[3%] text-left text-[clamp(8px,1.4vw,11px)] text-slate-500 print:text-[10px]">
        <div className="min-w-0">
          <p className="truncate">
            {two(EN.cantScan, FR.cantScan).join(" / ")} <span className="font-semibold text-slate-700">{shortUrl}</span>
          </p>
          <p className="mt-1">
            {two(EN.posted, FR.posted).join(" / ")} ____________ &nbsp; {two(EN.location, FR.location).join(" / ")} ________________
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <LogoMark className="size-5" />
          <span className="font-semibold text-slate-700">{siteConfig.name}</span>
        </div>
      </footer>
    </article>
  );
}
