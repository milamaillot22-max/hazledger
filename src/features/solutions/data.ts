import type { StaticImageData } from "next/image";

import dentalChairPhoto from "@/assets/images/clinic-dental-chair.webp";
import supplyRoomPhoto from "@/assets/images/clinic-supply-room.webp";
import dentalPhoto from "@/assets/images/specialty-dental.webp";
import medicalPhoto from "@/assets/images/specialty-medical.webp";
import veterinaryPhoto from "@/assets/images/specialty-veterinary.webp";
import vetUltrasoundPhoto from "@/assets/images/vet-ultrasound.webp";
import type { Sector } from "@/features/roi/calculator";

export type Solution = {
  slug: string;
  sector: Sector;
  /** Short label for links and breadcrumbs. */
  name: string;
  audience: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  eyebrow: string;
  title: string;
  titleAccent: string;
  intro: string;
  photo: StaticImageData;
  photoAlt: string;
  /** Second, in-context photo shown next to the chemical list. */
  scenePhoto: StaticImageData;
  sceneAlt: string;
  pains: { title: string; body: string }[];
  chemicalsIntro: string;
  chemicals: { name: string; note: string }[];
  rooms: string[];
  /** Specialties within the sector, each with what it typically stocks. */
  specialtiesIntro: string;
  specialties: { name: string; note: string }[];
  faq: { q: string; a: string }[];
  /** ISO date of the last content review (sitemap lastModified). */
  updatedAt: string;
};

