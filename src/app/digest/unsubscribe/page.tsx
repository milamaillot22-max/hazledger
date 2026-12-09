import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";

import { unsubscribeFromDigest } from "@/features/digest/unsubscribe-action";

export const metadata: Metadata = { title: "Weekly email", robots: { index: false } };

async function confirmUnsubscribe(formData: FormData) {
  "use server";
  const ok = await unsubscribeFromDigest({
    c: formData.get("c") as string | null,
    u: formData.get("u") as string | null,
    t: formData.get("t") as string | null,
  });
  redirect(`/digest/unsubscribe?done=${ok ? "1" : "0"}`);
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
  if (q.done === "1") {
    return (
      <>
        <h1 className="text-2xl font-semibold text-slate-900">You&apos;re unsubscribed</h1>
        <p className="mt-3 text-slate-600">You won&apos;t receive the Monday email anymore. Your inspection check stays available in HazLedger.</p>
      </>
    );
  }
  if (q.done === "0") {
    return (
      <>
        <h1 className="text-2xl font-semibold text-slate-900">This link has expired</h1>
        <p className="mt-3 text-slate-600">Use the link in your latest weekly email, or contact us and we&apos;ll stop it for you.</p>
      </>
    );
  }
  return (
    <>
      <h1 className="text-2xl font-semibold text-slate-900">Stop the weekly email?</h1>
      <p className="mt-3 text-slate-600">You&apos;ll stop receiving the Monday summary for this clinic.</p>
      <form action={confirmUnsubscribe} className="mt-6">
        <input type="hidden" name="c" value={one(q.c)} />
        <input type="hidden" name="u" value={one(q.u)} />
        <input type="hidden" name="t" value={one(q.t)} />
        <button type="submit" className="h-11 rounded-md bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover">
          Stop the weekly email
        </button>
      </form>
    </>
  );
}
