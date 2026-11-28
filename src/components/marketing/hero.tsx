import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";

import { WaterCluster } from "@/components/marketing/water/water-cluster";
import { routes, siteConfig } from "@/config/site";
import { PILLAR_SLUG } from "@/features/blog/guides";

/**
 * Home hero, Navette structure: the standard and specialties as an underlined
 * eyebrow, the category as a two-line title, one paragraph, one primary action
 * and one secondary link, then what's included. The water cluster sits on the
 * right as the brand's signature object.
 */
export function Hero() {
  return (
    <section className="hero-wash relative">
      <div className="mx-auto grid max-w-6xl items-center px-4 sm:px-6 lg:min-h-[min(760px,calc(100svh-68px))] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="relative z-10 max-w-[640px] pt-4 pb-16 lg:py-16">
          <Link
            href={routes.blogPost(PILLAR_SLUG)}
            className="inline-block border-b-[1.5px] border-current pb-0.5 text-[15px] font-semibold text-primary hover:text-primary-hover"
          >
            OSHA HazCom · 29 CFR 1910.1200 · Medical, veterinary, dental
          </Link>

          <h1 className="mt-7 text-[2.6rem] leading-[1.05] font-bold tracking-[-0.025em] text-balance text-slate-950 sm:text-[3.4rem] lg:text-[3.9rem]">
            SDS management for healthcare practices
          </h1>

          <p className="mt-6 max-w-[34em] text-lg leading-relaxed text-slate-600 sm:text-xl">
            Scan a product label and {siteConfig.name} drafts the Safety Data Sheet record for you to confirm. Every employee
            opens it from a QR poster, on any shift, and your practice stays ready for an OSHA inspection.
          </p>
          <p className="mt-2.5 text-lg text-slate-600 sm:text-xl">Set up in an afternoon. Nothing to install.</p>

          <div className="mt-9 flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7">
            <Link
              href={siteConfig.links.startTrial}
              className="btn-glow inline-flex h-14 items-center justify-center gap-3 rounded-md px-7 text-[17px] font-semibold transition-colors"
            >
              Start {siteConfig.trialDays}-day free trial
              <ArrowUpRight aria-hidden="true" className="size-[18px]" />
            </Link>
            <Link
              href="#pricing"
              className="inline-flex w-fit items-center gap-2 border-b-[1.5px] border-slate-200 pb-1.5 text-[17px] font-semibold text-slate-950 transition-colors hover:border-slate-950"
            >
              See pricing
              <ArrowDown aria-hidden="true" className="size-[17px]" />
            </Link>
          </div>

          <Link
            href={routes.product}
            className="mt-7 inline-block border-b-[1.5px] border-slate-950 pb-0.5 text-base font-semibold text-slate-950 hover:text-primary hover:border-primary"
          >
            Written HazCom program and secondary container labels included.
          </Link>
        </div>

        <WaterCluster className="order-first -mx-4 h-[min(64vw,440px)] sm:-mx-6 lg:order-none lg:mx-0 lg:-mr-6 lg:h-full lg:min-h-[620px]" />
      </div>
    </section>
  );
}
