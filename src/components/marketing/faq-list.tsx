import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * FAQ disclosure list built on native <details>: answers are in the HTML for
 * search engines and screen readers, keyboard-operable, and ship no JavaScript.
 */
export function FaqList({ items, className }: { items: { q: string; a: string }[]; className?: string }) {
  return (
    <div className={cn("border-t border-slate-200", className)}>
      {items.map((item) => (
        <details key={item.q} className="group border-b border-slate-200">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-4 rounded-lg py-5 text-left text-base font-semibold text-slate-950 outline-none focus-visible:ring-2 focus-visible:ring-sky-300 [&::-webkit-details-marker]:hidden">
            {item.q}
            <ChevronDown aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-slate-500 transition-transform group-open:rotate-180" />
          </summary>
          <p className="pr-8 pb-5 text-[15px] leading-relaxed text-slate-600">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
