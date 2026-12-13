import type { Metadata } from "next";

import { LegalPage, type LegalSection } from "@/components/marketing/legal-page";
import { PLANS } from "@/config/pricing";
import { PLAN_LIMITS } from "@/features/billing/entitlement";
import { routes, siteConfig } from "@/config/site";
import { CANADA_PAGES_LIVE } from "@/features/canada/seo";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: `Terms that govern your ${siteConfig.name} subscription: trial, billing, cancellation, refunds and acceptable use.`,
  alternates: { canonical: routes.terms, ...(CANADA_PAGES_LIVE ? { languages: { en: routes.terms, "fr-CA": routes.termsFr } } : {}) },
};


const operator = siteConfig.legalEntity
  ? `${siteConfig.legalEntity.name}, ${siteConfig.legalEntity.address}`
  : `${siteConfig.name}, ${siteConfig.legalSeat}`;

const SECTIONS: LegalSection[] = [
  {
    title: "Who we are",
    body: [
      `${siteConfig.name} is operated by ${operator} ("we", "us"). You can reach us at ${siteConfig.contactEmail}.`,
      "The service is designed for businesses (dental, veterinary and medical practices and similar workplaces). By starting a trial or subscribing, you confirm you are acting on behalf of a business and not as a consumer.",
    ],
  },
  {
    title: "The service",
    body: [
      `${siteConfig.name} is online software that helps dental, veterinary and medical practices organize Safety Data Sheets (SDSs), extract their content with AI-assisted scanning, and give staff access to them through a QR code.`,
      `${siteConfig.name} is a tool. It does not provide legal, safety or regulatory advice, and using it does not by itself make a workplace compliant with OSHA's Hazard Communication Standard (29 CFR 1910.1200), any state plan, WHMIS or any provincial occupational health and safety regulation. You remain responsible for your hazard communication or WHMIS program, labels, training and for reviewing every SDS record before relying on it. No regulator, including OSHA, certifies or endorses software.`,
    ],
  },
  {
    title: "Accounts",
    body: [
      "You must provide accurate information and keep your sign-in email secure. The person who creates a clinic is its owner and may invite others. You are responsible for activity under your clinic's accounts and for the team QR link you share; you can regenerate it at any time.",
    ],
  },
  {
    title: "Free trial",
    body: [
      `Each new clinic can start one ${siteConfig.trialDays}-day free trial of the plan it chooses. A valid payment card is required to start the trial; nothing is charged on the day you start. The trial includes up to 15 SDSs and a limited number of AI scans.`,
      `Unless you cancel before the trial ends, your subscription starts automatically at the end of the trial and your card is charged the price of the plan you chose, then on every renewal. The checkout page shows the date of the first charge before you confirm, and we email you a reminder about 7 days before the trial ends. You can cancel at any time during the trial from Billing in your dashboard and you will not be charged.`,
    ],
  },
  {
    title: "Plans, billing and renewal",
    body: [
      [
        `HazLedger plans: ${PLANS.map((p) => `${p.name}, US$${p.monthly} per month or US$${(p.monthly * 10).toLocaleString("en-US")} per year (in Canada, CA$${p.monthlyCad} per month or CA$${(p.monthlyCad * 10).toLocaleString("en-US")} per year), ${p.locations > 1 ? `for up to ${p.locations} locations` : "per location"}`).join("; ")}. Essential includes up to ${PLAN_LIMITS.essential.maxSds} SDSs and ${PLAN_LIMITS.essential.scansPerMonth} AI scans per month. Clinic and Group include unlimited SDSs and unlimited AI scans under a fair-use policy covering your locations' own documents. The features of each plan are listed on the pricing page. You can change plans at any time from Billing; Stripe prorates the difference.`,
      ],
      "Prices are in US dollars, or in Canadian dollars for locations in Canada, and exclude applicable sales, use, GST/HST, QST, VAT or similar taxes, which are added to your invoice where we are required to collect them; you are responsible for any other taxes that apply to your purchase. Where you pay in a currency other than your own, your bank may apply its own exchange rate. Subscriptions are billed in advance and renew automatically at the end of each monthly or annual period until cancelled. Payments are processed by Stripe; we never see or store your full card number.",
      "We may change prices with at least 30 days' notice by email. Changes apply from your next renewal after the notice period. If you do not accept them, you may cancel without charge before that date.",
    ],
  },
  {
    title: "Cancellation and refunds",
    body: [
      "You can cancel at any time from Billing in your dashboard. Cancellation takes effect at the end of the current paid period; you keep full access until then and are not charged again.",
      "Fees already paid are non-refundable, including for partially used periods, except where a refund is required by law. If you were charged in error, contact us within 30 days and we will refund the erroneous charge.",
      "After a subscription or trial ends, your library is kept and stays readable by owners and admins, but adding new SDSs requires an active plan. Your team's QR access keeps working for 14 days after the end date, then pauses until you choose a plan again; scanning the poster then shows that access is paused.",
      "Keeping Safety Data Sheets accessible to your employees remains your responsibility under OSHA's Hazard Communication Standard or, in Canada, under WHMIS and provincial regulations. Before cancelling, or before access pauses, make sure your team has another way to reach them.",
    ],
  },
  {
    title: "Acceptable use",
    body: [
      [
        "Upload only Safety Data Sheets, product labels and related documents you are entitled to use.",
        "Do not upload patient information or other protected health information (PHI) — the service is not designed to store it, and we do not act as a HIPAA business associate.",
        "Do not attempt to access other clinics' data, disrupt the service, or resell it without our written agreement.",
        "Fair use means scans of your own location's products; automated or bulk scanning for third parties is not included.",
      ],
    ],
  },
  {
    title: "Your data",
    body: [
      "You own the documents and records you add. We process them only to provide the service, as described in our Privacy Policy. You can export your data at any time from the Billing page of your account, with or without a subscription, and ask us to delete it by emailing us. Some records must be kept by your clinic for long periods, for example the duration of employment plus 30 years for hepatitis B vaccination records and 30 years for chemical exposure records (29 CFR 1910.1020(d)(1)). Export them before closing your account: we delete them within 30 days after closure.",
      "Personal information your clinic entrusts to us, including its workers' information, is processed on the clinic's behalf, solely to provide the service. We protect it with appropriate security measures; notify your clinic's person in charge of the protection of personal information without delay of any breach or attempted breach of these confidentiality obligations, including any confidentiality incident; allow you to verify that confidentiality, including by providing on request the information and documents that demonstrate it; and destroy it within 30 days after your clinic's account is closed, except records the law requires us to keep.",
      "To provide the service, we rely on the service providers named in our privacy policy, some of which are located outside your province or country. Each is bound by a written agreement that limits use of the information to providing the service, requires security measures and provides for notice of any breach. For clinics in Québec, these communications follow the protective measures set out in our privacy impact assessment, a summary of which we provide on request. We update the list of these providers in our privacy policy before any change.",
      "For clinics in Québec, this section is the written contract required by section 18.3 and the written agreement required by section 17 of the Act respecting the protection of personal information in the private sector.",
    ],
  },
  {
    title: "AI-assisted extraction",
    body: [
      "Scanning uses AI to read documents. Results can contain errors, which is why every record is flagged for review and nothing goes live to your team until an owner or admin confirms it. Always check extracted data against the original SDS.",
    ],
  },
  {
    title: "Availability and changes",
    body: [
      "We work to keep the service available and secure but do not guarantee uninterrupted operation. We may improve or change features; we will not remove a core paid feature during a paid period without offering a pro-rated refund.",
    ],
  },
  {
    title: "Limitation of liability",
    body: [
      `To the extent permitted by law, ${siteConfig.name} is provided "as is", and our total liability for any claim relating to the service is limited to the fees you paid in the 12 months before the claim. We are not liable for indirect or consequential losses, including regulatory fines, except where such limitation is not permitted by law.`,
      "For clinics in Québec, these limitations do not apply to material injury caused by intentional or gross fault, or to bodily or moral injury (Civil Code of Québec, art. 1474).",
    ],
  },
  {
    title: "Termination",
    body: [
      "We may suspend or terminate accounts that breach these terms, after notice where reasonably possible. You may stop using the service at any time.",
    ],
  },
  {
    title: "Governing law and disputes",
    body: [
      "These terms are governed by the substantive laws of Switzerland, excluding its conflict-of-law rules and the United Nations Convention on Contracts for the International Sale of Goods (CISG).",
      `Before starting any proceedings, please email us at ${siteConfig.contactEmail} so we can try to resolve the issue informally within 30 days. If we cannot, the competent courts of ${siteConfig.legalSeat} have exclusive jurisdiction, subject to any mandatory law that provides otherwise.`,
    ],
  },
  {
    title: "General",
    body: [
      [
        "These terms and the Privacy Policy, linked from the sign-up form, are the entire agreement between you and us about the service.",
        "If a provision is found unenforceable, the rest of the terms remain in effect.",
        "We are not liable for delays or failures caused by events beyond our reasonable control (for example outages of internet or hosting providers).",
        "You may not transfer your account without our consent; we may transfer these terms as part of a reorganization or sale of the business, with notice to you.",
        "Notices are sent by email: ours to the clinic owner's email address, yours to our contact address.",
        "These terms are available in English and in French. Clinics located in Québec receive the French version first and are bound by the English version only at their express wish.",
      ],
    ],
  },
  {
    title: "Changes to these terms",
    body: [
      "We may update these terms. Material changes will be emailed to clinic owners at least 30 days before they take effect. If you do not accept a change, you may cancel without charge before it takes effect; otherwise the updated terms apply from that date.",
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      updated="December 11, 2026"
      intro={`These terms are an agreement between you (the clinic and its users) and ${siteConfig.name}. By starting a trial or subscribing, you agree to them.`}
      sections={SECTIONS}
      translation={{ href: routes.termsFr, label: "Version française", lang: "fr-CA" }}
    />
  );
}