export const SOLUTIONS: Solution[] = [
  {
    slug: "medical-clinics",
    sector: "medical",
    name: "Medical clinics & ASCs",
    audience: "Medical clinics, laboratories and ambulatory surgery centers",
    metaTitle: "Medical Clinic & ASC SDS Software for OSHA HazCom",
    metaDescription:
      "Glutaraldehyde, OPA, formalin, lab reagents: one current SDS library per clinic or surgery center and a QR poster in every room. 14-day free trial.",
    keywords: [
      "medical clinic OSHA compliance",
      "ambulatory surgery center OSHA",
      "physician office lab SDS",
      "healthcare hazard communication software",
      "SDS management for clinics",
      "dermatology OSHA compliance",
      "podiatry OSHA requirements",
      "med spa OSHA compliance",
      "urgent care OSHA compliance",
    ],
    eyebrow: "For medical clinics & surgery centers",
    title: "Hazard communication for clinics, labs",
    titleAccent: "and ambulatory surgery centers.",
    intro:
      "Sterilants, fixatives, lab reagents, cryogens and hand antiseptics move through procedure rooms, labs and reprocessing areas every day. HazLedger gives every location one current SDS library and every employee instant access.",
    photo: medicalPhoto,
    photoAlt: "Two clinicians reviewing information on a tablet",
    scenePhoto: supplyRoomPhoto,
    sceneAlt: "Organized clinic supply and procedure room with labeled storage",
    pains: [
      {
        title: "Multiple departments, one standard",
        body: "Procedure rooms, the lab and sterile processing each keep their own products. One current library and a QR poster in each room replace scattered binders.",
      },
      {
        title: "High-level disinfectants and fixatives",
        body: "Glutaraldehyde, OPA and formalin are among the most hazardous products in a clinic — their SDSs need to be current and easy to reach.",
      },
      {
        title: "Every location, its own library",
        body: "Each site stocks different products. A separate, current library per location keeps every site's poster accurate.",
      },
    ],
    chemicalsIntro: "What clinics and ASCs scan first",
    chemicals: [
      { name: "Glutaraldehyde & ortho-phthalaldehyde (OPA)", note: "High-level disinfectants for scope reprocessing." },
      { name: "Hydrogen peroxide sterilants", note: "Oxidizers used in low-temperature sterilization." },
      { name: "Formalin", note: "Specimen fixative in procedure rooms and labs." },
      { name: "Lab reagents & stains", note: "Physician-office and in-house laboratory testing." },
      { name: "Liquid nitrogen", note: "Cryotherapy; cold burns and asphyxiation hazards." },
      { name: "Alcohol-based hand rubs", note: "Flammable — storage quantities matter." },
    ],
    rooms: ["Procedure rooms", "Laboratory", "Sterile processing", "Storage"],
    specialtiesIntro: "Every medical specialty, not just general practice",
    specialties: [
      { name: "Primary care & family medicine", note: "Surface disinfectants, point-of-care test reagents, alcohol-based hand rubs." },
      { name: "Urgent care", note: "Disinfectants, oxygen cylinders, wound-care antiseptics, every shift covered." },
      { name: "Dermatology", note: "Liquid nitrogen, formalin for biopsies, trichloroacetic acid and other peel agents." },
      { name: "Med spas & plastic surgery", note: "Chemical peel acids (glycolic, TCA), skin prep solvents, disinfectants." },
      { name: "Podiatry", note: "Phenol for nail procedures, liquid nitrogen, formalin specimen jars." },
      { name: "OB-GYN", note: "Acetic acid, Lugol's iodine, formalin and cryotherapy gases." },
      { name: "Ophthalmology & optometry", note: "Disinfectants for tonometer tips and instruments, lab solvents." },
      { name: "Orthopedics, physical therapy & chiropractic", note: "Cold sprays and other flammable aerosols, casting materials, disinfectants." },
      { name: "Ambulatory surgery centers & endoscopy", note: "Glutaraldehyde, OPA and peracetic acid for reprocessing, sterilants, formalin." },
    ],
    faq: [
      {
        q: "Which OSHA standard covers chemicals in a medical clinic?",
        a: "The Hazard Communication Standard, 29 CFR 1910.1200, covers hazardous chemicals in the workplace. Laboratories may also fall under 29 CFR 1910.1450 for laboratory chemical hygiene; HazLedger keeps the SDSs both rely on.",
      },
      {
        q: "Does HazLedger work for multiple locations?",
        a: "Yes, priced per location. Today each location is set up as its own clinic, with its own sign-in email, library and QR poster. One sign-in for several locations and a multi-location dashboard are on our roadmap — contact us for groups and DSOs.",
      },
      {
        q: "How do staff access SDSs during an exposure?",
        a: "They scan the QR poster with any phone camera. First-aid measures, spill response and PPE appear first — no app or login.",
      },
      {
        q: "Is our data secure?",
        a: "Files are stored privately per clinic, encrypted in transit and at rest, and only confirmed SDSs are visible on the staff view.",
      },
      {
        q: "Does HazLedger work for dermatology, podiatry, OB-GYN, med spas or urgent care?",
        a: "Yes. Any practice whose employees handle hazardous chemicals is covered by OSHA's Hazard Communication Standard, whatever the specialty. HazLedger reads the SDS for whatever you stock, from liquid nitrogen and phenol to peel acids and sterilants, and each location gets its own library and QR poster.",
      },
      {
        q: "Does a medical office need Safety Data Sheets?",
        a: "Yes. Any medical office whose employees can be exposed to hazardous chemicals, such as disinfectants, sterilants, formalin or lab reagents, must keep a Safety Data Sheet for each one and make it readily accessible in the work area on every shift (29 CFR 1910.1200(g)). Drugs in solid, final form for direct administration to patients are exempt.",
      },
      {
        q: "Do we need a log for high-level disinfection?",
        a: "The CDC guideline asks facilities to test liquid high-level disinfectants at least daily, record the results and keep a log for each reprocessed endoscope. Our free high-level disinfection log sheet lists the fields to record and can be printed today.",
      },
    ],
    updatedAt: "2026-12-02",
  },
  {
    slug: "veterinary-safety",
    sector: "veterinary",
    name: "Veterinary practices",
    audience: "Veterinary practices",
    metaTitle: "Veterinary SDS Software for OSHA HazCom Compliance",
    metaDescription:
      "Isoflurane, formalin, kennel disinfectants: every vet clinic SDS current and one QR scan away for every tech, with no login. 14-day free trial.",
    keywords: [
      "veterinary OSHA compliance",
      "veterinary SDS management",
      "vet clinic hazard communication",
      "isoflurane SDS",
      "veterinary chemical safety",
      "equine practice OSHA",
      "large animal vet OSHA compliance",
      "mobile veterinary SDS",
    ],
    eyebrow: "For veterinary practices",
    title: "Chemical safety for veterinary teams,",
    titleAccent: "from the surgery suite to the kennels.",
    intro:
      "Anesthetic gases, formalin, radiology chemicals, lab reagents and the disinfectants used in every run — veterinary clinics handle more hazardous products than most medical offices. HazLedger keeps every SDS reviewed and one QR scan away for every tech.",
    photo: veterinaryPhoto,
    photoAlt: "Veterinarian examining a dog during a checkup",
    scenePhoto: vetUltrasoundPhoto,
    sceneAlt: "Veterinary team performing an ultrasound on a small dog",
    pains: [
      {
        title: "More products than most clinics",
        body: "Surgery, in-house lab, imaging, pharmacy and kennels each bring their own chemicals — and their own SDSs to collect and update.",
      },
      {
        title: "Anesthetic gas exposure is real",
        body: "Isoflurane and sevoflurane SDSs carry exposure and ventilation guidance your techs need to know where they actually work.",
      },
      {
        title: "Night and weekend shifts",
        body: "Emergency and boarding staff need the same access as the day team. A QR poster in each area works at 3 a.m. without anyone's login.",
      },
    ],
    chemicalsIntro: "What veterinary teams scan first",
    chemicals: [
      { name: "Isoflurane & sevoflurane", note: "Anesthetic gases; exposure limits and ventilation." },
      { name: "Oxygen & other compressed gases", note: "Cylinder storage and handling." },
      { name: "Formalin", note: "Biopsy and histology fixative; respiratory hazard." },
      { name: "Kennel disinfectants", note: "Bleach, accelerated hydrogen peroxide, quaternary ammonium." },
      { name: "Radiology chemicals", note: "Developer and fixer for film-based imaging." },
      { name: "In-house lab reagents & stains", note: "Often methanol-based and flammable." },
    ],
    rooms: ["Surgery suite", "Treatment area", "In-house lab", "Kennels & runs"],
    specialtiesIntro: "Every kind of veterinary practice",
    specialties: [
      { name: "Small-animal & companion practices", note: "Isoflurane, oxygen, kennel disinfectants, in-house lab stains." },
      { name: "Emergency & specialty hospitals", note: "Anesthetic agents, compressed gases, round-the-clock shifts that all need access." },
      { name: "Large-animal & equine practices", note: "Formalin and copper sulfate for hoof care, barn disinfectants, products in the truck." },
      { name: "Mobile & ambulatory vets", note: "SDSs for everything in the vehicle, opened from a phone in the field." },
      { name: "Shelters & rescues", note: "Bleach, accelerated hydrogen peroxide and quats used across kennels and staff shifts." },
      { name: "Exotics & avian", note: "Isoflurane for induction chambers, disinfectants safe for each species." },
    ],
    faq: [
      {
        q: "Does OSHA HazCom apply to veterinary clinics?",
        a: "Yes. Veterinary practices are general industry employers under OSHA. If your employees can be exposed to hazardous chemicals, 29 CFR 1910.1200 requires a written program, SDSs, labels and training.",
      },
      {
        q: "Is a QR code an acceptable way to provide SDS access?",
        a: "OSHA permits electronic access when there are no barriers to immediate employee access in each workplace (1910.1200(g)(8)). HazLedger's staff view requires no app and no login.",
      },
      {
        q: "Can staff find SDSs quickly in each area?",
        a: "Yes. Place each product in the rooms where it is used, then print a QR poster for the surgery suite, lab, imaging and kennels: each poster opens that room's products first, with first aid at the top. Products not yet placed in a room stay visible everywhere.",
      },
      {
        q: "What if we only have the label, not the SDS?",
        a: "Scan the label to capture the hazards immediately. HazLedger flags the record so you can request the full 16-section SDS from the manufacturer.",
      },
      {
        q: "Does it work for large-animal, equine and mobile practices?",
        a: "Yes. The library lives online, so a vet working from a truck or a barn opens any SDS from a phone. Hoof-care products, barn disinfectants and the gases you carry are covered like anything else in the clinic.",
      },
      {
        q: "Is there an OSHA exposure limit for isoflurane?",
        a: "No. OSHA has no permissible exposure limit for isoflurane or sevoflurane. NIOSH recommends a 2 ppm ceiling for halogenated anesthetic agents, and OSHA's anesthetic gas guidelines describe scavenging, daily leak checks and other controls that apply to veterinary clinics.",
      },
    ],
    updatedAt: "2026-12-02",
  },
  {
    slug: "dental-compliance",
    sector: "dental",
    name: "Dental practices",
    audience: "Dental practices",
    metaTitle: "Dental SDS Software for OSHA HazCom Compliance",
    metaDescription:
      "Etchants, bonding resins, amalgam, sterilants: scan each label, confirm the SDS, post one QR code per operatory. Inspection-ready. 14-day free trial.",
    keywords: [
      "dental OSHA compliance",
      "dental SDS management",
      "dental hazard communication",
      "OSHA HazCom dental office",
      "dental safety data sheets",
      "pediatric dental OSHA compliance",
      "oral surgery OSHA compliance",
      "orthodontic office OSHA",
    ],
    eyebrow: "For dental practices",
    title: "OSHA HazCom for dental practices,",
    titleAccent: "without the binder in the sterilization room.",
    intro:
      "Etchants, bonding resins, amalgam, sterilants and surface disinfectants — every product in your operatories needs a current Safety Data Sheet your team can reach on every shift. HazLedger scans them, keeps them current and puts them one QR scan away.",
    photo: dentalPhoto,
    photoAlt: "Dentist and dental assistant treating a patient in a modern operatory",
    scenePhoto: dentalChairPhoto,
    sceneAlt: "Bright, modern dental treatment room",
    pains: [
      {
        title: "Dozens of products, constant reorders",
        body: "Every new supplier or reformulated product brings a new SDS. Keeping the binder in sync with what's actually in the operatories is a part-time job nobody owns.",
      },
      {
        title: "Suppliers are reissuing SDSs",
        body: "OSHA's HazCom 2024 update has manufacturers revising SDSs and labels on a phased schedule. An outdated sheet in the binder is a citable gap.",
      },
      {
        title: "Hygienists need answers in seconds",
        body: "An etchant splash or a sterilant spill can't wait for someone to find the binder. The SDS must be readily accessible in the work area, on every shift.",
      },
    ],
    chemicalsIntro: "What dental teams scan first",
    chemicals: [
      { name: "Phosphoric acid etchants", note: "Corrosive — first-aid steps matter in the operatory." },
      { name: "Bonding agents & methacrylate resins", note: "Common skin sensitizers; PPE guidance in Section 8." },
      { name: "Dental amalgam", note: "Contains mercury; storage and spill procedures." },
      { name: "Glutaraldehyde & high-level disinfectants", note: "Toxic by inhalation; ventilation requirements." },
      { name: "Surface disinfectants & wipes", note: "Often alcohol-based and flammable." },
      { name: "Nitrous oxide & oxygen", note: "Compressed gases with their own SDS." },
      {
        name: "Local anesthetics",
        note: "Check each product: HazCom exempts drugs in solid, final form for direct patient administration.",
      },
      { name: "X-ray developer & fixer", note: "For practices still processing film." },
    ],
    rooms: ["Operatories", "Sterilization area", "Lab", "Supply closet"],
    specialtiesIntro: "Every dental specialty",
    specialties: [
      { name: "General & family dentistry", note: "Etchants, bonding agents, amalgam, surface disinfectants." },
      { name: "Pediatric dentistry", note: "Nitrous oxide, silver diamine fluoride, fluoride varnish, sealant etchants." },
      { name: "Orthodontics", note: "Acid etchants, bonding adhesives, acrylic monomer liquids." },
      { name: "Oral & maxillofacial surgery", note: "Oxygen and nitrous oxide, formalin for biopsies, sterilants." },
      { name: "Endodontics & periodontics", note: "Sodium hypochlorite, EDTA, chlorhexidine irrigants." },
      { name: "In-house dental labs", note: "Methyl methacrylate monomer, investment materials containing silica, gypsum." },
    ],
    faq: [
      {
        q: "Does OSHA's Hazard Communication Standard apply to dental offices?",
        a: "Yes. Dental practices with employees who may be exposed to hazardous chemicals must keep a written hazard communication program, an SDS for each hazardous chemical, proper labels and employee training under 29 CFR 1910.1200.",
      },
      {
        q: "Can our SDSs be digital instead of a binder?",
        a: "Yes. 29 CFR 1910.1200(g)(8) allows electronic access as long as it creates no barriers to immediate employee access in each workplace. A QR code in each operatory with no login required is built for exactly that.",
      },
      {
        q: "Does HazLedger work for pediatric dentists, orthodontists and oral surgeons?",
        a: "Yes. Every dental specialty is covered by OSHA HazCom. HazLedger reads the SDSs for nitrous oxide, silver diamine fluoride, etchants, irrigants and lab materials, so each office has its own current library and QR poster.",
      },
      {
        q: "Do we need SDSs for local anesthetics?",
        a: "It depends on the product. HazCom exempts drugs in solid, final form for direct administration to the patient. Liquids and other forms may still require an SDS — scan what your supplier provides and keep it on file.",
      },
      {
        q: "How long does setup take for a typical practice?",
        a: "Most of the work is scanning what's on your shelves. Each SDS takes about 30 seconds to extract and a quick review to confirm; your team QR poster is ready to print the moment your clinic is created.",
      },
    ],
    updatedAt: "2026-12-02",
  },
];

export function getSolution(slug: string) {
  return SOLUTIONS.find((s) => s.slug === slug);
}
