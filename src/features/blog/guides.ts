/**
 * Pillar guide + topic cluster (OSHA HazCom for US healthcare practices).
 * Written to an OSHA-consultant standard: every regulatory statement maps to a
 * primary source listed in `sources`. Inline links use [text](/path) syntax.
 */
import specialtyMedical from "@/assets/images/specialty-medical.webp";
import specialtyVet from "@/assets/images/specialty-veterinary.webp";
import supplyRoomPhoto from "@/assets/images/clinic-supply-room.webp";
import receptionPhoto from "@/assets/images/fullbleed-reception.webp";
import vetUltrasound from "@/assets/images/vet-ultrasound.webp";
import privateRoomPhoto from "@/assets/images/clinic-private-room.webp";

import type { Post } from "./posts";

const HCS = { label: "OSHA — 29 CFR 1910.1200 Hazard Communication", url: "https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.1200" };
const HAZCOM_HUB = { label: "OSHA — Hazard Communication overview", url: "https://www.osha.gov/hazcom" };
const CPL = { label: "OSHA — CPL 02-02-079, Inspection Procedures for the Hazard Communication Standard", url: "https://www.osha.gov/sites/default/files/enforcement/directives/CPL-02-02-079_0.pdf" };
const TOP10 = { label: "OSHA — Top 10 most frequently cited standards", url: "https://www.osha.gov/top10citedstandards" };

export const PILLAR_SLUG = "osha-hazard-communication-guide-healthcare";

