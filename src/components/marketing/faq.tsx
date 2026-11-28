import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { SectionHeading } from "@/components/marketing/section-heading";
import { ANNUAL_DISCOUNT_PERCENT, getPlan, priceFor } from "@/config/pricing";
import { TRIAL_MAX_SDS } from "@/features/billing/entitlement";
import { siteConfig } from "@/config/site";
import { faqStructuredData, jsonLd } from "@/lib/seo";

const plan = getPlan();

const FAQ = [
  {
    q: "Does OSHA allow a digital SDS binder instead of paper?",
    a: "Yes. 29 CFR 1910.1200(g)(8) permits electronic access instead of paper copies, as long as it creates no barriers to immediate employee access in each work area, on every shift. A QR code posted in each treatment room, lab or supply room that opens on any phone with no login is designed for exactly that. Keep a simple backup for outages, such as the printed inspection report, and describe it in your written program.",
  },
  {
    q: "What if the AI reads something wrong?",
    a: "Nothing goes live until a person on your team confirms it. The scanner validates CAS-number check digits, flags low-confidence fields and old revisions for your review, and the original document stays attached to every record so you can compare at any time.",
  },
  {
    q: "Will HazLedger make us OSHA compliant on its own?",
    a: "No software can, and we won't pretend otherwise. HazLedger handles the SDS library and access on every shift, and gives you the chemical list your written program needs. Your written program, container labels and employee training remain your responsibility; our free guides and templates walk you through each one.",
  },
  {
    q: "Do our assistants, techs and nurses need an account?",
    a: "No. Anyone on your team can scan the QR poster with their phone camera and open your practice's current SDSs, with no app and no login. Accounts are only for the people who manage the library, usually the practice owner or office manager.",
  },
  {
    q: "What about Cal/OSHA and other State Plan states?",
    a: "State Plans must be at least as effective as federal OSHA, and their hazard communication rules mirror the core requirements of 1910.1200, including SDS access. California's rule is Title 8, section 5194. Some states add requirements of their own, so check your State Plan's text; the SDS library and access HazLedger provides apply everywhere.",
  },
  {
    q: "What does the HazCom 2024 update change for us?",
    a: "OSHA aligned the standard with GHS Revision 7. Manufacturers are reissuing SDSs and labels on a phased schedule, and employers must update workplace labels, the written program and training as new hazard information arrives. The employer deadline for substances was November 20, 2026; for mixtures it is May 19, 2028. HazLedger flags SDSs older than five years when you scan them.",
  },
  {
    q: "What happens to our existing binders?",
    a: "Keep them until your digital library is complete. Photograph each label or upload the PDFs you already have: each SDS is extracted in about 30 seconds and goes live once you confirm it. Most practices finish in an afternoon.",
  },
  {
    q: "We have several locations. How does pricing work?",
    a: `Pricing is per location, because each location needs its own library and posters. For groups, DSOs or multi-site practices, write to ${siteConfig.contactEmail} and we'll set you up.`,
  },
  {
    q: "How is our data protected?",
    a: "Data is hosted in a US region, encrypted at rest (AES-256) and in transit (TLS), and isolated per clinic. Each SDS keeps who added it and who confirmed it, with dates, and library access is controlled by role (owner, admin, member). We never ask for patient information.",
  },
  {
    q: "How does the free trial work?",
    a: `${siteConfig.trialDays} days with every feature, for up to ${TRIAL_MAX_SDS} SDSs. A card is required but you pay $0 today. If you don't cancel before the trial ends, your plan starts at $${plan.monthly} per location per month, or $${priceFor(plan, "annual").billedAmount.toLocaleString("en-US")} per year (save ${ANNUAL_DISCOUNT_PERCENT}%). Cancel anytime from Billing.`,
  },
  {
    q: "Can we take our data with us if we leave?",
    a: "Yes. You can print or save the inspection report as a PDF at any time, and the original SDS files you uploaded stay available to open and download while your account is active.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="band-mist scroll-mt-20">
      <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-32">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(faqStructuredData(FAQ))} />
      <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
        <SectionHeading
          eyebrow="FAQ"
          title="The questions practice managers ask first."
          description={
            <>
              Something else?{" "}
              <a
                href={`mailto:${siteConfig.contactEmail}`}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                {siteConfig.contactEmail}
              </a>
            </>
          }
        />
        <Accordion type="single" collapsible className="border-t border-border">
          {FAQ.map((item, i) => (
            <AccordionItem key={item.q} value={`item-${i}`} className="border-b border-border">
              <AccordionTrigger className="py-5 text-left text-base font-semibold text-foreground hover:no-underline">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="pb-5 text-[15px] leading-relaxed text-muted-foreground">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
      </div>
    </section>
  );
}
