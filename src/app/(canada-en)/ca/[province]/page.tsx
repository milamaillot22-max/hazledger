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
  return PROVINCE_ORDER.map((p) => ({ province: PROVINCE_SLUGS.en[p] }));
}

export async function generateMetadata({ params }: PageProps<"/ca/[province]">): Promise<Metadata> {
  const province = provinceFromSlug("en", (await params).province);
  return province ? canadaMetadata("en", province) : {};
}

export default async function Page({ params }: PageProps<"/ca/[province]">) {
  const province = provinceFromSlug("en", (await params).province);
  if (!province) notFound();
  return (
    <CanadaShell locale="en" alternate={canadaPath("fr", province)}>
      {canadaStructuredData("en", province).map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={jsonLd(d)} />
      ))}
      <CanadaProvince locale="en" province={province} />
    </CanadaShell>
  );
}
