import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CanadaProvince } from "@/components/canada/province";
import { CanadaShell } from "@/components/canada/shell";
import { PROVINCE_ORDER, PROVINCE_SLUGS, canadaPath, provinceFromSlug } from "@/features/canada/content";
import { canadaMetadata } from "@/features/canada/seo";
import { canadaStructuredData } from "@/features/canada/structured-data";
import { jsonLd } from "@/lib/seo";

/** Fully static, so an unknown slug is answered with a real 404 status, not a streamed 200. */
export const ensureStatic = "navigation";

export function generateStaticParams() {
  return PROVINCE_ORDER.map((p) => ({ province: PROVINCE_SLUGS.fr[p] }));
}

export async function generateMetadata({ params }: PageProps<"/fr/[province]">): Promise<Metadata> {
  const province = provinceFromSlug("fr", (await params).province);
  return province ? canadaMetadata("fr", province) : {};
}

export default async function Page({ params }: PageProps<"/fr/[province]">) {
  const province = provinceFromSlug("fr", (await params).province);
  if (!province) notFound();
  return (
    <CanadaShell locale="fr" alternate={canadaPath("en", province)}>
      {canadaStructuredData("fr", province).map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={jsonLd(d)} />
      ))}
      <CanadaProvince locale="fr" province={province} />
    </CanadaShell>
  );
}
