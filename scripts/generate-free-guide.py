"""Genera la Guía de comparación gratuita: la guía "Antes de invertir" más una página final con la invitación al Taller."""
import io
import os
from pathlib import Path

import fitz
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph

ROOT = Path(__file__).resolve().parents[1]
FILES = ROOT / "public/recursos/archivos"
SOURCE = FILES / "primeros-pasos-para-invertir.pdf"
DEST = ROOT / "deployment/research/privado/guia-de-comparacion.pdf"
os.environ.setdefault("SOURCE_DATE_EPOCH", "1763596800")
NAVY, GOLD, COPY = map(HexColor, ("#0D1E35", "#E6C376", "#45566B"))
PAGE_W, PAGE_H = A4
LEFT = 48
W = PAGE_W - LEFT * 2
# Regenera con ARKEZ_TALLER_URL=<url pública> cuando el taller salga del staging.
TALLER_URL = os.environ.get("ARKEZ_TALLER_URL", "https://arkez-invest-staging.pages.dev/prototipos/arkez-integrado/research/pedido/")
NOTICE = "Contenido educativo; no constituye asesoría de inversión personalizada."


def text(canvas, value, top, style, width=W):
    item = Paragraph(value, style)
    _, height = item.wrap(width, PAGE_H)
    item.drawOn(canvas, LEFT, top - height)
    return top - height


def cta_page():
    buffer = io.BytesIO()
    canvas = Canvas(buffer, pagesize=A4, invariant=1)
    canvas.setTitle("Guía de comparación")
    canvas.setFillColor(NAVY)
    canvas.rect(0, 0, PAGE_W, PAGE_H, fill=1, stroke=0)
    canvas.setFillColor(GOLD)
    canvas.rect(LEFT, PAGE_H - 120, 50, 3, fill=1, stroke=0)
    canvas.setFont("Helvetica-Bold", 12)
    canvas.drawString(LEFT, PAGE_H - 150, "SIGUIENTE PASO")
    y = text(canvas, "Practica con casos reales en el Taller Arkez + Guía avanzada", PAGE_H - 175,
             ParagraphStyle("t", fontName="Times-Bold", fontSize=40, leading=42, textColor=white))
    y = text(canvas, "Ya sabes comparar dos alternativas. El taller te lleva a aplicarlo: separar observaciones, "
                     "hipótesis y evidencia en acciones, ETF y criptoactivos, con un laboratorio financiero en Excel.",
             y - 24, ParagraphStyle("b", fontSize=15, leading=22, textColor=white))
    canvas.setFillColor(GOLD)
    canvas.roundRect(LEFT, y - 110, 250, 64, 8, fill=1, stroke=0)
    canvas.setFillColor(NAVY)
    canvas.setFont("Helvetica-Bold", 28)
    canvas.drawString(LEFT + 20, y - 80, "USD 49")
    canvas.setFont("Helvetica", 11)
    canvas.drawString(LEFT + 130, y - 72, "Pago único")
    canvas.drawString(LEFT + 130, y - 88, "Material por correo")
    canvas.setFillColor(white)
    canvas.setFont("Helvetica-Bold", 13)
    canvas.drawString(LEFT, y - 150, "Inscríbete en:")
    canvas.setFillColor(GOLD)
    canvas.drawString(LEFT, y - 170, TALLER_URL)
    canvas.linkURL(TALLER_URL, (LEFT, y - 176, LEFT + W, y - 156), relative=0)
    text(canvas, NOTICE, 90, ParagraphStyle("n", fontSize=10, leading=13, textColor=HexColor("#C9D3DE")))
    canvas.showPage()
    canvas.save()
    return buffer.getvalue()


guide = fitz.open(SOURCE)
guide.insert_pdf(fitz.open("pdf", cta_page()))
guide.set_metadata({**guide.metadata, "title": "Guía de comparación", "subject": NOTICE,
                    "creationDate": "D:20251120000000Z", "modDate": "D:20251120000000Z"})
guide.save(DEST, garbage=4, deflate=True, no_new_id=True)
print(DEST.relative_to(ROOT), guide.page_count, "páginas")
