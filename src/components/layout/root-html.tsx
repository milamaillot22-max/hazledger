import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/next";
import { Public_Sans } from "next/font/google";

import { siteConfig } from "@/config/site";
import { env } from "@/lib/env";

// Public Sans: the US Web Design System typeface. Built for regulatory sites read by
// everyone, it signals institutional seriousness to practice managers. Upright only.
// Latin-ext carries every French accent and ligature (é, è, à, ç, œ).
const publicSans = Public_Sans({
  variable: "--font-public-sans",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

/** Site-wide metadata. Each root layout (US site, /ca, /fr) starts from it. */
export const baseMetadata: Metadata = {
  metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
  title: {
    default: `${siteConfig.name} — ${siteConfig.tagline}`,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
  openGraph: {
    type: "website",
    siteName: siteConfig.name,
    locale: "en_US",
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
  },
  // Card type only: X falls back to each page's og:title / og:description. Setting
  // a title here made every page share the home page's title on X and LinkedIn.
  twitter: { card: "summary_large_image" },
  // Let Google (and AI Overviews) show full snippets and large image previews.
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large", "max-video-preview": -1 },
  },
  applicationName: siteConfig.name,
  category: "Business software",
};

export const baseViewport: Viewport = {
  themeColor: "#ffffff",
};

/**
 * The <html> document. One per root layout, so the language attribute is right in
 * the server HTML of every page: en-US for the US site, en-CA for /ca, fr-CA for /fr.
 */
export function RootHtml({ lang, children }: { lang: "en-US" | "en-CA" | "fr-CA"; children: ReactNode }) {
  return (
    <html lang={lang} className={`${publicSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {children}
        {/* Vercel Web Analytics: anonymous, cookie-free visit counts. */}
        <Analytics />
      </body>
    </html>
  );
}
