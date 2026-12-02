import { Footer } from "@/components/marketing/footer";
import { MobileCta } from "@/components/marketing/mobile-cta";
import { Navbar } from "@/components/marketing/navbar";
import { jsonLd, organizationStructuredData } from "@/lib/seo";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {/* Who publishes every marketing page: one entity, referenced by @id from page-level markup. */}
      {organizationStructuredData().map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={jsonLd(d)} />
      ))}
      <Navbar />
      <main className="flex-1 pb-20 md:pb-0">{children}</main>
      <Footer />
      <MobileCta />
    </>
  );
}
