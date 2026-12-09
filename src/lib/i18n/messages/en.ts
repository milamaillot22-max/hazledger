/**
 * Interface text in English: the reference dictionary. fr.ts must have the
 * same shape (checked by TypeScript). Functions take the values they insert.
 */
export const en = {
  shell: {
    nav: {
      overview: "Overview",
      sds: "SDS library",
      orders: "Orders",
      training: "Training",
      bloodborne: "Bloodborne",
      readiness: "Inspection check",
      teamQr: "Team QR",
      billing: "Billing",
    },
    navLabel: "App",
    scan: "Scan",
    scanSds: "Scan SDS",
    signOut: "Sign out",
    language: "Language",
  },
  practiceTypes: {
    dental: "Dental",
    orthodontics: "Orthodontics",
    oral_surgery: "Oral surgery",
    veterinary: "Veterinary",
    dermatology: "Dermatology",
    med_spa: "Med spa",
    primary_care: "Primary care",
    urgent_care: "Urgent care",
    optometry: "Optometry",
    podiatry: "Podiatry",
    physical_therapy: "Physical therapy",
    chiropractic: "Chiropractic",
    other: "Other",
  } as Record<string, string>,
  dashboard: {
    title: "Dashboard",
    trial: (daysLeft: number | null, maxSds: number, noRenew: boolean) =>
      `Free trial${daysLeft ? `: ${daysLeft} ${daysLeft === 1 ? "day" : "days"} left` : ""} — up to ${maxSds} SDSs included.${noRenew ? " Your plan won't renew." : ""}`,
    endedQrUntil: (date: string) => `Your subscription has ended. Team QR access stays on until ${date}.`,
    endedPaused: "Your subscription has ended and team QR access is paused. Choose a plan to switch it back on.",
    pastDue: "Your last payment didn't go through. Update your card to keep your plan.",
    updatePayment: "Update payment",
    choosePlan: "Choose a plan",
    billing: "Billing",
    setupTitle: "Get audit-ready",
    stepsDone: (done: number, total: number) => `${done} of ${total} steps complete`,
    steps: {
      clinic: { title: "Create your clinic", body: "Done — you're the owner." },
      poster: { title: "Print your team QR poster", body: "Staff scan it for SDSs and emergency steps." },
      scan: { title: "Scan your first SDS", body: "Photo of a label or the PDF." },
      confirm: { title: "Confirm it for your team", body: "Reviewed SDSs go live on the poster." },
      training: { title: "Record your team's training", bodyUs: "Who was trained on HazCom, and when.", bodyCa: "Who was trained on WHMIS, and when." },
    },
    start: "Start",
    emptyTitle: "Your SDS library is empty",
    emptyBody: "Scan your first Safety Data Sheet — we'll extract all 16 sections automatically.",
    scanAnSds: "Scan an SDS",
    stats: { current: "SDSs current", toReview: "Waiting for your review", total: "Total scanned" },
    paperworkTitle: (program: "HazCom" | "WHMIS") => `Your ${program} paperwork`,
    paperworkBody: "Generated from your library and always up to date. Print what an inspector asks for.",
    docs: {
      program: { title: "Written program", body: "1910.1200(e)(1) draft with your chemical list" },
      labels: { title: "Workplace labels", body: "For spray bottles, trays and other containers" },
      report: { title: "Inspection report", body: "Dated SDS index with items to check" },
    },
  },
};

type Widen<T> = T extends (...args: infer A) => string
  ? (...args: A) => string
  : T extends string
    ? string
    : { [K in keyof T]: Widen<T[K]> };

export type Messages = Widen<typeof en>;
