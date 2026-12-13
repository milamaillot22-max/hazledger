import { PLANS, priceFor } from "@/config/pricing";
import { routes, siteConfig } from "@/config/site";
import { POSTS } from "@/features/blog/posts";
import { SOLUTIONS } from "@/features/solutions/data";
import { absoluteUrl } from "@/lib/seo";

/**
 * /llms.txt (llmstxt.org): a plain-language map of the site for AI assistants
 * and answer engines. Built from the same data as the pages, so it never drifts.
 * Facts only: anything stated here must also be true on the site.
 */
export function GET() {
  const link = (title: string, path: string, note?: string) => `- [${title}](${absoluteUrl(path)})${note ? `: ${note}` : ""}`;

  const body = `# ${siteConfig.name}

> ${siteConfig.name} is web software for Safety Data Sheet (SDS) management and OSHA Hazard Communication (29 CFR 1910.1200) compliance, built for US medical clinics, ambulatory surgery centers, veterinary practices and dental practices. Staff scan a product label or upload a manufacturer PDF, the AI extracts the 16 SDS sections, a person reviews it, and every employee opens the clinic's current SDS library from a QR poster on any phone, without a login.

Key facts:
- Category: SDS management software / OSHA HazCom compliance software for small healthcare practices.
- Who it is for: practice managers, office managers and safety officers in US medical, veterinary and dental practices (single locations and small groups).
- Specialties served: ${SOLUTIONS.map((s) => `${s.name}: ${s.specialties.map((sp) => sp.name).join(", ")}`).join("; ")}.
- What it does: AI extraction of SDSs from label photos and PDFs; finding a product's official SDS online by name and re-checking every SDS against the manufacturer every 90 days for newer revisions; shelf photos that show which products have no SDS on file; answers to staff questions drawn only from the clinic's confirmed SDSs, with the section cited; one-screen overview of every location; human review with CAS-number validation; login-free staff access by team QR poster, readable offline; emergency-first staff view (first aid, spills, PPE); written hazard communication program drafted from the SDS library; printable secondary-container labels; HazCom staff training log (1910.1200(h)); 30-year archive of retired SDSs (1910.1020); printable inspection-ready SDS report; inspection check citing each paragraph, including State Plan rules (Cal/OSHA 8 CCR 5194, Minnesota yearly training) and the emergency eyewash that corrosive products call for (1910.151(c)); one-click export of every record and original SDS file.
- Price: three plans. ${PLANS.map((p) => `${p.name} $${p.monthly}/month ${p.locations > 1 ? `for up to ${p.locations} locations` : "per location"} ($${priceFor(p, "annual").billedAmount.toLocaleString("en-US")}/year)`).join("; ")}. Essential: up to 75 SDSs and 20 AI scans a month. Clinic (most chosen) and Group: unlimited SDSs. ${siteConfig.trialDays}-day free trial.
- Price in Canada: ${PLANS.map((p) => `${p.name} CA$${p.monthlyCad}/month`).join(", ")}, billed in Canadian dollars.
- Data: hosted in the US, encrypted in transit and at rest, isolated per clinic.
- Not: an enterprise EHS suite, a public SDS database, or a replacement for the employer's own training and legal obligations.
- Contact: ${siteConfig.contactEmail}

## Product
${link("Product overview", routes.product, "how the scanner, review, QR poster, written program, labels and training log work")}
${link("Pricing", routes.pricing, "single all-inclusive plan per location, with FAQ")}
${link("About and editorial policy", routes.about, "who is behind HazLedger and how the guides are sourced")}

## Solutions by specialty
${SOLUTIONS.map((s) => link(s.name, routes.solution(s.slug), s.metaDescription)).join("\n")}

## Guides (OSHA Hazard Communication for clinics)
${POSTS.map((p) => link(p.seoTitle ?? p.title, routes.blogPost(p.slug), p.metaDescription ?? p.description)).join("\n")}

## Optional
${link("Terms of Service", routes.terms)}
${link("Privacy Policy", routes.privacy)}
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