export const GUIDES: Post[] = [
  {
    slug: PILLAR_SLUG,
    seoTitle: "OSHA HazCom for Healthcare Practices: Complete Guide",
    metaDescription: "What OSHA's Hazard Communication Standard requires of medical, veterinary and dental practices: the 5 core requirements, chemicals that count and a 30-day plan.",
    title: "OSHA Hazard Communication for healthcare practices: the complete guide",
    description:
      "What OSHA's HazCom standard (29 CFR 1910.1200) requires of dental, veterinary and medical practices, surgery centers and physician-office labs: the five core requirements, the chemicals that count, related standards and a 30-day action plan.",
    category: "Guide",
    publishedAt: "2026-11-28",
    readingMinutes: 14,
    cover: supplyRoomPhoto,
    coverAlt: "Organized clinic supply room with labeled chemical storage",
    keywords: [
      "OSHA hazard communication healthcare",
      "HazCom for medical offices",
      "OSHA compliance for clinics",
      "29 CFR 1910.1200 healthcare",
      "SDS requirements for clinics",
    ],
    specialties: ["dental", "veterinary", "medical"],
    related: [
      "digital-sds-binder-osha-electronic-access",
      "written-hazard-communication-program-clinic",
      "secondary-container-labeling-clinics",
      "osha-hazcom-inspection-checklist",
    ],
    faq: [
      {
        q: "Does OSHA's Hazard Communication Standard apply to small medical, dental and vet practices?",
        a: "Yes. 29 CFR 1910.1200 applies to every employer whose employees may be exposed to hazardous chemicals. There is no exemption based on the number of employees, and State Plan states can add stricter rules.",
      },
      {
        q: "What are the five requirements of OSHA HazCom?",
        a: "A written hazard communication program with a chemical list, labels on every container, a Safety Data Sheet for every hazardous chemical, ready access to those SDSs on every shift, and employee training at hire and when a new hazard is introduced.",
      },
      {
        q: "Do Safety Data Sheets expire?",
        a: "No. OSHA sets no expiration date, but manufacturers must revise an SDS within three months of learning significant new hazard information. Ask your supplier for the current version when yours is several years old.",
      },
      {
        q: "Are medications covered by HazCom?",
        a: "Drugs in solid, final form for direct administration to the patient, such as tablets, are exempt. Other drug forms and anything that can create an exposure, such as hazardous drugs being compounded, may be covered.",
      },
    ],
    blocks: [
      {
        type: "p",
        text: "OSHA's Hazard Communication Standard, 29 CFR 1910.1200, applies to every employer whose employees can be exposed to hazardous chemicals at work. That includes dental offices, veterinary hospitals, physician practices, urgent care centers, ambulatory surgery centers and physician-office laboratories. It is also one of the standards OSHA cites most: Hazard Communication ranks second on OSHA's list of most frequently cited standards for fiscal year 2026.",
      },
      {
        type: "callout",
        title: "In one sentence",
        text: "Know every hazardous chemical you have, keep a current Safety Data Sheet for each one that staff can reach on every shift, label every container, train people before they handle the product, and put all of it in a written program.",
      },
      { type: "h2", text: "Who the standard applies to" },
      {
        type: "p",
        text: "Any practice with employees who may be exposed to a hazardous chemical, under normal conditions of use or in a foreseeable emergency. Practice size does not create an exemption: a two-chair dental office and a 40-employee surgery center have the same core obligations. Some states run their own OSHA-approved State Plans, Cal/OSHA for example, which must be at least as effective as federal OSHA and can be stricter, so check your state's rules too.",
      },
      { type: "h2", text: "What counts as a hazardous chemical in a clinic" },
      {
        type: "p",
        text: "The standard covers any chemical classified as a physical or health hazard, a simple asphyxiant, combustible dust or a hazard not otherwise classified. In practice, most products with a hazard pictogram on the label qualify. Two exemptions matter in healthcare: drugs in solid, final form for direct administration to the patient, and consumer products used the way, and as often as, a consumer would use them.",
      },
      {
        type: "table",
        head: ["Specialty", "Typical products that need an SDS"],
        rows: [
          ["Medical clinics & ASCs", "Glutaraldehyde and OPA high-level disinfectants, hydrogen peroxide and peracetic acid sterilants, 10% formalin, lab reagents and stains, liquid nitrogen, alcohol-based hand rubs"],
          ["Veterinary practices", "Isoflurane and sevoflurane, oxygen cylinders, formalin, kennel disinfectants (bleach, accelerated hydrogen peroxide, quats), methanol-based lab stains, radiology chemicals"],
          ["Dental practices", "Phosphoric acid etchants, bonding agents and methacrylate resins, amalgam, high-level disinfectants, surface disinfectant wipes, nitrous oxide and oxygen"],
        ],
      },
      {
        type: "p",
        text: "For specialty-specific lists, see our pages for [medical clinics and surgery centers](/solutions/medical-clinics), [veterinary practices](/solutions/veterinary-safety) and [dental practices](/solutions/dental-compliance).",
      },
      { type: "h2", text: "The five core requirements" },
      {
        type: "p",
        text: "An inspector reviewing hazard communication looks at five things. Each one maps to a paragraph of the standard.",
      },
      {
        type: "ul",
        items: [
          "A written hazard communication program, 1910.1200(e)(1). It describes how you handle labels, SDSs and training, and lists the hazardous chemicals known to be present by the product identifier used on their SDSs. See [how to write one, with a template](/resources/blog/written-hazard-communication-program-clinic).",
          "Workplace labels, 1910.1200(f)(6). Every container is labeled, including the spray bottle a disinfectant is decanted into. See [secondary container labeling in clinics](/resources/blog/secondary-container-labeling-clinics).",
          "A Safety Data Sheet for every hazardous chemical, 1910.1200(g)(1). The employer must have one in the workplace for each hazardous chemical it uses.",
          "Ready access on every shift, 1910.1200(g)(8). SDSs must be readily accessible to employees in their work area during each shift. Electronic access is allowed if it creates no barriers. See [is a digital SDS binder OSHA compliant?](/resources/blog/digital-sds-binder-osha-electronic-access).",
          "Information and training, 1910.1200(h). Training happens at initial assignment and whenever a new chemical hazard is introduced into the work area.",
        ],
      },
      { type: "h2", text: "HazCom 2024: what changed for practices" },
      {
        type: "p",
        text: "OSHA updated the standard in 2024 to align with Revision 7 of the GHS. Manufacturers are reissuing SDSs and labels on a phased schedule, and employers must update workplace labels, the written program and training as the new hazard information arrives. The employer deadline for substances was November 20, 2026; for mixtures it is May 19, 2028. The full timeline is in [HazCom 2024 deadlines](/resources/blog/hazcom-2024-compliance-deadlines).",
      },
      { type: "h2", text: "Standards that sit next to HazCom" },
      {
        type: "p",
        text: "Hazard communication is the baseline. Some chemicals common in healthcare also have their own OSHA standard, with requirements that go further.",
      },
      {
        type: "table",
        head: ["Standard", "When it applies", "What it adds"],
        rows: [
          ["Formaldehyde, 1910.1048", "Formalin specimen jars, tissue processing, fixatives", "Exposure limits (0.75 ppm TWA, 2 ppm STEL), exposure monitoring, annual training, eyewash for solutions of 0.1% or more"],
          ["Ethylene oxide, 1910.1047", "EtO sterilizers, mostly in hospitals and some ASCs", "1 ppm TWA and 5 ppm excursion limit, monitoring, regulated areas"],
          ["Medical services and first aid, 1910.151(c)", "Any corrosive material that can reach the eyes or body", "Quick-drench or eye-flushing facilities in the work area"],
          ["Bloodborne Pathogens, 1910.1030", "Exposure to blood or other potentially infectious materials", "A separate program; it does not replace HazCom"],
        ],
      },
      {
        type: "p",
        text: "For details on two of these, read [formaldehyde and formalin in clinics](/resources/blog/formaldehyde-formalin-clinics-osha) and [waste anesthetic gases in veterinary practices](/resources/blog/waste-anesthetic-gases-veterinary-osha).",
      },
      { type: "h2", text: "What it costs to get wrong" },
      {
        type: "p",
        text: "A serious violation can carry a penalty of up to $16,550 per citation, and willful or repeated violations up to $165,514. OSHA can reduce penalties for small employers, but each requirement that is missing can be cited separately. See [OSHA penalties in 2026](/resources/blog/osha-penalties-2026-healthcare-practices) for a worked example.",
      },
      { type: "h2", text: "A 30-day action plan" },
      {
        type: "ul",
        items: [
          "Week 1: walk every room, including the lab, sterilization area, kennel, closets and the break room, and list every product with a hazard label.",
          "Week 2: get the current SDS for each product from the manufacturer or distributor. OSHA sets no expiration date for an SDS, but the manufacturer must revise it within three months of learning significant new hazard information, so treat any SDS with a revision date older than five years as a prompt to ask the supplier whether a newer version exists.",
          "Week 3: label every secondary container, put SDS access in each work area, and write or update your written program, including the chemical list.",
          "Week 4: train every employee, document who was trained and when, and run the [inspection checklist](/resources/blog/osha-hazcom-inspection-checklist) as a self-audit.",
        ],
      },
      {
        type: "callout",
        title: "Where HazLedger fits",
        text: "HazLedger handles the parts that take the most time: it turns label photos and PDFs into a reviewed SDS library, flags old revisions, and gives every employee login-free access by QR code. It also drafts your written program from your library, prints workplace labels for secondary containers, keeps a dated HazCom training log for each employee, and archives retired products for 30 years instead of deleting them. Signing the program, labeling containers and delivering the training remain your responsibility.",
      },
    ],
    sources: [
      HCS,
      HAZCOM_HUB,
      TOP10,
      { label: "OSHA — 29 CFR 1910.1048 Formaldehyde", url: "https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.1048" },
      { label: "OSHA — 29 CFR 1910.1047 Ethylene oxide", url: "https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.1047" },
      { label: "OSHA — 29 CFR 1910.151 Medical services and first aid", url: "https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.151" },
      { label: "OSHA — State Plans", url: "https://www.osha.gov/stateplans" },
      { label: "OSHA — HazCom 2024 compliance date extension", url: "https://www.osha.gov/hazcom/rulemaking/extension" },
    ],
  },
  {
    slug: "digital-sds-binder-osha-electronic-access",
    seoTitle: "Can SDS Sheets Be Electronic? OSHA's Rules",
    metaDescription: "Yes, OSHA allows electronic SDSs instead of a paper binder if access has no barriers. What 1910.1200(g)(8) requires, backups, and paperless options.",
    title: "Is a digital SDS binder OSHA compliant? Electronic access rules for clinics",
    description:
      "OSHA allows electronic Safety Data Sheets instead of a paper binder, under conditions. What 1910.1200(g)(8) requires, what OSHA has said about backups and outages, and a checklist for clinics.",
    category: "Regulation",
    publishedAt: "2026-11-28",
    updatedAt: "2026-12-13",
    readingMinutes: 7,
    cover: receptionPhoto,
    coverAlt: "Bright clinic reception area",
    keywords: ["digital SDS binder", "electronic SDS OSHA", "can SDS sheets be electronic", "paperless SDS system", "SDS binder requirements", "SDS QR code"],
    specialties: ["dental", "veterinary", "medical"],
    related: [PILLAR_SLUG, "written-hazard-communication-program-clinic", "osha-hazcom-inspection-checklist"],
    summary:
      "Yes, Safety Data Sheets can be electronic. OSHA's Hazard Communication Standard, 1910.1200(g)(8), allows electronic access and other alternatives to a paper binder, as long as every employee can open the SDS immediately, in their work area, on every shift, and a backup covers power or network outages.",
    faq: [
      {
        q: "Can Safety Data Sheets be kept electronically instead of in a binder?",
        a: "Yes. 1910.1200(g)(8) allows electronic access and other alternatives to paper as long as they create no barriers to immediate employee access in the work area, on every shift.",
      },
      {
        q: "Is an SDS QR code poster OSHA compliant?",
        a: "It can be. A QR code that opens your practice's current SDS library on any phone, without a login, meets the \"no barriers\" test if staff know how to use it and a backup exists for outages.",
      },
      {
        q: "Do I still need a paper backup?",
        a: "You need a backup for foreseeable failures such as a power or network outage. A printed index with supplier phone numbers, or printed SDSs for the highest-hazard products, is a common approach.",
      },
    ],
    blocks: [
      {
        type: "p",
        text: "Yes. OSHA does not require a paper binder. Paragraph (g)(8) of the Hazard Communication Standard requires employers to keep SDSs in the workplace and make them readily accessible to employees in their work areas during each shift. It then states that electronic access and other alternatives to paper copies are permitted, as long as they create no barriers to immediate employee access.",
      },
      {
        type: "callout",
        title: "The test an inspector applies",
        text: "Can any employee, on any shift, in their own work area, open the SDS for a product right now, without asking someone for a password or walking to a locked office? If yes, the format is acceptable.",
      },
      { type: "h2", text: "What \"no barriers\" means in practice" },
      {
        type: "ul",
        items: [
          "No personal login that some staff don't have. A shared computer in the manager's office that is locked after hours is a barrier.",
          "Access from the work area itself: the operatory, treatment room, lab, kennel or sterilization area, not only the front desk.",
          "Staff know how to use it. Your written program should describe how to retrieve SDSs electronically, including the backup.",
          "A backup for foreseeable failures such as a power or network outage.",
        ],
      },
      { type: "h2", text: "What OSHA has said about backups" },
      {
        type: "p",
        text: "In a 1999 interpretation letter on electronic access, OSHA accepted telephone transmittal of hazard information as a backup when the primary electronic system fails, for example during a power outage or equipment failure, provided the sheet is delivered to the site as soon as possible. OSHA was explicit that \"readily accessible\" means immediate access: relying on a phone call with the document following hours later is not acceptable as the normal way of working. OSHA's HazCom inspection directive also expects the written program to describe how SDSs are retrieved electronically, including backup systems.",
      },
      { type: "h2", text: "Checklist for a compliant digital SDS library" },
      {
        type: "ul",
        items: [
          "Every hazardous product on your chemical list has a current SDS in the system.",
          "Access is posted in every work area, for example a QR code, and works on any phone without an account.",
          "Your written program names the system, explains how to open an SDS and describes the backup.",
          "Staff were shown how to use it during training, and that training is documented.",
          "A backup exists: a printed index with supplier contact numbers, or a printed set for high-hazard products kept where they are used.",
        ],
      },
      { type: "h2", text: "Paperless SDS systems compared" },
      {
        type: "p",
        text: "\"Paperless SDS system\" covers very different setups. What matters to OSHA is not the technology but whether staff can reach the right sheet immediately. How the common options measure up in a small practice:",
      },
      {
        type: "table",
        head: ["Setup", "Immediate access in every work area?", "Typical weak point"],
        rows: [
          ["PDFs in a shared folder on the office computer", "Only if a computer is unlocked and reachable from each work area", "Logins, locked offices after hours, files that never get updated"],
          ["Supplier or manufacturer websites", "No; staff must search each site under pressure", "Sheets move or disappear, and there is no list of what you actually stock"],
          ["Online SDS database with a staff login", "Yes, if every employee has working credentials", "Shared passwords, new hires without an account"],
          ["Practice SDS library opened by QR code, no login", "Yes, from any phone in any room", "Needs a printed backup index for outages"],
        ],
      },
      {
        type: "p",
        text: "Whichever you choose, the electronic library has to match the hazardous chemical list in your [written hazard communication program](/resources/blog/written-hazard-communication-program-clinic), and the program has to describe how staff open an SDS and what they do when the system is down.",
      },
      {
        type: "callout",
        title: "Where HazLedger fits",
        text: "HazLedger's team QR poster opens your clinic's current SDS library on any phone camera, with no app or login, and shows first aid, spill and PPE steps first. You can print the inspection report as a paper backup index at any time.",
      },
    ],
    sources: [
      HCS,
      { label: "OSHA — Interpretation letter, Clarification of systems for electronic access to MSDSs (February 18, 1999)", url: "https://www.osha.gov/laws-regs/standardinterpretations/1999-02-18-0" },
      CPL,
    ],
  },
  {
    slug: "secondary-container-labeling-clinics",
    seoTitle: "Secondary Container Label Requirements: OSHA Rules",
    metaDescription: "OSHA secondary container label requirements under 1910.1200(f)(6): what the label must say, a sample label, the one exemption, and common clinic cases.",
    title: "Secondary container labeling in clinics: what OSHA requires",
    description:
      "Spray bottles, soaking trays, ultrasonic cleaners and specimen jars: when a workplace container needs a label under 1910.1200(f)(6), what the label must say, and the one narrow exemption.",
    category: "Regulation",
    publishedAt: "2026-11-28",
    updatedAt: "2026-12-13",
    readingMinutes: 6,
    cover: privateRoomPhoto,
    coverAlt: "Clean, private clinic treatment room",
    keywords: ["secondary container label requirements", "secondary container labeling OSHA", "OSHA container labeling", "workplace labels HazCom", "spray bottle label OSHA", "1910.1200(f)(6)"],
    specialties: ["dental", "veterinary", "medical"],
    related: [PILLAR_SLUG, "written-hazard-communication-program-clinic", "osha-hazcom-inspection-checklist"],
    summary:
      "Under OSHA 1910.1200(f)(6), every workplace container of a hazardous chemical needs a label, including a disinfectant decanted into a spray bottle or a soaking tray. The label must show at least the product identifier and the hazards, in full or through a system staff are trained on. The only exemption is a portable container filled for the immediate use of the person who filled it.",
    faq: [
      {
        q: "Does a spray bottle of diluted disinfectant need a label?",
        a: "Yes, unless the person who filled it uses it all immediately. If it is left for the next shift or used by someone else, it needs the product identifier and hazard information.",
      },
      {
        q: "What must a secondary container label say?",
        a: "Either the full manufacturer label information, or the product identifier plus words, pictograms or symbols that convey the hazards, with the SDS immediately available for details.",
      },
      {
        q: "Can we use NFPA or HMIS labels on secondary containers?",
        a: "Yes, as an alternative system under (f)(6)(ii), as long as employees are trained on what the ratings mean and the SDS is available.",
      },
      {
        q: "Do secondary container labels have to use GHS pictograms?",
        a: "No. Workplace labels may use the full GHS label elements, but the standard also accepts the product identifier with words, pictures or symbols that convey the hazards. Pictograms are simply the clearest way to do it.",
      },
    ],
    blocks: [
      {
        type: "p",
        text: "Unlabeled secondary containers are among the easiest gaps for an inspector to spot in a clinic. Under 1910.1200(f)(6), the employer must make sure every container of a hazardous chemical in the workplace is labeled, tagged or marked.",
      },
      { type: "h2", text: "Shipped containers vs. workplace containers" },
      {
        type: "p",
        text: "OSHA's container labeling rules work on two levels. Shipped containers, the bottles and jugs that arrive from the supplier, must carry the full manufacturer label under 1910.1200(f)(1), and you must not remove or deface it. Workplace containers, anything your staff fill, dilute or decant into, fall under (f)(6), which is more flexible about what the label shows. Most citations in clinics come from the second group.",
      },
      { type: "h2", text: "What the label must say" },
      {
        type: "p",
        text: "The standard gives employers two options for workplace containers:",
      },
      {
        type: "ul",
        items: [
          "The full shipped-container label information required under (f)(1): product identifier, signal word, hazard statements, pictograms, precautionary statements and the manufacturer's name, address and phone number.",
          "Or the product identifier plus words, pictures, symbols or a combination of them that give general information about the hazards and, together with other information immediately available to employees (such as the SDS), specific information about each hazard. Alternative systems like NFPA or HMIS ratings can work here if staff are trained on what they mean.",
        ],
      },
      { type: "h2", text: "Sample secondary container label" },
      {
        type: "p",
        text: "A label that meets the second option, for a spray bottle of diluted disinfectant, can be as short as this. Copy the wording from the product's SDS, Section 2.",
      },
      {
        type: "table",
        head: ["Label element", "Example"],
        rows: [
          ["Product identifier (as on the SDS)", "Brand X Disinfectant Concentrate, diluted 1:64"],
          ["Signal word", "Warning"],
          ["Hazards", "Causes serious eye irritation. Causes skin irritation. Exclamation-mark pictogram."],
          ["Where to find details", "Full SDS: scan the team QR code or see the SDS library"],
          ["Optional but useful", "Date mixed and initials, so the next person knows how old the dilution is"],
        ],
      },
      {
        type: "p",
        text: "To print labels like this one, use our [free secondary container label generator](/tools/secondary-container-label-generator): pick the pictograms, paste the hazard statements and print 4, 6 or 10 labels on a Letter sheet, without an account.",
      },
      { type: "h2", text: "The narrow exemption" },
      {
        type: "p",
        text: "Under 1910.1200(f)(8), you don't have to label a portable container when the chemical is transferred from a labeled container and is intended only for the immediate use of the employee who performs the transfer. If the container is left for the next shift, used by someone else or kept on a shelf, it needs a label.",
      },
      { type: "h2", text: "Common cases by specialty" },
      {
        type: "table",
        head: ["Container", "Where you'll find it", "Label needed?"],
        rows: [
          ["Disinfectant decanted into a spray bottle", "All specialties", "Yes, if it stays in use beyond the person who filled it"],
          ["High-level disinfectant soaking tray", "Medical, dental, veterinary endoscopy", "Yes"],
          ["Ultrasonic cleaner solution", "Dental and veterinary sterilization areas", "Yes"],
          ["Formalin specimen containers", "Medical and veterinary procedure rooms", "Yes; formaldehyde has its own labeling rules under 1910.1048 (see [formalin in clinics](/resources/blog/formaldehyde-formalin-clinics-osha))"],
          ["Diluted kennel disinfectant in a mop bucket or foamer", "Veterinary kennels", "Yes, unless used up immediately by the person who mixed it"],
          ["Lab stain transferred to a dropper bottle", "Physician-office and veterinary labs", "Yes"],
        ],
      },
      {
        type: "p",
        text: "Your [written hazard communication program](/resources/blog/written-hazard-communication-program-clinic) should say how secondary containers are labeled and who checks them.",
      },
      {
        type: "callout",
        title: "Fast fix",
        text: "HazLedger prints a workplace label for every confirmed SDS: product identifier, signal word, hazard symbols and statements, with the full SDS one QR scan away. That pairing is exactly what the second labeling option describes.",
      },
    ],
    sources: [HCS, CPL, { label: "OSHA — 29 CFR 1910.1048 Formaldehyde", url: "https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.1048" }],
  },
  {
    slug: "written-hazard-communication-program-clinic",
    seoTitle: "Hazard Communication Program Template (Free PDF)",
    metaDescription: "Free hazard communication program template (PDF) for medical, dental and vet practices: what 1910.1200(e)(1) requires, a fill-in outline and a chemical list.",
    title: "Written hazard communication program for clinics: what to include, with a template",
    description:
      "Every practice needs a written HazCom program under 1910.1200(e)(1). The required elements, an outline you can adapt for a medical, veterinary or dental practice, and how to keep the chemical list current.",
    category: "Templates",
    publishedAt: "2026-11-28",
    updatedAt: "2026-12-13",
    readingMinutes: 7,
    cover: specialtyMedical,
    coverAlt: "Medical team in a modern clinic",
    keywords: ["hazard communication program template", "written hazard communication program template", "HazCom program for medical office", "written HazCom program clinic", "hazard communication plan template", "1910.1200(e)(1)"],
    specialties: ["dental", "veterinary", "medical"],
    related: [PILLAR_SLUG, "secondary-container-labeling-clinics", "digital-sds-binder-osha-electronic-access"],
    download: {
      href: "/templates/written-hazard-communication-program-template.pdf",
      label: "Free hazard communication program template (PDF)",
      description: "US Letter, 3 pages: the eight sections below with blanks to fill in, a review and sign-off table, and a hazardous chemical list form.",
    },
    summary:
      "A written hazard communication program is a short document, required by 1910.1200(e)(1), that explains how your practice handles labels, Safety Data Sheets and training, and lists every hazardous chemical on site by the name on its SDS. It must be kept at each location and shown to employees or OSHA on request.",
    faq: [
      {
        q: "Does every clinic need a written hazard communication program?",
        a: "Yes, every workplace where employees can be exposed to hazardous chemicals. It is usually the first document an inspector asks for.",
      },
      {
        q: "What must be in a written HazCom program?",
        a: "How you meet the labeling, SDS and training requirements, a list of the hazardous chemicals present by product identifier, how employees are informed about non-routine tasks, and, in shared buildings, how you exchange information with other employers.",
      },
      {
        q: "How often should the written program be updated?",
        a: "Whenever the chemical list changes, and reviewed at least once a year as good practice. A list that no longer matches your shelves is the most common finding.",
      },
    ],
    blocks: [
      {
        type: "p",
        text: "The written program is the first thing an inspector asks for in a hazard communication review. Paragraph (e)(1) requires employers to develop, implement and maintain at each workplace a written program describing how they meet the labeling, SDS and training requirements. It must be available to employees, their representatives and OSHA on request.",
      },
      { type: "h2", text: "The required elements" },
      {
        type: "ul",
        items: [
          "How you meet the requirements for labels and other forms of warning, Safety Data Sheets, and employee information and training.",
          "A list of the hazardous chemicals known to be present, using a product identifier that is referenced on the matching SDS. The list can cover the whole practice or individual work areas.",
          "The methods you use to inform employees of the hazards of non-routine tasks, such as cleaning up a large spill or changing a sterilant, and of chemicals in unlabeled pipes, if any.",
          "For multi-employer workplaces, such as a practice in a hospital building or with contracted cleaners, how you share SDS access, labeling and protective measures with the other employers.",
        ],
      },
      { type: "h2", text: "A template outline" },
      {
        type: "p",
        text: "Download the fill-in version below, or copy the outline into your own document. Each section maps to a requirement of 1910.1200(e).",
      },
      { type: "download" },
      {
        type: "table",
        head: ["Section", "What to write"],
        rows: [
          ["1. Purpose and scope", "Practice name, address, locations and work areas covered; the person responsible for the program."],
          ["2. Chemical inventory", "The hazardous chemical list by product identifier, matched to SDSs; how and how often it is updated (for example, whenever a new product is ordered)."],
          ["3. Safety Data Sheets", "Where SDSs are kept, how employees open them in each work area, the backup for outages, and who requests updated SDSs from suppliers. Electronic access is allowed (see [electronic SDS rules](/resources/blog/digital-sds-binder-osha-electronic-access))."],
          ["4. Labels", "Shipped containers keep the manufacturer label; how secondary containers are labeled and who checks them (see [secondary container labeling](/resources/blog/secondary-container-labeling-clinics))."],
          ["5. Training", "Training at hire and when a new hazard is introduced; content per 1910.1200(h)(3); how training is documented."],
          ["6. Non-routine tasks", "How staff are briefed before tasks such as spill cleanup or sterilant changes."],
          ["7. Contractors and other employers", "How SDSs and precautions are shared with cleaners, building staff or other practices."],
          ["8. Review", "When the program is reviewed (at least annually is good practice) and the date of the last review."],
        ],
      },
      { type: "h2", text: "Keeping it alive" },
      {
        type: "p",
        text: "A program that was written once and never touched again is the most common finding. The chemical list drifts as products change. Tie updates to purchasing: when a new product arrives, its SDS goes into the library and the product goes onto the list the same day. Under HazCom 2024, also update labels and training as suppliers send revised SDSs. See [the HazCom 2024 timeline](/resources/blog/hazcom-2024-compliance-deadlines).",
      },
      {
        type: "callout",
        title: "Where HazLedger fits",
        text: "HazLedger drafts this program for you, pre-filled with your practice, your current chemical list and how staff open SDSs. You complete a few blanks, sign it, and reprint it whenever the list changes.",
      },
    ],
    sources: [HCS, CPL, HAZCOM_HUB],
  },
  {
    slug: "waste-anesthetic-gases-veterinary-osha",
    seoTitle: "Waste Anesthetic Gases: OSHA Guide for Vet Clinics",
    metaDescription: "What waste anesthetic gases are, NIOSH limits, OSHA's guidelines and the controls vet practices need: scavenging, leak checks, monitoring and SDSs.",
    title: "Waste anesthetic gases (WAG) in veterinary practices: isoflurane, sevoflurane and OSHA",
    description:
      "What waste anesthetic gases are, where they come from in a vet clinic, the exposure limits that apply, and the controls OSHA expects: scavenging, daily leak checks, monitoring, training and an SDS for every agent.",
    category: "Regulation",
    publishedAt: "2026-11-28",
    updatedAt: "2026-12-02",
    readingMinutes: 8,
    cover: vetUltrasound,
    coverAlt: "Veterinary team examining a dog with ultrasound",
    keywords: [
      "waste anesthetic gases",
      "waste anesthetic gas veterinary",
      "WAG exposure",
      "isoflurane exposure OSHA",
      "waste anesthetic gas monitoring",
      "anesthetic gas scavenging veterinary",
      "veterinary OSHA compliance",
    ],
    specialties: ["veterinary"],
    related: [PILLAR_SLUG, "secondary-container-labeling-clinics", "formaldehyde-formalin-clinics-osha"],
    summary:
      "Waste anesthetic gases (WAG) are the small amounts of inhaled anesthetic, such as isoflurane, sevoflurane or nitrous oxide, that escape into the room during and after anesthesia. OSHA has no exposure limit for them, but NIOSH recommends a 2 ppm ceiling for halogenated agents and 25 ppm for nitrous oxide, and OSHA expects veterinary practices to control exposure with scavenging, daily leak checks and training, and to keep an SDS for each agent.",
    faq: [
      {
        q: "What are waste anesthetic gases?",
        a: "Small amounts of inhaled anesthetic agents, such as isoflurane, sevoflurane, desflurane and nitrous oxide, that leak from the patient's breathing circuit, masks or induction chambers into the surrounding room, or are exhaled by patients in recovery.",
      },
      {
        q: "Is there an OSHA exposure limit for isoflurane or sevoflurane?",
        a: "No. OSHA has no permissible exposure limit for halogenated anesthetic agents. NIOSH recommends a ceiling of 2 ppm over a sampling period of up to one hour, and OSHA's anesthetic gas guidelines describe the controls it considers good practice.",
      },
      {
        q: "Do veterinary clinics have to monitor waste anesthetic gas?",
        a: "No OSHA standard requires a set monitoring schedule, but OSHA's guidelines recommend periodic air monitoring in the breathing zone of the most exposed staff. Passive badges worn for a procedure or a shift are the usual method, repeated after equipment or workflow changes.",
      },
      {
        q: "Is a scavenging system required in a vet clinic?",
        a: "OSHA's guidelines call scavenging the first line of defense and the most effective control. Under the General Duty Clause, an employer that leaves a recognized hazard uncontrolled can still be cited, so an active or passive scavenging system that is checked regularly is the expected baseline.",
      },
      {
        q: "What does HazCom require for anesthetic gases?",
        a: "A current Safety Data Sheet for every agent you stock, labels on vaporizers' bottles and any secondary containers, and training for staff who use the agents or work where they are used.",
      },
    ],
    blocks: [
      {
        type: "p",
        text: "Inhaled anesthetics such as isoflurane and sevoflurane are used in veterinary practices every day, and waste anesthetic gas (WAG) escapes from masks, induction chambers, leaky circuits and recovering patients. OSHA has no permissible exposure limit (PEL) for these agents, but that does not leave practices without obligations.",
      },
      { type: "h2", text: "Where WAG comes from in a vet clinic" },
      {
        type: "ul",
        items: [
          "Mask induction and induction chambers, which use high fresh-gas flows and leak when opened.",
          "Leaks at circuit connections, worn hoses, reservoir bags, and cuffs that are uninflated or undersized.",
          "Filling vaporizers, especially without a keyed filler, and liquid spills.",
          "Vaporizers or flowmeters left on between patients, and breathing bags emptied into the room.",
          "Patients exhaling anesthetic during recovery, often in a different room from surgery.",
          "Scavenging systems that are disconnected, saturated (passive charcoal canisters) or not drawing enough.",
        ],
      },
      { type: "h2", text: "Health effects" },
      {
        type: "p",
        text: "OSHA lists short-term effects of WAG exposure such as headache, nausea, dizziness, fatigue, irritability and problems with judgment and coordination. Longer-term exposure has been studied for links to reproductive harm and liver and kidney disease. Because the evidence is not settled, OSHA and NIOSH recommend keeping exposure as low as practical rather than relying on a safe threshold.",
      },
      { type: "h2", text: "What applies" },
      {
        type: "ul",
        items: [
          "Hazard Communication (1910.1200): anesthetic agents are hazardous chemicals. You need a current SDS for each agent you stock, workplace labels, and training for staff who handle them or work near them.",
          "OSHA's anesthetic gas guidelines, which cover veterinary clinics specifically. They are advisory, but describe the controls OSHA considers good practice.",
          "The General Duty Clause, which requires employers to keep the workplace free from recognized hazards likely to cause serious harm.",
        ],
      },
      { type: "h2", text: "Exposure guidelines" },
      {
        type: "table",
        head: ["Agent", "OSHA PEL", "Recommended limit"],
        rows: [
          ["Halogenated agents (isoflurane, sevoflurane)", "None", "NIOSH: 2 ppm ceiling for any halogenated agent, over a sampling period of up to one hour"],
          ["Nitrous oxide", "None", "NIOSH: 25 ppm TWA during administration; ACGIH: 50 ppm 8-hour TWA"],
        ],
      },
      { type: "h2", text: "Controls in OSHA's guideline" },
      {
        type: "ul",
        items: [
          "Scavenging, which the guideline calls the first line of defense and the most effective control.",
          "Daily low-pressure leak checks of anesthesia equipment, plus documented preventive maintenance.",
          "Minimize the time of mask anesthesia. When an induction box is needed for small, uncooperative animals, keep its seals tight and place it near a ventilation exhaust, because box induction uses high flows.",
          "Switch off vaporizers and nitrous oxide when not in use, and empty the breathing bag into the scavenging system, not the room.",
          "At the end of a procedure, keep the patient on oxygen through the scavenged circuit for as long as clinically appropriate, so exhaled agent is collected.",
          "Fill vaporizers in a well-ventilated area, clean up liquid spills promptly following the SDS, and monitor air in the breathing zone of the most exposed staff periodically.",
        ],
      },
      { type: "h2", text: "Monitoring and a daily leak-check log" },
      {
        type: "p",
        text: "Air monitoring tells you whether the controls work. The usual method is a passive dosimeter badge clipped in the breathing zone of the most exposed person, often the technician monitoring anesthesia or recovery, and sent to a lab for analysis. Repeat it after a new machine, a new scavenging setup or a layout change. Day to day, a simple log shows the controls are maintained:",
      },
      {
        type: "table",
        head: ["Field", "Why it matters"],
        rows: [
          ["Date and machine ID", "Ties each check to one anesthesia machine."],
          ["Low-pressure leak test result", "OSHA's guideline recommends a daily check before use."],
          ["Scavenging check (active flow, or canister weight for passive)", "A saturated charcoal canister no longer absorbs agent."],
          ["Hoses, bag and unidirectional valves inspected", "Worn parts are a common leak source."],
          ["Vaporizer filled (agent, keyed filler used)", "Filling is a peak exposure moment."],
          ["Initials", "Who did the check."],
        ],
      },
      {
        type: "callout",
        title: "Where HazLedger fits",
        text: "Scan the isoflurane, sevoflurane and oxygen labels in minutes. Your techs reach first aid, spill steps and PPE from the QR poster in the surgery suite, without a login.",
      },
    ],
    sources: [
      { label: "OSHA — Anesthetic Gases: Guidelines for Workplace Exposures", url: "https://www.osha.gov/waste-anesthetic-gases/workplace-exposures-guidelines" },
      { label: "OSHA — Waste Anesthetic Gases", url: "https://www.osha.gov/waste-anesthetic-gases" },
      { label: "NIOSH — Waste Anesthetic Gases: Occupational Hazards in Hospitals", url: "https://www.cdc.gov/niosh/docs/2007-151/default.html" },
      HCS,
    ],
  },
  {
    slug: "formaldehyde-formalin-clinics-osha",
    seoTitle: "Formalin Safety and OSHA Compliance for Clinics",
    metaDescription: "Formalin safety compliance under OSHA 1910.1048 for clinics: exposure limits, monitoring, annual training, eyewash, labels and the records to keep.",
    title: "Formalin in medical and veterinary clinics: OSHA's formaldehyde standard explained",
    description:
      "Biopsy jars and fixatives bring 29 CFR 1910.1048 into your practice. Exposure limits, when monitoring and annual training are required, eyewash rules and labeling, in plain language.",
    category: "Regulation",
    publishedAt: "2026-11-28",
    updatedAt: "2026-12-13",
    readingMinutes: 7,
    cover: specialtyVet,
    coverAlt: "Veterinarian caring for a patient in a modern clinic",
    keywords: ["formalin safety compliance", "formaldehyde OSHA standard clinic", "formalin OSHA requirements", "1910.1048 formaldehyde", "formalin biopsy jar safety", "formaldehyde training annual OSHA"],
    specialties: ["medical", "veterinary", "dental"],
    related: [PILLAR_SLUG, "secondary-container-labeling-clinics", "high-level-disinfection-log-sheet"],
    summary:
      "Yes, formalin brings OSHA's formaldehyde standard (29 CFR 1910.1048) into any clinic that uses it. The limits are 0.75 ppm over 8 hours and 2 ppm over 15 minutes, with a 0.5 ppm action level. Practices must assess exposure, provide an eyewash where solutions of 0.1% or more can splash the eyes, and train exposed staff at least once a year.",
    faq: [
      {
        q: "Is 10% formalin covered by OSHA's formaldehyde standard?",
        a: "Yes. 10% neutral buffered formalin is a formaldehyde solution, and 29 CFR 1910.1048 covers all occupational exposure to formaldehyde, including formalin.",
      },
      {
        q: "Do we need to monitor formaldehyde in a small clinic?",
        a: "You must determine whether any employee may be exposed at or above the 0.5 ppm action level or the 2 ppm STEL. Objective data showing exposure stays below both can replace monitoring, which is common when only small, prefilled specimen containers are used.",
      },
      {
        q: "Is annual formaldehyde training required?",
        a: "Yes, for employees assigned to workplaces with formaldehyde exposure, unless objective data show exposure stays below 0.1 ppm. Training happens at initial assignment, when a new exposure is introduced, and at least annually.",
      },
      {
        q: "Do we need an eyewash station for formalin?",
        a: "Yes, where employees' eyes may be splashed with solutions containing 0.1% formaldehyde or more, an acceptable eyewash must be in the immediate work area.",
      },
    ],
    blocks: [
      {
        type: "p",
        text: "Most practices that send tissue to pathology use 10% neutral buffered formalin, a solution of formaldehyde. Formaldehyde has its own OSHA standard, 29 CFR 1910.1048, which adds requirements on top of hazard communication. It applies to all occupational exposures to formaldehyde, including formalin solutions.",
      },
      { type: "h2", text: "Exposure limits" },
      {
        type: "table",
        head: ["Limit", "Value"],
        rows: [
          ["Permissible exposure limit (8-hour TWA)", "0.75 ppm"],
          ["Short-term exposure limit (15 minutes)", "2 ppm"],
          ["Action level (8-hour TWA)", "0.5 ppm"],
        ],
      },
      { type: "h2", text: "What the standard requires" },
      {
        type: "ul",
        items: [
          "Initial monitoring: identify employees who may be exposed at or above the action level or STEL and determine their exposure; a representative sampling strategy is allowed. Repeat when equipment, process, personnel or controls change in a way that may increase exposure. Objective data can be used where it shows exposure stays below the action level and STEL.",
          "Eyewash: where employees' eyes may be splashed with solutions containing 0.1% formaldehyde or more, provide acceptable eyewash facilities within the immediate work area.",
          "Training: at initial assignment, whenever a new exposure is introduced, and at least annually, for all employees assigned to workplaces where there is exposure, unless objective data show exposure stays below 0.1 ppm.",
          "Hazard communication: formaldehyde solutions above 0.1% are covered, with specific label wording. Products that may release formaldehyde above 0.5 ppm must carry \"May cause cancer\" on the label.",
          "Medical surveillance for employees exposed at or above the action level or above the STEL, and for anyone who develops signs or symptoms of overexposure.",
        ],
      },
      { type: "h2", text: "Formalin compliance checklist: the records to keep" },
      {
        type: "p",
        text: "An inspector will ask for documents, not intentions. For a practice that uses formalin, have these on file:",
      },
      {
        type: "ul",
        items: [
          "Your exposure determination: monitoring results, or the objective data showing exposure stays below the action level and STEL. Exposure records must be kept for at least 30 years under 1910.1048(o).",
          "Formaldehyde training records: initial assignment and every year since, unless objective data show exposure below 0.1 ppm.",
          "The current SDS for each formalin product, reachable in the room where specimens are handled.",
          "Formalin listed on the chemical list of your [written hazard communication program](/resources/blog/written-hazard-communication-program-clinic).",
          "Medical surveillance records, if any employee is exposed at or above the action level or STEL; these are kept for the duration of employment plus 30 years.",
          "Proof that an eyewash is in the immediate work area, for example your eyewash check log.",
        ],
      },
      { type: "h2", text: "Practical controls for small practices" },
      {
        type: "ul",
        items: [
          "Use prefilled, sealed specimen containers instead of pouring formalin from bulk.",
          "Keep containers closed, open them only in a well-ventilated area, and work over a spill tray.",
          "Wear nitrile gloves and splash goggles when handling open containers.",
          "Keep a formaldehyde spill kit and the SDS where specimens are prepared.",
          "Label every specimen container; see [secondary container labeling](/resources/blog/secondary-container-labeling-clinics).",
        ],
      },
      {
        type: "callout",
        title: "Where HazLedger fits",
        text: "HazLedger keeps the formalin SDS, with first-aid and spill steps first, one scan away in every procedure room. Training and monitoring under 1910.1048 remain with you; we link the standard so you can check the full text.",
      },
    ],
    sources: [
      { label: "OSHA — 29 CFR 1910.1048 Formaldehyde", url: "https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.1048" },
      { label: "OSHA — Formaldehyde overview", url: "https://www.osha.gov/formaldehyde" },
      HCS,
    ],
  },
];
