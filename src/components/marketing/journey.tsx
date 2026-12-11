import Link from "next/link";
import { ArrowUpRight, Check, CircleDashed, Database, FileCheck2, Landmark, LockKeyhole, UserRound } from "lucide-react";

import { SectionHeading } from "@/components/marketing/section-heading";
import { HAZCOM_2024, OSHA_PENALTIES, OSHA_TOP10, formatUsDate } from "@/config/compliance";
import { routes, siteConfig } from "@/config/site";
import { PILLAR_SLUG } from "@/features/blog/guides";
import { cn } from "@/lib/utils";

const employerSubstances = HAZCOM_2024.milestones.find((m) => m.who === "Employers")!;

/* ─────────────────────────── The problem ─────────────────────────── */

const PAINS = [
  {
    kicker: "It drifts out of date.",
    body: `Every order brings new products, and suppliers are reissuing SDSs under HazCom 2024. The employer deadline for substances was ${formatUsDate(employerSubstances.date)}. A binder updated once a year can't keep up.`,
  },
  {
    kicker: "It isn't there when it matters.",
    body: "A sterilant splash in the reprocessing room, formalin in a vet lab, etchant in an operatory. OSHA requires the SDS to be readily accessible in the work area, on every shift, not in a manager's office.",
  },
  {
    kicker: "It's what inspectors cite.",
    body: `Hazard Communication is OSHA's #${OSHA_TOP10.hazcomRank} most-cited standard in FY${OSHA_TOP10.fiscalYear}. A serious citation can reach $${OSHA_PENALTIES.seriousMax.toLocaleString("en-US")}, and each missing requirement can be cited separately.`,
  },
];

export function Problem() {
  return (
    <section id="problem" aria-labelledby="problem-title" className="scroll-mt-20 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-32">
        <SectionHeading
          id="problem-title"
          eyebrow="The problem"
          title="The SDS binder is never as current as the supply closet."
          description="Practice managers inherit OSHA on top of everything else. The paperwork isn't hard. Keeping it true every single day is."
        />
        <div className="mt-16 grid gap-x-10 gap-y-12 md:grid-cols-3">
          {PAINS.map((p) => (
            <div key={p.kicker} className="border-t border-slate-200 pt-6">
              <h3 className="text-xl font-semibold text-slate-950">{p.kicker}</h3>
              <p className="mt-3 text-[16px] leading-relaxed text-slate-500">{p.body}</p>
            </div>
          ))}
        </div>
        <p className="mt-10 text-xs text-slate-500">
          Sources:{" "}
          <a href={OSHA_TOP10.sourceUrl} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">
            OSHA Top 10 most cited standards
          </a>
          ,{" "}
          <a href={OSHA_PENALTIES.sourceUrl} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">
            OSHA civil penalties
          </a>
          ,{" "}
          <a href={HAZCOM_2024.extensionUrl} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">
            HazCom 2024 compliance dates
          </a>
          .
        </p>
      </div>
    </section>
  );
}

/* ─────────────────────── What an inspector checks ─────────────────────── */

type Owner = "handled" | "helps" | "yours";

const OWNER: Record<Owner, { label: string; cls: string; icon: typeof Check }> = {
  handled: { label: `${siteConfig.name} handles it`, cls: "bg-emerald-50 text-emerald-800 ring-emerald-100", icon: Check },
  helps: { label: `${siteConfig.name} helps`, cls: "bg-sky-50 text-sky-800 ring-sky-100", icon: CircleDashed },
  yours: { label: "Stays with you", cls: "bg-slate-100 text-slate-700 ring-slate-200", icon: UserRound },
};

