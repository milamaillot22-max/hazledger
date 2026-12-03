import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Public_Sans } from "next/font/google";

import { siteConfig } from "@/config/site";
import { env } from "@/lib/env";
import "./globals.css";

// Public Sans: the US Web Design System typeface. Built for regulatory sites read by
// everyone, it signals institutional seriousness to US practice managers. Upright only.
const publicSans = Public_Sans({
  variable: "--font-public-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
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

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-US"
      className={`${publicSans.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {children}
        {/* Vercel Web Analytics: anonymous, cookie-free visit counts. */}
        <Analytics />
      </body>
    </html>
  );
}
