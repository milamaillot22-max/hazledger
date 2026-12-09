import { Droplets } from "lucide-react";

import type { Messages } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";

/** Advice for posters that live in clinical areas (cleaned and disinfected daily). */
export function PrintDurabilityTips({ compact = false, className, t }: { compact?: boolean; className?: string; t: Messages }) {
  const m = t.teamAccess.tips;
  return (
    <section
      aria-labelledby="durability-title"
      className={cn("rounded-2xl border border-sky-100 bg-brand-soft/60 p-5 sm:p-6", className)}
    >
      <h2 id="durability-title" className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        <Droplets className="size-4 text-sky-700" />
        {m.title}
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        {m.intro}
      </p>
      <ul className={cn("mt-4 grid gap-3", compact ? "sm:grid-cols-1" : "sm:grid-cols-2")}>
        {(compact ? m.items.slice(0, 3) : m.items).map((tip) => (
          <li key={tip.title} className="rounded-xl bg-white/80 px-4 py-3 ring-1 ring-slate-200/70">
            <p className="text-sm font-semibold text-slate-900">{tip.title}</p>
            <p className="mt-0.5 text-[13px] leading-relaxed text-slate-600">{tip.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
