import { ArrowRight, CheckCircle2 } from "lucide-react";

import { routes, siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/**
 * Plain GET form to /signup — works without JavaScript and prefills the
 * email on the sign-up page. `source` is recorded on the new account.
 */
export function TrialForm({ source, className }: { source: string; className?: string }) {
  return (
    <form action={routes.signup} method="get" className={cn("w-full max-w-xl", className)}>
      <input type="hidden" name="source" value={source} />
      <div className="flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-[0_1px_2px_rgb(15_23_42/0.04),0_10px_30px_-14px_rgb(15_23_42/0.15)] ring-1 ring-slate-200/80 transition-shadow duration-300 focus-within:shadow-[0_0_0_4px_rgb(21_87_176/0.10)] sm:flex-row">
        <label htmlFor={`trial-email-${source}`} className="sr-only">
          Work email
        </label>
        <input
          id={`trial-email-${source}`}
          type="email"
          name="email"
          required
          autoComplete="email"
          inputMode="email"
          placeholder="you@yourclinic.com"
          className="h-12 min-w-0 flex-1 rounded-xl bg-transparent px-4 text-[15px] text-slate-900 outline-none placeholder:text-slate-500"
        />
        <button
          type="submit"
          className="group inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-md btn-glow bg-primary px-5 text-[15px] font-semibold text-white shadow-sm shadow-sky-600/20 transition-all duration-200 hover:bg-primary-hover focus-visible:ring-4 focus-visible:ring-sky-200 focus-visible:outline-none"
        >
          Start your {siteConfig.trialDays}-day free trial
          <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-500">
        {["$0 today", "Instant access", "Cancel anytime"].map((t) => (
          <li key={t} className="flex items-center gap-1.5">
            <CheckCircle2 className="size-4 text-success" />
            {t}
          </li>
        ))}
      </ul>
    </form>
  );
}
