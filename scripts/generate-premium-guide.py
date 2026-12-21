"""Build the paid "Guía Premium Arkez" (about 40 pages) with La edición Arkez look.

Every figure in tables and charts is computed here, so the PDF can be rebuilt and checked.
Output: deployment/research/privado/guia-premium-arkez.pdf (outside the public export).
"""
import io
import math
import os
from datetime import datetime, timezone
from pathlib import Path
from xml.sax.saxutils import escape

from PIL import Image
from reportlab import rl_config
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.platypus import (BaseDocTemplate, CondPageBreak, Flowable, Frame, KeepTogether, NextPageTemplate,
                                PageBreak, PageTemplate, Paragraph, Spacer, Table, TableStyle)

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "deployment/research/privado/guia-premium-arkez.pdf"
APP = ROOT / "app/prototipos/arkez-integrado"
DATE = datetime(2026, 12, 21, tzinfo=timezone.utc)
os.environ["SOURCE_DATE_EPOCH"] = str(int(DATE.timestamp()))
rl_config.invariant = 1

PAPER, PANEL, PAPER2 = map(HexColor, ("#F6EFE2", "#FFFAF0", "#EFE4CF"))
INK, MAROON, TEAL, MUSTARD, MUTED, NIGHT = map(HexColor, ("#16120F", "#7A2333", "#1F6F78", "#E3A83B", "#5B4F45", "#1D1813"))
PAGE_W, PAGE_H = A4
M = 50
W = PAGE_W - 2 * M
NOTICE = "Contenido educativo; no constituye asesoría de inversión personalizada."

S = {
    "h1": ParagraphStyle("h1", fontName="Times-Bold", fontSize=30, leading=32, textColor=INK, spaceAfter=10),
    "h2": ParagraphStyle("h2", fontName="Times-Bold", fontSize=19, leading=22, textColor=INK, spaceBefore=12, spaceAfter=6),
    "h3": ParagraphStyle("h3", fontName="Times-Bold", fontSize=13.5, leading=16, textColor=MAROON, spaceBefore=8, spaceAfter=3),
    "kicker": ParagraphStyle("kicker", fontName="Courier-Bold", fontSize=9, leading=11, textColor=MAROON, spaceAfter=4),
    "lead": ParagraphStyle("lead", fontName="Helvetica", fontSize=12.5, leading=18, textColor=INK, spaceAfter=8),
    "body": ParagraphStyle("body", fontName="Helvetica", fontSize=10.5, leading=15, textColor=INK, spaceAfter=6),
    "bullet": ParagraphStyle("bullet", fontName="Helvetica", fontSize=10.5, leading=14.5, textColor=INK, leftIndent=14, bulletIndent=2, spaceAfter=3),
    "small": ParagraphStyle("small", fontName="Helvetica", fontSize=8.5, leading=11, textColor=MUTED),
    "cell": ParagraphStyle("cell", fontName="Helvetica", fontSize=9, leading=11.5, textColor=INK),
    "cellb": ParagraphStyle("cellb", fontName="Helvetica-Bold", fontSize=9, leading=11.5, textColor=INK),
    "head": ParagraphStyle("head", fontName="Courier-Bold", fontSize=8, leading=10, textColor=PAPER),
    "box": ParagraphStyle("box", fontName="Helvetica", fontSize=10, leading=14, textColor=INK),
    "quote": ParagraphStyle("quote", fontName="Times-Italic", fontSize=14, leading=19, textColor=INK, spaceAfter=6),
}


def P(text, style="body", markup=True):
    return Paragraph(text if markup else escape(text), S[style])


def bullets(items, style="bullet"):
    return [Paragraph(t, S[style], bulletText="•") for t in items]


def money(v, d=0):
    s = f"{v:,.{d}f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return "USD " + s


def pct(v, d=1):
    return f"{v * 100:.{d}f}".replace(".", ",") + " %"


def fv_monthly(payment, annual, years):
    r = (1 + annual) ** (1 / 12) - 1
    n = years * 12
    return payment * n if r == 0 else payment * (((1 + r) ** n - 1) / r)


# ---------- images ----------
def art(path, width=W, ratio=None):
    im = Image.open(ROOT / path).convert("RGB")
    if ratio:
        w, h = im.size
        if w / h > ratio:
            nw = int(h * ratio); im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
        else:
            nh = int(w / ratio); im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
    im.thumbnail((900, 900))
    buf = io.BytesIO(); im.save(buf, "JPEG", quality=68, optimize=True); buf.seek(0)
    return Framed(ImageReader(buf), width, width * im.size[1] / im.size[0])


class Framed(Flowable):
    def __init__(self, img, w, h):
        super().__init__(); self.img, self.w, self.h = img, w, h
    def wrap(self, *_):
        return self.w + 6, self.h + 10
    def draw(self):
        c = self.canv
        c.setFillColor(MAROON); c.rect(6, -6 + 6, self.w, self.h, stroke=0, fill=1)
        c.drawImage(self.img, 0, 6, self.w, self.h)
        c.setStrokeColor(INK); c.setLineWidth(2.2); c.rect(0, 6, self.w, self.h, stroke=1, fill=0)


class Box(Flowable):
    """Paper panel with ink border and hard shadow holding paragraphs."""
    def __init__(self, items, fill=PANEL, shadow=INK, width=W, title=None):
        super().__init__(); self.items, self.fill, self.shadow, self.width, self.title = items, fill, shadow, width, title
    def wrap(self, aw, ah):
        self.inner = ([P(self.title, "h3")] if self.title else []) + self.items
        self.hs = [f.wrap(self.width - 28, ah)[1] for f in self.inner]
        self.height = sum(self.hs) + 24 + sum(getattr(f, "style", None) and f.style.spaceAfter or 0 for f in self.inner)
        return self.width + 5, self.height + 5
    def draw(self):
        c = self.canv
        c.setFillColor(self.shadow); c.rect(5, 0, self.width, self.height, stroke=0, fill=1)
        c.setFillColor(self.fill); c.setStrokeColor(INK); c.setLineWidth(2)
        c.rect(0, 5, self.width, self.height, stroke=1, fill=1)
        y = self.height + 5 - 12
        for f, h in zip(self.inner, self.hs):
            y -= h; f.drawOn(c, 14, y)
            y -= getattr(f, "style", None) and f.style.spaceAfter or 0


class Bars(Flowable):
    """Horizontal bars with labels and values (already formatted)."""
    def __init__(self, rows, color=TEAL, width=W, row_h=20, maxv=None, label_w=150):
        super().__init__(); self.rows, self.color, self.width, self.row_h, self.label_w = rows, color, width, row_h, label_w
        self.maxv = maxv or max(abs(v) for _, v, _ in rows)
    def wrap(self, *_):
        return self.width, self.row_h * len(self.rows) + 6
    def draw(self):
        c = self.canv; bw = self.width - self.label_w - 80
        for i, (lab, v, txt) in enumerate(self.rows):
            y = (len(self.rows) - 1 - i) * self.row_h + 6
            c.setFillColor(INK); c.setFont("Helvetica", 9); c.drawString(0, y + 4, lab)
            L = bw * abs(v) / self.maxv
            col = self.color if v >= 0 else MAROON
            if isinstance(self.color, list): col = self.color[i % len(self.color)]
            c.setFillColor(col); c.setStrokeColor(INK); c.setLineWidth(1)
            c.rect(self.label_w, y, L, self.row_h - 7, stroke=1, fill=1)
            c.setFillColor(INK); c.setFont("Helvetica-Bold", 9); c.drawString(self.label_w + L + 6, y + 4, txt)


class Allocation(Flowable):
    """Stacked 100 % bar for a model portfolio."""
    COLORS = [TEAL, MUSTARD, MAROON, HexColor("#3E7B4F"), HexColor("#8A6FB0"), HexColor("#9AA5B1")]
    def __init__(self, parts, width=W, h=22):
        super().__init__(); self.parts, self.width, self.h = parts, width, h
    def wrap(self, *_):
        return self.width, self.h + 30
    def draw(self):
        c = self.canv; x = 0; y = 26
        for i, (lab, share) in enumerate(self.parts):
            w = self.width * share
            c.setFillColor(self.COLORS[i % len(self.COLORS)]); c.setStrokeColor(INK); c.setLineWidth(1.2)
            c.rect(x, y, w, self.h, stroke=1, fill=1)
            if w > 26:
                c.setFillColor(white if i in (0, 2, 3, 4) else INK); c.setFont("Helvetica-Bold", 8.5)
                c.drawCentredString(x + w / 2, y + 7.5, f"{round(share * 100)}%")
            x += w
        x = 0
        c.setFont("Helvetica", 8)
        for i, (lab, share) in enumerate(self.parts):
            c.setFillColor(self.COLORS[i % len(self.COLORS)]); c.rect(x, 8, 8, 8, stroke=0, fill=1)
            c.setFillColor(INK); txt = f"{lab}"; c.drawString(x + 11, 9, txt)
            x += c.stringWidth(txt, "Helvetica", 8) + 24


