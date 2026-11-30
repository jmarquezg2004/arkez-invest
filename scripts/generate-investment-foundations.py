"""Generate the downloadable companion to Bases financieras para invertir."""
import json
import os
from pathlib import Path
from xml.sax.saxutils import escape, quoteattr

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph

ROOT = Path(__file__).resolve().parents[1]
guide = json.loads((ROOT / "resources/investment-foundations.json").read_text(encoding="utf-8"))
destination = ROOT / "public/recursos/archivos/bases-financieras-arkez.pdf"
width, height = A4
margin = 49
measure = width - margin * 2
navy, gold, paper, line = map(HexColor, ("#102640", "#E9BE6B", "#F8F5ED", "#CABEA7"))
font_dir = Path(os.environ.get("ARKEZ_PDF_FONTS", "/usr/share/fonts/truetype/dejavu"))
for name, file in (("ArkezSans", "DejaVuSans.ttf"), ("ArkezBold", "DejaVuSans-Bold.ttf"), ("ArkezSerif", "DejaVuSerif-Bold.ttf")):
    pdfmetrics.registerFont(TTFont(name, str(font_dir / file)))
pdf = Canvas(str(destination), pagesize=A4, invariant=1, lang="es")
pdf.setTitle(guide["title"])
pdf.setAuthor("Arkez Invest")

def paragraph(text, y, *, size=11, leading=16, font="ArkezSans", color=navy, markup=False):
    style = ParagraphStyle("paragraph", fontName=font, fontSize=size, leading=leading, textColor=color)
    block = Paragraph(text if markup else escape(text), style)
    _, used = block.wrap(measure, height)
    block.drawOn(pdf, margin, y - used)
    return y - used

def page_title(title, label):
    pdf.setFillColor(paper)
    pdf.rect(0, 0, width, height, stroke=0, fill=1)
    pdf.setFillColor(navy)
    pdf.rect(0, height - 157, width, 157, stroke=0, fill=1)
    pdf.setFillColor(gold)
    pdf.rect(0, height - 161, width, 4, stroke=0, fill=1)
    paragraph(label, height - 41, size=10, font="ArkezBold", color=gold)
    assert paragraph(title, height - 67, size=29, leading=34, font="ArkezSerif", color=paper) > height - 153
    return height - 191

def footer():
    pdf.setStrokeColor(line)
    pdf.line(margin, 49, width - margin, 49)
    paragraph(f"Arkez Invest  /  Guía educativa  /  {pdf.getPageNumber():02d}", 41, size=9)
    pdf.showPage()

def link(label, href):
    return "<link href=" + quoteattr(href) + "><u>" + escape(label) + "</u></link>"

y = page_title(guide["title"], "ARKEZ RESEARCH  /  GUÍA GRATUITA")
y = paragraph(guide["intro"], y, size=14, leading=20) - 34
for chapter in guide["chapters"]:
    item = "<link href=" + quoteattr("#" + chapter["id"]) + ">" + escape(chapter["title"]) + "</link>"
    y = paragraph(item, y, font="ArkezBold", markup=True) - 12
y -= 18
y = paragraph("La edición web incluye una simulación interactiva de dos días, el comparativo de ETF y enlaces a Research.", y) - 12
paragraph(link("Abrir la guía web", "https://arkez-invest-staging.pages.dev/prototipos/arkez-integrado/research/bases-financieras/"), y, markup=True)
footer()

for chapter in guide["chapters"]:
    pdf.bookmarkPage(chapter["id"])
    pdf.addOutlineEntry(chapter["title"], chapter["id"])
    y = page_title(chapter["title"], "ARKEZ RESEARCH  /  BASES FINANCIERAS")
    y = paragraph(chapter["intro"], y, size=12, leading=17) - 15
    for heading, detail in chapter["points"]:
        y = paragraph(heading, y, size=11, font="ArkezBold") - 2
        y = paragraph(detail, y) - 11
    if chapter["id"] == "etf":
        y = paragraph("Ejercicio de dos días · valores al cierre", y, font="ArkezBold") - 4
        y = paragraph("Índice: 100 → 110 → 99   |   Fondo 2× ideal: 100 → 120 → 96", y) - 9
        y = paragraph("IVV: 847.277 millones de USD en activos netos. SPY: 776.694 millones en AUM. Cifras del 27/11/2026.", y, size=10) - 6
        y = paragraph(link("Ficha de IVV", guide["funds"][0][4]) + "   ·   " + link("Ficha de SPY", guide["funds"][1][4]), y, size=9, markup=True) - 8
    if chapter["id"] == "gestoras":
        for offset in (0, 3):
            links = "   ·   ".join(link(*item) for item in guide["filings"][offset:offset + 3])
            y = paragraph(links, y, size=9, markup=True) - 4
    y -= 4
    for label, href in chapter["sources"]:
        y = paragraph(link(label, href), y, size=9, leading=12, markup=True) - 2
    assert y > 54, chapter["id"]
    footer()

pdf.save()
