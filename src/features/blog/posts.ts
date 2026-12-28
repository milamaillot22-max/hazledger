/**
 * Blog content. Every regulatory statement links to a primary or reputable
 * source in `sources`. Review dates and figures before republishing.
 */

import type { StaticImageData } from "next/image";

import { GUIDES } from "./guides";

import operatoryPhoto from "@/assets/images/clinic-dental-operatory.webp";
import hygienePhoto from "@/assets/images/fullbleed-reception.webp";
import supplyRoomPhoto from "@/assets/images/clinic-supply-room.webp";
import waitingRoomPhoto from "@/assets/images/clinic-waiting-room.webp";

export type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "callout"; title: string; text: string }
  | { type: "table"; head: string[]; rows: string[][] }
  /** Where the post's `download` card appears in the article. */
  | { type: "download" };

export type Post = {
  slug: string;
  title: string;
  /** Shorter <title> for search results (≤ 60 chars); falls back to title. */
  seoTitle?: string;
  description: string;
  /** Search snippet (≤ 160 chars); falls back to description. */
  metaDescription?: string;
  category: "Guide" | "Regulation" | "Inspections" | "Penalties" | "Templates";
  /** Specialty pages this article supports (internal linking). */
  specialties: ("dental" | "veterinary" | "medical")[];
  /** Hand-picked next reads, by slug. */
  related?: string[];
  /** Last substantive review against the sources. */
  updatedAt?: string;
  publishedAt: string;
  readingMinutes: number;
  cover: StaticImageData;
  coverAlt: string;
  keywords: string[];
  /**
   * Direct, self-contained answer to the search query, shown above the article
   * (featured snippets and AI answers quote this kind of passage).
   */
  summary?: string;
  /** Visible FAQ at the end of the article, mirrored in FAQPage markup. */
  faq?: { q: string; a: string }[];
  /** Free download offered in the article (printable templates). */
  download?: { href: string; label: string; description: string };
  blocks: Block[];
  sources: { label: string; url: string }[];
};

