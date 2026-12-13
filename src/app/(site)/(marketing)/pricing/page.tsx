import type { Metadata } from "next";

import { FinalCta } from "@/components/marketing/final-cta";
import { Pricing } from "@/components/marketing/pricing";
import { RiskCalculator } from "@/components/marketing/risk-calculator";
import { FaqList } from "@/components/marketing/faq-list";
import { ANNUAL_DISCOUNT_PERCENT, ANNUAL_FREE_MONTHS, getPlan, GROUP_LOCATIONS, priceFor } from "@/config/pricing";
import { PLAN_LIMITS } from "@/features/billing/entitlement";
import { routes, siteConfig, SHARE_IMAGE } from "@/config/site";
import { jsonLd, pricingStructuredData } from "@/lib/seo";

const essential = getPlan("essential");
const pro = getPlan("pro");
const group = getPlan("group");
// Short enough to show in full in Google with the " · HazLedger" suffix.
const TITLE = `SDS Software Pricing: from $${essential.monthly}/mo per Location`;
const DESCRIPTION = `SDS management and OSHA HazCom compliance in three plans: Essential $${essential.monthly}, Clinic $${pro.monthly} with unlimited SDSs, Group $${group.monthly} for up to ${GROUP_LOCATIONS} locations. ${siteConfig.trialDays}-day free trial, ${ANNUAL_DISCOUNT_PERCENT}% off annually.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: routes.pricing },
  openGraph: { url: routes.pricing, title: `${TITLE} | ${siteConfig.name}`, description: DESCRIPTION, siteName: siteConfig.name, type: "website", locale: "en_US", images: [SHARE_IMAGE] },
};

/** What the flat price replaces. Generic and defensible: no competitor names, no invented figures. */
const REPLACES = [
  {
    title: "The once-a-year mock inspection",
    body: "A consultant checks your HazCom records on the day of the visit. HazLedger checks them against each HazCom requirement an inspector looks at, all year, and cites the paragraph for every point.",
  },
  {
    title: "The binder nobody keeps current",
    body: "New products, revised SDSs and retired products are tracked as they happen, with a 30-year archive and a QR poster your team uses on every shift.",
  },
  {
    title: "The follow-up list",
    body: "Every Monday your manager gets the score, what changed and the next steps by email, and Inspection day mode lays out what to show when an inspector walks in.",
  },
];

const FAQ = [
  {
    q: `Why $${pro.monthly} when some SDS tools cost less?`,
    a: "An SDS tool stores documents. HazLedger also checks your records against each requirement of the Hazard Communication Standard, cites the paragraph for every point, shows you what to hand an inspector, and emails you the next steps every Monday. Compare it with your manager's time and a consultant's visit, not with a document folder.",
  },
  {
    q: "Do I need a credit card to start the trial?",
    a: `Yes, a card is required to start, but you pay $0 today. You get a ${siteConfig.trialDays}-day free trial of the plan you choose (up to 15 SDSs). Cancel from Billing before the trial ends and you're never charged.`,
  },
  {
    q: "How does annual billing work?",
    a: `Annual billing gives you ${ANNUAL_FREE_MONTHS} months free on every plan: Clinic is $${priceFor(pro, "annual").billedAmount.toLocaleString("en-US")} per year instead of $${(pro.monthly * 12).toLocaleString("en-US")}, billed once a year (${ANNUAL_DISCOUNT_PERCENT}% off).`,
  },
  {
    q: "What counts as an AI scan?",
    a: `Each document you upload for extraction — an SDS PDF or a label photo — counts as one scan. Reviewing, editing and sharing records never counts. Essential includes ${PLAN_LIMITS.essential.scansPerMonth} scans a month; on Clinic and Group, scans are unlimited under a fair-use policy covering your locations' own documents.`,
  },
  {
    q: "Which plan should I choose?",
    a: `Most clinics choose Clinic: unlimited SDSs, the Monday email, inspection day mode, the SDS finder with supplier revision alerts, shelf scan and Ask HazLedger. Essential ($${essential.monthly}) suits a small practice with fewer than ${PLAN_LIMITS.essential.maxSds} products that only needs the core HazCom file. Group ($${group.monthly}) covers up to ${GROUP_LOCATIONS} locations on one subscription. You can move between plans at any time from Billing; Stripe prorates the difference.`,
  },
  {
    q: "Can I cancel anytime?",
    a: "Yes, from Billing in your dashboard. Your plan stays active until the end of the period you have paid for and is not renewed. Your records remain yours: export everything in one click from Billing, at any time.",
  },
  {
    q: "We have several locations or a DSO.",
    a: `The Group plan covers up to ${GROUP_LOCATIONS} locations for $${group.monthly} a month, with every location's inspection check on one screen. One sign-in manages all your locations: each keeps its own library, QR poster and training log, and you switch between them in one click. For more than ${GROUP_LOCATIONS} locations or a DSO, contact ${siteConfig.contactEmail}.`,
  },
];

export default function PricingPage() {
  return (
    <>
      {pricingStructuredData(FAQ).map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={jsonLd(d)} />
      ))}
      <Pricing headingLevel="h1" />

      <section aria-labelledby="pricing-replaces" className="border-t border-slate-200/70 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 id="pricing-replaces" className="max-w-2xl font-heading text-3xl leading-tight font-semibold tracking-[-0.03em] text-slate-900">
            Other tools store your SDSs. HazLedger keeps your HazCom inspection-ready.
          </h2>
          <ul className="mt-10 grid gap-5 md:grid-cols-3">
            {REPLACES.map((r) => (
              <li key={r.title} className="card-soft rounded-3xl p-7">
                <p className="font-heading text-base font-semibold tracking-tight text-slate-900">{r.title}</p>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{r.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <RiskCalculator />

      <section aria-labelledby="pricing-faq" className="border-t border-slate-200/70 bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <h2 id="pricing-faq" className="font-heading text-3xl leading-tight font-semibold tracking-[-0.03em] text-slate-900">
            Pricing questions
          </h2>
          <FaqList items={FAQ} />
        </div>
      </section>

      <FinalCta title="Start your 14-day free trial today." calculatorHref="#calculator" />
    </>
  );
}
