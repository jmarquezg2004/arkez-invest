"""Build the one-page orientation included with Arkez Research orders."""
import os
from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public/recursos/archivos/bienvenida-a-arkez-research.pdf"
NAVY, GOLD, PAPER, LINE = map(HexColor, ("#102640", "#C49843", "#F8F5ED", "#CCD6DF"))
WIDTH, HEIGHT = A4
MARGIN = 49
BODY = WIDTH - MARGIN * 2

fonts = Path(os.environ.get("ARKEZ_PDF_FONTS", "/usr/share/fonts/truetype/dejavu"))
for font, filename in (("ArkezSans", "DejaVuSans.ttf"), ("ArkezSansBold", "DejaVuSans-Bold.ttf"), ("ArkezSerif", "DejaVuSerif-Bold.ttf")):
    pdfmetrics.registerFont(TTFont(font, str(fonts / filename)))
pdfmetrics.registerFontFamily("ArkezSans", normal="ArkezSans", bold="ArkezSansBold")

canvas = Canvas(str(OUTPUT), pagesize=A4, invariant=1, lang="es")
canvas.setTitle("Bienvenida a Arkez Research")
canvas.setCreator("Arkez Research")
canvas.setAuthor("Arkez Invest")
canvas.setFillColor(PAPER)
canvas.rect(0, 0, WIDTH, HEIGHT, stroke=0, fill=1)
canvas.setFillColor(NAVY)
canvas.rect(0, HEIGHT - 235, WIDTH, 235, stroke=0, fill=1)
canvas.setFillColor(PAPER)
canvas.roundRect(MARGIN, HEIGHT - 105, 150, 56, 5, fill=1, stroke=0)
canvas.drawImage(str(ROOT / "public/brand/logo.png"), MARGIN + 11, HEIGHT - 99, width=128, height=46, mask="auto")
canvas.setFillColor(GOLD)
canvas.setFont("ArkezSansBold", 10)
canvas.drawString(MARGIN, HEIGHT - 135, "ARKEZ RESEARCH")
canvas.setFillColor(PAPER)
canvas.setFont("ArkezSerif", 35)
canvas.drawString(MARGIN, HEIGHT - 184, "Bienvenida a Research")
canvas.setFont("ArkezSans", 12)
canvas.drawString(MARGIN, HEIGHT - 209, "Cómo abrir tu material y empezar a investigar una empresa.")

body = ParagraphStyle("body", fontName="ArkezSans", fontSize=11.5, leading=17, textColor=NAVY)

y = HEIGHT - 270
for heading, content in [
    ("Entra a Mi cuenta", "Usa el correo con el que iniciaste el pedido y el código que recibas. Allí puedes consultar tu saldo, revisar el estado de la entrega y abrir la factura de Stripe."),
    ("Abre el material de tu plan", "<b>Guía de comparación.</b> Usa el PDF Antes de invertir para organizar tu pregunta y tus criterios.<br/><b>Taller autoguiado.</b> Usa el cuaderno Cómo leer un movimiento de mercado junto con la plantilla Excel Laboratorio financiero."),
    ("Empieza con una pregunta concreta", "Elige una empresa y pregunta qué vende, quién le paga y qué podría cambiar la demanda. Anota una fuente, su fecha y el periodo de la cifra. Distingue los resultados publicados de las proyecciones y de tus supuestos."),
    ("Usa tu consulta adicional", "En Explore o Research, escribe el símbolo de la empresa. Puedes volver a leer las historias ya consultadas desde Mi cuenta. Si necesitas un informe o modelo a medida, contacta a Arkez Invest."),
]:
    canvas.setFillColor(GOLD)
    canvas.rect(MARGIN, y - 3, 3, 15, stroke=0, fill=1)
    canvas.setFillColor(NAVY)
    canvas.setFont("ArkezSansBold", 13)
    canvas.drawString(MARGIN + 13, y, heading)
    block = Paragraph(content, body)
    _, height = block.wrap(BODY - 13, HEIGHT)
    block.drawOn(canvas, MARGIN + 13, y - 10 - height)
    y -= 32 + height

assert y > 88
canvas.setStrokeColor(LINE)
canvas.line(MARGIN, 73, WIDTH - MARGIN, 73)
canvas.setFillColor(NAVY)
canvas.setFont("ArkezSans", 9)
canvas.drawString(MARGIN, 52, "Material educativo de Arkez Invest. Usa el enlace a Mi cuenta que recibiste por correo.")
canvas.save()
