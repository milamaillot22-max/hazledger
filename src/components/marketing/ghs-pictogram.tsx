import type { GhsPictogram } from "@/features/sds/types";
import { cn } from "@/lib/utils";

export const GHS_LABELS: Record<GhsPictogram, string> = {
  GHS01: "Explosive",
  GHS02: "Flammable",
  GHS03: "Oxidizer",
  GHS04: "Gas under pressure",
  GHS05: "Corrosive",
  GHS06: "Acute toxicity",
  GHS07: "Irritant",
  GHS08: "Health hazard",
  GHS09: "Environmental hazard",
};

/**
 * Official hazard pictograms, served from /public/pictograms (see the README
 * there for their sources): the nine GHS pictograms, and the WHMIS
 * biohazardous infectious materials pictogram (code BIOHAZARD).
 */
export function PictogramImage({ code, label, className }: { code: GhsPictogram | "BIOHAZARD"; label: string; className?: string }) {
  return (
    // Static SVGs: next/image adds nothing for them.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/pictograms/${code}.svg`} alt={label} title={label} width={64} height={64} className={cn("inline-block size-5 shrink-0", className)} />
  );
}

/** A GHS pictogram (red diamond on white), labelled in English. */
export function GhsDiamond({ code, className }: { code: GhsPictogram; className?: string }) {
  return <PictogramImage code={code} label={GHS_LABELS[code] ?? code} className={className} />;
}
