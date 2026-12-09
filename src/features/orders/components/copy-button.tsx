"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

import { Button } from "@/components/ui/button";
import { messagesFor, type UiLocale } from "@/lib/i18n/messages";

export function CopyButton({ value, locale = "en" }: { value: string; locale?: UiLocale }) {
  const m = messagesFor(locale).orders.controls;
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="shrink-0 border-slate-200 bg-white text-slate-700"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          // Clipboard blocked: the address is still selectable.
        }
      }}
    >
      {copied ? <Check className="text-success" /> : <Copy />}
      {copied ? m.copied : m.copy}
    </Button>
  );
}
