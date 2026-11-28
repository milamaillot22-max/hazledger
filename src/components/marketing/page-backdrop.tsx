import { cn } from "@/lib/utils";

/**
 * Page-header backdrop: a single, quiet light wash. Decorative only; place
 * inside a `relative overflow-hidden` parent. (`arch` is accepted for
 * backwards compatibility and ignored.)
 */
export function PageBackdrop({ className }: { className?: string; arch?: boolean }) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div className="absolute inset-0 bg-gradient-to-b from-[#f5f5f7] to-white" />
    </div>
  );
}