const REQUIREMENTS: { ref: string; title: string; owner: Owner; body: string; guide?: { label: string; href: string } }[] = [
  {
    ref: "1910.1200(g)(1)",
    title: "An SDS for every hazardous chemical",
    owner: "handled",
    body: "Snap a label or upload a PDF. AI extracts all 16 sections, you confirm them, and SDSs older than five years are flagged so you can request the current revision.",
  },
  {
    ref: "1910.1200(g)(8)",
    title: "Readily accessible on every shift",
    owner: "handled",
    body: "One QR poster per room opens your live library on any phone, with no app or login, and shows first aid, spill steps and PPE first.",
    guide: { label: "Is a digital SDS binder compliant?", href: routes.blogPost("digital-sds-binder-osha-electronic-access") },
  },
  {
    ref: "1910.1200(e)(1)",
    title: "A written hazard communication program",
    owner: "handled",
    body: "HazLedger drafts it for you: your practice, your current chemical list, how staff open SDSs and the backup, labels, training and non-routine tasks. You fill a few blanks, sign it, and reprint whenever the list changes.",
    guide: { label: "What the program must include", href: routes.blogPost("written-hazard-communication-program-clinic") },
  },
  {
    ref: "1910.1200(f)(6)",
    title: "Labels on every container",
    owner: "handled",
    body: "Print workplace labels for spray bottles, soaking trays and specimen jars: product identifier, signal word, hazard symbols and statements, generated from each confirmed SDS.",
    guide: { label: "Secondary container labeling", href: routes.blogPost("secondary-container-labeling-clinics") },
  },
  {
    ref: "1910.1200(h)",
    title: "Employee information and training",
    owner: "helps",
    body: "You lead the training; HazLedger keeps the record. Log each session, and send 3-minute trainings in English or Spanish, written from each confirmed SDS and signed on a phone. The inspection check shows who is due.",
    guide: { label: "Inspection checklist", href: routes.blogPost("osha-hazcom-inspection-checklist") },
  },
];

export function InspectorCoverage() {
  return (
    <section id="coverage" aria-labelledby="coverage-title" className="band-mist scroll-mt-20">
      <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-32">
        <SectionHeading
          id="coverage-title"
          eyebrow="What an inspector checks"
          title="Five requirements. Four handled for you, the fifth made simple."
          description="We'd rather tell you exactly what software can and can't do than let you find out during an inspection."
        />
        <ol className="mt-14 grid gap-4 lg:grid-cols-2">
          {REQUIREMENTS.map((r, i) => {
            const o = OWNER[r.owner];
            return (
              <li key={r.ref} className={cn("rounded-3xl bg-white p-7 ring-1 ring-slate-200/70", i === 0 && "lg:row-span-1")}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-medium text-slate-500 tabular">{r.ref}</span>
                  <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1", o.cls)}>
                    <o.icon className="size-3.5" strokeWidth={2.5} />
                    {o.label}
                  </span>
                </div>
                <h3 className="mt-4 text-xl font-semibold text-slate-950">{r.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-slate-500">{r.body}</p>
                {r.guide ? (
                  <Link href={r.guide.href} className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                    {r.guide.label}
                    <ArrowUpRight className="size-3.5" />
                  </Link>
                ) : null}
              </li>
            );
          })}
          <li className="flex flex-col justify-center rounded-3xl bg-slate-950 p-7 text-white">
            <p className="text-xl font-semibold">New to HazCom?</p>
            <p className="mt-2 text-[15px] leading-relaxed text-white/70">
              Our complete guide walks through every requirement for medical, veterinary and dental practices, with a 30-day
              plan.
            </p>
            <Link href={routes.blogPost(PILLAR_SLUG)} className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-sky-300 hover:underline">
              Read the guide
              <ArrowUpRight className="size-3.5" />
            </Link>
          </li>
        </ol>
      </div>
    </section>
  );
}

/* ─────────────────────────────── Trust ─────────────────────────────── */

const TRUST = [
  { icon: Landmark, title: "Hosted in the US", body: "Database and files in a US region." },
  { icon: LockKeyhole, title: "Encrypted", body: "AES-256 at rest, TLS in transit." },
  { icon: Database, title: "Isolated per clinic", body: "Row-level security keeps each clinic's records separate." },
  { icon: FileCheck2, title: "Every record signed off", body: "Each SDS keeps who added it and who confirmed it, with dates." },
];

export function Trust() {
  return (
    <section id="trust" aria-labelledby="trust-title" className="scroll-mt-20 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-28">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
          <div>
            <SectionHeading
              id="trust-title"
              eyebrow="Trust"
              title="Serious about your data. Honest about the rules."
              description={
                <>
                  No patient data, ever. Our guides are checked against OSHA&apos;s own text and cite their sources.{" "}
                  <Link href={`${routes.about}#editorial-policy`} className="font-medium text-primary hover:underline">
                    Read our editorial policy
                  </Link>
                  .
                </>
              }
            />
          </div>
          <dl className="grid gap-x-8 gap-y-10 sm:grid-cols-2">
            {TRUST.map((t) => (
              <div key={t.title}>
                <dt className="flex items-center gap-3 text-[17px] font-semibold text-slate-950">
                  <t.icon className="size-5 text-primary" />
                  {t.title}
                </dt>
                <dd className="mt-2 text-[15px] leading-relaxed text-slate-500">{t.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
