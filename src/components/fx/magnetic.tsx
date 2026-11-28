import { cn } from "@/lib/utils";

/**
 * Former cursor-tracking CTA wrapper. Kept as a plain, server-rendered wrapper:
 * calm, still buttons read as more premium and ship no client JavaScript.
 */
export function Magnetic({ children, className }: { children: React.ReactNode; strength?: number; className?: string }) {
  return <span className={cn("inline-flex", className)}>{children}</span>;
}
