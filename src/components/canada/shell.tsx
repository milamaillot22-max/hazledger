import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { routes, siteConfig } from "@/config/site";
import { CANADA_TEXT, PROVINCE_ORDER, canadaPath, type CanadaLocale } from "@/features/canada/content";
import { PICTOGRAMS_PATH, PICTOGRAMS_TEXT } from "@/features/canada/pictograms";

const linkClass =
  "rounded-md px-3 py-2 text-[14.5px] font-medium text-slate-600 transition-colors outline-none hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-sky-300";

/** Sign-up and sign-in links carry the language, so the forms open in it (see proxy.ts). */
export const signupHref = (locale: CanadaLocale) => `${routes.signup}?lang=${locale}&source=canada-${locale}`;
export const loginHref = (locale: CanadaLocale) => `${routes.login}?lang=${locale}`;

/**
 * Header and footer of the Canadian pages. `alternate` is the same page in
 * the other language, so the language link never drops the reader on a home page.
 */
export function CanadaShell({
  locale,
  alternate,
  children,
}: {
  locale: CanadaLocale;
  alternate: string;
  children: React.ReactNode;
}) {
  const t = CANADA_TEXT[locale];
  const other: CanadaLocale = locale === "fr" ? "en" : "fr";
  const home = canadaPath(locale);
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/90 backdrop-blur-xl backdrop-saturate-150">
        <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Logo href={home} label={t.nav.home} />
            <nav aria-label={locale === "fr" ? "Navigation principale" : "Main"} className="hidden md:block">
              <ul className="flex items-center gap-0.5">
                <li>
                  <Link href={`${home}#demo`} className={linkClass}>
                    {t.nav.product}
                  </Link>
                </li>
                <li>
                  <Link href={`${home}#provinces`} className={linkClass}>
                    {t.nav.provinces}
                  </Link>
                </li>
                <li>
                  <Link href={`${home}#pricing`} className={linkClass}>
                    {t.nav.pricing}
                  </Link>
                </li>
                <li>
                  <Link href={`${home}#faq`} className={linkClass}>
                    {t.nav.faq}
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <Link
              href={alternate}
              hrefLang={CANADA_TEXT[other].htmlLang}
              lang={CANADA_TEXT[other].htmlLang}
              aria-label={t.nav.otherLanguageLabel}
              className={linkClass}
            >
              {t.nav.otherLanguage}
            </Link>
            <Link href={loginHref(locale)} className={`${linkClass} hidden sm:inline-flex`}>
              {t.nav.signIn}
            </Link>
            <Link
              href={signupHref(locale)}
              className="btn-glow inline-flex h-10 items-center rounded-md px-4 text-[14.5px] font-semibold whitespace-nowrap"
            >
              {t.nav.start}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-deep text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="max-w-xs">
            <Logo badge tone="dark" href={home} label={t.nav.home} />
            <p className="mt-4 text-sm leading-relaxed text-white/70">{t.footer.tagline}</p>
            <p className="mt-4 text-sm">
              <Link href={PICTOGRAMS_PATH[locale]} className="text-white/70 underline underline-offset-2 hover:text-white">
                {PICTOGRAMS_TEXT[locale].footerLink}
              </Link>
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold">{t.nav.provinces}</p>
            <ul className="mt-4 space-y-2.5 text-sm text-white/70">
              {PROVINCE_ORDER.map((p) => (
                <li key={p}>
                  <Link href={canadaPath(locale, p)} className="hover:text-white">
                    {t.provinces[p].name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/" hrefLang="en-US" className="hover:text-white">
                  {t.nav.us}
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold">{t.footer.legal}</p>
            <ul className="mt-4 space-y-2.5 text-sm text-white/70">
              <li>
                <Link href={locale === "fr" ? routes.termsFr : routes.terms} className="hover:text-white">
                  {t.footer.terms}
                </Link>
              </li>
              <li>
                <Link href={locale === "fr" ? routes.privacyFr : routes.privacy} className="hover:text-white">
                  {t.footer.privacy}
                </Link>
              </li>
              <li>
                <a href={`mailto:${siteConfig.contactEmail}`} className="hover:text-white">
                  {t.footer.contact}
                </a>
              </li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
