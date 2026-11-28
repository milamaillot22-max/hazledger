import { cn } from "@/lib/utils";

/** Soft pill label used above headings (replaces the old mono eyebrow). */
export function Eyebrow({
  children,
  tone = "primary",
  className,
}: {
  children: React.ReactNode;
  tone?: "primary" | "success";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-sm font-semibold tracking-[-0.005em]",
        tone === "primary" ? "text-sky-700" : "text-emerald-700",
        className
      )}
    >
      {children}
    </span>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  className,
  id,
}: {
  id?: string;
  eyebrow: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "max-w-2xl",
        align === "center" && "mx-auto text-center",
        className
      )}
    >
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 id={id} className="mt-3 text-[2rem] leading-[1.08] font-semibold tracking-[-0.03em] text-slate-950 sm:text-5xl">
        {title}
      </h2>
      {description ? (
        <p className="mt-5 text-lg leading-relaxed text-slate-600 sm:text-xl sm:leading-relaxed">
          {description}
        </p>
      ) : null}
    </div>
  );
}
