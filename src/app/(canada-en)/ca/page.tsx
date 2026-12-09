import type { Metadata } from "next";

import { CanadaHub } from "@/components/canada/hub";
import { CanadaShell } from "@/components/canada/shell";
import { canadaPath } from "@/features/canada/content";
import { canadaMetadata } from "@/features/canada/seo";
import { canadaStructuredData } from "@/features/canada/structured-data";
import { jsonLd } from "@/lib/seo";

export const metadata: Metadata = canadaMetadata("en");

export default function Page() {
  return (
    <CanadaShell locale="en" alternate={canadaPath("fr")}>
      {canadaStructuredData("en").map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={jsonLd(d)} />
      ))}
      <CanadaHub locale="en" />
    </CanadaShell>
  );
}
