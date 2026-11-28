import { cn } from "@/lib/utils";

/**
 * Former cursor-glow card. Now a plain, server-rendered container: the glow
 * added client JavaScript and visual noise without helping anyone decide.
 */
export function SpotlightCard({
  className,
  glow,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { glow?: "blue" | "emerald" }) {
  return (
    <div data-glow={glow} className={cn("relative isolate", className)} {...props}>
      {children}
    </div>
  );
}
