"""Generate the landscape edition of Bases financieras para invertir."""
import json
import os
from pathlib import Path
from xml.sax.saxutils import escape, quoteattr

from reportlab.lib.colors import HexColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph, Table, TableStyle

ROOT = Path(__file__).resolve().parents[1]
guide = json.loads((ROOT / "resources/investment-foundations.json").read_text(encoding="utf-8"))
destination = ROOT / "public/recursos/archivos/bases-financieras-arkez.pdf"
width, height = 960, 540
margin = 48
measure = width - 2 * margin
navy, gold, paper, line, blue, pale, white = map(
    HexColor, ("#102640", "#E9BE6B", "#F8F5ED", "#D6CBB7", "#21425A", "#EAF1F6", "#FFFDFA")
)
font_dir = Path(os.environ.get("ARKEZ_PDF_FONTS", "/usr/share/fonts/truetype/dejavu"))
for name, file in (("ArkezSans", "DejaVuSans.ttf"), ("ArkezBold", "DejaVuSans-Bold.ttf"), ("ArkezSerif", "DejaVuSerif-Bold.ttf")):
    pdfmetrics.registerFont(TTFont(name, str(font_dir / file)))
pdf = Canvas(str(destination), pagesize=(width, height), invariant=1, lang="es")
pdf.setTitle(guide["title"])
pdf.setAuthor("Arkez Invest")


def paragraph(text, *, size=11, leading=None, font="ArkezSans", color=navy, markup=False):
    style = ParagraphStyle("paragraph", fontName=font, fontSize=size, leading=leading or 1.33 * size, textColor=color)
    return Paragraph(text if markup else escape(text), style)


def write(text, x, top, span, **style):
    block = paragraph(text, **style)
    _, used = block.wrap(span, height)
    block.drawOn(pdf, x, top - used)
    return top - used


def fill(color, x, y, w, h):
    pdf.setFillColor(color)
    pdf.rect(x, y, w, h, stroke=0, fill=1)


def page_title(title, label, cover=False):
    ribbon = 166 if cover else 108
    fill(paper, 0, 0, width, height)
    fill(navy, 0, height - ribbon, width, ribbon)
    fill(gold, 0, height - ribbon - 4, width, 4)
    write(label, margin, height - 28, measure, size=10, font="ArkezBold", color=gold)
    size = 45 if cover else 29
    assert write(title, margin, height - 51, measure, size=size, font="ArkezSerif", color=paper) > height - ribbon
    return height - ribbon - 20


def footer():
    pdf.setStrokeColor(line)
    pdf.line(margin, 35, width - margin, 35)
    write(f"Arkez Invest  /  Guía educativa  /  {pdf.getPageNumber():02d}", margin, 27, measure, size=9)
    pdf.showPage()


def link(label, href):
    return "<link href=" + quoteattr(href) + "><u>" + escape(label) + "</u></link>"


def table(example, x, top, span):
    cells = [[paragraph(value, size=10, font="ArkezBold", color=white) for value in example["columns"]]]
    cells.extend(
        [paragraph(value, size=9.5, font="ArkezBold" if i == 0 else "ArkezSans") for i, value in enumerate(row)]
        for row in example["rows"]
    )
    grid = Table(cells, colWidths=[span * portion for portion in (0.30, 0.35, 0.35)])
    grid.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), blue),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [white, pale]),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    _, used = grid.wrap(span, height)
    grid.drawOn(pdf, x, top - used)
    return top - used


y = page_title(guide["title"], "ARKEZ RESEARCH  /  GUÍA GRATUITA", cover=True)
y = write(guide["intro"], margin, y, 590, size=15) - 22
write("Capítulos", margin, y, measure, font="ArkezBold", size=13)
for index, chapter in enumerate(guide["chapters"]):
    # Dos columnas que crecen hacia abajo: así ningún capítulo se sale del borde derecho.
    per_column = -(-len(guide["chapters"]) // 2)
    col, row = divmod(index, per_column)
    x = margin + col * (measure / 2 + 16)
    row_top = y - 28 - row * 29
    fill(gold, x, row_top - 17, 27, 19)
    write(f"{index + 1:02d}", x + 6, row_top - 1, 22, size=9, font="ArkezBold")
    write(link(chapter["title"], "#" + chapter["id"]), x + 36, row_top, measure / 2 - 55, size=11, markup=True)
web = "https://arkez-invest-staging.pages.dev/prototipos/arkez-integrado/research"
write(link("Abrir la guía web y el simulador", web + "/bases-financieras/"), margin, 65, measure, size=10, markup=True)
footer()

for index, chapter in enumerate(guide["chapters"], 1):
    pdf.bookmarkPage(chapter["id"])
    pdf.addOutlineEntry(chapter["title"], chapter["id"])
    y = page_title(chapter["title"], f"ARKEZ RESEARCH  /  CAPÍTULO {index:02d}")
    top = write(chapter["intro"], margin, y, measure, size=12) - 17
    left = 460
    right_x = margin + left + 24
    right = width - margin - right_x
    example = chapter["example"]
    y = write(example["title"], margin, top, left, size=14, font="ArkezBold") - 8
    y = table(example, margin, y, left) - 11
    y = write(example["answer"], margin, y, left, size=11, font="ArkezBold") - 13
    extra_links = []
    if chapter["id"] == "etf":
        y = write("IVV: 847.277 millones de USD en activos netos. SPY: 776.694 millones en AUM. Cifras de sus gestoras al 27/11/2026.", margin, y, left, size=10) - 5
        extra_links = [(f"Ficha de {item[0]}", item[4]) for item in guide["funds"]]
    if chapter["id"] == "gestoras":
        extra_links = guide["filings"]
    if extra_links:
        for offset in range(0, len(extra_links), 3):
            group = "   ·   ".join(link(*item) for item in extra_links[offset:offset + 3])
            y = write(group, margin, y, left, size=9, markup=True) - 3
    if chapter["id"] == "valoracion":
        chart = guide["valuationChart"]
        y = write(chart["title"], margin, y, left, size=10, font="ArkezBold") - 7
        for bar in chart["bars"]:
            write(bar["label"], margin, y + 1, 125, size=9)
            fill(line, margin + 130, y - 9, left - 175, 10)
            fill(blue, margin + 130, y - 9, (left - 175) * bar["value"] / 90, 10)
            write(str(bar["value"]), margin + left - 35, y + 1, 35, size=9, font="ArkezBold")
            y -= 18

    points = chapter["points"]
    if chapter["id"] == "inmobiliario":
        for heading, detail in points[3:4]:
            y = write(heading, margin, y, left, size=10.5, font="ArkezBold") - 2
            y = write(detail, margin, y, left, size=10, leading=12) - 7
        points = points[:3] + points[4:]

    notes = top
    for heading, detail in points:
        notes = write(heading, right_x, notes, right, size=10.5, font="ArkezBold") - 2
        notes = write(detail, right_x, notes, right, size=10, leading=12) - 7
    sources = "   ·   ".join(link(label, href) for label, href in chapter["sources"])
    source_bottom = write(sources, margin, min(y, notes) - 8, measure, size=9, markup=True)
    assert source_bottom > 42, (chapter["id"], y, notes, source_bottom)
    footer()

pdf.save()
