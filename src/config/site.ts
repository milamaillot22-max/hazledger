/**
 * Single source of truth for brand, routes and marketing links.
 * Rename the product here — every page reads from this file.
 */
export const routes = {
  home: "/",
  login: "/login",
  signup: "/signup",
  dashboard: "/dashboard",
  onboarding: "/onboarding",
  authCallback: "/auth/callback",
  sdsLibrary: "/dashboard/sds",
  sdsScan: "/dashboard/sds/scan",
  sdsReport: "/dashboard/sds/report",
  sdsLabels: "/dashboard/sds/labels",
  sdsArchive: "/dashboard/sds/archive",
  sdsRooms: "/dashboard/sds/rooms",
  sdsShelf: "/dashboard/sds/shelf",
  training: "/dashboard/training",
  trainingModules: "/dashboard/training/modules",
  trainingWhmis: "/dashboard/training/whmis",
  hazcomProgram: "/dashboard/sds/program",
  readiness: "/dashboard/readiness",
  ask: "/dashboard/ask",
  locations: "/dashboard/locations",
  orders: "/dashboard/orders",
  bloodborne: "/dashboard/bloodborne",
  bloodbornePlan: "/dashboard/bloodborne/plan",
  inspectionDay: "/dashboard/readiness/inspection-day",
  shareFile: "/dashboard/readiness/share",
  billing: "/dashboard/billing",
  dataExport: "/dashboard/export",
  teamAccess: "/dashboard/team-access",
  team: "/dashboard/team",
  teamAccessPrint: "/dashboard/team-access/print",
  solutions: "/solutions",
  solution: (slug: string) => `/solutions/${slug}`,
  product: "/product",
  pricing: "/pricing",
  blog: "/resources/blog",
  blogPost: (slug: string) => `/resources/blog/${slug}`,
  about: "/about",
  labelMaker: "/tools/secondary-container-label-generator",
  terms: "/legal/terms",
  privacy: "/legal/privacy",
  termsFr: "/fr/conditions-utilisation",
  privacyFr: "/fr/confidentialite",
} as const;

/** Login-free micro-training page opened from an employee's private link. */
export const publicTrainingPath = (token: string) => `/t/${token}`;

/** Login-free employee view opened by the team QR code. */
export const publicLibraryPath = (token: string) => `/c/${token}`;

/** US national Poison Help line (America's Poison Centers). */
export const POISON_HELP_LINE = { display: "1-800-222-1222", tel: "+18002221222" } as const;

export const siteConfig = {
  name: "HazLedger",
  tagline: "OSHA compliance for dental, veterinary & medical practices",
  description:
    "Scan and organize every Safety Data Sheet in your dental, veterinary or medical practice. HazLedger keeps your SDS library current, reviewed and one QR scan away for your team — built for OSHA HazCom (29 CFR 1910.1200) and HazCom 2024.",
  copyrightYear: 2026,
  contactEmail: "sales@gethazledger.com",
  /**
   * Legal operator shown in the Terms and Privacy Policy (Swiss e-commerce rules
   * require a name and postal address). null until confirmed by the owner.
   */
  legalEntity: { name: "Johanna Keisler (sole proprietor)", address: "Le Montrobert 4, 1483 Frasses, Switzerland" } as null | {
    name: string;
    address: string;
  },
  /** Seat that sets the competent courts in the Terms. */
  legalSeat: "the canton of Fribourg, Switzerland",
  links: {
    // Swap for a Cal.com / Calendly link once sales booking is live.
    bookDemo: "/#demo",
    startTrial: routes.signup,
    signIn: routes.login,
  },
  /** Top-level pages; Solutions and Resources menus are built from their data. */
  nav: [
    { label: "Product", href: "/product" },
    { label: "Pricing", href: "/pricing" },
  ],
  trialDays: 14,
  /**
   * Official profiles of the company (LinkedIn page, Crunchbase, G2, Capterra,
   * Product Hunt…). Added to the Organization markup as `sameAs` so Google and
   * AI assistants connect them to this site. Add each URL once the profile exists.
   */
  sameAs: ["https://www.g2.com/products/hazledger/reviews"] as string[],
  /**
   * Other ways people type the brand. Sent as `alternateName` so Google ties them
   * to this site (and stops treating "hazledger" as a typo of a similar name).
   */
  alternateNames: ["Haz Ledger", "GetHazLedger", "gethazledger.com"],
  /** Turn on once the Google provider is enabled in Supabase Auth (Authentication → Providers). */
  googleSignIn: false as boolean,
} as const;

export type SiteConfig = typeof siteConfig;

/**
 * Default share images. A page that sets its own `openGraph` replaces the
 * inherited one (metadata is merged shallowly), so it lists one of these.
 */
export const SHARE_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: "HazLedger" } as const;
export const SHARE_IMAGE_FR = { url: "/fr/opengraph-image", width: 1200, height: 630, alt: "HazLedger" } as const;
