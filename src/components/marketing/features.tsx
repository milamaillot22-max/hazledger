import {
  BadgeCheck,
  BellRing,
  Building2,
  Camera,
  Globe,
  MessageCircleQuestion,
  ClipboardList,
  FileSearch,
  FileText,
  Gauge,
  GraduationCap,
  HeartPulse,
  LockKeyhole,
  MailCheck,
  QrCode,
  Siren,
  Tags,
  type LucideIcon,
} from "lucide-react";

import { SpotlightCard } from "@/components/fx/spotlight-card";
import { SectionHeading } from "@/components/marketing/section-heading";

/** Shipped capabilities only; anything unreleased carries `soon`. */
const FEATURES: { icon: LucideIcon; title: string; body: string; soon?: boolean }[] = [
  {
    icon: Gauge,
    title: "Inspection check",
    body: "A readiness score built from every HazCom point an inspector checks, each one cited to its paragraph of 29 CFR 1910.1200, with the next step to fix it.",
  },
  {
    icon: MailCheck,
    title: "Monday progress email",
    body: "Every Monday: your score and its trend, what changed in your records this week, and the next steps for the practice.",
  },
  {
    icon: FileSearch,
    title: "AI SDS scanner",
    body: "Turns any SDS or product label — photographed or PDF — into a searchable record with all 16 sections.",
  },
  {
    icon: Globe,
    title: "Find any SDS by name",
    body: "Type a product name. HazLedger finds the manufacturer's official SDS, downloads it and scans it for your review. No more searching supplier sites.",
  },
  {
    icon: BellRing,
    title: "Supplier revision alerts",
    body: "Every SDS is re-checked against the manufacturer every 90 days. When a newer revision exists, you get it in one click.",
  },
  {
    icon: Camera,
    title: "Shelf scan",
    body: "Photograph a shelf or cabinet. HazLedger reads every product and shows which ones have no SDS on file yet.",
  },
  {
    icon: MessageCircleQuestion,
    title: "Ask HazLedger",
    body: "“Can we mix these two?” “What gloves for this one?” Answers come only from your confirmed SDSs, with the section cited.",
  },
  {
    icon: BadgeCheck,
    title: "Human review, built in",
    body: "Nothing goes live until you confirm it. Invalid CAS numbers, old revisions and low-confidence fields are flagged.",
  },
  {
    icon: QrCode,
    title: "Team QR poster",
    body: "One printed code gives every employee login-free access to your SDSs. It updates itself and still opens with no signal.",
  },
  {
    icon: Siren,
    title: "Emergency-first staff view",
    body: "First aid, spill response and PPE come first, with one-tap calls to 911 and Poison Help.",
  },
  {
    icon: LockKeyhole,
    title: "Private by design",
    body: "Files stored per clinic, hosted in the US, encrypted in transit and at rest. Staff only see confirmed SDSs.",
  },
  {
    icon: ClipboardList,
    title: "Inspection-ready report",
    body: "Print or save as PDF a dated SDS index — CAS numbers, revisions and items to check — for the day an inspector asks.",
  },
  {
    icon: FileText,
    title: "Written program, drafted",
    body: "A 1910.1200(e)(1) written program pre-filled with your practice and current chemical list. Fill a few blanks, sign, done.",
  },
  {
    icon: Tags,
    title: "Workplace labels",
    body: "Print secondary-container labels from each confirmed SDS: identifier, signal word, hazard symbols and statements.",
  },
  {
    icon: GraduationCap,
    title: "3-minute trainings, English and Spanish",
    body: "One short training per product, written from its SDS. Each employee opens a private link, passes a 3-question quiz and signs; the record is filed for you.",
  },
  {
    icon: HeartPulse,
    title: "Bloodborne pathogens (1910.1030)",
    body: "Exposure control plan, hepatitis B vaccination status, BBP training, the annual safer-device review and the sharps injury log, checked point by point.",
  },
  {
    icon: Building2,
    title: "Multi-location overview",
    body: "Several practices? See every location's inspection check, missing SDSs and pending revisions on one screen.",
  },
];

export function Features() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
      <SectionHeading
        eyebrow="Platform"
        title="Everything HazCom asks of you. Nothing it doesn't."
        description="One focused tool for your SDS library and staff access — built for busy practices, not for factories or EHS departments."
      />
      <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map(({ icon: Icon, title, body, soon }) => (
          <SpotlightCard
            key={title}
            className="card-soft lift rounded-3xl p-7"
          >
            <div className="flex items-center justify-between">
              <span className="flex size-11 items-center justify-center rounded-xl bg-brand-soft text-primary ring-1 ring-sky-100">
                <Icon className="size-5" />
              </span>
              {soon ? (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-slate-500 uppercase">
                  Coming soon
                </span>
              ) : null}
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900">{title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{body}</p>
          </SpotlightCard>
        ))}
      </div>
    </section>
  );
}
