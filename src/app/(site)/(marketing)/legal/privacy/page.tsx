import type { Metadata } from "next";

import { LegalPage, type LegalSection } from "@/components/marketing/legal-page";
import { routes, siteConfig } from "@/config/site";
import { CANADA_PAGES_LIVE } from "@/features/canada/seo";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `What personal data ${siteConfig.name} collects, why, who processes it, where it is stored, how long it is kept and how to exercise your rights.`,
  alternates: { canonical: routes.privacy, ...(CANADA_PAGES_LIVE ? { languages: { en: routes.privacy, "fr-CA": routes.privacyFr } } : {}) },
};

const operator = siteConfig.legalEntity
  ? `${siteConfig.legalEntity.name}, ${siteConfig.legalEntity.address}`
  : `${siteConfig.name}, ${siteConfig.legalSeat}`;

const SECTIONS: LegalSection[] = [
  {
    title: "Who is responsible",
    body: [
      `${operator} is responsible for the processing of personal data described in this policy. Contact: ${siteConfig.contactEmail}.`,
    ],
  },
  {
    title: "What we collect",
    body: [
      [
        "Account data: your email address and, if you sign in with Google, your name and profile basics provided by Google.",
        "Clinic data: clinic name, country, state or province, practice type and team roles.",
        "Training records: names of trained workers, modules completed, dates and signatures.",
        "Documents you upload: SDS PDFs, label photos and the records extracted from them.",
        "Supply orders: supplier invoices and order confirmations you upload or forward to your clinic's order inbox. They can include the name of the staff member who placed the order.",
        "US clinics only, if you use the bloodborne pathogens module: each employee's hepatitis B vaccination status and dates, which OSHA 29 CFR 1910.1030 requires you to keep. Only owners and admins can see it. The module is not available to clinics outside the United States.",
        "Billing data: plan, billing status, your billing name and address and, if you provide it, your tax registration number (for example GST/HST or QST). Card details are collected and stored by Stripe, never by us.",
        "Technical data: basic logs needed to run and secure the service (for example IP address and request times).",
      ],
      "We collect this information directly from you, through the service's forms and the documents you upload, or automatically, through the service's technical logs.",
      "Keep patient information and other health information out of the service: apart from the hepatitis B vaccination status described above, it is not designed to hold them.",
    ],
  },
  {
    title: "How we use it",
    body: [
      [
        "To provide the service: store your SDS library, extract the content of your SDS and supplier invoices, keep your training records, send your weekly summary, and serve your team's QR view.",
        "To bill your subscription and send account and billing emails.",
        "To keep the service secure, prevent abuse and fix problems.",
      ],
      "We do not sell your data and do not use your documents to train AI models.",
    ],
  },
  {
    title: "Service providers",
    body: [
      "We rely on a small number of providers who process data on our behalf, under contracts that limit their use of it:",
      [
        "Supabase — database, file storage and sign-in (hosted in the United States, us-east-1).",
        "Vercel (United States) — website and application hosting, and anonymous, cookie-free visit statistics (Vercel Web Analytics).",
        "Stripe (United States, with entities in Canada and Ireland) — payments, invoices and tax calculation.",
        "Anthropic (United States) — AI extraction of the SDS and supplier invoices you choose to process.",
        "Google (United States) — optional sign-in with Google.",
        "Infomaniak (Switzerland) — account emails such as sign-in links, the weekly summary, and the mailbox that receives the orders forwarded to your order inbox.",
      ],
    ],
  },
  {
    title: "International transfers",
    body: [
      "We are based in Switzerland and our application data is hosted in the United States. Transfers to our providers are covered by contractual safeguards such as the standard contractual clauses recognized under Swiss and EU data protection law, or by the provider's certification under the Swiss-US and EU-US Data Privacy Frameworks where available.",
    ],
  },
  {
    title: "Cookies",
    body: [
      "We use only the cookies needed to keep you signed in and secure, and to remember your display language. We do not use advertising or cross-site tracking cookies. To count visits to our website we use Vercel Web Analytics, which sets no cookies and does not identify individual visitors.",
    ],
  },
  {
    title: "Security",
    body: [
      "Data is encrypted in transit (TLS) and at rest. Each clinic's records and files are isolated with row-level security, and only confirmed SDSs are shown on the team QR view. You can regenerate the team QR link at any time.",
    ],
  },
  {
    title: "Retention",
    body: [
      "We keep your data while your clinic account exists. When you ask us to delete your account, we delete your clinic data within 30 days, except billing records we must keep for tax and accounting purposes.",
    ],
  },
  {
    title: "Your choices and rights",
    body: [
      "You can export your data at any time from the Billing page of your account. You can also access, correct, export or delete your data by emailing us. Depending on where you live, you may have additional rights under laws such as the CCPA, PIPEDA, Québec's private sector privacy act, the Swiss Federal Act on Data Protection (FADP) or the GDPR, including data portability; we honor these requests and answer within 30 days.",
    ],
  },
  {
    title: "Canada and Québec",
    body: [
      `For clinics in Canada, this policy also reflects the Personal Information Protection and Electronic Documents Act (PIPEDA), British Columbia's and Alberta's Personal Information Protection Acts and Québec's Act respecting the protection of personal information in the private sector. The person in charge of the protection of personal information is ${siteConfig.legalEntity ? siteConfig.legalEntity.name.replace(" (sole proprietor)", "") : siteConfig.name}, as the person with the highest authority in the business (Québec Act, s. 3.1), reachable at ${siteConfig.contactEmail}. This person approves these practices and oversees their application; access to personal information is limited to those who need it for their duties.`,
      `Complaints about the protection of personal information can be sent in writing to ${siteConfig.contactEmail}. We acknowledge them within 5 business days and send a written, reasoned answer within 30 days (s. 3.2).`,
      "Worker information, such as names in training records, is processed on behalf of the clinic, which remains responsible for it. Before any communication to a provider outside Québec, we assess the privacy-related factors and govern the communication by a written agreement (s. 17); a Québec clinic communicating its workers' information to us conducts its own assessment, and we provide the information it needs on request. We keep a register of confidentiality incidents; when an incident presents a risk of serious injury, we promptly notify the Commission d'accès à l'information and the persons concerned, and we notify affected clinics without delay when it involves information we hold on their behalf (ss. 3.5 and 3.8). Some of our service providers are outside Canada (see Service providers); for written information about how they handle personal information, or for any question about it, contact the person in charge named above (Alberta Act, s. 13.1). Where an incident involving information collected in Alberta presents a real risk of significant harm, we also notify the Information and Privacy Commissioner of Alberta (s. 34.1).",
      "You may also file a complaint with the Commission d'accès à l'information du Québec, the Office of the Privacy Commissioner of Canada, the Office of the Information and Privacy Commissioner for British Columbia or the Office of the Information and Privacy Commissioner of Alberta, as applicable.",
    ],
  },
  {
    title: "Changes",
    body: ["We will post updates here and email clinic owners about material changes."],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="December 11, 2026"
      intro={`This policy explains how ${siteConfig.name} handles information when you use our website and service.`}
      sections={SECTIONS}
      translation={{ href: routes.privacyFr, label: "Version française", lang: "fr-CA" }}
    />
  );
}
