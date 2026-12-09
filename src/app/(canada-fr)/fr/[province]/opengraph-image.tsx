import { CANADA_TEXT, PROVINCE_ORDER, PROVINCE_SLUGS, provinceFromSlug } from "@/features/canada/content";
import { CANADA_OG_SIZE, canadaOgAlt, canadaOgImage } from "@/features/canada/og-image";

export const alt = canadaOgAlt("fr");
export const size = CANADA_OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return PROVINCE_ORDER.map((p) => ({ province: PROVINCE_SLUGS.fr[p] }));
}

export default async function Image({ params }: { params: Promise<{ province: string }> }) {
  const province = provinceFromSlug("fr", (await params).province);
  return canadaOgImage("fr", province ? CANADA_TEXT.fr.provinces[province].h1 : undefined);
}
