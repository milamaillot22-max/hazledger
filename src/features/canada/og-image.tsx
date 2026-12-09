import { ImageResponse } from "next/og";

import type { CanadaLocale } from "./content";

export const CANADA_OG_SIZE = { width: 1200, height: 630 };

const OG_TEXT: Record<CanadaLocale, { alt: string; line1: string; line2: string; footer: string[] }> = {
  en: {
    alt: "HazLedger Canada: SDS management and WHMIS compliance for clinics",
    line1: "SDS management and",
    line2: "WHMIS compliance for clinics",
    footer: ["Dental, veterinary and medical clinics", "Québec · Ontario · British Columbia"],
  },
  fr: {
    alt: "HazLedger Canada : gestion des FDS et conformité au SIMDUT pour les cliniques",
    line1: "Gestion des FDS et",
    line2: "conformité au SIMDUT",
    footer: ["Cliniques dentaires, vétérinaires et médicales", "Québec · Ontario · Colombie-Britannique"],
  },
};

export const canadaOgAlt = (locale: CanadaLocale) => OG_TEXT[locale].alt;

/** Share image of the Canadian pages, in the page's language. A province page passes its own heading. */
export function canadaOgImage(locale: CanadaLocale, heading?: string) {
  const t = OG_TEXT[locale];
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "linear-gradient(135deg, #f0f9ff 0%, #ffffff 55%, #ecfdf5 100%)",
          color: "#0f172a",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: "#1557b0",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              fontSize: 30,
              fontWeight: 700,
            }}
          >
            H
          </div>
          <div style={{ fontSize: 34, fontWeight: 700 }}>HazLedger Canada</div>
        </div>
        {heading ? (
          <div style={{ display: "flex", fontSize: 72, fontWeight: 700, lineHeight: 1.08, letterSpacing: -1.5, color: "#1557b0" }}>{heading}</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.08, letterSpacing: -1.5 }}>{t.line1}</div>
            <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.08, letterSpacing: -1.5, color: "#1557b0" }}>{t.line2}</div>
          </div>
        )}
        <div style={{ display: "flex", gap: 24, fontSize: 26, color: "#475569" }}>
          <span>{t.footer[0]}</span>
          <span>·</span>
          <span>{t.footer[1]}</span>
        </div>
      </div>
    ),
    CANADA_OG_SIZE
  );
}
