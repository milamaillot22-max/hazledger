"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, ExternalLink, FileSearch, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { dismissNewerVersion, importFoundSdsAction, type ImportState } from "@/features/sds/finder/actions";
import { messagesFor, type UiLocale } from "@/lib/i18n/messages";

function ImportButton({ label, busy }: { label: string; busy: string }) {
  const { pending } = useFormStatus();
  return (
    <>
      <Button type="submit" disabled={pending}>
        {pending ? <Loader2 data-icon="inline-start" className="animate-spin" /> : <FileSearch data-icon="inline-start" />}
        {label}
      </Button>
      {pending ? <span className="text-sm text-sky-900/80" role="status">{busy}</span> : null}
    </>
  );
}

/** Revision alert: scan the newer SDS for review, open it, or keep the current one. */
export function NewerVersionActions({ id, url, product, locale = "en" }: { id: string; url: string; product: string; locale?: UiLocale }) {
  const m = messagesFor(locale).finder;
  const [state, action] = useActionState<ImportState, FormData>(importFoundSdsAction, { status: "idle" });
  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-3">
        <form action={action} className="flex flex-wrap items-center gap-3">
          <input type="hidden" name="url" value={url} />
          <input type="hidden" name="product" value={product} />
          <input type="hidden" name="replaces" value={id} />
          <ImportButton label={m.importNewer} busy={m.importing} />
        </form>
        <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-sky-900 hover:underline">
          {m.open}
          <ExternalLink className="size-3.5" />
        </a>
        <form action={dismissNewerVersion}>
          <input type="hidden" name="id" value={id} />
          <Button type="submit" variant="ghost" className="text-sky-900">
            {m.dismiss}
          </Button>
        </form>
      </div>
      {state.status === "error" ? (
        <p className="mt-2 flex items-center gap-1.5 text-sm text-red-700">
          <AlertCircle className="size-4" />
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
