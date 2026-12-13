import type { MetadataRoute } from "next";

import { absoluteUrl } from "@/lib/seo";

/**
 * One group for every crawler, AI search bots included (OAI-SearchBot, ChatGPT-User,
 * PerplexityBot, ClaudeBot, Google-Extended…): being cited in AI answers requires
 * being crawlable. Only private or no-value URLs are blocked, so crawl budget on a
 * new domain goes to the pages we want indexed.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/dashboard", "/onboarding", "/auth/", "/c/", "/t/", "/share/", "/login", "/signup", "/api/"],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
