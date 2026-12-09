import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";

import { unsubscribeFromDigest } from "@/features/digest/unsubscribe-action";

export const metadata: Metadata = { title: "Weekly email · Courriel hebdomadaire", robots: { index: false } };

/** The email adds l=fr for Québec clinics; the reader may not be signed in, so the link carries the language. */
const TEXT = {
  en: {
    doneTitle: "You're unsubscribed",
    doneBody: "You won't receive the Monday email anymore. Your inspection check stays available in HazLedger.",
    expiredTitle: "This link has expired",
    expiredBody: "Use the link in your latest weekly email, or contact us and we'll stop it for you.",
    askTitle: "Stop the weekly email?",
    askBody: "You'll stop receiving the Monday summary for this clinic.",
    button: "Stop the weekly email",
  },
  fr: {
    doneTitle: "Votre désabonnement est confirmé",
    doneBody: "Vous ne recevrez plus le courriel du lundi. Votre vérification d'inspection reste accessible dans HazLedger.",
    expiredTitle: "Ce lien a expiré",
    expiredBody: "Utilisez le lien de votre plus récent courriel hebdomadaire, ou écrivez-nous et nous l'arrêterons pour vous.",
    askTitle: "Ne plus recevoir le courriel hebdomadaire?",
    askBody: "Vous ne recevrez plus le bilan du lundi pour cette clinique.",
    button: "Ne plus recevoir ce courriel",
  },
} as const;

async function confirmUnsubscribe(formData: FormData) {
  "use server";
  const ok = await unsubscribeFromDigest({
    c: formData.get("c") as string | null,
    u: formData.get("u") as string | null,
    t: formData.get("t") as string | null,
  });
  const lang = formData.get("l") === "fr" ? "&l=fr" : "";
  redirect(`/digest/unsubscribe?done=${ok ? "1" : "0"}${lang}`);
}

/**
 * A button, not an automatic unsubscribe on page load: mail security scanners
 * open every link in an email, which would unsubscribe people by accident.
 */
export default function UnsubscribePage({ searchParams }: PageProps<"/digest/unsubscribe">) {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-6 py-16 text-center">
      <Suspense fallback={null}>
        <Body searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/digest/unsubscribe">["searchParams"] }) {
  const q = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const fr = one(q.l) === "fr";
  const T = TEXT[fr ? "fr" : "en"];
  const lang = fr ? "fr-CA" : undefined;
  if (q.done === "1") {
    return (
      <div lang={lang}>
        <h1 className="text-2xl font-semibold text-slate-900">{T.doneTitle}</h1>
        <p className="mt-3 text-slate-600">{T.doneBody}</p>
      </div>
    );
  }
  if (q.done === "0") {
    return (
      <div lang={lang}>
        <h1 className="text-2xl font-semibold text-slate-900">{T.expiredTitle}</h1>
        <p className="mt-3 text-slate-600">{T.expiredBody}</p>
      </div>
    );
  }
  return (
    <div lang={lang}>
      <h1 className="text-2xl font-semibold text-slate-900">{T.askTitle}</h1>
      <p className="mt-3 text-slate-600">{T.askBody}</p>
      <form action={confirmUnsubscribe} className="mt-6">
        <input type="hidden" name="c" value={one(q.c)} />
        <input type="hidden" name="u" value={one(q.u)} />
        <input type="hidden" name="t" value={one(q.t)} />
        <input type="hidden" name="l" value={fr ? "fr" : "en"} />
        <button type="submit" className="h-11 rounded-md bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover">
          {T.button}
        </button>
      </form>
    </div>
  );
}
