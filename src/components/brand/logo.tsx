import Link from "next/link";

import { cn } from "@/lib/utils";

/**
 * Brand symbol: two bonded water spheres, the same idea as the hero animation.
 * Solid fills only (no gradient ids), so any number of instances can render on
 * one page: app chrome, posters, mockups.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={cn("size-6 shrink-0", className)}>
      <circle cx="13" cy="18" r="10" fill="#1557B0" />
      <circle cx="24.5" cy="8.5" r="5.5" fill="#5B92E0" />
      <circle cx="9.5" cy="14.5" r="3" fill="#fff" fillOpacity="0.55" />
    </svg>
  );
}

/**
 * Primary logotype: symbol + wordmark. `tone="dark"` is for navy backgrounds.
 * No badge or tagline here: the standard is named in the page copy instead,
 * and OSHA does not certify or endorse software (see README "Claims policy").
 */
export function Logo({
  className,
  tone = "light",
  href = "/",
  label = "HazLedger home",
}: {
  className?: string;
  badge?: boolean;
  tone?: "light" | "dark";
  href?: string;
  label?: string;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      className={cn(
        "inline-flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sky-300",
        tone === "dark" ? "text-white" : "text-slate-950",
        className
      )}
    >
      <LogoMark className="size-[26px]" />
      <span className="font-heading text-[19px] font-bold tracking-[-0.01em]">HazLedger</span>
    </Link>
  );
}