const ARTICLES: Post[] = [
  {
    slug: "hazcom-2024-compliance-deadlines",
    seoTitle: "HCS 2024 Compliance Dates: HazCom for Clinics",
    metaDescription: "Every HCS 2024 compliance date after OSHA's extension: Nov 20, 2026 for employers (substances), May 19, 2028 (mixtures), with a HazCom checklist for clinics.",
    title: "HazCom 2024 deadlines: what dental, veterinary and medical practices must do — and when",
    description:
      "OSHA's updated Hazard Communication Standard is phasing in. The employer deadline for substances was November 20, 2026; for mixtures it is May 19, 2028. Here is the full timeline and a practical checklist.",
    category: "Regulation",
    publishedAt: "2026-11-11",
    updatedAt: "2026-11-28",
    specialties: ["dental", "veterinary", "medical"],
    related: ["osha-hazard-communication-guide-healthcare", "written-hazard-communication-program-clinic", "osha-hazcom-inspection-checklist"],
    readingMinutes: 6,
    cover: supplyRoomPhoto,
    coverAlt: "Organized clinic supply room with labeled chemical storage",
    keywords: ["HazCom 2024", "OSHA hazard communication deadline", "HCS 2024 compliance dates", "GHS Revision 7"],
    faq: [
      {
        q: "When is the HazCom 2024 deadline for employers?",
        a: "For substances, employers had to update workplace labels, the written hazard communication program and training by November 20, 2026. For mixtures, the employer deadline is May 19, 2028. Both dates include the four-month extension OSHA published in January 2026 (91 FR 1695).",
      },
      {
        q: "Do I have to replace every Safety Data Sheet in my practice?",
        a: "Not all at once. Manufacturers are reissuing SDSs on their own schedule, and most clinic products are mixtures with a later deadline. File each revised SDS as it arrives, and update labels and training when it shows a new hazard.",
      },
      {
        q: "Does HazCom 2024 apply to small dental, vet or medical practices?",
        a: "Yes. The Hazard Communication Standard has no small-employer exemption. Any practice whose employees can be exposed to hazardous chemicals must comply, and State Plan states may set their own dates.",
      },
    ],
    blocks: [
      {
        type: "p",
        text: "OSHA's revised Hazard Communication Standard (HCS 2024) took effect on July 19, 2024. It aligns the US rule with Revision 7 of the Globally Harmonized System (GHS) and phases in new obligations — first for chemical manufacturers, importers and distributors, then for the employers who use their products. Dental, veterinary and medical practices are in the second group.",
      },
      {
        type: "callout",
        title: "The date that matters now",
        text: "In January 2026 OSHA extended every HCS 2024 compliance date by four months (91 FR 1695). For substances, employers had to update workplace labeling, their written hazard communication program and employee training for newly identified hazards by November 20, 2026. If your practice has not done this yet, it is now overdue: start with the chemical list and the SDSs suppliers have reissued.",
      },
      { type: "h2", text: "The full timeline (after the January 2026 extension)" },
      {
        type: "table",
        head: ["Deadline", "Who", "What"],
        rows: [
          ["May 19, 2026", "Manufacturers, importers, distributors", "Substances: updated SDSs and shipped-container labels"],
          ["Nov 20, 2026", "Employers", "Substances: workplace labeling, written program and training updates"],
          ["Nov 19, 2027", "Manufacturers, importers, distributors", "Mixtures: updated SDSs and shipped-container labels"],
          ["May 19, 2028", "Employers", "Mixtures: workplace labeling, written program and training updates"],
        ],
      },
      {
        type: "p",
        text: "Most products a clinic stocks — disinfectants, etchants, sterilants, fixatives — are mixtures, so many updated SDSs will keep arriving through 2027. The practical consequence: your SDS library is not a one-time project this cycle. Expect new revisions from suppliers and plan to swap them in as they arrive.",
      },
      { type: "h2", text: "What changed in HCS 2024" },
      {
        type: "ul",
        items: [
          "Alignment with GHS Revision 7, including updated hazard classification criteria.",
          "Small-container labeling relief: containers of 100 mL or less may carry abbreviated labels when the full label appears on the immediate outer package; containers of 3 mL or less may show only the product identifier when a label would interfere with normal use.",
          "New provisions on concentration ranges when manufacturers claim a composition as a trade secret.",
        ],
      },
      { type: "h2", text: "A practical checklist for practices" },
      {
        type: "ul",
        items: [
          "Inventory every hazardous product in operatories, labs, sterilization, surgery and storage.",
          "Request current SDSs from suppliers for anything with a revision date before 2024, and file new revisions as they arrive.",
          "Re-label secondary containers (spray bottles, decanted disinfectants) with the product identifier and hazard information.",
          "Update your written hazard communication program: chemical list, labeling method, SDS access, training.",
          "Train staff on any newly identified hazards and document it.",
          "Keep SDSs readily accessible to employees on every shift — electronic access is allowed when it creates no barriers (1910.1200(g)(8)).",
        ],
      },
      {
        type: "callout",
        title: "State Plan states",
        text: "If you operate in a State Plan state (for example California, Washington or Oregon), your state must adopt standards at least as effective as federal OSHA's and may set its own dates. Check with your state program.",
      },
    ],
    sources: [
      { label: "Federal Register — HCS compliance date extension, 91 FR 1695 (Jan 15, 2026)", url: "https://www.govinfo.gov/content/pkg/FR-2026-01-15/html/2026-00653.htm" },
      { label: "OSHA — HCS 2024 compliance date extension notice", url: "https://www.osha.gov/hazcom/rulemaking/extension" },
      { label: "OSHA — 29 CFR 1910.1200 Hazard Communication", url: "https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.1200" },
    ],
  },
  {
    slug: "osha-hazcom-inspection-checklist",
    seoTitle: "OSHA HazCom Inspection Checklist for Clinics",
    metaDescription: "Written program, labels, SDSs, access on every shift and training: the five things an OSHA inspector checks under 1910.1200, for healthcare practices.",
    title: "What an OSHA inspector checks in a HazCom review: a checklist for clinics",
    description:
      "Written program, labels, Safety Data Sheets, access on every shift and training — the five things an inspector looks at under 29 CFR 1910.1200, explained for healthcare practices.",
    category: "Inspections",
    publishedAt: "2026-11-11",
    updatedAt: "2026-11-28",
    specialties: ["dental", "veterinary", "medical"],
    related: ["osha-hazard-communication-guide-healthcare", "digital-sds-binder-osha-electronic-access", "secondary-container-labeling-clinics"],
    readingMinutes: 7,
    cover: hygienePhoto,
    coverAlt: "Bright dental practice reception with light wood floors",
    keywords: ["OSHA inspection dental office", "HazCom checklist", "SDS requirements clinic", "1910.1200 checklist"],
    summary:
      "An OSHA hazard communication review in a clinic checks five things: a written HazCom program with a current chemical list (1910.1200(e)(1)), a label on every container including secondary ones ((f)(6)), a Safety Data Sheet for every hazardous chemical ((g)(1)), access to those SDSs in the work area on every shift ((g)(8)), and documented employee training ((h)(1)).",
    faq: [
      {
        q: "What does OSHA look at first in a HazCom inspection?",
        a: "Usually the written hazard communication program and its chemical list. The inspector then compares the list with what is on your shelves and asks staff to find specific Safety Data Sheets.",
      },
      {
        q: "Can an OSHA inspector ask my staff to find an SDS?",
        a: "Yes. Inspectors often ask an employee to open the SDS for a product in their work area. If they cannot do it quickly, on their own shift, access is not \"ready\" under 1910.1200(g)(8).",
      },
      {
        q: "How often should a clinic audit its hazard communication program?",
        a: "OSHA sets no audit frequency, but reviewing the program at least once a year, and whenever you add a product, keeps the chemical list, labels and training in step with what you actually use.",
      },
    ],
    blocks: [
      {
        type: "p",
        text: "Hazard Communication is consistently among OSHA's most frequently cited standards. In healthcare practices, the gaps are rarely dramatic: a binder that hasn't been touched in years, a spray bottle with no label, a new assistant who was never shown where the SDSs are. Here is what an inspector reviews, requirement by requirement.",
      },
      { type: "h2", text: "1. A written hazard communication program — 1910.1200(e)(1)" },
      {
        type: "p",
        text: "You need a written program that describes how you meet the labeling, SDS and training requirements, and that includes a list of the hazardous chemicals known to be present. The list should match what is actually on your shelves, and the product identifiers should match the SDSs.",
      },
      { type: "h2", text: "2. Workplace labels — 1910.1200(f)(6)" },
      {
        type: "p",
        text: "Original containers keep the manufacturer's label. Secondary containers — the disinfectant you decant into a spray bottle, the solution in an ultrasonic cleaner — need the product identifier and the hazards, either in full or through an alternative system your staff are trained on.",
      },
      { type: "h2", text: "3. An SDS for every hazardous chemical — 1910.1200(g)(1)" },
      {
        type: "p",
        text: "Every hazardous chemical in the workplace needs a current Safety Data Sheet. Some products are exempt — for example, drugs in solid, final form for direct administration to the patient, and consumer products used in the same way and at the same frequency as a consumer would use them. When in doubt, keep the SDS.",
      },
      { type: "h2", text: "4. Ready access on every shift — 1910.1200(g)(8)" },
      {
        type: "p",
        text: "SDSs must be readily accessible to employees in their work area during each work shift. Electronic access is allowed when it creates no barriers to immediate access — no login an assistant doesn't have, no single computer in a locked office. Inspectors may ask a staff member to find a specific SDS.",
      },
      { type: "h2", text: "5. Training — 1910.1200(h)(1)" },
      {
        type: "p",
        text: "Employees must be trained at the time of their initial assignment and whenever a new chemical hazard is introduced. Training covers how to detect releases, the physical and health hazards, protective measures, and how to read labels and SDSs. Keep records of who was trained and when.",
      },
      {
        type: "callout",
        title: "Quick self-audit",
        text: "Pick three products at random. Can a staff member find each SDS in under a minute, on the shift they work? Does each secondary container carry a label? Is each product on your written chemical list? If any answer is no, that is where an inspector would start.",
      },
      { type: "h2", text: "The checklist" },
      {
        type: "ul",
        items: [
          "Written program on file, with a current chemical list",
          "Every container labeled, including secondary containers",
          "A current SDS for every hazardous product",
          "SDSs reachable by every employee on every shift",
          "Training at hire and when new hazards are introduced, documented",
        ],
      },
    ],
    sources: [
      { label: "OSHA — 29 CFR 1910.1200 Hazard Communication", url: "https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.1200" },
      { label: "OSHA — Hazard Communication overview", url: "https://www.osha.gov/hazcom" },
    ],
  },
  {
    slug: "osha-penalties-2026-healthcare-practices",
    seoTitle: "OSHA Penalties in 2026: What HazCom Costs a Practice",
    metaDescription: "OSHA penalties did not rise in 2026. Current maximums, small-employer size reductions and a worked example of a HazCom citation at a practice.",
    title: "OSHA penalties in 2026: what a HazCom citation can cost a small practice",
    description:
      "Maximum OSHA penalties did not increase in 2026. Here are the current figures, how size reductions work for practices with fewer than 25 employees, and a worked example.",
    category: "Penalties",
    publishedAt: "2026-11-11",
    specialties: ["dental", "veterinary", "medical"],
    related: ["osha-hazard-communication-guide-healthcare", "osha-hazcom-inspection-checklist", "hazcom-2024-compliance-deadlines"],
    readingMinutes: 5,
    cover: waitingRoomPhoto,
    coverAlt: "Modern clinic waiting room",
    keywords: ["OSHA penalties 2026", "OSHA fine dental office", "HazCom citation cost", "OSHA small business penalty reduction"],
    summary:
      "In 2026 the maximum OSHA penalty is $16,550 per serious or other-than-serious violation and $165,514 per willful or repeated violation; OSHA made no inflation adjustment this year. Practices with 1 to 25 employees can receive up to a 70% size reduction, so a single serious HazCom citation at maximum gravity comes to about $4,965, and each missing requirement can be cited separately.",
    faq: [
      {
        q: "What is the maximum OSHA fine in 2026?",
        a: "$16,550 per serious or other-than-serious violation, $16,550 per day for failure to abate, and $165,514 per willful or repeated violation. OSHA confirmed in May 2026 that the 2025 maximums stay in effect.",
      },
      {
        q: "Do small practices pay less?",
        a: "Usually. OSHA's Field Operations Manual allows a size reduction of up to 70% for employers with 1 to 25 employees, 30% for 26 to 100 and 10% for 101 to 250, counted across all US locations.",
      },
      {
        q: "Can one inspection lead to several HazCom penalties?",
        a: "Yes. Missing SDSs, unlabeled secondary containers, no written program and undocumented training are separate requirements, and each can be cited and penalized on its own.",
      },
    ],
    blocks: [
      {
        type: "p",
        text: "OSHA adjusts its maximum civil penalties for inflation every January — except in 2026. In a May 21, 2026 memo, OSHA confirmed there would be no inflation adjustment this year, so the 2025 maximums remain in effect.",
      },
      {
        type: "table",
        head: ["Violation type", "Maximum penalty (2026)"],
        rows: [
          ["Serious", "$16,550 per violation"],
          ["Other-than-serious", "$16,550 per violation"],
          ["Failure to abate", "$16,550 per day beyond the abatement date"],
          ["Willful or repeated", "$165,514 per violation"],
        ],
      },
      { type: "h2", text: "Size reductions for small practices" },
      {
        type: "p",
        text: "OSHA's Field Operations Manual allows penalty reductions based on employer size, counted across all of the employer's US workplaces. Since the July 2025 revision, the maximum reduction is 70% for employers with 1 to 25 employees, 30% for 26 to 100, and 10% for 101 to 250. Employers above 250 receive no size reduction. Gravity, good faith and inspection history also affect the final amount.",
      },
      { type: "h2", text: "A worked example" },
      {
        type: "p",
        text: "A dental practice with 12 employees is cited for a serious HazCom violation assessed at the maximum gravity. After the maximum 70% size reduction, the penalty would be about $4,965. If the inspector cites several separate requirements — say, missing SDSs, unlabeled secondary containers and no documented training — each item can carry its own penalty.",
      },
      {
        type: "callout",
        title: "The cost that isn't on the citation",
        text: "Abatement takes staff time too: rebuilding the binder, relabeling containers, retraining — often during clinic hours. Prevention is almost always cheaper than correction.",
      },
      {
        type: "p",
        text: "State Plan states run their own programs and may use different penalty structures; check your state's figures if you operate in one.",
      },
    ],
    sources: [
      { label: "OSHA — 2026 annual adjustments to OSHA civil penalties (memo, May 21, 2026)", url: "https://www.osha.gov/memos/2026-05-21/2026-annual-adjustments-osha-civil-penalties" },
      { label: "US Department of Labor — OSHA penalty reductions for small businesses (July 14, 2025)", url: "https://www.dol.gov/newsroom/releases/osha/osha20250714" },
    ],
  },
  {
    slug: "high-level-disinfection-log-sheet",
    seoTitle: "High-Level Disinfection Log Sheet: Free Printable PDF",
    metaDescription: "Free printable disinfection log sheet (PDF) for glutaraldehyde and OPA soaks: MEC test strip result, temperature, soak time, reuse life. One row per cycle.",
    title: "High-level disinfection log sheet: free template and what to record",
    description:
      "A printable high-level disinfection (HLD) log for glutaraldehyde and OPA soaks: the fields to record on every cycle, how often to test the solution, and the safety data your staff need nearby.",
    category: "Templates",
    publishedAt: "2026-11-28",
    updatedAt: "2026-12-13",
    specialties: ["medical", "veterinary", "dental"],
    related: ["osha-hazard-communication-guide-healthcare", "formaldehyde-formalin-clinics-osha", "secondary-container-labeling-clinics"],
    readingMinutes: 6,
    cover: operatoryPhoto,
    coverAlt: "Clean, modern dental operatory with instruments ready for reprocessing",
    keywords: [
      "high level disinfection log sheet",
      "high level disinfection log",
      "HLD log template",
      "glutaraldehyde log sheet",
      "OPA test strip log",
      "minimum effective concentration log",
      "endoscope reprocessing log",
    ],
    download: {
      href: "/templates/high-level-disinfection-log-sheet.pdf",
      label: "Free high-level disinfection log sheet (PDF)",
      description: "Landscape, US Letter, 15 rows with every field in the table below, plus space for your product's MEC, contact time and reuse life.",
    },
    faq: [
      {
        q: "What is a high-level disinfection log?",
        a: "A dated record, kept at the reprocessing station, of every test of a liquid high-level disinfectant and every device it reprocesses: product and lot, test strip result against the minimum effective concentration (MEC), temperature, contact time, device ID and the person who did it.",
      },
      {
        q: "How often do you test glutaraldehyde or OPA with test strips?",
        a: "At least daily, before the solution is used, and more often if the product label requires it (some labels say before each use). The CDC guideline asks facilities to record every result.",
      },
      {
        q: "What do you do when the test strip fails?",
        a: "Discard the solution, record the failure on the log, and prepare fresh solution before reprocessing anything else. Follow your facility's policy for devices soaked since the last passing test.",
      },
      {
        q: "How long should we keep high-level disinfection logs?",
        a: "No federal rule sets one retention period for HLD logs. Follow your state rules, your accreditor and your own policy; many facilities keep them for several years so a device can be traced if a patient issue comes up.",
      },
      {
        q: "Do high-level disinfectants need a Safety Data Sheet?",
        a: "Yes. Glutaraldehyde and OPA are hazardous chemicals under OSHA's Hazard Communication Standard, so each product needs a current SDS within reach of the soaking station, and staff must be trained on its hazards.",
      },
    ],
    blocks: [
      {
        type: "p",
        text: "If your practice soaks semi-critical instruments in a liquid high-level disinfectant such as glutaraldehyde or ortho-phthalaldehyde (OPA), an inspector, a surveyor or your own infection-control lead will eventually ask the same question: show me the log. The CDC's disinfection guideline asks facilities to test the solution routinely, record the result and keep a log for each reprocessed device. Below is what that log should capture, followed by a template you can print today.",
      },
      {
        type: "callout",
        title: "The short version",
        text: "Test the solution with the manufacturer's test strip at least daily (or before each use if the label says so), record every result, discard the solution when it fails or when its reuse life ends, and follow the FDA-cleared label for time and temperature. Write it down every time: an untested cycle cannot be proven after the fact.",
      },
      { type: "h2", text: "What the CDC guideline asks for" },
      {
        type: "ul",
        items: [
          "Routinely test the liquid high-level disinfectant to make sure it is above its minimum effective concentration (MEC). Check it at least daily with the appropriate chemical indicator and record the results.",
          "Discard the solution if the indicator shows it is below the MEC, and never use it past the reuse life the manufacturer gives, even if it still passes.",
          "Use the exposure time and temperature on the FDA-cleared label. Do not shorten them; extend them only cautiously, because long soaks can damage delicate instruments.",
          "For endoscopes, keep a log for each procedure: patient, medical record number if available, procedure, date, endoscopist, the reprocessing system used and the scope's serial number or other identifier.",
        ],
      },
      { type: "h2", text: "The fields to put on your log" },
      {
        type: "table",
        head: ["Field", "Why it matters"],
        rows: [
          ["Date and time", "Proves the solution was tested on the day it was used."],
          ["Product name and lot number", "Ties the cycle to a specific bottle and its Safety Data Sheet."],
          ["Date opened / activated and discard date", "Tracks the reuse life printed on the label."],
          ["Test strip lot and expiry", "A strip past its expiry date is not a valid test."],
          ["MEC result (pass / fail)", "The core record. A fail means the solution is discarded, not reused."],
          ["Solution temperature", "Contact time on the label is only valid at the stated temperature."],
          ["Immersion start and end time", "Shows the full contact time was met."],
          ["Device or scope ID", "Traceability if a patient issue is later linked to a device."],
          ["Patient or procedure reference", "Required for endoscopes; useful for any semi-critical device."],
          ["Staff initials", "Who tested, who reprocessed."],
        ],
      },
      { type: "h2", text: "Glutaraldehyde vs OPA: typical values to check against your label" },
      {
        type: "p",
        text: "Your log only proves something if it matches the product in the tray. The figures below are the typical ranges in the CDC's comparison of high-level disinfectants. The FDA-cleared label of the exact product you use always wins: copy its MEC, contact time, temperature and reuse life onto the top of your log.",
      },
      {
        type: "table",
        head: ["", "Glutaraldehyde (≥2%)", "Ortho-phthalaldehyde (OPA, 0.55%)"],
        rows: [
          ["High-level disinfection claim", "20–90 min at 20–25 °C, depending on the product", "12 min at 20 °C (shorter at higher temperature in an AER, per label)"],
          ["Reuse life", "14–30 days, depending on the product", "14 days"],
          ["Minimum effective concentration (MEC)", "Typically 1.0–1.5%, set by the product", "0.3%"],
          ["Test", "Glutaraldehyde test strip for that product", "OPA test strip for that product"],
          ["Main hazards on the SDS", "Respiratory and skin sensitizer, eye and skin irritant", "Eye and skin irritant, may stain skin; possible sensitizer"],
        ],
      },
      { type: "h2", text: "How to fill in the log, step by step" },
      {
        type: "ul",
        items: [
          "When you open or activate a new container, write the product, lot number, date opened and the discard date from the label's reuse life on a new line.",
          "Before the first use of the day, check the test strip's expiry date, test the solution and record pass or fail with your initials. If it fails, discard the solution and write that down too.",
          "For each soak, note the solution temperature, the start and end time of immersion and the device or scope ID.",
          "For endoscopes, add the patient or procedure reference so the cycle can be traced later.",
          "At the end of the reuse life, discard the solution even if it still passes, and start a new line with the next container.",
        ],
      },
      { type: "h2", text: "Printable template" },
      {
        type: "p",
        text: "Download the free PDF below, or copy this layout into your word processor or spreadsheet. Print it landscape and keep it on a clipboard beside the soaking station. One row per test or cycle.",
      },
      { type: "download" },
      {
        type: "table",
        head: ["Date / time", "Product & lot", "Opened / discard by", "Strip lot", "MEC", "Temp", "Soak start–end", "Device ID", "Patient / procedure", "Initials"],
        rows: [
          ["", "", "", "", "Pass / Fail", "", "", "", "", ""],
          ["", "", "", "", "Pass / Fail", "", "", "", "", ""],
          ["", "", "", "", "Pass / Fail", "", "", "", "", ""],
        ],
      },
      { type: "h2", text: "Don't forget the hazard communication side" },
      {
        type: "p",
        text: "High-level disinfectants are hazardous chemicals under OSHA's Hazard Communication Standard (29 CFR 1910.1200); our [complete HazCom guide for healthcare practices](/resources/blog/osha-hazard-communication-guide-healthcare) covers the full set of requirements. Each product on your log needs a current Safety Data Sheet that staff can reach in the work area on every shift, and staff must be trained on its hazards. Glutaraldehyde is a respiratory and skin sensitizer: OSHA has no PEL for it, but NIOSH recommends a 0.2 ppm limit and ACGIH a 0.05 ppm ceiling. OSHA's guidance points to closed containers, good room ventilation or local exhaust, nitrile or butyl gloves, splash goggles, and an eyewash station where the solution is handled. The soaking tray itself is a workplace container and needs a label; see [secondary container labeling](/resources/blog/secondary-container-labeling-clinics).",
      },
      {
        type: "callout",
        title: "Where HazLedger fits",
        text: "HazLedger does not replace your HLD log. It keeps the Safety Data Sheet for every disinfectant on that log current and one QR scan away from the soaking station, so the first-aid and spill steps are there the moment someone gets splashed.",
      },
    ],
    sources: [
      { label: "CDC — Summary of recommendations, Guideline for Disinfection and Sterilization in Healthcare Facilities", url: "https://www.cdc.gov/infection-control/hcp/disinfection-sterilization/summary-recommendations.html" },
      { label: "CDC — Comparison of chemicals used as high-level disinfectants or chemical sterilants", url: "https://www.cdc.gov/infection-control/hcp/disinfection-and-sterilization/comparison-chemicals.html" },
      { label: "OSHA — Hospitals eTool: Glutaraldehyde", url: "https://www.osha.gov/etools/hospitals/hospital-wide-hazards/glutaraldehyde" },
      { label: "OSHA — 29 CFR 1910.1200 Hazard Communication", url: "https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.1200" },
    ],
  },
  {
    slug: "sds-management-software-clinics-buyers-guide",
    seoTitle: "SDS Management Software for Clinics: Buyer's Guide",
    metaDescription: "How to choose SDS management software for a medical, dental or veterinary clinic: the 9 features OSHA inspectors care about, pricing models and red flags.",
    title: "How to choose SDS management software for a clinic: a 2026 buyer's guide",
    description:
      "What SDS software has to do for a small medical, dental or veterinary practice, the features that matter in an OSHA inspection, how vendors price, and the questions to ask before you sign.",
    category: "Guide",
    publishedAt: "2026-12-16",
    readingMinutes: 8,
    cover: supplyRoomPhoto,
    coverAlt: "Organized clinic supply room with labeled chemical storage",
    keywords: [
      "SDS management software",
      "SDS software for clinics",
      "SDS software for veterinary clinics",
      "dental office SDS software",
      "electronic SDS binder",
      "best SDS management software small business",
      "HazCom compliance software",
    ],
    specialties: ["dental", "veterinary", "medical"],
    related: ["osha-hazard-communication-guide-healthcare", "digital-sds-binder-osha-electronic-access", "osha-hazcom-inspection-checklist"],
    summary:
      "Good SDS management software for a clinic does more than store PDFs. It gives every employee access to the right Safety Data Sheet on every shift without a login, keeps a backup when the internet is down, flags outdated revisions, and produces what an OSHA inspector asks for next: the written program, the chemical list, workplace labels and training records. Price it per location, not per sheet, and make sure you can export everything.",
    faq: [
      {
        q: "Does OSHA allow a digital SDS binder instead of paper?",
        a: "Yes. OSHA accepts electronic access as long as employees can reach every SDS in their work area on every shift without barriers, and there is a backup in case of a power or network outage (29 CFR 1910.1200(g)(8) and OSHA's interpretation letters).",
      },
      {
        q: "Do small clinics need SDS software at all?",
        a: "No law requires software. A well-kept paper binder is compliant. Software is worth it when the binder keeps falling out of date, when you have several rooms or locations, or when you also need the written program, labels and training records in one place.",
      },
      {
        q: "How much does SDS management software cost?",
        a: "Prices range from free lookup sites to enterprise contracts. For a small practice, expect a monthly fee per location, sometimes capped by the number of SDSs. Compare what is included: revision alerts, label printing, training records and offline access are often reserved for higher tiers.",
      },
      {
        q: "Does SDS software need to be HIPAA compliant?",
        a: "Not for the SDS library itself: Safety Data Sheets and chemical lists contain no patient information. HIPAA matters only if the tool also stores patient data, which an SDS tool should not need.",
      },
    ],
    blocks: [
      {
        type: "p",
        text: "Hazard Communication is one of OSHA's most frequently cited standards year after year, and in a clinic the citation usually comes down to paperwork: a missing or outdated Safety Data Sheet, no written program, an unlabeled spray bottle. SDS software promises to fix that. Here is how to tell a tool that will actually hold up in an inspection from a PDF folder with a login.",
      },
      { type: "h2", text: "What the software has to cover" },
      {
        type: "p",
        text: "OSHA's Hazard Communication Standard (29 CFR 1910.1200) asks every employer with hazardous chemicals for five things. A tool that only handles the first one leaves you doing the other four by hand.",
      },
      {
        type: "table",
        head: ["Requirement", "Where in 1910.1200", "What the software should do"],
        rows: [
          ["A Safety Data Sheet for each hazardous chemical, readily accessible on every shift", "(g)(1), (g)(8)", "Keep one current SDS per product, reachable from any work area without a login"],
          ["A list of hazardous chemicals", "(e)(1)(i)", "Produce the list from the library, so it always matches"],
          ["A written hazard communication program", "(e)(1)", "Draft it from your products, locations and people"],
          ["Labels on workplace containers", "(f)(6)", "Print secondary container labels from the SDS data"],
          ["Training on the hazards in the work area", "(h)", "Record who was trained, on what, and when"],
        ],
      },
      { type: "h2", text: "The 9 features that matter in a clinic" },
      {
        type: "ul",
        items: [
          "Access without a login: In an exposure, nobody remembers a password. A QR code on the wall that opens the right SDS on any phone is the test that matters.",
          "First aid first: The staff view should lead with first-aid measures, spill response and PPE (sections 4, 6 and 8), not the cover page.",
          "An offline backup: OSHA expects a backup when electronic access fails. Look for a printable binder or a view that keeps working without a network.",
          "Adding a product in minutes: Photographing a label or dropping in the manufacturer's PDF beats typing 16 sections. Check that a person confirms what was extracted before it goes live.",
          "Finding the SDS by product name: You should not have to hunt for each PDF on supplier websites.",
          "Revision alerts: Manufacturers reissue SDSs, especially during the HazCom 2024 transition. The software should flag newer versions.",
          "Labels, written program and training records: These are the next three things an inspector asks for. If the tool cannot produce them, you still need the binder.",
          "One library per location: Each site stocks different products. Groups need to see every location from one account.",
          "Export and archive: You own your records. Check that you can export everything, and that retired SDSs are archived rather than deleted, since an SDS can serve as an exposure record under 29 CFR 1910.1020.",
        ],
      },
      { type: "h2", text: "How vendors price" },
      {
        type: "p",
        text: "Pricing usually follows one of three models. Per location, a flat monthly fee for each clinic, is the easiest to budget for a small practice. Per SDS or per tier, where the price climbs with the number of sheets, can look cheap at first and grow as you add products. Per seat or by quote, with annual contracts, is common in enterprise EHS suites built for factories and campuses.",
      },
      {
        type: "callout",
        title: "Read the tier table carefully",
        text: "Revision alerts, offline access, label printing and AI features are often reserved for the higher tiers. Compare the plan that includes what you actually need, not the entry price.",
      },
      { type: "h2", text: "Questions to ask before you sign" },
      {
        type: "ul",
        items: [
          "Can an employee open an SDS from a shared phone or tablet without an account?",
          "What happens when the internet is down?",
          "Who checks the data extracted from an SDS before it is shown to staff?",
          "Will I be told when a manufacturer publishes a newer SDS?",
          "Can it produce the written program, the chemical list and container labels?",
          "Does it record training, in the languages my staff speak?",
          "Is there a free trial on my own products, without a sales call?",
          "Can I export all my SDSs and records if I leave?",
        ],
      },
      { type: "h2", text: "Red flags" },
      {
        type: "ul",
        items: [
          "A public SDS database with no list of what your clinic actually stocks.",
          "Staff access that requires every employee to have an account.",
          "No way to see when each SDS was last checked.",
          "Annual contracts with setup fees for a single small practice.",
        ],
      },
      {
        type: "p",
        text: "HazLedger was built for exactly this checklist, for medical, dental and veterinary practices: a QR poster with no login, AI extraction confirmed by a person, search by product name, revision alerts, labels, the written program and training records, priced per location. You can [try it free for 14 days](/signup) on your own products. And if you are not ready for software, our [free secondary container label generator](/tools/secondary-container-label-generator) and the [complete HazCom guide](/resources/blog/osha-hazard-communication-guide-healthcare) are a good place to start.",
      },
    ],
    sources: [
      { label: "OSHA — 29 CFR 1910.1200 Hazard Communication", url: "https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.1200" },
      { label: "OSHA — Interpretation letter, Clarification of systems for electronic access to MSDSs (February 18, 1999)", url: "https://www.osha.gov/laws-regs/standardinterpretations/1999-02-18-0" },
      { label: "OSHA — 29 CFR 1910.1020 Access to employee exposure and medical records", url: "https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.1020" },
      { label: "OSHA — Top 10 most frequently cited standards", url: "https://www.osha.gov/top10citedstandards" },
    ],
  },
];

const [PILLAR, ...CLUSTER] = GUIDES;

/** Pillar guide first (featured on the blog index), then the cluster and older articles. */
export const POSTS: Post[] = [PILLAR, ...CLUSTER, ...ARTICLES];

export function getPost(slug: string) {
  return POSTS.find((p) => p.slug === slug);
}
