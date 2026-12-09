"use client";

import { useFormStatus } from "react-dom";
import { Loader2, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { rotateTeamAccessToken } from "@/features/team-access/actions";
import { messagesFor, type UiLocale } from "@/lib/i18n/messages";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="outline"
      size="lg"
      disabled={pending}
      className="border-red-200 bg-white text-red-700 hover:bg-red-50 hover:text-red-800"
    >
      {pending ? <Loader2 data-icon="inline-start" className="animate-spin" /> : <RefreshCw data-icon="inline-start" />}
      {label}
    </Button>
  );
}

export function RotateTokenButton({ locale = "en" }: { locale?: UiLocale }) {
  const m = messagesFor(locale).teamAccess;
  return (
    <form
      action={rotateTeamAccessToken}
      onSubmit={(e) => {
        if (!window.confirm(m.confirmRegenerate)) {
          e.preventDefault();
        }
      }}
    >
      <Submit label={m.regenerate} />
    </form>
  );
}
