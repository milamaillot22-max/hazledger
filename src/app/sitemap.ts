import type { MetadataRoute } from "next";

import { routes } from "@/config/site";
import { POSTS } from "@/features/blog/posts";
import { canadaPath, PROVINCE_ORDER, type CanadaLocale } from "@/features/canada/content";
import { PICTOGRAMS_PATH, PICTOGRAMS_UPDATED } from "@/features/canada/pictograms";
import { CANADA_PAGES_LIVE } from "@/features/canada/seo";
import type { WhmisProvince } from "@/features/readiness/whmis-rules";
import { SOLUTIONS } from "@/features/solutions/data";
import { absoluteUrl } from "@/lib/seo";

/**
 * Last substantive change to the static marketing pages. Google only trusts
 * <lastmod> when it is accurate: bump it when page content really changes,
 * not on every deploy.
 */
const PAGES_UPDATED = "2026-12-02";
const LEGAL_UPDATED = "2026-12-09";
const CANADA_UPDATED = "2026-12-09";
const TOOLS_UPDATED = "2026-12-16";

const latestPost = POSTS.map((p) => p.updatedAt ?? p.publishedAt).sort().at(-1) ?? PAGES_UPDATED;

/** Public, indexable pages only. App, auth and staff QR views are excluded. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: absoluteUrl("/"), lastModified: PAGES_UPDATED, changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl(routes.product), lastModified: PAGES_UPDATED, changeFrequency: "monthly", priority: 0.9 },
    { url: absoluteUrl(routes.pricing), lastModified: PAGES_UPDATED, changeFrequency: "monthly", priority: 0.9 },
    { url: absoluteUrl(routes.solutions), lastModified: PAGES_UPDATED, changeFrequency: "monthly", priority: 0.8 },
    ...SOLUTIONS.map((s) => ({
      url: absoluteUrl(routes.solution(s.slug)),
      lastModified: s.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.9,
    })),
    { url: absoluteUrl(routes.blog), lastModified: latestPost, changeFrequency: "weekly", priority: 0.8 },
    ...POSTS.map((p) => ({
      url: absoluteUrl(routes.blogPost(p.slug)),
      lastModified: p.updatedAt ?? p.publishedAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    { url: absoluteUrl(routes.labelMaker), lastModified: TOOLS_UPDATED, changeFrequency: "monthly", priority: 0.8 },
    { url: absoluteUrl(routes.about), lastModified: PAGES_UPDATED, changeFrequency: "yearly", priority: 0.4 },
    { url: absoluteUrl(routes.terms), lastModified: LEGAL_UPDATED, changeFrequency: "yearly", priority: 0.2 },
    { url: absoluteUrl(routes.privacy), lastModified: LEGAL_UPDATED, changeFrequency: "yearly", priority: 0.2 },
    ...(CANADA_PAGES_LIVE ? canadaEntries() : []),
    ...(CANADA_PAGES_LIVE
      ? [
          { url: absoluteUrl(routes.termsFr), lastModified: LEGAL_UPDATED, changeFrequency: "yearly" as const, priority: 0.2 },
          { url: absoluteUrl(routes.privacyFr), lastModified: LEGAL_UPDATED, changeFrequency: "yearly" as const, priority: 0.2 },
        ]
      : []),
  ];
}

/** Each Canadian page with its translation (hreflang in the sitemap, matching the pages' own tags). */
function canadaEntries(): MetadataRoute.Sitemap {
  const pages: (WhmisProvince | undefined)[] = [undefined, ...PROVINCE_ORDER];
  const hubs: MetadataRoute.Sitemap = pages.flatMap((province) =>
    (["en", "fr"] as CanadaLocale[]).map((locale) => ({
      url: absoluteUrl(canadaPath(locale, province)),
      lastModified: CANADA_UPDATED,
      changeFrequency: "monthly" as const,
      priority: province ? 0.8 : 0.9,
      alternates: {
        languages: {
          "en-CA": absoluteUrl(canadaPath("en", province)),
          "fr-CA": absoluteUrl(canadaPath("fr", province)),
        },
      },
    }))
  );
  return hubs.concat(
    (["en", "fr"] as CanadaLocale[]).map((locale) => ({
      url: absoluteUrl(PICTOGRAMS_PATH[locale]),
      lastModified: PICTOGRAMS_UPDATED,
      changeFrequency: "yearly" as const,
      priority: 0.7,
      alternates: {
        languages: { "en-CA": absoluteUrl(PICTOGRAMS_PATH.en), "fr-CA": absoluteUrl(PICTOGRAMS_PATH.fr) },
      },
    }))
  );
}
