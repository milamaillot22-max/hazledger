import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { routes, siteConfig } from "@/config/site";
import { POSTS } from "@/features/blog/posts";
import { SOLUTIONS } from "@/features/solutions/data";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Overview", href: routes.product },
      { label: "Pricing", href: routes.pricing },
      { label: "Start free trial", href: routes.signup },
      { label: "Sign in", href: routes.login },
    ],
  },
  { title: "Solutions", links: [...SOLUTIONS.map((s) => ({ label: s.name, href: routes.solution(s.slug) })), { label: "All specialties", href: routes.solutions }] },
  {
    title: "Resources",
    links: [
      { label: "All guides", href: routes.blog },
      { label: "Free label generator", href: routes.labelMaker },
      ...POSTS.slice(0, 5).map((p) => ({ label: p.title.split(":")[0].split("?")[0], href: routes.blogPost(p.slug) })),
      { label: "About & editorial policy", href: routes.about },
      { label: "Terms of Service", href: routes.terms },
      { label: "Privacy Policy", href: routes.privacy },
    ],
  },
];

export function Footer() {
  return (
    <footer className="bg-deep text-white print:hidden">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-[1.3fr_repeat(3,1fr)]">
        <div className="max-w-xs">
          <Logo badge tone="dark" />
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            SDS management and OSHA Hazard Communication for US medical, veterinary and dental practices.
          </p>
          <p className="mt-5 text-xs font-medium text-white/70">Built for 29 CFR 1910.1200</p>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <p className="text-sm font-semibold text-white">{col.title}</p>
            <ul className="mt-3 space-y-1">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-block py-1 text-sm text-white/80 transition-colors hover:text-white hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs leading-relaxed text-white/60 sm:px-6 md:flex-row md:justify-between">
          <p>
            © {siteConfig.copyrightYear} {siteConfig.name}. Helps you organize Hazard Communication records; does not replace your
            written HazCom program, employee training or professional safety advice. OSHA does not endorse products.
          </p>
          <a href={`mailto:${siteConfig.contactEmail}`} className="shrink-0 text-white/70 hover:text-white">
            {siteConfig.contactEmail}
          </a>
        </div>
      </div>
    </footer>
  );
}
