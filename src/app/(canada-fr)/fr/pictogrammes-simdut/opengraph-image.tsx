import { CANADA_OG_SIZE, canadaOgAlt, canadaOgImage } from "@/features/canada/og-image";
import { PICTOGRAMS_TEXT } from "@/features/canada/pictograms";

export const alt = canadaOgAlt("fr");
export const size = CANADA_OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return canadaOgImage("fr", PICTOGRAMS_TEXT.fr.h1);
}
