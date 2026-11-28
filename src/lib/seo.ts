import { CURRENCY, PLANS } from "@/config/pricing";
import { routes, siteConfig } from "@/config/site";
import type { Post } from "@/features/blog/posts";
import type { Solution } from "@/features/solutions/data";
import { env } from "@/lib/env";

export const absoluteUrl = (path: string) => new URL(path, env.NEXT_PUBLIC_SITE_URL).toString();

/** Serialize JSON-LD safely for a <script> tag. */
export function jsonLd(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}

/** Shipped capabilities only — keep in sync with the product. */
const FEATURE_LIST = [
  "AI extraction of Safety Data Sheets from PDFs and label photos",
  "Human review with CAS-number validation before records go live",
  "Login-free staff access by team QR poster",
  "Emergency-first staff view: first aid, spills, PPE",
  "Written hazard communication program drafted from the SDS library",
  "Printable workplace labels for secondary containers",
  "HazCom training log for staff (29 CFR 1910.1200(h))",
  "30-year archive of retired SDSs (29 CFR 1910.1020)",
];

/**
 * schema.org SoftwareApplication. Only verifiable facts: no ratings or reviews
 * until real ones exist.
 */
function softwareApplication({ path, description, audience }: { path: string; description: string; audience?: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: siteConfig.name,
    url: absoluteUrl(path),
    description,
    applicationCategory: "BusinessApplication",
    applicationSubCategory: "Safety Data Sheet (SDS) management and OSHA HazCom compliance",
    operatingSystem: "Web browser (desktop and mobile)",
    audience: {
      "@type": "BusinessAudience",
      audienceType: audience ?? "Dental, veterinary and medical practices",
      geographicArea: { "@type": "Country", name: "United States" },
    },
    featureList: FEATURE_LIST,
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: CURRENCY,
      lowPrice: Math.min(...PLANS.map((p) => p.monthly)).toFixed(2),
      highPrice: Math.max(...PLANS.map((p) => p.monthly)).toFixed(2),
      offerCount: PLANS.length,
      offers: PLANS.map((p) => ({
        "@type": "Offer",
        name: `${p.name} subscription`,
        price: p.monthly.toFixed(2),
        priceCurrency: CURRENCY,
        url: absoluteUrl(`${routes.signup}?plan=${p.id}`),
        description: `Everything included, per location per month. ${siteConfig.trialDays}-day free trial, cancel anytime.`,
      })),
    },
  };
}

function faqPage(faq: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

function breadcrumbs(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: siteConfig.name, path: "/" }, ...items].map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: absoluteUrl(it.path),
    })),
  };
}

/** FAQPage markup for an on-page FAQ (questions must match the visible text). */
export function faqStructuredData(faq: { q: string; a: string }[]) {
  return faqPage(faq);
}

export function solutionStructuredData(s: Solution) {
  const path = routes.solution(s.slug);
  return [
    softwareApplication({ path, description: s.metaDescription, audience: s.audience }),
    faqPage(s.faq),
    breadcrumbs([{ name: s.name, path }]),
  ];
}

/** Home: who we are, the site, and the product. */
export function homeStructuredData() {
  const org = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": absoluteUrl("/#organization"),
    name: siteConfig.name,
    url: absoluteUrl("/"),
    logo: absoluteUrl("/icon.svg"),
    email: siteConfig.contactEmail,
    description: siteConfig.description,
    areaServed: { "@type": "Country", name: "United States" },
  };
  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": absoluteUrl("/#website"),
    name: siteConfig.name,
    url: absoluteUrl("/"),
    inLanguage: "en-US",
    publisher: { "@id": absoluteUrl("/#organization") },
  };
  return [org, website, softwareApplication({ path: "/", description: siteConfig.description })];
}

/** /solutions hub: the three specialty pages as an ItemList. */
export function solutionsHubStructuredData(items: { name: string; path: string }[]) {
  return [
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, url: absoluteUrl(it.path) })),
    },
    breadcrumbs([{ name: "Solutions", path: "/solutions" }]),
  ];
}

export function productStructuredData(description: string) {
  return [softwareApplication({ path: routes.product, description }), breadcrumbs([{ name: "Product", path: routes.product }])];
}

export function pricingStructuredData(faq: { q: string; a: string }[]) {
  return [
    softwareApplication({ path: routes.pricing, description: siteConfig.description }),
    faqPage(faq),
    breadcrumbs([{ name: "Pricing", path: routes.pricing }]),
  ];
}

export function articleStructuredData(post: Post) {
  const path = routes.blogPost(post.slug);
  return [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: post.description,
      datePublished: post.publishedAt,
      dateModified: post.updatedAt ?? post.publishedAt,
      inLanguage: "en-US",
      keywords: post.keywords.join(", "),
      mainEntityOfPage: absoluteUrl(path),
      image: absoluteUrl(post.cover.src),
      author: { "@type": "Organization", name: `${siteConfig.name} Editorial`, url: absoluteUrl(`${routes.about}#editorial-policy`) },
      publisher: { "@id": absoluteUrl("/#organization"), "@type": "Organization", name: siteConfig.name, url: absoluteUrl("/"), logo: { "@type": "ImageObject", url: absoluteUrl("/icon.svg") } },
      about: post.specialties.map((s) => ({ "@type": "Thing", name: `${s} practices` })),
      citation: post.sources.map((s) => s.url),
    },
    breadcrumbs([
      { name: "Blog", path: routes.blog },
      { name: post.title, path },
    ]),
  ];
}
