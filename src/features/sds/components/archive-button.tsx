"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, Archive, Loader2, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { archiveSdsDocument, restoreSdsDocument, type ArchiveState } from "@/features/sds/actions";
import { ARCHIVE_REASONS, RETENTION_YEARS } from "@/features/sds/schema";

const FIELD =
  "h-11 rounded-xl border-slate-200 bg-white px-3.5 text-[15px] shadow-xs focus-visible:border-primary focus-visible:ring-sky-100";

function SubmitArchive() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending}>
      {pending ? <Loader2 data-icon="inline-start" className="animate-spin" /> : <Archive data-icon="inline-start" />}
      Archive SDS
    </Button>
  );
}

/**
 * Retiring a product: the SDS leaves the active library and team QR view but
 * is kept, read-only, for 30 years. The reason and last-use date make the
 * archive a usable exposure record (29 CFR 1910.1020(d)(1)(ii)(B)).
 */
export function ArchiveSdsButton({
  id,
  productName,
  today,
}: {
  id: string;
  productName: string | null;
  today: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState<ArchiveState, FormData>(archiveSdsDocument, { status: "idle" });

  if (!open) {
    return (
      <Button
        type="button"
        size="lg"
        variant="outline"
        className="border-slate-200 bg-white text-slate-700"
        onClick={() => setOpen(true)}
      >
        <Archive data-icon="inline-start" />
        Archive
      </Button>
    );
  }

  return (
    <form
      action={action}
      role="dialog"
      aria-labelledby={`arch-${id}`}
      className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-5 text-sm shadow-lg shadow-slate-200/50"
    >
      <input type="hidden" name="id" value={id} />
      <div>
        <p id={`arch-${id}`} className="text-base font-semibold text-slate-900">
          Archive {productName ?? "this SDS"}?
        </p>
        <p className="mt-1 text-slate-600">
          It leaves your library, labels and team QR poster, and stays in your archive for {RETENTION_YEARS} years, as
          OSHA&apos;s records rule allows (29 CFR 1910.1020). You can restore it at any time.
        </p>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-slate-700">Why is it being retired?</legend>
        {Object.entries(ARCHIVE_REASONS).map(([value, label], i) => (
          <label
            key={value}
            className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 px-3 py-2.5 has-checked:border-primary has-checked:bg-brand-soft"
          >
            <input
              type="radio"
              name="reason"
              value={value}
              defaultChecked={i === 0}
              className="size-4 accent-[#1557b0]"
            />
            <span className="text-slate-800">{label}</span>
          </label>
        ))}
      </fieldset>

      <div className="space-y-1.5">
        <Label htmlFor={`last-${id}`} className="text-slate-700">
          Last used at this location
        </Label>
        <Input id={`last-${id}`} name="last_used_on" type="date" max={today} defaultValue={today} className={FIELD} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`note-${id}`} className="text-slate-700">
          Note <span className="font-normal text-slate-400">(optional)</span>
        </Label>
        <textarea
          id={`note-${id}`}
          name="note"
          rows={2}
          maxLength={500}
          placeholder="e.g. Switched to the alcohol-free wipes in March"
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[15px] shadow-xs outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-sky-100"
        />
      </div>

      {state.status === "error" ? (
        <p role="alert" className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
          <AlertCircle className="size-4 shrink-0" />
          {state.message}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <SubmitArchive />
        <Button type="button" size="lg" variant="ghost" className="text-slate-600" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function RestoreSdsButton({ id }: { id: string }) {
  return (
    <form action={restoreSdsDocument}>
      <input type="hidden" name="id" value={id} />
      <Button type="submit" size="lg" variant="outline" className="border-slate-200 bg-white text-slate-700">
        <RotateCcw data-icon="inline-start" />
        Back in use
      </Button>
    </form>
  );
}
