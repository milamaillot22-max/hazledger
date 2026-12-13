import Link from "next/link";
import { Check, Minus, X } from "lucide-react";

import { SectionHeading } from "@/components/marketing/section-heading";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

type Cell = { kind: "yes" | "no" | "partial"; text?: string } | string;

const COLUMNS = [siteConfig.name, "Paper binder", "Free SDS lookup sites", "Enterprise EHS suites"] as const;

/** Generic, defensible comparisons only: no named competitors, no unverifiable numbers. */
const ROWS: { label: string; cells: [Cell, Cell, Cell, Cell] }[] = [
  {
    label: "Time to go live",
    cells: ["An afternoon", "Days of printing and filing", "Search one product at a time", "Typically weeks of setup"],
  },
  {
    label: "Your clinic's own chemical list",
    cells: [{ kind: "yes", text: "Always in sync" }, { kind: "partial", text: "If someone keeps it current" }, { kind: "no", text: "A public database" }, { kind: "yes" }],
  },
  {
    label: "SDS access on every shift",
    cells: [
      { kind: "yes", text: "QR scan, any phone, no login" },
      { kind: "partial", text: "If the binder is in the room" },
      { kind: "partial", text: "Find the exact product first" },
      { kind: "partial", text: "Usually a user login" },
    ],
  },
  {
    label: "AI extraction from labels and PDFs",
    cells: [{ kind: "yes" }, { kind: "no" }, { kind: "no" }, { kind: "partial", text: "Varies" }],
  },
  {
    label: "Old revisions flagged",
    cells: [{ kind: "yes", text: "At scan, then re-checked every 90 days" }, { kind: "no" }, { kind: "partial", text: "Depends on the source" }, { kind: "yes", text: "Often" }],
  },
  {
    label: "Questions answered from your SDSs",
    cells: [{ kind: "yes", text: "Ask in plain words, section cited" }, { kind: "no" }, { kind: "no" }, { kind: "partial", text: "Varies" }],
  },
  {
    label: "Written program and workplace labels",
    cells: [{ kind: "yes", text: "Generated from your library" }, { kind: "no" }, { kind: "no" }, { kind: "partial", text: "Varies" }],
  },
  {
    label: "Readiness score, cited to the OSHA text",
    cells: [{ kind: "yes", text: "Every point, every week" }, { kind: "no" }, { kind: "no" }, { kind: "partial", text: "Varies" }],
  },
  {
    label: "Emergency-first view for staff",
    cells: [{ kind: "yes", text: "First aid, spills, PPE first" }, { kind: "no" }, { kind: "no" }, { kind: "partial", text: "Varies" }],
  },
  {
    label: "Built for a small practice",
    cells: [{ kind: "yes" }, { kind: "yes" }, { kind: "partial" }, { kind: "no", text: "Built for factories and campuses" }],
  },
  {
    label: "Price",
    cells: ["Flat, per location", "Free; staff time isn't", "Free", "Per seat or by quote, annual contracts"],
  },
];

function CellContent({ cell, highlight }: { cell: Cell; highlight?: boolean }) {
  if (typeof cell === "string") {
    return (
      <span className={cn("text-sm", highlight ? "font-medium text-foreground" : "text-muted-foreground")}>
        {cell}
      </span>
    );
  }
  const Icon = cell.kind === "yes" ? Check : cell.kind === "no" ? X : Minus;
  const label = cell.kind === "yes" ? "Yes" : cell.kind === "no" ? "No" : "Partial";
  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <span
        className={cn(
          "flex size-5 shrink-0 items-center justify-center rounded-full",
          cell.kind === "yes" && "bg-success text-white",
          cell.kind === "no" && "bg-slate-100 text-slate-500",
          cell.kind === "partial" && "bg-amber-50 text-amber-800"
        )}
      >
        <Icon className="size-3" strokeWidth={3} />
      </span>
      <span className={cn(highlight ? "font-medium text-foreground" : "text-muted-foreground")}>
        {cell.text ?? <span className="sr-only">{label}</span>}
      </span>
    </span>
  );
}

export function Comparison() {
  return (
    <section id="compare" className="band-mist scroll-mt-20">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <SectionHeading
          align="center"
          eyebrow="Compare"
          title="Why not a binder, a free SDS site, or an enterprise suite?"
          description="Each solves part of the problem. Only one is built around a small practice's day."
        />

        <div className="relative mt-14 overflow-x-auto">
          <table className="w-full min-w-[860px] border-separate border-spacing-0 text-left">
            <caption className="sr-only">
              {siteConfig.name} compared with paper binders, free SDS lookup sites and enterprise EHS suites
            </caption>
            <thead>
              <tr>
                <th scope="col" className="w-[22%] pb-4" />
                {COLUMNS.map((col, i) => (
                  <th
                    key={col}
                    scope="col"
                    className={cn(
                      "px-5 pt-5 pb-4 align-bottom text-sm font-semibold",
                      i === 0
                        ? "rounded-t-xl border-x border-t border-primary/30 bg-white text-primary"
                        : "text-foreground"
                    )}
                  >
                    {i === 0 ? (
                      <span className="mb-2 flex w-fit rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-white">
                        Recommended
                      </span>
                    ) : null}
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row, r) => {
                const last = r === ROWS.length - 1;
                return (
                  <tr key={row.label}>
                    <th
                      scope="row"
                      className="border-t border-border py-4 pr-4 text-sm font-medium text-foreground"
                    >
                      {row.label}
                    </th>
                    {row.cells.map((cell, i) => (
                      <td
                        key={i}
                        className={cn(
                          "border-t border-border px-5 py-4",
                          i === 0 && "border-x border-x-primary/30 bg-white",
                          i === 0 && last && "rounded-b-xl border-b border-b-primary/30"
                        )}
                      >
                        <CellContent cell={cell} highlight={i === 0} />
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Button asChild size="xl">
            <Link href={siteConfig.links.startTrial}>Switch in one afternoon</Link>
          </Button>
          <p className="text-sm text-muted-foreground">
            Already have PDFs from suppliers? Upload them as they are.
          </p>
        </div>
      </div>
    </section>
  );
}
