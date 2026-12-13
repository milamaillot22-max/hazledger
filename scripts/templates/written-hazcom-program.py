"""Builds public/templates/written-hazard-communication-program-template.pdf.

Run: python3 scripts/templates/written-hazcom-program.py
Content mirrors the template outline in the blog article
/resources/blog/written-hazard-communication-program-clinic (29 CFR 1910.1200(e)(1)).
"""
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle, KeepTogether

OUT = Path(__file__).resolve().parents[2] / "public/templates/written-hazard-communication-program-template.pdf"
URL = "https://gethazledger.com/resources/blog/written-hazard-communication-program-clinic"
INK = colors.HexColor("#0f172a")
MUTED = colors.HexColor("#475569")
LINE = colors.HexColor("#cbd5e1")
ACCENT = colors.HexColor("#0369a1")

title = ParagraphStyle("t", fontName="Helvetica-Bold", fontSize=18, leading=22, textColor=INK)
sub = ParagraphStyle("s", fontName="Helvetica", fontSize=9.5, leading=13, textColor=MUTED)
h2 = ParagraphStyle("h", fontName="Helvetica-Bold", fontSize=12, leading=15, textColor=ACCENT, spaceBefore=12, spaceAfter=4)
body = ParagraphStyle("b", fontName="Helvetica", fontSize=9.5, leading=13.5, textColor=INK)
hint = ParagraphStyle("i", fontName="Helvetica-Oblique", fontSize=8.5, leading=11.5, textColor=MUTED)
cell = ParagraphStyle("c", fontName="Helvetica", fontSize=8.5, leading=11, textColor=INK)
cellb = ParagraphStyle("cb", parent=cell, fontName="Helvetica-Bold")

def field(label):
    """Label on the left, a writing line filling the rest of the row."""
    t = Table([[Paragraph(label, body), ""]], colWidths=[3.1 * inch, 3.9 * inch])
    t.setStyle(TableStyle([
        ("LINEBELOW", (1, 0), (1, 0), 0.5, LINE),
        ("VALIGN", (0, 0), (-1, -1), "BOTTOM"),
        ("LEFTPADDING", (0, 0), (0, 0), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 9),
    ]))
    return t


def lines(n):
    t = Table([[""] for _ in range(n)], colWidths=[7.0 * inch], rowHeights=[0.28 * inch] * n)
    t.setStyle(TableStyle([("LINEBELOW", (0, 0), (-1, -1), 0.5, LINE)]))
    return t


def section(heading, paras, hint_text=None, n_lines=0):
    items = [Paragraph(heading, h2)]
    items += [p if not isinstance(p, str) else Paragraph(p, body) for p in paras]
    if hint_text:
        items.append(Paragraph(hint_text, hint))
    if n_lines:
        items.append(lines(n_lines))
    return KeepTogether(items)


def grid(head, rows, widths, row_height=0.3 * inch):
    data = [[Paragraph(h, cellb) for h in head]] + [[Paragraph(c, cell) for c in r] for r in rows]
    t = Table(data, colWidths=widths, repeatRows=1, rowHeights=[None] + [row_height] * len(rows))
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#f1f5f9")),
        ("GRID", (0, 0), (-1, -1), 0.5, LINE),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white]),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    return t


def footer(canvas, doc):
    canvas.saveState()
    canvas.setFont("Helvetica", 7.5)
    canvas.setFillColor(MUTED)
    canvas.drawString(0.75 * inch, 0.45 * inch, "Template outline based on 29 CFR 1910.1200(e)(1). Adapt it to your practice; it is not legal advice.")
    text = f"HazLedger  ·  gethazledger.com  ·  page {doc.page}"
    w = canvas.stringWidth(text, "Helvetica", 7.5)
    x = letter[0] - 0.75 * inch - w
    canvas.drawString(x, 0.45 * inch, text)
    canvas.linkURL(URL, (x, 0.4 * inch, x + w, 0.58 * inch), relative=0)
    canvas.restoreState()


