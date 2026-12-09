import { CANADA_OG_SIZE, canadaOgAlt, canadaOgImage } from "@/features/canada/og-image";

export const alt = canadaOgAlt("en");
export const size = CANADA_OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return canadaOgImage("en");
}
