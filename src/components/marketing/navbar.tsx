import Link from "next/link";
import { ArrowRight, BookOpen, ChevronDown, PawPrint, Stethoscope } from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { Tooth } from "@/components/icons/tooth";
import { MobileMenu } from "@/components/marketing/mobile-menu";
import { routes, siteConfig } from "@/config/site";
import { POSTS } from "@/features/blog/posts";
import { SOLUTIONS } from "@/features/solutions/data";

export const SECTOR_ICON = { dental: Tooth, veterinary: PawPrint, medical: Stethoscope } as const;

const linkClass =
  "rounded-md px-3 py-2 text-[13.5px] font-medium text-slate-600 transition-colors outline-none hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-sky-300";

/**
 * Dropdown with no JavaScript: the trigger is a real link (crawlable, works
 * without hover), and the panel opens on hover or keyboard focus within.
 */
function Dropdown({ label, href, children }: { label: string; href: string; children: React.ReactNode }) {
  return (
    <li className="group/dd relative">
      <Link href={href} className={`${linkClass} inline-flex items-center gap-1`}>
        {label}
        <ChevronDown aria-hidden="true" className="size-3.5 text-slate-500 transition-transform group-focus-within/dd:rotate-180 group-hover/dd:rotate-180" />
      </Link>
      <div className="invisible absolute top-full left-0 z-50 pt-2 opacity-0 transition-[opacity,visibility] duration-150 group-focus-within/dd:visible group-focus-within/dd:opacity-100 group-hover/dd:visible group-hover/dd:opacity-100">
        <div className="rounded-2xl bg-white p-2 shadow-xl ring-1 shadow-slate-200/70 ring-slate-200/80">{children}</div>
      </div>
    </li>
  );
}

export function Navbar() {
  const guides = POSTS.slice(0, 5);
  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Logo badge />
          <nav aria-label="Main" className="hidden md:block">
            <ul className="flex items-center gap-0.5">
              <li>
                <Link href={routes.product} className={linkClass}>
                  Product
                </Link>
              </li>
              <Dropdown label="Solutions" href={routes.solutions}>
                <ul className="grid w-[380px] gap-1">
                  {SOLUTIONS.map((s) => {
                    const Icon = SECTOR_ICON[s.sector];
                    return (
                      <li key={s.slug}>
                        <Link href={routes.solution(s.slug)} className="flex items-start gap-3 rounded-xl p-3 outline-none hover:bg-slate-50 focus-visible:bg-slate-50">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-primary ring-1 ring-sky-100">
                            <Icon className="size-[18px]" />
                          </span>
                          <span>
                            <span className="block text-sm font-semibold text-slate-900">{s.name}</span>
                            <span className="mt-0.5 block text-xs leading-snug text-slate-500">
                              {s.chemicals
                                .slice(0, 3)
                                .map((c) => c.name.split(" ")[0].replace(/,$/, ""))
                                .join(" · ")}
                            </span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </Dropdown>
              <li>
                <Link href={routes.pricing} className={linkClass}>
                  Pricing
                </Link>
              </li>
              <Dropdown label="Resources" href={routes.blog}>
                <div className="w-[400px]">
                  <Link href={routes.blog} className="flex items-center gap-3 rounded-xl p-3 outline-none hover:bg-slate-50 focus-visible:bg-slate-50">
                    <span className="flex size-9 items-center justify-center rounded-lg bg-success-soft text-success ring-1 ring-emerald-100">
                      <BookOpen className="size-[18px]" />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-slate-900">All OSHA guides</span>
                      <span className="block text-xs text-slate-500">HazCom, SDS access, labels, programs, penalties</span>
                    </span>
                  </Link>
                  <ul className="mt-1 border-t border-slate-100 pt-1">
                    {guides.map((p) => (
                      <li key={p.slug}>
                        <Link
                          href={routes.blogPost(p.slug)}
                          className="block rounded-lg px-3 py-2 text-[13px] leading-snug text-slate-700 outline-none hover:bg-slate-50 hover:text-slate-950 focus-visible:bg-slate-50"
                        >
                          {p.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </Dropdown>
            </ul>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Link href={siteConfig.links.signIn} className={`hidden sm:block ${linkClass}`}>
            Sign in
          </Link>
          <Link
            href={siteConfig.links.startTrial}
            className="group hidden items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[13.5px] font-medium text-white transition-colors hover:bg-primary-hover sm:inline-flex"
          >
            Start free trial
            <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}
