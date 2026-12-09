"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { deleteSdsDocument } from "@/features/sds/actions";
import { messagesFor, type UiLocale } from "@/lib/i18n/messages";

/**
 * Two-step delete, offered only for scans that were never confirmed (mistakes,
 * duplicates, failed scans). Confirmed SDSs are archived instead and the
 * database refuses to delete them (29 CFR 1910.1020, 30-year record).
 */
export function DeleteSdsButton({ id, productName, locale = "en" }: { id: string; productName: string | null; locale?: UiLocale }) {
  const t = messagesFor(locale).deleteScan;
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="lg"
        className="text-slate-500 hover:bg-red-50 hover:text-red-700"
        onClick={() => setConfirming(true)}
      >
        <Trash2 data-icon="inline-start" />
        {t.button}
      </Button>
    );
  }

  return (
    <div role="alertdialog" aria-labelledby={`del-${id}`} className="w-full max-w-sm rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-950">
      <p id={`del-${id}`} className="font-semibold">{t.title(productName)}</p>
      <p className="mt-1 text-red-900/80">
        {t.body}
      </p>
      <div className="mt-3 flex gap-2">
        <form action={deleteSdsDocument}>
          <input type="hidden" name="id" value={id} />
          <Button type="submit" size="lg" className="bg-red-600 text-white hover:bg-red-700">
            {t.confirm}
          </Button>
        </form>
        <Button type="button" size="lg" variant="outline" className="border-red-200 bg-white" onClick={() => setConfirming(false)} autoFocus>
          {t.keep}
        </Button>
      </div>
    </div>
  );
}
