import Link from "next/link";

import { CanadaShell } from "@/components/canada/shell";
import { canadaPath } from "@/features/canada/content";

const TEXT = {
  en: { title: "Page not found", body: "The page you requested does not exist or has moved.", cta: "Back to HazLedger Canada" },
  fr: { title: "Page introuvable", body: "La page demandée n'existe pas ou a été déplacée.", cta: "Retour à l'accueil de HazLedger Canada" },
} as const;

export default function NotFound() {
  const t = TEXT.fr;
  return (
    <CanadaShell locale="fr" alternate={canadaPath("en")}>
      <section className="mx-auto w-full max-w-xl flex-1 px-6 py-24">
        <p className="text-sm font-semibold text-blue-700">404</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">{t.title}</h1>
        <p className="mt-4 text-lg text-slate-600">{t.body}</p>
        <Link href={canadaPath("fr")} className="mt-8 inline-flex text-[15px] font-semibold text-blue-700">
          {t.cta}
        </Link>
      </section>
    </CanadaShell>
  );
}
