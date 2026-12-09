import { baseMetadata, baseViewport, RootHtml } from "@/components/layout/root-html";
import "../globals.css";

export const metadata = baseMetadata;
export const viewport = baseViewport;

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <RootHtml lang="en-US">{children}</RootHtml>;
}
