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
  "Inspection check citing each paragraph, with State Plan rules (Cal/OSHA, Minnesota)",
  "Emergency eyewash check derived from the corrosive products in the SDS library (29 CFR 1910.151(c))",
  "One-click export of every record and original SDS file",
];

/**
 * schema.org SoftwareApplication. Only verifiable facts: no ratings or reviews
 * until real ones exist.
 */
const ORG_ID = () => absoluteUrl("/#organization");
const WEBSITE_ID = () => absoluteUrl("/#website");
const SOFTWARE_ID = () => absoluteUrl(`${routes.product}#software`);

/**
 * Topics the brand should be associated with (entity clarity for Google's
 * Knowledge Graph and for AI assistants). Keep to what the site actually covers.
 */
const KNOWS_ABOUT = [
  "OSHA Hazard Communication Standard (29 CFR 1910.1200)",
  "HazCom 2024",
  "Safety Data Sheet (SDS) management",
  "Globally Harmonized System (GHS) labeling",
  "Secondary container labeling",
  "Written hazard communication program",
  "HazCom employee training",
  "OSHA formaldehyde standard (29 CFR 1910.1048)",
  "Waste anesthetic gases",
  "High-level disinfection",
  "OSHA compliance for dental practices",
  "OSHA compliance for veterinary practices",
  "OSHA compliance for medical clinics",
];

/** The company behind the site. Rendered on every marketing page. */
export function organizationStructuredData() {
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": ORG_ID(),
      name: siteConfig.name,
      alternateName: siteConfig.alternateNames,
      disambiguatingDescription:
        "HazLedger (gethazledger.com) is SDS management and OSHA HazCom compliance software for medical, veterinary and dental practices. Not affiliated with HazardLedger.",
      url: absoluteUrl("/"),
      logo: { "@type": "ImageObject", url: absoluteUrl("/icon.svg") },
      email: siteConfig.contactEmail,
      description: siteConfig.description,
      slogan: siteConfig.tagline,
      areaServed: { "@type": "Country", name: "United States" },
      knowsAbout: KNOWS_ABOUT,
      ...(siteConfig.sameAs.length ? { sameAs: siteConfig.sameAs } : {}),
      contactPoint: { "@type": "ContactPoint", contactType: "sales", email: siteConfig.contactEmail, availableLanguage: "English" },
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": WEBSITE_ID(),
      // Google's site name in results comes from WebSite `name` / `alternateName` on the home page.
      name: siteConfig.name,
      alternateName: siteConfig.alternateNames,
      url: absoluteUrl("/"),
      inLanguage: "en-US",
      publisher: { "@id": ORG_ID() },
    },
  ];
}

function softwareApplication({ description, audience }: { description: string; audience?: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": SOFTWARE_ID(),
    name: siteConfig.name,
    url: absoluteUrl(routes.product),
    description,
    publisher: { "@id": ORG_ID() },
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
        // The pricing page, not /signup: sign-up is noindex and blocked in robots.txt.
        url: absoluteUrl(routes.pricing),
        description: `${p.tagline} ${p.locations > 1 ? `Up to ${p.locations} locations` : "Per location"}, per month. ${siteConfig.trialDays}-day free trial, cancel anytime.`,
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
    softwareApplication({ description: s.metaDescription, audience: s.audience }),
    faqPage(s.faq),
    breadcrumbs([{ name: s.name, path }]),
  ];
}

/** Home: the product (Organization and WebSite come from the marketing layout). */
export function homeStructuredData() {
  return [softwareApplication({ description: siteConfig.description })];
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
  return [softwareApplication({ description }), breadcrumbs([{ name: "Product", path: routes.product }])];
}

export function pricingStructuredData(faq: { q: string; a: string }[]) {
  return [
    softwareApplication({ description: siteConfig.description }),
    faqPage(faq),
    breadcrumbs([{ name: "Pricing", path: routes.pricing }]),
  ];
}

export function articleStructuredData(post: Post) {
  const path = routes.blogPost(post.slug);
  const data: object[] = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      "@id": absoluteUrl(`${path}#article`),
      headline: post.seoTitle ?? post.title,
      alternativeHeadline: post.title,
      description: post.description,
      ...(post.summary ? { abstract: post.summary.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") } : {}),
      datePublished: post.publishedAt,
      dateModified: post.updatedAt ?? post.publishedAt,
      inLanguage: "en-US",
      articleSection: post.category,
      keywords: post.keywords.join(", "),
      wordCount: wordCount(post),
      mainEntityOfPage: { "@type": "WebPage", "@id": absoluteUrl(path) },
      isPartOf: { "@id": WEBSITE_ID() },
      image: absoluteUrl(post.cover.src),
      author: { "@type": "Organization", name: `${siteConfig.name} Editorial`, url: absoluteUrl(`${routes.about}#editorial-policy`) },
      publisher: { "@id": ORG_ID() },
      about: post.specialties.map((s) => ({ "@type": "Thing", name: `${s} practices` })),
      audience: { "@type": "BusinessAudience", audienceType: "Practice managers and safety officers in US healthcare practices" },
      citation: post.sources.map((s) => ({ "@type": "CreativeWork", name: s.label, url: s.url })),
      ...(post.download
        ? { associatedMedia: { "@type": "MediaObject", name: post.download.label, contentUrl: absoluteUrl(post.download.href), encodingFormat: "application/pdf" } }
        : {}),
    },
    breadcrumbs([
      { name: "Resources", path: routes.blog },
      { name: post.seoTitle ?? post.title, path },
    ]),
  ];
  if (post.faq?.length) data.push(faqPage(post.faq.map((f) => ({ q: f.q, a: f.a.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") }))));
  return data;
}

function wordCount(post: Post) {
  const text = post.blocks
    .map((b) =>
      b.type === "ul"
        ? b.items.join(" ")
        : b.type === "table"
          ? [...b.head, ...b.rows.flat()].join(" ")
          : b.type === "callout"
            ? `${b.title} ${b.text}`
            : b.type === "download"
              ? ""
              : b.text,
    )
    .join(" ");
  return text.split(/\s+/).filter(Boolean).length;
}

/** /resources/blog: the guides as a Blog with its posts. */
export function blogIndexStructuredData(posts: Post[], description: string) {
  return [
    {
      "@context": "https://schema.org",
      "@type": "Blog",
      "@id": absoluteUrl(`${routes.blog}#blog`),
      name: `${siteConfig.name} OSHA HazCom guides`,
      description,
      url: absoluteUrl(routes.blog),
      inLanguage: "en-US",
      publisher: { "@id": ORG_ID() },
      blogPost: posts.map((p) => ({
        "@type": "BlogPosting",
        "@id": absoluteUrl(`${routes.blogPost(p.slug)}#article`),
        headline: p.seoTitle ?? p.title,
        url: absoluteUrl(routes.blogPost(p.slug)),
        datePublished: p.publishedAt,
        dateModified: p.updatedAt ?? p.publishedAt,
      })),
    },
    breadcrumbs([{ name: "Resources", path: routes.blog }]),
  ];
}