def table(rows, widths, head=True, zebra=True, bold_first=True):
    data = []
    for r, row in enumerate(rows):
        data.append([P(escape(str(v)), "head" if head and r == 0 else ("cellb" if bold_first and c == 0 else "cell")) for c, v in enumerate(row)])
    t = Table(data, colWidths=[W * w for w in widths], repeatRows=1 if head else 0)
    style = [("GRID", (0, 0), (-1, -1), 0.6, INK), ("BOX", (0, 0), (-1, -1), 1.6, INK),
             ("VALIGN", (0, 0), (-1, -1), "TOP"), ("TOPPADDING", (0, 0), (-1, -1), 5), ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
             ("BACKGROUND", (0, 1 if head else 0), (-1, -1), PANEL)]
    if head: style.append(("BACKGROUND", (0, 0), (-1, 0), INK))
    if zebra:
        for r in range(2 if head else 1, len(rows), 2): style.append(("BACKGROUND", (0, r), (-1, r), PAPER2))
    t.setStyle(TableStyle(style))
    return t


# ---------- page templates ----------
class Doc(BaseDocTemplate):
    def __init__(self, path):
        super().__init__(str(path), pagesize=A4, leftMargin=M, rightMargin=M, topMargin=70, bottomMargin=60,
                         title="Guía Premium Arkez · Estrategias para invertir con criterio", author="Arkez Invest",
                         subject=NOTICE, creator="Arkez Invest")
        frame = Frame(M, 60, W, PAGE_H - 130, id="f", leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
        full = Frame(0, 0, PAGE_W, PAGE_H, id="full", leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
        self.addPageTemplates([PageTemplate("cover", [full], onPage=self.cover_bg), PageTemplate("page", [frame], onPage=self.chrome),
                               PageTemplate("part", [frame], onPage=self.part_bg)])
        self.part = ""

    def cover_bg(self, c, _):
        c.setFillColor(NIGHT); c.rect(0, 0, PAGE_W, PAGE_H, stroke=0, fill=1)

    def part_bg(self, c, doc):
        c.setFillColor(TEAL); c.rect(0, 0, PAGE_W, PAGE_H, stroke=0, fill=1)
        self.footer(c, doc, light=True)

    def chrome(self, c, doc):
        c.setFillColor(PAPER); c.rect(0, 0, PAGE_W, PAGE_H, stroke=0, fill=1)
        c.setFillColor(HexColor("#E7DCC8"))
        for x in range(10, int(PAGE_W), 14):
            for y in range(10, int(PAGE_H), 14): c.circle(x, y, 0.45, stroke=0, fill=1)
        c.setFillColor(INK); c.setFont("Courier-Bold", 8.5)
        c.drawString(M, PAGE_H - 40, "ARKEZ INVEST · GUÍA PREMIUM")
        c.setFillColor(MAROON); c.drawRightString(PAGE_W - M, PAGE_H - 40, self.part.upper())
        c.setStrokeColor(INK); c.setLineWidth(1.6); c.line(M, PAGE_H - 48, PAGE_W - M, PAGE_H - 48)
        self.footer(c, doc)

    def footer(self, c, doc, light=False):
        c.setStrokeColor(white if light else INK); c.setLineWidth(0.8); c.line(M, 44, PAGE_W - M, 44)
        c.setFillColor(white if light else MUTED); c.setFont("Helvetica", 7.5)
        c.drawString(M, 32, NOTICE)
        c.setFont("Courier-Bold", 9); c.drawRightString(PAGE_W - M, 32, str(doc.page))

    def afterFlowable(self, f):
        if isinstance(f, Paragraph) and f.style.name == "h1":
            text = f.getPlainText()
            self.notify("TOCEntry", (0, text, self.page))


class PartMarker(Flowable):
    def __init__(self, name): super().__init__(); self.name = name
    def wrap(self, *_): return 0, 0
    def draw(self): self.canv._doctemplate.part = self.name


class Cover(Flowable):
    def wrap(self, *_): return PAGE_W, PAGE_H
    def draw(self):
        c = self.canv
        im = Image.open(ROOT / "public/brand/prisma-980.webp").convert("RGB")
        buf = io.BytesIO(); im.save(buf, "JPEG", quality=78); buf.seek(0)
        ih = PAGE_W * im.size[1] / im.size[0]
        c.drawImage(ImageReader(buf), 0, PAGE_H - ih, PAGE_W, ih)
        c.setFillColor(NIGHT); c.rect(0, 0, PAGE_W, PAGE_H - ih + 2, stroke=0, fill=1)
        c.setFillColor(MUSTARD); c.rect(0, PAGE_H - ih - 6, PAGE_W, 8, stroke=0, fill=1)
        y = PAGE_H - ih - 60
        c.setFillColor(MUSTARD); c.setFont("Courier-Bold", 11); c.drawString(M, y, "ARKEZ INVEST · TALLER ARKEZ · EDICIÓN 2027")
        c.setFillColor(white); c.setFont("Times-Bold", 44); c.drawString(M, y - 52, "Guía Premium")
        c.setFont("Times-Italic", 30); c.setFillColor(HexColor("#F1C9CF")); c.drawString(M, y - 88, "Estrategias para invertir con criterio")
        c.setFillColor(HexColor("#E9DCC6")); c.setFont("Helvetica", 12)
        for i, line in enumerate(["Para principiantes e intermedios. De tu diagnóstico a tu primera cartera,",
                                  "con las estrategias de cinco grandes inversionistas, carteras modelo educativas,",
                                  "due diligence y un plan de 90 días."]):
            c.drawString(M, y - 122 - i * 17, line)
        c.setFont("Helvetica", 8.5); c.setFillColor(HexColor("#BDB3A3"))
        c.drawString(M, 52, NOTICE); c.drawString(M, 40, "Cifras ilustrativas; los rendimientos pasados no garantizan resultados futuros.")


def part_page(story, number, title, lead, image):
    story += [NextPageTemplate("part"), PageBreak(), PartMarker(title), Spacer(1, 30),
              Paragraph(f"PARTE {number}", ParagraphStyle("pk", parent=S["kicker"], textColor=MUSTARD, fontSize=12)),
              Paragraph(title, ParagraphStyle("pt", parent=S["h1"], textColor=white, fontSize=38, leading=40)),
              Paragraph(lead, ParagraphStyle("pl", parent=S["lead"], textColor=HexColor("#E8F1F1"), fontSize=13, leading=19)),
              Spacer(1, 18), art(image, W, 16 / 10), NextPageTemplate("page"), PageBreak()]


def chapter(story, kicker, title, lead=None):
    story += [CondPageBreak(260), P(kicker, "kicker"), Paragraph(title, S["h1"])]
    if lead: story.append(P(lead, "lead"))


# ---------- content ----------
def build():
    st = [Cover(), NextPageTemplate("page"), PageBreak(), PartMarker("Cómo usar esta guía")]

    st += [P("ANTES DE EMPEZAR", "kicker"), Paragraph("Cómo usar esta guía", S["h1"]),
           P("Esta guía no te dice qué comprar. Te da un método para decidir por tu cuenta: entender tu punto de partida, conocer las "
             "herramientas, elegir una estrategia que puedas sostener y verificar antes de poner dinero. Está pensada para leerse en orden "
             "la primera vez y para consultarse por partes después.", "lead"),
           table([["Parte", "Qué resuelve", "Tiempo"],
                  ["1. Tu punto de partida", "Diagnóstico, fondo de emergencia, deudas y cuánto puedes invertir", "45 min"],
                  ["2. Cinco conceptos", "Interés compuesto, riesgo, liquidez, costos e inflación, con números", "60 min"],
                  ["3. El mapa", "24 instrumentos comparados por riesgo, liquidez y horizonte", "40 min"],
                  ["4. Cinco grandes inversionistas", "Buffett, Bogle, Graham, Lynch y Dalio: reglas, carteras y errores", "90 min"],
                  ["5. Construye tu estrategia", "Carteras modelo educativas, núcleo y satélite, tu política escrita", "60 min"],
                  ["6. Estrategias en práctica", "Aportes periódicos, rebalanceo, escaleras, ingresos y cripto", "60 min"],
                  ["7. Verifica antes de invertir", "Due diligence de 6 pasos, la prueba del 5 % mensual y unboxing", "45 min"],
                  ["8. Plan de 90 días y plantillas", "Semana a semana, diario de decisiones y revisión trimestral", "30 min"]],
                 [0.32, 0.53, 0.15]), Spacer(1, 14),
           Box([P("<b>Tres reglas de la casa.</b>", "box"), *bullets([
               "Todo ejemplo numérico está calculado y es ilustrativo. Cambia los supuestos por los tuyos en el laboratorio del taller.",
               "Cuando hablamos de un inversionista, describimos su método publicado, no una recomendación de copiar sus posiciones.",
               "Si algo de esta guía no encaja con tu situación fiscal o legal, consulta a un profesional autorizado en tu país."])],
               fill=HexColor("#FFF3D6"))]

    # PART 1
    part_page(st, 1, "Tu punto de partida", "Antes de elegir un producto hay que saber cuánto puedes invertir, por cuánto tiempo y cuánta caída puedes soportar sin vender.",
              "app/prototipos/arkez-integrado/visual-stories/escenas/ahorro.webp")
    chapter(st, "PARTE 1 · CAPÍTULO 1", "El diagnóstico en cinco preguntas",
            "Las mismas cinco preguntas del cuestionario de Arkez, con la lógica completa detrás de cada respuesta.")
    st += [table([["Pregunta", "Si respondes...", "Qué significa"],
                  ["¿Tienes 3 meses de gastos ahorrados?", "No o parcial", "Tu primera inversión es el fondo de emergencia. Sin él, una urgencia te obliga a vender en mal momento."],
                  ["¿Tienes deudas de consumo caras?", "Sí", "Pagar una tarjeta al 30 % anual es un rendimiento seguro del 30 %. Ninguna inversión prudente lo supera."],
                  ["¿Cuándo necesitas el dinero?", "Menos de 2 años", "Renta fija y liquidez. Las acciones pueden tardar años en recuperar una caída."],
                  ["¿Qué harías si cae 20 % en un mes?", "Vendería", "Tu cartera necesita más renta fija. La mejor estrategia es la que no abandonas."],
                  ["¿Qué quieres lograr primero?", "Proteger, ingresos, crecer o negocio", "Define la ruta: Protección, Ingresos, Crecimiento o Activos propios."]],
                 [0.3, 0.2, 0.5]),
           P("Horizonte y tolerancia no son lo mismo. El horizonte es un dato (cuándo necesitas el dinero); la tolerancia es un comportamiento "
             "(qué haces cuando ves pérdidas). Si tienes 30 años de horizonte pero vendes en cada caída, tu horizonte real es de semanas.", "body"),
           Paragraph("Tu número de partida", S["h2"]),
           P("Calcula estas cuatro cifras antes de seguir. Escríbelas en la plantilla del final.", "body"),
           *bullets(["<b>Gasto mensual esencial:</b> vivienda, comida, transporte, salud, deudas mínimas.",
                     "<b>Fondo de emergencia objetivo:</b> gasto esencial por 3 (empleo estable) a 6 meses (independiente o ingresos variables).",
                     "<b>Capacidad de aporte mensual:</b> ingreso neto menos gasto total. Si es negativa, el plan empieza por el presupuesto.",
                     "<b>Capital inicial invertible:</b> lo que te queda después del fondo de emergencia y de pagar deudas caras."])]
    chapter(st, "PARTE 1 · CAPÍTULO 2", "Ordena la base: colchón y deudas")
    debts = [("Tarjeta de crédito", 0.30), ("Crédito de libre inversión", 0.22), ("Crédito de vehículo", 0.15), ("Hipoteca", 0.11)]
    st += [P("El orden importa más que el producto. Con 1.000 dólares de excedente, compara pagar una deuda contra invertirlos un año:", "body"),
           Bars([(n, r, f"{pct(r, 0)} anual que dejas de pagar") for n, r in debts] + [("Inversión prudente (supuesto)", 0.07, "7 % anual esperado, no garantizado")],
                color=[MAROON, MAROON, MUSTARD, MUSTARD, TEAL], maxv=0.32, label_w=170), Spacer(1, 8),
           Box([P("<b>Regla práctica.</b> Paga primero toda deuda cuya tasa supere el rendimiento que esperas de tus inversiones. "
                  "Las hipotecas de tasa baja pueden convivir con la inversión; las tarjetas, no.", "box")]),
           Paragraph("Dónde guardar el fondo de emergencia", S["h2"]),
           table([["Opción", "Ventaja", "Cuidado"],
                  ["Cuenta de alto rendimiento", "Disponible el mismo día", "La tasa promocional baja con el tiempo"],
                  ["FIC del mercado monetario", "Rinde cerca de la tasa de corto plazo", "Puede tardar 1 a 2 días hábiles en devolver"],
                  ["CDT corto escalonado", "Tasa fija conocida", "Solo una parte: el resto debe estar disponible"]], [0.3, 0.35, 0.35]),
           P("No pongas el fondo de emergencia en acciones ni cripto: el día que lo necesites puede valer 30 % menos.", "body")]

    # PART 2
    part_page(st, 2, "Cinco conceptos que lo explican todo", "Con estos cinco conceptos puedes leer la ficha de cualquier producto y detectar lo que no te dicen.",
              "app/prototipos/arkez-integrado/illustrations/compuesto.webp")
    chapter(st, "PARTE 2 · CONCEPTO 1", "Interés compuesto: el tiempo hace el trabajo pesado",
            "Ganas rendimientos sobre tus rendimientos. Al principio parece lento; después de 15 o 20 años domina el resultado.")
    rows = [["Aporte mensual de USD 200", "10 años", "20 años", "30 años"]]
    for r in (0.04, 0.07, 0.10):
        rows.append([f"Rendimiento anual {pct(r, 0)}"] + [money(fv_monthly(200, r, y)) for y in (10, 20, 30)])
    rows.append(["Solo lo aportado"] + [money(200 * 12 * y) for y in (10, 20, 30)])
    st += [table(rows, [0.34, 0.22, 0.22, 0.22]), Spacer(1, 8)]
    g30 = fv_monthly(200, 0.07, 30); g20 = fv_monthly(200, 0.07, 20)
    st += [Bars([(f"Año {y}", fv_monthly(200, 0.07, y), money(fv_monthly(200, 0.07, y))) for y in (5, 10, 15, 20, 25, 30)], color=TEAL, label_w=60), Spacer(1, 6),
           P(f"Al 7 % anual, la mitad del valor final a 30 años ({money(g30)}) se construye en los últimos diez: a los 20 años llevas {money(g20)}. "
             "Empezar cinco años antes vale más que encontrar el mejor producto.", "body")]
    chapter(st, "PARTE 2 · CONCEPTO 2", "Riesgo: cuánto puede caer y cuánto tarda en volver")
    falls = [("S&P 500 · 2000-2002", -0.49), ("Nasdaq · 2000-2002", -0.78), ("S&P 500 · 2007-2009", -0.57), ("S&P 500 · febrero-marzo 2020", -0.34),
             ("S&P 500 · 2022", -0.25), ("Bitcoin · 2021-2022", -0.77)]
    st += [P("El riesgo no es una idea abstracta: es la caída máxima desde un pico (drawdown). Estas son caídas históricas aproximadas, de pico a piso:", "body"),
           Bars([(n, v, pct(v, 0)) for n, v in falls], color=MAROON, label_w=170, maxv=0.8), Spacer(1, 6),
           P("Una caída exige una subida mayor para recuperarse, porque la subida parte de una base más pequeña:", "body"),
           table([["Si cae", "Necesita subir", "Años a 7 % anual"]] + [[pct(-d, 0), pct(1 / (1 - d) - 1, 0), f"{math.log(1 / (1 - d)) / math.log(1.07):.1f}".replace('.', ',')] for d in (0.1, 0.2, 0.3, 0.5, 0.8)],
                 [0.33, 0.33, 0.34]),
           Box([P("<b>Tamaño de posición.</b> Si una sola inversión puede ir a cero, que no pese más de lo que aceptas perder por completo. "
                  "Mientras aprendes, 5 % a 10 % por acción individual y 5 % total en cripto son límites usados por muchos inversionistas prudentes.", "box")])]
    chapter(st, "PARTE 2 · CONCEPTO 3 Y 4", "Liquidez y costos")
    fee = [(f"Costo {pct(f, 1)} anual", fv_monthly(0, 0, 1) + 100000 * (1.07 - f) ** 30) for f in (0.0, 0.002, 0.01, 0.02)]
    st += [P("<b>Liquidez</b> es cuánto tardas en convertir la inversión en efectivo sin perder valor. Un ETF se vende en segundos; un inmueble, en meses; "
             "una startup, quizá nunca antes de su venta. Más rendimiento esperado suele pagar menos liquidez.", "body"),
           P("<b>Costos.</b> USD 100.000 durante 30 años con un rendimiento bruto de 7 % anual, según la comisión total que pagues:", "body"),
           Bars([(n, v, money(v)) for n, v in fee], color=[TEAL, TEAL, MUSTARD, MAROON], label_w=120), Spacer(1, 6),
           P(f"Un costo de 1 % anual se lleva {pct(1 - fee[2][1] / fee[0][1], 0)} del resultado final; uno de 2 %, {pct(1 - fee[3][1] / fee[0][1], 0)}. "
             "Revisa siempre el costo total: comisión de administración, de compra y venta, custodia, diferencial cambiario e impuestos.", "body")]
    chapter(st, "PARTE 2 · CONCEPTO 5", "Inflación: el rendimiento que importa es el real")
    st += [P("Rentabilidad real = (1 + rentabilidad nominal) / (1 + inflación) - 1. Si tu CDT paga 10 % y la inflación es 7 %, tu poder de compra crece "
             f"{pct(1.10 / 1.07 - 1, 1)}, no 3 %. Y si inviertes en otra moneda, súmale el efecto de la tasa de cambio.", "body"),
           table([["Rendimiento nominal", "Inflación", "Rendimiento real"]] + [[pct(n, 0), pct(i, 0), pct((1 + n) / (1 + i) - 1, 1)] for n, i in ((0.10, 0.07), (0.08, 0.05), (0.05, 0.06), (0.12, 0.04))],
                 [0.34, 0.33, 0.33]), Spacer(1, 10), art("app/prototipos/arkez-integrado/visual-stories/escenas/precio.webp", W * 0.62)]

    # PART 3
    part_page(st, 3, "El mapa de instrumentos", "Veinticuatro formas de invertir en una sola tabla, para comparar antes de profundizar en el mapa del sitio.",
              "components/arkez-experience/prisma.webp")
    chapter(st, "PARTE 3", "Todos los instrumentos, comparados")
    inst = [["Instrumento", "Riesgo 1-5", "Liquidez", "Horizonte", "Cómo ganas"],
            ["Cuenta de alto rendimiento", "1", "Alta", "Días", "Intereses"], ["CDT", "1", "Baja", "1-24 meses", "Tasa pactada"],
            ["Bonos y TES", "2", "Media", "1-30 años", "Cupones y precio"], ["FIC", "2", "Alta", "Desde 1 mes", "Valor de la unidad"],
            ["Fondos mutuos y ETF", "3", "Alta", "5+ años", "Canasta de activos"], ["Pensiones voluntarias", "2", "Media", "Largo", "Portafolio y beneficio tributario"],
            ["Acciones", "4", "Alta", "5+ años", "Dividendos y valorización"], ["Finca raíz directa", "3", "Baja", "10+ años", "Arriendo neto y valorización"],
            ["REIT y fondos inmobiliarios", "3", "Media", "5+ años", "Distribuciones"], ["Fiducia y trust", "1", "Media", "Contrato", "Protección, no rendimiento"],
            ["Seguros con ahorro en USD", "2", "Baja", "10+ años", "Valor de rescate"], ["Startups", "5", "Baja", "7-10 años", "Venta de la empresa"],
            ["Venture capital y PE", "5", "Baja", "10+ años", "Distribuciones del fondo"], ["Préstamos privados", "4", "Baja", "6 m-5 años", "Intereses"],
            ["Crowdfunding", "4", "Baja", "2-7 años", "Intereses o participación"], ["Semovientes", "4", "Baja", "12-24 meses", "Engorde y venta"],
            ["Agricultura", "4", "Baja", "2-10 años", "Cosechas y tierra"], ["Bitcoin y cripto", "5", "Alta", "5+ años", "Precio"],
            ["Stablecoins", "3", "Alta", "Corto", "Préstamo a terceros"], ["DeFi", "5", "Media", "Variable", "Comisiones y tokens"],
            ["Tienda online propia", "3", "Baja", "1-3 años", "Margen por venta"], ["Amazon y Mercado Libre", "3", "Baja", "1-3 años", "Margen por venta"],
            ["Opciones", "5", "Alta", "Días-meses", "Primas o valorización"], ["Futuros y CFD", "5", "Alta", "Días-meses", "Diferencia de precio"]]
    st += [table(inst, [0.3, 0.12, 0.13, 0.17, 0.28]), Spacer(1, 8),
           Box([P("<b>Cómo leer la tabla.</b> Ninguna fila es mejor que otra. Una buena cartera combina filas de riesgo bajo (para lo que vas a necesitar) "
                  "con filas de mayor riesgo (para lo que puede esperar). Opciones, futuros y DeFi exigen formación específica antes de usar dinero real. "
                  "Cada fila tiene su ficha completa en el mapa de inversiones de Arkez.", "box")])]

    # PART 4
    part_page(st, 4, "Cinco grandes inversionistas", "Cinco métodos probados durante décadas. No para copiar sus posiciones, sino para entender qué regla te sirve a ti.",
              "app/prototipos/arkez-integrado/illustrations/dos-lentes.webp")
    investors = [
        ("Warren Buffett", "Calidad a precio razonable, por décadas", "app/prototipos/arkez-integrado/illustrations/fabrica.webp",
         "Presidente de Berkshire Hathaway desde 1965. Empezó como discípulo de Benjamin Graham comprando empresas muy baratas y, con Charlie Munger, "
         "pasó a comprar negocios excelentes a precios razonables y mantenerlos por décadas.",
         ["Círculo de competencia: invierte solo en negocios que puedes explicar.", "Ventaja duradera (foso): marca, costos bajos, redes o regulación que protegen las utilidades.",
          "Administradores honestos y capaces, que asignan bien el capital.", "Precio razonable frente al flujo de caja que el negocio generará.",
          "Paciencia: comprar poco y mantener mucho tiempo; evitar deuda personal para invertir."],
         ["Retorno sobre el capital (ROE, ROIC) alto y estable", "Deuda moderada", "Flujo de caja libre creciente", "Márgenes estables en crisis"],
         "En su carta a los accionistas de 2013 explicó la instrucción para el dinero que dejará a su esposa: 90 % en un fondo índice del S&P 500 de muy bajo costo "
         "y 10 % en bonos de gobierno de corto plazo. Para quien no analiza empresas, su propio consejo es indexar.",
         "Aplicarlo sin el análisis: comprar 'empresas Buffett' por su nombre, sin estudiar el precio pagado.",
         "Te gusta estudiar negocios y puedes mantener una acción 10 años sin mirar el precio cada día."),
        ("John Bogle", "Fondos índice de bajo costo", "app/prototipos/arkez-integrado/illustrations/canastas.webp",
         "Fundó Vanguard en 1975 y lanzó el primer fondo índice para inversionistas individuales en 1976. Su idea: como grupo, los inversionistas obtienen "
         "el rendimiento del mercado menos los costos, así que el que paga menos se queda con más.",
         ["Compra el mercado completo con un fondo índice amplio.", "Minimiza costos: comisión, rotación e impuestos.", "Asigna entre acciones y bonos según tu edad y tolerancia.",
          "Mantén el rumbo: no intentes adivinar el mejor momento para entrar o salir.", "Simplicidad: pocos fondos, aportes periódicos, rebalanceo ocasional."],
         ["Costo total anual (TER)", "Amplitud del índice", "Error de seguimiento", "Proporción acciones/bonos"],
         "Cartera de tres fondos (popularizada por sus seguidores): acciones del mercado local o de EE. UU., acciones internacionales y bonos. "
         "Una regla de partida que él mencionaba: un porcentaje en bonos cercano a tu edad, ajustado a tu tolerancia.",
         "Abandonar el índice tras dos años malos, o llenar la cartera de diez ETF que repiten las mismas empresas.",
         "Tienes poco tiempo, quieres algo simple y aceptas el promedio del mercado como meta."),
        ("Benjamin Graham", "Margen de seguridad", "app/prototipos/arkez-integrado/illustrations/balance.webp",
         "Profesor y gestor, autor de Security Analysis (1934, con David Dodd) y El inversor inteligente (1949). Fundó el análisis de valor: "
         "estimar lo que vale un negocio y comprarlo claramente por debajo.",
         ["Margen de seguridad: paga bastante menos que el valor estimado para cubrir tus errores.", "El señor Mercado: el precio diario es una oferta, no una orden; úsalo, no lo sigas.",
          "Inversionista defensivo: entre 25 % y 75 % en acciones, el resto en bonos, y rebalancear.", "Diversificar entre muchas empresas grandes y con historial de dividendos.",
          "Distinguir inversión (análisis, seguridad del capital, rendimiento adecuado) de especulación."],
         ["P/E bajo (él sugería menos de 15)", "Precio/valor en libros moderado (menos de 1,5)", "Varios años seguidos de utilidades y dividendos", "Activo corriente al menos el doble del pasivo corriente"],
         "Para el inversionista defensivo: mitad acciones de empresas grandes y sólidas, mitad bonos de alta calidad, rebalanceando cuando la mezcla se desvía.",
         "Comprar cualquier acción barata: a veces lo barato refleja un negocio en declive (trampa de valor).",
         "Eres prudente, te gustan los números y aceptas ir contra la opinión general."),
        ("Peter Lynch", "Crecimiento a precio razonable", "app/prototipos/arkez-integrado/illustrations/titulares.webp",
         "Dirigió el fondo Magellan de Fidelity entre 1977 y 1990, con un rendimiento promedio cercano a 29 % anual según Fidelity. "
         "Autor de Un paso adelante de Wall Street (1989).",
         ["Invierte en lo que conoces: observa los productos que usas y las tiendas que se llenan.", "Clasifica cada empresa: crecimiento lento, sólida, crecimiento rápido, cíclica, en recuperación o con activos ocultos.",
          "Compara crecimiento y precio con el PEG (P/E dividido por crecimiento anual).", "Escribe la historia en dos minutos: por qué la compras y qué la haría crecer.",
          "Revisa la historia cada trimestre; vende cuando la historia cambia, no cuando el precio baja."],
         ["PEG cerca de 1 o menos", "Crecimiento de utilidades sostenido", "Deuda baja", "Inventarios que no crecen más rápido que las ventas"],
         "Muchas posiciones pequeñas y una revisión constante. Lynch tenía cientos de acciones; un individuo puede aplicar la idea con 10 a 20 empresas bien seguidas.",
         "Comprar lo que conoces sin revisar los números, o confundir un buen producto con una buena acción a cualquier precio.",
         "Te da curiosidad cómo ganan dinero las empresas que ves a diario y vas a seguir sus resultados."),
        ("Ray Dalio", "Equilibrio entre escenarios", "app/prototipos/arkez-integrado/illustrations/tormenta.webp",
         "Fundó Bridgewater Associates en 1975. En 1996 creó la estrategia All Weather para un fideicomiso familiar: una cartera que debía comportarse "
         "razonablemente en cualquier entorno económico.",
         ["Hay cuatro entornos: crecimiento mayor o menor al esperado, inflación mayor o menor a la esperada.", "Cada activo gana en un entorno distinto: acciones con crecimiento, bonos con deflación, oro y materias primas con inflación.",
          "Equilibra el riesgo, no el dinero: los activos más volátiles pesan menos.", "Diversifica entre fuentes de retorno no correlacionadas.", "Acepta que no sabes qué entorno viene."],
         ["Volatilidad de cada activo", "Correlación entre activos", "Exposición a inflación", "Caída máxima de la cartera"],
         "Versión simplificada difundida para individuos: 30 % acciones, 40 % bonos de largo plazo, 15 % bonos intermedios, 7,5 % oro y 7,5 % materias primas.",
         "Copiar porcentajes sin entender que dependen de bonos largos, muy sensibles a subidas de tasas como en 2022.",
         "Priorizas caídas pequeñas y una experiencia estable sobre la máxima rentabilidad."),
    ]
    apply = {
        "Warren Buffett": (["Haz una lista de 10 negocios que entiendas por tu trabajo o consumo.", "Descarta los que tengan deuda alta o utilidades erráticas en 10 años.",
                            "Para los que quedan, escribe en un párrafo cuál es su foso y qué lo destruiría.", "Compra solo si el precio deja margen frente a tu estimación; si no, espera en el núcleo indexado."],
                           "Revisas el precio cada día o vendes cuando cae 15 %."),
        "John Bogle": (["Elige un ETF o fondo de acciones globales y uno de bonos, con costo total menor a 0,25 %.", "Fija la mezcla (por ejemplo 80/20) y el día del aporte.",
                        "Automatiza el aporte y no mires el saldo más de una vez al mes.", "Una vez al año, rebalancea con los aportes nuevos."],
                       "Necesitas sentir que le ganas al mercado para mantener la motivación."),
        "Benjamin Graham": (["Filtra empresas grandes con P/E menor a 15 y P/VL menor a 1,5 (o producto de ambos menor a 22,5).", "Exige 10 años de utilidades positivas y dividendos ininterrumpidos.",
                             "Reparte entre 10 y 30 empresas para que un error no pese.", "Mantén la mitad en bonos de alta calidad y rebalancea entre 25 % y 75 %."],
                            "Te incomoda comprar lo que nadie quiere o ver que lo barato sigue bajando un año."),
        "Peter Lynch": (["Anota productos o servicios que crecen a tu alrededor.", "Verifica que la empresa que cotiza gane dinero con eso y cuánto pesa en sus ventas.",
                         "Clasifícala en una de sus seis categorías y calcula el PEG.", "Escribe la historia en dos minutos y una fecha de revisión trimestral."],
                        "No vas a leer los resultados trimestrales de cada empresa que compres."),
        "Ray Dalio": (["Separa tus activos por el entorno en que ganan: crecimiento, deflación, inflación.", "Da menos peso a lo más volátil (acciones, cripto) y más a lo estable.",
                       "Usa ETF líquidos de bonos, oro y materias primas en lugar de productos complejos.", "Mide la caída máxima de la mezcla en 2008, 2020 y 2022 antes de usarla."],
                      "Buscas el máximo crecimiento en 30 años y toleras caídas grandes."),
    }
    for k, (name, style, img, bio, rules, metrics, portfolio, mistake, fits) in enumerate(investors):
        steps, notyou = apply[name]
        st += ([PageBreak()] if k else []) + [P("PARTE 4 · ESTRATEGIA", "kicker"), Paragraph(name, S["h1"]), P(f"<i>{style}</i>", "quote"),
               Table([[art(img, W * 0.42), [P(bio, "body"), P("<b>Encaja contigo si:</b> " + fits, "body"), P("<b>Lo que mira en los números:</b> " + "; ".join(m[0].lower() + m[1:] for m in metrics) + ".", "body")]]], colWidths=[W * 0.46, W * 0.54],
                     style=[("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0)]),
               Paragraph("Las reglas", S["h2"]), *bullets(rules),
               Table([[Box([P("<b>Cómo se ve en una cartera.</b> " + portfolio, "box")], fill=HexColor("#E3F0F0"), width=W * 0.48),
                       Box([P("<b>Error frecuente al imitarlo.</b> " + mistake, "box")], fill=HexColor("#F8E1E1"), shadow=MAROON, width=W * 0.48)]],
                     colWidths=[W * 0.5, W * 0.5], style=[("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-1, -1), 0)]),
               Spacer(1, 6), KeepTogether([Paragraph("Aplícalo en cuatro pasos", S["h2"]),
                                           table([[str(i + 1), t] for i, t in enumerate(steps)], [0.08, 0.92], head=False),
                                           Spacer(1, 6), P("<b>No es para ti si:</b> " + notyou, "body")])]
    st += [PageBreak(), P("PARTE 4 · COMPARACIÓN", "kicker"), Paragraph("Los cinco, lado a lado", S["h1"]),
           table([["", "Buffett", "Bogle", "Graham", "Lynch", "Dalio"],
                  ["Idea central", "Negocios excelentes", "Comprar el mercado", "Margen de seguridad", "Crecimiento a buen precio", "Equilibrio de riesgos"],
                  ["Tiempo semanal", "Alto", "Mínimo", "Medio", "Alto", "Bajo"],
                  ["Nº de posiciones", "Pocas, concentradas", "1 a 3 fondos", "Muchas", "Muchas", "4 a 6 clases de activo"],
                  ["Caídas", "Como el mercado o más", "Como el mercado", "Menores con bonos", "Como el mercado o más", "Menores"],
                  ["Habilidad clave", "Valorar negocios", "Disciplina", "Contabilidad", "Seguimiento", "Entender macro"],
                  ["Mayor riesgo", "Error de análisis", "Abandonar el plan", "Trampa de valor", "Pagar caro", "Subida de tasas"],
                  ["Para quién", "Analista paciente", "Ocupado y disciplinado", "Prudente numérico", "Curioso y constante", "Sensible a caídas"]],
                 [0.16, 0.168, 0.168, 0.168, 0.168, 0.168], bold_first=True), Spacer(1, 10),
           Paragraph("Combinar sin contradecirse", S["h2"]),
           P("Muchos inversionistas combinan un núcleo pasivo al estilo Bogle (70 % a 90 % de la cartera) con un satélite activo al estilo Buffett o Lynch "
             "(10 % a 30 %). El núcleo asegura el promedio del mercado; el satélite te permite aplicar tu análisis sin arriesgar todo el plan. "
             "Si te preocupan las caídas, la idea de Dalio se aplica añadiendo activos que se comportan distinto (bonos, oro) al núcleo.", "body"),
           Paragraph("Elige o arma la tuya en tres preguntas", S["h2"]),
           table([["Pregunta", "Si respondes…", "Punto de partida"],
                  ["¿Cuántas horas a la semana darás a tus inversiones?", "Menos de 1", "Bogle puro (núcleo 100 %)"],
                  ["", "1 a 5", "Bogle + satélite Graham o Lynch de 10 %"],
                  ["", "Más de 5", "Bogle + satélite Buffett o Lynch de hasta 30 %"],
                  ["¿Qué caída soportas sin vender?", "Menos de 15 %", "Añade la lógica de Dalio: más bonos y oro"],
                  ["", "20 % a 35 %", "Mezcla 60/40 a 80/20"],
                  ["¿Te gusta leer estados financieros?", "Sí", "Graham (precio) o Buffett (calidad)"],
                  ["", "No", "Quédate en el núcleo; el satélite no compensa"]], [0.42, 0.2, 0.38], zebra=False),
           P("Tu estrategia propia es la combinación de tus tres respuestas, escrita en la política de inversión de la Parte 5.", "small")]

    # PART 5
    part_page(st, 5, "Construye tu estrategia", "Carteras modelo educativas para ver cómo se combinan los instrumentos, y la política escrita que convierte una idea en un plan.",
              "app/prototipos/arkez-integrado/visual-stories/escenas/fondos.webp")
    chapter(st, "PARTE 5 · CAPÍTULO 1", "Siete carteras modelo, para estudiar",
            "Ilustrativas, no recomendaciones. Sirven para entender cómo cambia el riesgo según la mezcla. Adapta instrumentos a tu país y moneda.")
    models = [
        ("Conservadora", [("Acciones globales", 0.20), ("Renta fija", 0.60), ("Liquidez", 0.20)], "Prioriza estabilidad. Caídas esperadas moderadas; rendimiento cercano a la renta fija."),
        ("Balanceada 60/40", [("Acciones globales", 0.60), ("Bonos", 0.40)], "La referencia clásica. En 2022 cayó a la vez en acciones y bonos: ninguna mezcla protege de todo."),
        ("Crecimiento", [("Acciones globales", 0.80), ("Bonos", 0.20)], "Para horizontes largos y tolerancia alta. Caídas de 30 % o más son posibles."),
        ("Tres fondos (Bogle)", [("Acciones EE. UU.", 0.50), ("Acciones internacionales", 0.30), ("Bonos", 0.20)], "Simple, barata y diversificada. Se ajusta moviendo el peso de bonos."),
        ("90/10 (Buffett 2013)", [("Índice S&P 500", 0.90), ("Bonos corto plazo", 0.10)], "Máxima simplicidad. Concentrada en EE. UU. y con caídas como las del índice."),
        ("Todo tiempo (Dalio, simplificada)", [("Acciones", 0.30), ("Bonos largos", 0.40), ("Bonos intermedios", 0.15), ("Oro", 0.075), ("Materias primas", 0.075)],
         "Busca caídas menores. Sensible a subidas de tasas por el peso en bonos largos."),
        ("Ingresos", [("Escalera CDT y bonos", 0.40), ("Acciones de dividendos", 0.25), ("REIT", 0.20), ("Liquidez", 0.15)],
         "Flujo periódico. Revisa que dividendos y distribuciones estén cubiertos por utilidades y FFO."),
    ]
    for name, parts, note in models:
        st.append(KeepTogether([Paragraph(name, S["h3"]), Allocation(parts), P(note, "small"), Spacer(1, 6)]))
    chapter(st, "PARTE 5 · CAPÍTULO 2", "Núcleo y satélite")
    st += [P("Divide la cartera en dos partes con reglas distintas:", "body"),
           table([["", "Núcleo", "Satélite"], ["Peso", "70 % a 90 %", "10 % a 30 %"], ["Instrumentos", "ETF amplios, bonos, CDT", "Acciones elegidas, REIT, cripto, temáticos"],
                  ["Decisiones", "Una vez al año: rebalancear", "Con tesis escrita y revisión trimestral"], ["Objetivo", "El promedio del mercado al menor costo", "Aprender y buscar un extra acotado"],
                  ["Si sale mal", "Esperas: es el mercado completo", "La pérdida máxima está limitada por su peso"]], [0.22, 0.39, 0.39]), Spacer(1, 10),
           Paragraph("Tu política de inversión en una página", S["h2"]),
           P("Escribir tus reglas antes de invertir es la herramienta más efectiva contra el pánico y la euforia. Completa la plantilla de la Parte 8:", "body"),
           *bullets(["<b>Objetivo y fecha:</b> para qué es el dinero y cuándo lo necesitas.", "<b>Mezcla objetivo:</b> porcentajes por clase de activo y bandas de tolerancia (por ejemplo, más o menos 5 puntos).",
                     "<b>Instrumentos permitidos y prohibidos:</b> qué sí y qué no vas a usar.", "<b>Aporte:</b> monto y día del mes.",
                     "<b>Rebalanceo:</b> cuándo y cómo.", "<b>Qué harás en una caída de 20 %:</b> escrito hoy, con la cabeza fría."])]

    chapter(st, "PARTE 5 · CAPÍTULO 3", "Tres casos de estudio",
            "Personas ficticias con números realistas para ver el método completo. Cambia las cifras por las tuyas.")
    cases = [
        ("Ana, 28 años · Ruta Crecimiento", "Ingreso neto USD 1.800, gasto esencial USD 1.100, sin deudas caras, fondo de emergencia de 2 meses.",
         ["Le sobran USD 700 al mes. Completa el colchón a 4 meses (USD 4.400): le faltan USD 2.200, que cubre con USD 400 al mes en unos 6 meses.", "Política: 80 % acciones globales en ETF, 20 % bonos; aporte de USD 300 el día 5 de cada mes desde el primer mes (400 + 300 = 700).",
          "Satélite de 10 % para 3 acciones que estudia con el método Lynch; ninguna supera 4 %.", "Rebalanceo anual en enero, con aportes."],
         lambda: f"Si mantiene USD 300 al mes por 30 años a un 7 % anual supuesto, llegaría a {money(fv_monthly(300, 0.07, 30))} habiendo aportado {money(300 * 360)}."),
        ("Carlos, 45 años · Ruta Ingresos", "Capital de USD 150.000, quiere un ingreso mensual sin vender activos, tolerancia media.",
         ["Escalera de CDT y bonos con 40 % (USD 60.000) a 6, 12, 18, 24 y 30 meses.", "25 % en ETF de dividendos y 20 % en REIT, revisando razón de pago y FFO cada trimestre.",
          "15 % en liquidez para dos años de gastos extraordinarios.", "Due diligence completa de cada intermediario antes de mover el dinero."],
         lambda: f"Con un rendimiento en efectivo supuesto de 5 % anual, la cartera generaría cerca de {money(150000 * 0.05 / 12)} al mes antes de impuestos, sin vender capital."),
        ("Lucía, 35 años · Ruta Activos propios", "Ahorro de USD 20.000 y experiencia en ventas; quiere un negocio en línea además de invertir.",
         ["Separa USD 5.000 para validar una tienda: 20 ventas reales antes de comprar inventario grande.", "Hace la cuenta por unidad en Mercado Libre con todas las tarifas vigentes antes del primer lote.",
          "Invierte USD 12.000 en núcleo indexado 60/40 y mantiene USD 3.000 de colchón adicional.", "Si el negocio valida, reinvierte utilidades en inventario; si no, lo cierra con pérdida acotada."],
         lambda: f"Su pérdida máxima en el negocio queda limitada a USD 5.000 ({pct(5000 / 20000, 0)} del ahorro), decidida de antemano."),
    ]
    for title, situation, plan_items, result in cases:
        st += [KeepTogether([Paragraph(title, S["h2"]), P("<b>Situación.</b> " + situation, "body"), *bullets(plan_items[:2])]), KeepTogether([*bullets(plan_items[2:]),
               Box([P("<b>Los números.</b> " + result(), "box")], fill=HexColor("#E3F0F0"))]), Spacer(1, 6)]
    st += [Paragraph("Los tres casos, lado a lado", S["h2"]),
           table([["", "Ana", "Carlos", "Lucía"],
                  ["Prioridad", "Crecer a 30 años", "Ingreso mensual hoy", "Construir un activo propio"],
                  ["Primer paso", "Completar el colchón", "Due diligence de intermediarios", "Validar con USD 5.000"],
                  ["Núcleo", "ETF 80/20", "Escalera CDT y bonos", "Indexado 60/40"],
                  ["Satélite", "3 acciones (10 %)", "REIT y dividendos", "La tienda en línea"],
                  ["Riesgo que acepta", "Caídas de 30 % en papel", "Recortes de dividendos", "Perder USD 5.000"],
                  ["Revisión", "Anual + trimestral del satélite", "Trimestral (FFO, razón de pago)", "Mensual del negocio"]],
                 [0.19, 0.27, 0.27, 0.27]),
           P("Lo que comparten: base primero, reglas escritas, pérdida máxima decidida de antemano y una fecha fija de revisión.", "body")]

    # PART 6
    part_page(st, 6, "Estrategias en práctica", "Las técnicas que convierten una estrategia en hábitos: cómo aportar, cómo rebalancear y cómo generar ingresos sin comerse el capital.",
              "app/prototipos/arkez-integrado/illustrations/frecuencia.webp")
    chapter(st, "PARTE 6 · TÉCNICA 1", "Aportes periódicos (promedio de costo)")
    prices = [100, 80, 60, 70, 90, 110]
    units = [200 / p for p in prices]
    avg_cost = 200 * len(prices) / sum(units)
    st += [P("Inviertes la misma cantidad cada mes sin importar el precio. Compras más unidades cuando está barato y menos cuando está caro.", "body"),
           table([["Mes", "Precio", "Aporte", "Unidades compradas"]] + [[str(i + 1), money(p), money(200), f"{u:.2f}".replace(".", ",")] for i, (p, u) in enumerate(zip(prices, units))]
                 + [["Total", "", money(200 * len(prices)), f"{sum(units):.2f}".replace(".", ",")]], [0.2, 0.25, 0.25, 0.3]),
           P(f"Costo promedio por unidad: {money(avg_cost, 2)}, menor que el precio promedio del periodo ({money(sum(prices) / len(prices), 2)}). "
             f"Al final, con el precio en 110, la posición vale {money(sum(units) * 110)} frente a {money(1200)} aportados. "
             "No garantiza ganancias: si el precio baja y no se recupera, también pierdes. Su valor real es quitarte la decisión de cuándo entrar.", "body")]
    chapter(st, "PARTE 6 · TÉCNICA 2", "Rebalanceo")
    st += [P("Con el tiempo, lo que más sube pesa más y tu riesgo cambia sin que lo decidas. Rebalancear es volver a la mezcla objetivo.", "body"),
           table([["", "Objetivo", "Tras un año fuerte en acciones", "Acción"], ["Acciones", "60 %", "70 %", "Vender 10 puntos o aportar solo a bonos"],
                  ["Bonos", "40 %", "30 %", "Comprar 10 puntos"]], [0.2, 0.2, 0.3, 0.3]),
           *bullets(["<b>Por calendario:</b> una vez al año, el mismo mes.", "<b>Por bandas:</b> cuando una clase se desvía más de 5 puntos.",
                     "<b>Con aportes:</b> dirige el dinero nuevo a lo que quedó por debajo; evita vender y pagar impuestos."])]
    chapter(st, "PARTE 6 · TÉCNICA 3", "Escalera de CDT o bonos")
    st += [P("Divide el monto en partes con vencimientos escalonados. Cada vez que una vence, la reinviertes al plazo más largo de la escalera.", "body"),
           table([["Tramo", "Monto", "Vence", "Al vencer"]] + [[str(i), money(2000), f"Mes {i * 6}", "Reinvertir a 30 meses o usar"] for i in range(1, 6)], [0.15, 0.25, 0.25, 0.35]),
           P("Ventajas: liquidez cada seis meses y menos riesgo de reinvertir todo cuando las tasas están bajas.", "body")]
    chapter(st, "PARTE 6 · TÉCNICA 4", "Ingresos sin comerse el capital")
    st += [P("Para vivir de los rendimientos, el ingreso debe salir de utilidades reales, no de devolverte tu propio dinero.", "body"),
           table([["Fuente", "Qué revisar", "Señal sana", "Señal de alerta"],
                  ["Dividendos", "Razón de pago (dividendo / utilidad)", "Menos de 60 % a 70 %", "Más de 100 % o pagado con deuda"],
                  ["REIT", "Distribución / FFO", "Menos de 90 %", "Distribuye más que el FFO"],
                  ["Bonos y CDT", "Calificación del emisor", "Grado de inversión", "Tasa muy por encima del mercado"],
                  ["Retiros de cartera", "Tasa de retiro anual", "3 % a 4 % del valor", "Retiros fijos altos en años malos"]], [0.18, 0.3, 0.24, 0.28]),
           P("La regla del 4 %, del estudio de William Bengen (1994), muestra que retirar 4 % del valor inicial ajustado por inflación sostuvo carteras "
             "balanceadas de EE. UU. por 30 años en la historia que analizó. Es una referencia, no una garantía, y depende del país y del periodo.", "body"),
           Box([P(f"<b>Para tu meta.</b> Con la regla del 4 %, un ingreso pasivo de USD 4.000 al mes (48.000 al año) requiere cerca de {money(48000 / 0.04)} invertidos. "
                  "Esa es la cifra realista detrás de 'vivir de las inversiones'.", "box")], fill=HexColor("#FFF3D6"))]
    chapter(st, "PARTE 6 · TÉCNICA 5", "Cripto con reglas")
    st += [*bullets(["<b>Peso máximo:</b> un porcentaje que aceptes ver caer 80 % (muchos usan entre 1 % y 5 % de la cartera).",
                     "<b>Custodia:</b> aprende a retirar a una billetera propia y guarda la frase de recuperación fuera de línea.",
                     "<b>Exchange:</b> regulado donde operas, con prueba de reservas publicada.", "<b>Rendimientos:</b> si te ofrecen intereses, pregunta quién los paga y qué pasa si no paga.",
                     "<b>Rebalanceo:</b> si sube mucho y supera tu peso máximo, vende el exceso."]),
           Paragraph("Cuánto pesa una caída de 80 %", S["h2"]),
           P("Con una cartera de USD 20.000, el peso que eliges decide si la caída es una anécdota o un problema:", "body"),
           table([["Peso en cripto", "Monto", "Pérdida si cae 80 %", "Efecto en la cartera"]] +
                 [[pct(w, 0), money(20000 * w), money(20000 * w * 0.8), "−" + pct(w * 0.8, 1)] for w in (0.01, 0.03, 0.05, 0.10, 0.25)],
                 [0.22, 0.22, 0.28, 0.28]),
           Spacer(1, 8), art("app/prototipos/arkez-integrado/mapa/stablecoins.webp", W * 0.5)]

    # PART 7
    part_page(st, 7, "Verifica antes de invertir", "La due diligence que separa una inversión de una promesa, la prueba del 5 % mensual y el método unboxing.",
              "app/prototipos/arkez-integrado/mapa/due.webp")
    chapter(st, "PARTE 7 · CAPÍTULO 1", "La prueba del 5 % mensual")
    yearly = 1.05 ** 12 - 1
    st += [P("Las promesas de 5 % o 10 % mensual son la señal de fraude más común. Hagamos las cuentas:", "body"),
           table([["Rendimiento mensual", "Equivale al año", "USD 1.000 en 5 años", "USD 1.000 en 10 años"]] +
                 [[pct(m, 0), pct((1 + m) ** 12 - 1, 0), money(1000 * (1 + m) ** 60), money(1000 * (1 + m) ** 120)] for m in (0.01, 0.02, 0.05, 0.10)],
                 [0.22, 0.22, 0.28, 0.28]),
           P(f"Un 5 % mensual compuesto es {pct(yearly, 0)} al año. Mil dólares se convertirían en {money(1000 * 1.05 ** 120)} en diez años. "
             "Ningún negocio legítimo puede pagar eso de forma estable: lo que suele pagar esas cifras es el dinero de nuevos inversionistas (esquema Ponzi).", "body"),
           Box([P("<b>Preguntas que desarman la promesa.</b>", "box"), *bullets(["¿Qué negocio genera ese rendimiento y por qué no se financia con un banco al 15 % anual?",
                                                                             "¿Qué pasa con mi capital si el negocio pierde un mes?", "¿Puedo retirar todo mañana? Pruébalo con una parte.",
                                                                             "¿Pagan bonos por traer a otras personas?"])], fill=HexColor("#F8E1E1"), shadow=MAROON)]
    chapter(st, "PARTE 7 · CAPÍTULO 2", "Due diligence en seis pasos")
    dd = [("1. Verifica la regulación", "Busca la entidad en el listado oficial (Superintendencia Financiera en Colombia; FINRA BrokerCheck y SEC en EE. UU.; NFA para futuros). Coincidencia exacta de nombre legal y registro."),
          ("2. Revisa el modelo de negocio", "Explica en una frase de dónde sale el rendimiento. Desconfía de rentabilidades fijas altas sin riesgo, bonos por referidos y urgencia."),
          ("3. Audita finanzas y respaldo", "Estados financieros auditados por una firma independiente, custodia de tus activos separada del intermediario, trayectoria verificable."),
          ("4. Consulta listas de advertencia", "Alertas de reguladores (IOSCO I-SCAN), demandas y sanciones contra la empresa y cada directivo."),
          ("5. Entiende el tipo de activo", "Qué derecho legal recibes, en qué documento, con qué liquidez. Compáralo con la ficha del mapa."),
          ("6. Investiga la plataforma o empresa", "Razón social, dirección, fundadores, antigüedad del dominio, opiniones fuera de su sitio y un retiro de prueba.")]
    st += [table([["Paso", "Qué hacer"]] + [list(r) for r in dd], [0.32, 0.68]), Spacer(1, 8),
           P("En el sitio, la página Due diligence tiene esta lista como checklist interactiva con semáforo y enlaces a cada registro oficial.", "small")]
    chapter(st, "PARTE 7 · CAPÍTULO 3", "Unboxing: prueba con dinero real y monto pequeño")
    st += [table([["Momento", "Qué haces", "Qué anotas"], ["Día 0", "Apertura y depósito de prueba", "Verificación, mínimo, comisión"], ["Día 1", "Primer movimiento", "¿El saldo coincide?"],
                  ["Día 7", "Primer rendimiento", "¿Coincide con lo anunciado?"], ["Día 14", "Retiro parcial", "Días, costo y pasos extra"], ["Día 30", "Veredicto", "Rentabilidad neta real y soporte"]],
                 [0.18, 0.4, 0.42]),
           P("Regla de oro: no aportes más hasta completar el retiro de prueba.", "body"),
           Paragraph("Ficha de unboxing", S["h2"]),
           table([[l, ""] for l in ["Plataforma y razón social:", "Registro y regulador (enlace):", "Monto de prueba y fecha:", "Rendimiento anunciado:",
                                    "Rendimiento real a 30 días (neto):", "Días y costo del retiro:", "Soporte: tiempo de respuesta:", "Veredicto (seguir, ampliar, salir):"]],
                 [0.42, 0.58], head=False, zebra=False),
           Spacer(1, 8), art("app/prototipos/arkez-integrado/mapa/unboxing.webp", W * 0.45)]

    # PART 8
    part_page(st, 8, "Plan de 90 días y plantillas", "Lo que haces cada semana durante tres meses, y las plantillas para escribir tu plan y revisarlo.",
              "components/arkez-experience/travesia.webp")
    chapter(st, "PARTE 8 · CAPÍTULO 1", "Plan de 90 días")
    plan = [["Semanas", "Objetivo", "Tareas", "Entregable"],
            ["1-2", "Diagnóstico", "Cuestionario, gastos reales, deudas por tasa", "Tus cuatro cifras de partida"],
            ["3-4", "Base", "Abrir cuenta para el colchón; plan de pago de deudas", "Colchón en marcha"],
            ["5-6", "Conceptos y mapa", "Partes 2 y 3; simular escenarios en el laboratorio", "Lista de 3 a 5 instrumentos candidatos"],
            ["7-8", "Estrategia", "Parte 4; elegir método y cartera modelo; escribir política", "Política de inversión firmada"],
            ["9-10", "Verificación", "Due diligence del intermediario; unboxing con monto pequeño", "Cuenta abierta y retiro de prueba hecho"],
            ["11-12", "Primeros aportes", "Programar aporte mensual; diario de decisiones", "Primer aporte y registro"],
            ["13", "Revisión", "Revisión trimestral con la plantilla", "Ajustes escritos, sin cambios impulsivos"]]
    st += [table(plan, [0.13, 0.18, 0.4, 0.29])]
    chapter(st, "PARTE 8 · PLANTILLA 1", "Política de inversión")
    lines = ["Objetivo del dinero:", "Fecha en que lo necesitaré:", "Aporte mensual y día:", "Mezcla objetivo (%):", "Bandas de rebalanceo:",
             "Instrumentos que sí uso:", "Instrumentos que no uso:", "Tamaño máximo por posición:", "Qué haré si la cartera cae 20 %:", "Fecha de la próxima revisión:"]
    st += [table([[l, ""] for l in lines], [0.42, 0.58], head=False, zebra=False)]
    chapter(st, "PARTE 8 · PLANTILLA 2", "Diario de decisiones")
    st += [P("Una fila por decisión. Revísalo en cada revisión trimestral: aprenderás más de tus razones que de los resultados.", "body"),
           table([["Fecha", "Decisión", "Por qué (tesis)", "Qué me haría cambiar", "Resultado a 1 año"]] + [["", "", "", "", ""] for _ in range(7)],
                 [0.12, 0.18, 0.28, 0.24, 0.18], zebra=False)]
    chapter(st, "PARTE 8 · PLANTILLA 3", "Revisión trimestral en 30 minutos")
    st += [*bullets(["¿Mi situación cambió (ingresos, gastos, metas, fechas)?", "¿La mezcla real está dentro de las bandas? Si no, rebalancear con aportes.",
                     "¿Algún costo subió o apareció uno nuevo?", "¿La tesis de cada posición del satélite sigue vigente?",
                     "¿Hice algo que mi política no permitía? ¿Por qué?", "Rendimiento real neto del trimestre y del año, contra la inflación.", "Próxima fecha de revisión."])]
    chapter(st, "REFERENCIA", "Glosario esencial")
    gl = [("Acción", "Parte de la propiedad de una empresa."), ("Bono", "Préstamo a un gobierno o empresa, con cupones y vencimiento."),
          ("CDT", "Certificado de depósito a término de un banco."), ("Cupón", "Pago periódico de intereses de un bono."),
          ("Diversificación", "Repartir entre activos que no caen al mismo tiempo."), ("Dividendo", "Parte de las utilidades que la empresa reparte."),
          ("Drawdown", "Caída desde el máximo anterior hasta el mínimo."), ("Duración", "Sensibilidad del precio de un bono a las tasas."),
          ("ETF", "Fondo que cotiza en bolsa y replica un índice o canasta."), ("FFO", "Flujo de operaciones de un REIT; mide su capacidad de distribuir."),
          ("FIC", "Fondo de inversión colectiva administrado en Colombia."), ("Foso", "Ventaja duradera que protege las utilidades de un negocio."),
          ("Índice", "Canasta de referencia, como el S&P 500."), ("Inflación", "Aumento general de precios; reduce el poder de compra."),
          ("Liquidez", "Facilidad para convertir en efectivo sin perder valor."), ("Margen de seguridad", "Diferencia entre el valor estimado y el precio pagado."),
          ("P/E", "Precio dividido por utilidad por acción."), ("PEG", "P/E dividido por el crecimiento anual de utilidades."),
          ("Rebalanceo", "Volver a la mezcla objetivo."), ("REIT", "Empresa que posee inmuebles y reparte la mayor parte de su renta."),
          ("Rentabilidad real", "Rendimiento descontada la inflación."), ("ROE / ROIC", "Rentabilidad sobre el patrimonio / sobre el capital invertido."),
          ("Stablecoin", "Token que busca valer una moneda, como el dólar."), ("TER", "Costo total anual de un fondo."),
          ("Volatilidad", "Cuánto varía el precio; medida habitual del riesgo de corto plazo.")]
    st += [table([["Término", "Definición"]] + [list(g) for g in gl], [0.25, 0.75])]
    chapter(st, "REFERENCIA", "Fuentes")
    src = [("Berkshire Hathaway · Carta a los accionistas 2013", "https://www.berkshirehathaway.com/letters/2013ltr.pdf"),
           ("Vanguard · Nuestra historia", "https://corporate.vanguard.com/content/corporatesite/us/en/corp/who-we-are/sets-us-apart/our-history.html"),
           ("Bridgewater · The All Weather Story", "https://www.bridgewater.com/research-and-insights/the-all-weather-story"),
           ("Investor.gov · Calculadora de interés compuesto", "https://www.investor.gov/financial-tools-calculators/calculators/compound-interest-calculator"),
           ("Investor.gov · REITs", "https://www.investor.gov/introduction-investing/investing-basics/investment-products/real-estate-investment-trusts-reits"),
           ("Investor.gov · Esquemas Ponzi", "https://www.investor.gov/protect-your-investments/fraud/types-fraud/ponzi-scheme"),
           ("FINRA · Riesgo de concentración", "https://www.finra.org/investors/insights/concentration-risk"),
           ("CFTC · Riesgos de las monedas virtuales", "https://www.cftc.gov/LearnAndProtect/AdvisoriesAndArticles/understand_risks_of_virtual_currency.html"),
           ("Superintendencia Financiera de Colombia", "https://www.superfinanciera.gov.co/"),
           ("Libros: B. Graham, El inversor inteligente (1949); P. Lynch, Un paso adelante de Wall Street (1989); J. Bogle, El pequeño libro para invertir con sentido común (2007); R. Dalio, Principios (2017).", "")]
    st += [P(f'<b>{escape(n)}</b>' + (f' · <link href="{u}" color="#1F6F78">{escape(u)}</link>' if u else ""), "small") for n, u in src]
    st += [Spacer(1, 10), P("Las caídas históricas citadas son aproximadas, de pico a piso, con datos de precios de índices públicos. "
                           "Las carteras modelo y los ejemplos numéricos son ilustrativos. " + NOTICE, "small")]
    return st


def main():
    DEST.parent.mkdir(parents=True, exist_ok=True)
    doc = Doc(DEST)
    doc.build(build())
    print(DEST.relative_to(ROOT), DEST.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