story = [
    Paragraph("Written Hazard Communication Program", title),
    Spacer(1, 4),
    Paragraph("Template for medical, dental and veterinary practices, 29 CFR 1910.1200(e)(1). Keep a copy at each location and make it available to employees, their representatives and OSHA on request.", sub),
    Spacer(1, 8),
    section("1. Purpose and scope", [
        "This program describes how the practice below meets OSHA's Hazard Communication Standard: labels and other forms of warning, Safety Data Sheets (SDSs), and employee information and training.",
        Spacer(1, 4),
        field("Practice name:"),
        field("Address(es) / locations covered:"),
        field("Work areas covered:"),
        field("Program coordinator (name, role, phone):"),
    ], "Work areas: for example, operatories, exam rooms, sterilization, lab, x-ray, kennels, front desk, janitorial closet."),
    section("2. Hazardous chemical list", [
        "The practice keeps a list of every hazardous chemical known to be present, by the product identifier used on its SDS. The list is attached to this program (see the last page) and updated:",
    ], "For example: the same day a new product is received, and at the annual review.", 2),
    section("3. Safety Data Sheets", [
        field("SDSs are kept (where / which system):"),
        field("Staff open an SDS in their work area by:"),
        field("Backup during a power or network outage:"),
        field("Who requests missing or updated SDSs:"),
    ], "Electronic access is allowed under 1910.1200(g)(8) if it creates no barrier to immediate access on every shift."),
    section("4. Labels and other forms of warning", [
        "Shipped containers keep the manufacturer's label. Labels are not removed or defaced.",
        field("Workplace containers are labeled with:"),
        field("Person who checks labels, and how often:"),
    ], "Workplace labels show the product identifier plus the hazards in words, pictograms or symbols (1910.1200(f)(6)). Exempt only: a portable container for the immediate use of the person who filled it."),
    section("5. Employee information and training", [
        "Employees are trained at initial assignment and whenever a new chemical hazard is introduced into their work area. Training covers the items in 1910.1200(h)(3): how to detect a release, the physical and health hazards, protective measures, and how to read labels and SDSs, plus the location of this program and the chemical list.",
        field("Trainer(s):"),
        field("Training records are kept (where / how):"),
    ]),
    section("6. Non-routine tasks", [
        "Before a non-routine task (for example, a large spill cleanup, changing a sterilant or high-level disinfectant, or servicing equipment), the employee is briefed on the specific hazards and precautions by:",
    ], None, 2),
    section("7. Contractors and other employers", [
        "Cleaning crews, building staff, contractors and other employers on site are told how to reach our SDSs, how containers are labeled and which precautions apply. We ask them for SDSs of chemicals they bring in.",
        field("How we inform them:"),
    ]),
    section("8. Review and sign-off", [
        "This program is reviewed at least once a year and whenever the chemical list, products or procedures change.",
        Spacer(1, 4),
        grid(["Review date", "Changes made", "Reviewed by", "Signature"], [["", "", "", ""] for _ in range(4)],
             [1.2 * inch, 3.0 * inch, 1.4 * inch, 1.4 * inch]),
    ]),
    PageBreak(),
    Paragraph("Attachment: hazardous chemical list", title),
    Spacer(1, 4),
    Paragraph("Use the product identifier exactly as written on the SDS. One row per product.", hint),
    Spacer(1, 4),
    grid(["Product identifier (as on the SDS)", "Manufacturer", "Work area(s)", "SDS date", "Signal word"],
         [["", "", "", "", ""] for _ in range(26)],
         [2.4 * inch, 1.4 * inch, 1.4 * inch, 0.9 * inch, 0.9 * inch]),
]

doc = SimpleDocTemplate(
    str(OUT), pagesize=letter, leftMargin=0.75 * inch, rightMargin=0.75 * inch, topMargin=0.7 * inch, bottomMargin=0.8 * inch,
    title="Written Hazard Communication Program Template", author="HazLedger", creator="HazLedger (gethazledger.com)",
    subject="Fill-in written hazard communication program template for medical, dental and veterinary practices (29 CFR 1910.1200(e)(1))",
    keywords="hazard communication program template, written HazCom program, OSHA 1910.1200(e)(1), clinic, dental, veterinary",
)
doc.build(story, onFirstPage=footer, onLaterPages=footer)
print(OUT)
