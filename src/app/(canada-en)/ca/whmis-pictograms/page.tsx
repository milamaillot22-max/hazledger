import type { Metadata } from "next";

import { PictogramsGuide } from "@/components/canada/pictograms-guide";
import { CanadaShell } from "@/components/canada/shell";
import { PICTOGRAMS_PATH } from "@/features/canada/pictograms";
import { pictogramsMetadata, pictogramsStructuredData } from "@/features/canada/seo";
import { jsonLd } from "@/lib/seo";

export const metadata: Metadata = pictogramsMetadata("en");

export default function Page() {
  return (
    <CanadaShell locale="en" alternate={PICTOGRAMS_PATH.fr}>
      {pictogramsStructuredData("en").map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={jsonLd(d)} />
      ))}
      <PictogramsGuide locale="en" />
    </CanadaShell>
  );
}
