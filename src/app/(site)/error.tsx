"use client";

import { useEffect } from "react";

/**
 * Shown instead of a page that failed to render. Bilingual because the
 * page's language is not known here; the error reference (digest) matches
 * the server log line written by src/instrumentation.ts.
 */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = typeof error === "object" && error !== null && "digest" in error ? String((error as { digest: unknown }).digest) : null;
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <h1 className="text-xl font-semibold text-slate-900">
        <span lang="en">Something went wrong on this page.</span>{" "}
        <span lang="fr" className="block text-base font-normal text-slate-600">Une erreur est survenue sur cette page.</span>
      </h1>
      <p className="mt-3 text-sm text-slate-600">
        <span lang="en">Nothing you saved was lost. Try again; if it keeps happening, write to sales@gethazledger.com.</span>{" "}
        <span lang="fr" className="block">Rien de ce que vous avez enregistré n&apos;est perdu. Réessayez; si le problème persiste, écrivez à sales@gethazledger.com.</span>
      </p>
      {digest ? <p className="mt-3 font-mono text-xs text-slate-500">Ref. {digest}</p> : null}
      <button
        type="button"
        onClick={() => retry()}
        className="mt-6 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90"
      >
        Try again · Réessayer
      </button>
    </div>
  );
}
