import type { Metadata } from "next";
import Link from "next/link";

import { RootHtml } from "@/components/layout/root-html";
import "./globals.css";

export const metadata: Metadata = {
  title: "Page not found · HazLedger",
  robots: { index: false, follow: true },
};

/** 404 for any URL outside the app's routes (the site has one root layout per language). */
export default function GlobalNotFound() {
  return (
    <RootHtml lang="en-US">
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-6 py-24">
        <p className="text-sm font-semibold text-blue-700">404</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">Page not found</h1>
        <p className="mt-4 text-lg text-slate-600">The page you requested does not exist or has moved.</p>
        <p lang="fr-CA" className="mt-1 text-lg text-slate-600">
          La page demandée n&apos;existe pas ou a été déplacée.
        </p>
        <nav className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-[15px] font-semibold text-blue-700">
          <Link href="/">HazLedger (United States)</Link>
          <Link href="/ca">HazLedger Canada</Link>
          <Link href="/fr" lang="fr-CA">
            HazLedger Canada (français)
          </Link>
        </nav>
      </main>
    </RootHtml>
  );
}
