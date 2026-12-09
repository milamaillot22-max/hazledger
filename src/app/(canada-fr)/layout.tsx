import { baseMetadata, baseViewport, RootHtml } from "@/components/layout/root-html";
import "../globals.css";

export const metadata = baseMetadata;
export const viewport = baseViewport;

export default function CanadaFrenchLayout({ children }: { children: React.ReactNode }) {
  return <RootHtml lang="fr-CA">{children}</RootHtml>;
}
