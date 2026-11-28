import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";

import { AppMockup } from "@/components/product/app-mockup";
import { routes, siteConfig } from "@/config/site";
import { PILLAR_SLUG } from "@/features/blog/guides";

/** Every proof point must stay literally true — see README "Claims policy". */
const PROOF = [
  "Built for OSHA 29 CFR 1910.1200 and HazCom 2024",
  "US-hosted · AES-256 encrypted",
  "No login for your staff",
];

/**
 * Home hero: one idea, said plainly, then the product itself.
 * Light, centered, no decorative motion: the app screenshot is the visual.
 */
export function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[#f5f5f7] via-white to-white">
      <div className="mx-auto max-w-5xl px-4 pt-14 text-center sm:px-6 sm:pt-20 lg:pt-24">
        <Link
          href={routes.blogPost(PILLAR_SLUG)}
          className="group inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
        >
          New: the complete OSHA HazCom guide for healthcare practices
          <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>

        <h1 className="mx-auto mt-6 max-w-4xl text-[2.6rem] leading-[1.04] font-semibold tracking-[-0.04em] text-balance text-slate-950 sm:text-6xl lg:text-[4.5rem]">
          Every Safety Data Sheet. Current, checked, one scan away.
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-pretty text-slate-500 sm:text-xl">
          {siteConfig.name} is SDS management software for medical clinics, surgery centers, veterinary and dental
          practices. Snap a label, confirm what AI extracts, and every employee can open it from a QR poster. Ready on the
          day OSHA walks in.
        </p>

        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href={siteConfig.links.startTrial}
            className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-7 text-[16px] font-medium text-white transition-colors hover:bg-primary-hover sm:w-auto"
          >
            Start your {siteConfig.trialDays}-day free trial
            <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
          <Link
            href="#demo-steps"
            className="inline-flex h-12 w-full items-center justify-center gap-1 rounded-full px-6 text-[16px] font-medium text-primary hover:underline sm:w-auto"
          >
            See how it works
            <ChevronRight className="size-4" />
          </Link>
        </div>
        <p className="mt-4 text-sm text-slate-500">$0 today · Set up in an afternoon · Cancel anytime</p>
      </div>

      <div className="mx-auto mt-14 max-w-6xl px-4 sm:mt-16 sm:px-6">
        <AppMockup className="mx-auto max-w-5xl" />
      </div>

      <ul
        aria-label="Compliance and security"
        className="mx-auto mt-16 flex max-w-5xl flex-col items-center justify-center gap-x-8 gap-y-2 px-4 pb-16 text-sm text-slate-500 sm:mt-20 sm:flex-row sm:px-6"
      >
        {PROOF.map((p) => (
          <li key={p} className="flex items-center gap-2">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
            {p}
          </li>
        ))}
      </ul>
    </section>
  );
}
