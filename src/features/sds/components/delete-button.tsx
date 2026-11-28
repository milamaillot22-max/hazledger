"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { deleteSdsDocument } from "@/features/sds/actions";

/**
 * Two-step delete: deleting an SDS is permanent, and OSHA's records rule
 * (29 CFR 1910.1020) expects a record of each chemical's identity, where and
 * when it was used, to be kept for 30 years.
 */
export function DeleteSdsButton({ id, productName }: { id: string; productName: string | null }) {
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
        Delete
      </Button>
    );
  }

  return (
    <div role="alertdialog" aria-labelledby={`del-${id}`} className="w-full max-w-sm rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-950">
      <p id={`del-${id}`} className="font-semibold">Delete {productName ?? "this SDS"} permanently?</p>
      <p className="mt-1 text-red-900/80">
        Only delete scans made by mistake. If the product is simply no longer used, print or save the inspection report
        first: OSHA expects a record of each chemical, where and when it was used, to be kept for 30 years (29 CFR 1910.1020).
      </p>
      <div className="mt-3 flex gap-2">
        <form action={deleteSdsDocument}>
          <input type="hidden" name="id" value={id} />
          <Button type="submit" size="lg" className="bg-red-600 text-white hover:bg-red-700">
            Delete permanently
          </Button>
        </form>
        <Button type="button" size="lg" variant="outline" className="border-red-200 bg-white" onClick={() => setConfirming(false)} autoFocus>
          Keep it
        </Button>
      </div>
    </div>
  );
}
