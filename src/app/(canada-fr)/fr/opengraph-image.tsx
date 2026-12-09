import { CANADA_OG_SIZE, canadaOgAlt, canadaOgImage } from "@/features/canada/og-image";

export const alt = canadaOgAlt("fr");
export const size = CANADA_OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return canadaOgImage("fr");
}
