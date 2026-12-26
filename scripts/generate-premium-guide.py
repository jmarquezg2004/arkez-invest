"""Build the paid "Guía Premium Arkez" (about 40 pages) with La edición Arkez look.

Every figure in tables and charts is computed here, so the PDF can be rebuilt and checked.
Output: deployment/research/privado/guia-premium-arkez.pdf (outside the public export).
"""
import io
import json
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
import sys as _sys
_sys.path.insert(0, str(ROOT / "scripts"))
import radar_lab as RL  # noqa: E402
DEST = ROOT / "deployment/research/privado/guia-premium-arkez.pdf"
APP = ROOT / "app/prototipos/arkez-integrado"
DATE = datetime(2026, 12, 21, tzinfo=timezone.utc)
os.environ["SOURCE_DATE_EPOCH"] = str(int(DATE.timestamp()))
rl_config.invariant = 1

# ---------- typography themes (ARKEZ_GUIDE_THEME=A|B|C) ----------
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
FONT_DIR = Path(__file__).resolve().parent / "fonts"
THEMES = {
    "A": {"name": "Edición Arkez", "display": "fraunces-900-normal", "italic": "fraunces-400-italic", "text": "space-grotesk-400-normal",
          "bold": "space-grotesk-700-normal", "mono": "ibm-plex-mono-600-normal", "paper": "#F6EFE2"},
    "B": {"name": "Editorial financiero", "display": "instrument-serif-400-normal", "italic": "instrument-serif-400-italic", "text": "geist-sans-400-normal",
          "bold": "geist-sans-700-normal", "mono": "geist-mono-600-normal", "paper": "#F5F3EC"},
    "C": {"name": "Moderno", "display": "bricolage-grotesque-800-normal", "italic": "bricolage-grotesque-400-normal", "text": "inter-400-normal",
          "bold": "inter-700-normal", "mono": "jetbrains-mono-700-normal", "paper": "#FBF8F2"},
}
THEME = THEMES[os.environ.get("ARKEZ_GUIDE_THEME", "A")]
F = {}
for role in ("display", "italic", "text", "bold", "mono"):
    pdfmetrics.registerFont(TTFont(THEME[role], str(FONT_DIR / f"{THEME[role]}.ttf")))
    F[role] = THEME[role]
pdfmetrics.registerFontFamily(F["text"], normal=F["text"], bold=F["bold"], italic=F["text"], boldItalic=F["bold"])
pdfmetrics.registerFontFamily(F["display"], normal=F["display"], bold=F["display"], italic=F["italic"], boldItalic=F["italic"])

PAPER, PANEL, PAPER2 = map(HexColor, (THEME["paper"], "#FFFAF0", "#EFE4CF"))
INK, MAROON, TEAL, MUSTARD, MUTED, NIGHT = map(HexColor, ("#16120F", "#7A2333", "#1F6F78", "#E3A83B", "#5B4F45", "#1D1813"))
PAGE_W, PAGE_H = A4
M = 50
W = PAGE_W - 2 * M
NOTICE = "Contenido educativo; no constituye asesoría de inversión personalizada."

S = {
    "h1": ParagraphStyle("h1", fontName=F["display"], fontSize=30, leading=32, textColor=INK, spaceAfter=10),
    "h2": ParagraphStyle("h2", fontName=F["display"], fontSize=19, leading=22, textColor=INK, spaceBefore=12, spaceAfter=6),
    "h3": ParagraphStyle("h3", fontName=F["display"], fontSize=13.5, leading=16, textColor=MAROON, spaceBefore=8, spaceAfter=3),
    "kicker": ParagraphStyle("kicker", fontName=F["mono"], fontSize=9, leading=11, textColor=MAROON, spaceAfter=4),
    "lead": ParagraphStyle("lead", fontName=F["text"], fontSize=13, leading=19, textColor=INK, spaceAfter=9),
    "body": ParagraphStyle("body", fontName=F["text"], fontSize=10.8, leading=15.4, textColor=INK, spaceAfter=6),
    "bullet": ParagraphStyle("bullet", fontName=F["text"], fontSize=10.8, leading=15, textColor=INK, leftIndent=14, bulletIndent=2, spaceAfter=3),
    "small": ParagraphStyle("small", fontName=F["text"], fontSize=8.5, leading=11, textColor=MUTED),
    "cell": ParagraphStyle("cell", fontName=F["text"], fontSize=9.3, leading=12, textColor=INK),
    "cellb": ParagraphStyle("cellb", fontName=F["bold"], fontSize=9.3, leading=12, textColor=INK),
    "head": ParagraphStyle("head", fontName=F["mono"], fontSize=8.6, leading=10.6, alignment=1, textColor=PAPER),
    "box": ParagraphStyle("box", fontName=F["text"], fontSize=10.5, leading=14.8, textColor=INK),
    "quote": ParagraphStyle("quote", fontName=F["italic"], fontSize=14, leading=19, textColor=INK, spaceAfter=6),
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
def art(path, width=W, ratio=None, max_h=None):
    im = Image.open(ROOT / path).convert("RGB")
    if max_h and width * im.size[1] / im.size[0] > max_h:
        width = max_h * im.size[0] / im.size[1]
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
        super().__init__(); self.img, self.w, self.h = img, w, h; self.hAlign = "CENTER"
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
            c.setFillColor(INK); c.setFont(F["text"], 9); c.drawString(0, y + 4, lab)
            L = bw * abs(v) / self.maxv
            col = self.color if v >= 0 else MAROON
            if isinstance(self.color, list): col = self.color[i % len(self.color)]
            c.setFillColor(col); c.setStrokeColor(INK); c.setLineWidth(1)
            c.rect(self.label_w, y, L, self.row_h - 7, stroke=1, fill=1)
            c.setFillColor(INK); c.setFont(F["bold"], 9); c.drawString(self.label_w + L + 6, y + 4, txt)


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
                c.setFillColor(white if i in (0, 2, 3, 4) else INK); c.setFont(F["bold"], 8.5)
                c.drawCentredString(x + w / 2, y + 7.5, f"{round(share * 100)}%")
            x += w
        x = 0
        c.setFont(F["text"], 8)
        for i, (lab, share) in enumerate(self.parts):
            c.setFillColor(self.COLORS[i % len(self.COLORS)]); c.rect(x, 8, 8, 8, stroke=0, fill=1)
            c.setFillColor(INK); txt = f"{lab}"; c.drawString(x + 11, 9, txt)
            x += c.stringWidth(txt, F["text"], 8) + 24


class Donut(Flowable):
    """Donut chart for a model portfolio: % inside large slices, full legend with % beside it."""
    COLORS = [TEAL, MUSTARD, MAROON, HexColor("#3E7B4F"), HexColor("#8A6FB0"), HexColor("#9AA5B1")]
    def __init__(self, title, parts, note, width=W / 2 - 8, d=92):
        super().__init__(); self.title, self.parts, self.note, self.width, self.d = title, parts, note, width, d
        self.np = P(note, "small")
    def wrap(self, aw, ah):
        self.nh = self.np.wrap(self.width - 12, ah)[1]
        return self.width, self.d + 40 + self.nh
    def draw(self):
        c = self.canv; d = self.d; top = self.d + 40 + self.nh
        c.setFillColor(PANEL); c.setStrokeColor(INK); c.setLineWidth(1.4); c.rect(0, 0, self.width, top, stroke=1, fill=1)
        c.setFillColor(MAROON); c.setFont(F["display"], 12.5); c.drawString(8, top - 18, self.title)
        cx, cy, r = 10 + d / 2, self.nh + 10 + d / 2, d / 2
        ang = 90
        for i, (lab, share) in enumerate(self.parts):
            ext = -360 * share
            c.setFillColor(self.COLORS[i % 6]); c.setStrokeColor(PANEL); c.setLineWidth(1.5)
            c.wedge(cx - r, cy - r, cx + r, cy + r, ang, ext, stroke=1, fill=1)
            if share >= 0.15:
                mid = math.radians(ang + ext / 2); rr = r * 0.78
                c.setFillColor(INK if self.COLORS[i % 6] in (MUSTARD,) else white); c.setFont(F["bold"], 8.5)
                c.drawCentredString(cx + rr * math.cos(mid), cy + rr * math.sin(mid) - 3, f"{share * 100:g}%".replace(".", ","))
            ang += ext
        c.setFillColor(PANEL); c.circle(cx, cy, r * 0.56, stroke=0, fill=1)
        # El centro muestra el componente de MAYOR peso, con su nombre completo.
        big_lab, big = max(self.parts, key=lambda p: p[1])
        c.setFillColor(INK); c.setFont(F["display"], 15); c.drawCentredString(cx, cy + 2, f"{big * 100:g}%".replace(".", ","))
        words, lines = big_lab.split(), [""]
        for w_ in words:
            if len(lines[-1]) + len(w_) + 1 > 13 and lines[-1]: lines.append(w_)
            else: lines[-1] = (lines[-1] + " " + w_).strip()
        c.setFont(F["text"], 6.5)
        for i, line in enumerate(lines[:2]): c.drawCentredString(cx, cy - 8 - i * 7.5, line)
        ly = cy + r - 10; lx = cx + r + 12
        for i, (lab, share) in enumerate(self.parts):
            c.setFillColor(self.COLORS[i % 6]); c.rect(lx, ly - 1, 8, 8, stroke=0, fill=1)
            c.setFillColor(INK); c.setFont(F["bold"], 8); c.drawString(lx + 11, ly, f"{share * 100:g} %".replace(".", ","))
            c.setFont(F["text"], 7.5); c.drawString(lx + 40, ly, lab)
            ly -= 14
        self.np.drawOn(c, 6, 6)


def grid2(items):
    rows = [items[i:i + 2] + ([""] if len(items[i:i + 2]) == 1 else []) for i in range(0, len(items), 2)]
    return Table(rows, colWidths=[W / 2, W / 2], style=[("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0),
                                                         ("RIGHTPADDING", (0, 0), (-1, -1), 0), ("BOTTOMPADDING", (0, 0), (-1, -1), 10)])


class StageChart(Flowable):
    """Schematic weekly chart of Weinstein's four stages with a 30-week moving average and volume."""
    def __init__(self, width=W, height=250):
        super().__init__(); self.width, self.height = width, height
        import random
        rnd = random.Random(7); px = []; v = 20.0
        plan = [(45, 0.0, 0.9), (50, 0.55, 1.1), (30, 0.0, 1.6), (45, -0.5, 1.3)]
        for n, drift, noise in plan:
            for _ in range(n):
                v = max(8, v + drift + rnd.uniform(-noise, noise)); px.append(v)
        self.px = px
        self.ma = [sum(px[max(0, i - 29):i + 1]) / len(px[max(0, i - 29):i + 1]) for i in range(len(px))]
        self.bounds = [0, 45, 95, 125, 170]
    def wrap(self, *_):
        return self.width, self.height
    def draw(self):
        c = self.canv; n = len(self.px); vol_h = 40; top = self.height - 22; bot = vol_h + 14
        lo, hi = min(self.px) - 2, max(self.px) + 3
        X = lambda i: i * self.width / (n - 1)
        Y = lambda v: bot + (v - lo) / (hi - lo) * (top - bot)
        fills = [HexColor("#E8E2D3"), HexColor("#D6EBDD"), HexColor("#F6E7C4"), HexColor("#F2D5D8")]
        names = ["Fase 1 · Base", "Fase 2 · Avance", "Fase 3 · Techo", "Fase 4 · Caída"]
        for k in range(4):
            a, b = X(self.bounds[k]), X(min(self.bounds[k + 1], n - 1))
            c.setFillColor(fills[k]); c.rect(a, 0, b - a, self.height, stroke=0, fill=1)
            c.setFillColor(INK); c.setFont(F["bold"], 9); c.drawString(a + 5, self.height - 13, names[k])
        c.setStrokeColor(INK); c.setLineWidth(1)
        for i in range(n):
            lvl = 1.0 + (2.6 if 45 <= i <= 50 else 0) + (1.8 if 125 <= i <= 130 else 0) + (0.8 if 95 <= i < 125 else 0) + ((i * 7) % 5) * 0.12
            h = vol_h * min(lvl / 4.2, 1)
            c.setFillColor(TEAL if i < 125 else MAROON); c.rect(X(i) - 1, 4, 2, h, stroke=0, fill=1)
        c.setFont(F["text"], 7); c.setFillColor(MUTED); c.drawString(4, vol_h + 3, "volumen semanal")
        path = c.beginPath(); path.moveTo(X(0), Y(self.px[0]))
        for i in range(1, n): path.lineTo(X(i), Y(self.px[i]))
        c.setStrokeColor(INK); c.setLineWidth(1.3); c.drawPath(path, stroke=1, fill=0)
        path = c.beginPath(); path.moveTo(X(29), Y(self.ma[29]))
        for i in range(30, n): path.lineTo(X(i), Y(self.ma[i]))
        c.setStrokeColor(MAROON); c.setLineWidth(2.4); c.drawPath(path, stroke=1, fill=0)
        c.setStrokeColor(MAROON); c.setLineWidth(2.4); c.line(90, vol_h + 5, 108, vol_h + 5)
        c.setFillColor(MAROON); c.setFont(F["bold"], 7.5); c.drawString(112, vol_h + 3, "media de 30 semanas")
        bx = X(46); by = Y(self.px[46])
        c.setFillColor(TEAL); c.circle(bx, by, 4, stroke=0, fill=1)
        c.setFillColor(INK); c.setFont(F["bold"], 8); c.drawString(bx + 6, by - 14, "Ruptura con volumen: entrada")
        sx = X(126); sy = Y(self.px[126])
        c.setFillColor(MAROON); c.circle(sx, sy, 4, stroke=0, fill=1)
        c.setStrokeColor(MAROON); c.setLineWidth(0.8); c.line(sx, sy + 4, sx + 18, self.height - 34)
        c.setFillColor(INK); c.drawString(sx + 20, self.height - 36, "Cierre bajo la media:")
        c.drawString(sx + 20, self.height - 46, "salida")
        c.setStrokeColor(INK); c.setLineWidth(1.4); c.rect(0, 0, self.width, self.height, stroke=1, fill=0)


class RotationMap(Flowable):
    """Static relative-rotation chart (same metric as the Radar page) with 5-week tails."""
    COLORS = {"XLK": "#1f6f78", "XLF": "#7a2333", "XLE": "#c2410c", "XLV": "#2f855a", "XLI": "#4b5563", "XLY": "#b7791f",
              "XLP": "#6b46c1", "XLU": "#2b6cb0", "XLB": "#8d6e63", "XLRE": "#d53f8c", "XLC": "#0f766e"}
    def __init__(self, at, size=W * 0.62, tail=5):
        super().__init__(); self.at, self.size, self.tail = at, size, tail; self.hAlign = "CENTER"
        self.series = {s: [RL.rotation_point(s, i) for i in range(at - tail, at + 1)] for s, _ in RL.SECTORS}
        d = sorted(abs(v - 100) for pts in self.series.values() for p in pts if p for v in p)
        self.span = max(3, d[int(len(d) * 0.97)]) * 1.15
    PL, PB, PT, PR = 30, 30, 4, 4
    def wrap(self, *_):
        return self.size + self.PL + self.PR, self.size + self.PB + self.PT
    def draw(self):
        c, n, span = self.canv, self.size, self.span
        c.saveState(); c.translate(self.PL, self.PB)
        cl = lambda v: min(100 + span, max(100 - span, v))
        sx = lambda x: (cl(x) - 100 + span) / (2 * span) * n
        sy = lambda y: (cl(y) - 100 + span) / (2 * span) * n
        h = n / 2
        c.setFillColor(HexColor("#FFFDF8")); c.rect(0, 0, n, n, stroke=0, fill=1)
        for (x, y, col) in [(h, h, "#2f855a"), (h, 0, "#b7791f"), (0, 0, "#7a2333"), (0, h, "#1f6f78")]:
            c.setFillColor(HexColor(col)); c.setFillAlpha(0.07); c.rect(x, y, h, h, stroke=0, fill=1)
        c.setFillAlpha(1)
        step = 0.5 if span <= 2 else 1 if span <= 5 else 2 if span <= 10 else 5
        v = math.ceil((100 - span) / step) * step
        c.setFont(F["mono"], 6.5)
        while v <= 100 + span + 1e-9:
            c.setStrokeColor(INK); c.setStrokeAlpha(0.08); c.setLineWidth(0.5)
            c.line(sx(v), 0, sx(v), n); c.line(0, sy(v), n, sy(v)); c.setStrokeAlpha(1)
            lab = (f"{v:.1f}" if step < 1 else f"{v:.0f}").replace(".", ",")
            c.setFillColor(MUTED); c.drawCentredString(sx(v), -10, lab); c.drawRightString(-4, sy(v) - 2.2, lab)
            v += step
        c.setStrokeColor(INK); c.setStrokeAlpha(0.6); c.setLineWidth(0.7); c.line(sx(100), 0, sx(100), n); c.line(0, sy(100), n, sy(100))
        c.setStrokeAlpha(0.4); c.rect(0, 0, n, n, stroke=1, fill=0); c.setStrokeAlpha(1)
        c.setFont(F["bold"], 6.8)
        for txt, x, y, col, right in [("LIDERANDO", n - 6, n - 12, "#2f6b45", True), ("DEBILITÁNDOSE", n - 6, 6, "#8a5a12", True),
                                      ("REZAGADO", 6, 6, "#7a2333", False), ("MEJORANDO", 6, n - 12, "#1f5f66", False)]:
            c.setFillColor(HexColor(col)); (c.drawRightString if right else c.drawString)(x, y, txt)
        c.setFillColor(MUTED); c.setFont(F["text"], 7.2)
        c.drawCentredString(n / 2, -22, "Fuerza relativa frente al S&P 500 (RS-Ratio)")
        c.saveState(); c.translate(-22, n / 2); c.rotate(90); c.drawCentredString(0, 0, "Impulso (RS-Momentum)"); c.restoreState()
        for sym, pts in self.series.items():
            pts = [p for p in pts if p]
            if not pts: continue
            col = HexColor(self.COLORS[sym]); c.setStrokeColor(col); c.setFillColor(col); c.setLineWidth(1)
            for i in range(1, len(pts)):
                c.setStrokeAlpha(0.2 + 0.7 * i / len(pts))
                c.line(sx(pts[i - 1][0]), sy(pts[i - 1][1]), sx(pts[i][0]), sy(pts[i][1]))
            for i, p in enumerate(pts[:-1]):
                c.setFillAlpha(0.25 + 0.6 * i / len(pts)); c.circle(sx(p[0]), sy(p[1]), 1.3, stroke=0, fill=1)
            c.setStrokeAlpha(1); c.setFillAlpha(1)
            x, y = sx(pts[-1][0]), sy(pts[-1][1])
            c.setStrokeColor(HexColor("#FFFDF8")); c.setLineWidth(0.9); c.circle(x, y, 3.4, stroke=1, fill=1)
            c.setFillColor(INK); c.setFont(F["mono"], 6.8); c.drawString(x + 5, y - 2.3, sym)
        c.restoreState()


def run_prob(n, k, p_loss):
    """Probability of at least one run of k or more losses in n independent trades."""
    state = [1.0] + [0.0] * (k - 1); hit = 0.0
    for _ in range(n):
        new = [0.0] * k
        for j, pr in enumerate(state):
            new[0] += pr * (1 - p_loss)
            if j + 1 >= k: hit += pr * p_loss
            else: new[j + 1] += pr * p_loss
        state = new
    return hit


S["cells"] = ParagraphStyle("cells", parent=S["cell"], fontSize=8.6, leading=10.8)
S["cellbs"] = ParagraphStyle("cellbs", parent=S["cellb"], fontSize=8.6, leading=10.8)


def table(rows, widths, head=True, zebra=True, bold_first=True, compact=False):
    data = []
    cell, cellb = ("cells", "cellbs") if compact else ("cell", "cellb")
    for r, row in enumerate(rows):
        data.append([P(escape(str(v)), "head" if head and r == 0 else (cellb if bold_first and c == 0 else cell)) for c, v in enumerate(row)])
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
        c.setFillColor(INK); c.setFont(F["mono"], 8.5)
        c.drawString(M, PAGE_H - 40, "ARKEZ INVEST · GUÍA PREMIUM")
        c.setFillColor(MAROON); c.drawRightString(PAGE_W - M, PAGE_H - 40, self.part.upper())
        c.setStrokeColor(INK); c.setLineWidth(1.6); c.line(M, PAGE_H - 48, PAGE_W - M, PAGE_H - 48)
        self.footer(c, doc)

    def footer(self, c, doc, light=False):
        c.setStrokeColor(white if light else INK); c.setLineWidth(0.8); c.line(M, 44, PAGE_W - M, 44)
        c.setFillColor(white if light else MUTED); c.setFont(F["text"], 7.5)
        c.drawString(M, 32, NOTICE)
        c.setFont(F["mono"], 9); c.drawRightString(PAGE_W - M, 32, str(doc.page))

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
        im = Image.open(ROOT / "scripts/guide-art/vs-portada.webp").convert("RGB")
        buf = io.BytesIO(); im.save(buf, "JPEG", quality=78); buf.seek(0)
        ih = PAGE_W * im.size[1] / im.size[0]
        c.drawImage(ImageReader(buf), 0, PAGE_H - ih, PAGE_W, ih)
        c.setFillColor(NIGHT); c.rect(0, 0, PAGE_W, PAGE_H - ih + 2, stroke=0, fill=1)
        c.setFillColor(MUSTARD); c.rect(0, PAGE_H - ih - 6, PAGE_W, 8, stroke=0, fill=1)
        y = PAGE_H - ih - 60
        c.setFillColor(MUSTARD); c.setFont(F["mono"], 11); c.drawString(M, y, "ARKEZ INVEST · INCLUIDA EN EL PLAN PLUS · EDICIÓN 2027")
        c.setFillColor(white); c.setFont(F["display"], 44); c.drawString(M, y - 52, "Guía Premium")
        c.setFont(F["italic"], 30); c.setFillColor(HexColor("#F1C9CF")); c.drawString(M, y - 88, "Estrategias para invertir con criterio")
        c.setFillColor(HexColor("#E9DCC6")); c.setFont(F["text"], 12)
        for i, line in enumerate(["Para principiantes e intermedios. De tu diagnóstico a tu primera cartera,",
                                  "con las estrategias de cinco grandes inversionistas, carteras modelo educativas,",
                                  "due diligence y un plan de 90 días."]):
            c.drawString(M, y - 122 - i * 17, line)
        c.setFont(F["text"], 8.5); c.setFillColor(HexColor("#BDB3A3"))
        c.drawString(M, 52, NOTICE); c.drawString(M, 40, "Cifras ilustrativas; los rendimientos pasados no garantizan resultados futuros.")


IDEAS = {
    1: ("Antes de elegir dónde invertir, sabe cuánto puedes invertir, por cuánto tiempo y cuánta caída aguantas.",
        "Isa descubre que ahorra USD 480 al mes pero su colchón solo cubre 2,4 meses: primero lo completa.",
        ["Ahorro mensual disponible", "Meses que cubre tu colchón", "Deudas con interés mayor al 10 %", "Plazo de tu meta principal", "Caída máxima que aceptas sin vender"]),
    2: ("Rentabilidad, riesgo, costos, liquidez e inflación: cinco datos que leen cualquier producto.",
        "Isa compara dos fondos y nota que el de mayor rentabilidad cobra 1,5 % al año: la diferencia se come la ventaja.",
        ["Rentabilidad que esperas (realista)", "Peor caída que soportarías", "Costo total al año que pagas hoy", "Días que puedes esperar tu dinero", "Inflación de tu país este año"]),
    3: ("Cada instrumento resuelve una necesidad distinta; ninguno es bueno o malo en abstracto.",
        "Isa marca en el mapa solo tres instrumentos que entiende y descarta el resto por ahora.",
        ["Instrumento 1 que entiendes", "Instrumento 2 que entiendes", "Instrumento 3 que entiendes", "Uno que te atrae pero no entiendes aún", "Qué necesitas aprender de él"]),
    4: ("No copies posiciones: copia reglas que puedas sostener durante años.",
        "Isa se queda con la regla de Bogle (bajo costo, largo plazo) y el margen de seguridad de Graham.",
        ["Inversionista cuya regla te sirve", "Su regla en una frase", "Cómo la aplicarías tú", "Qué regla suya NO puedes seguir", "Por qué"]),
    5: ("Una estrategia es una mezcla de instrumentos más una política escrita que la hace cumplir.",
        "Isa escribe su política: 60 % núcleo indexado, 30 % renta fija, 10 % satélite, revisión cada trimestre.",
        ["Núcleo: qué y qué porcentaje", "Renta fija o liquidez: qué porcentaje", "Satélite: qué y qué tope", "Cuándo rebalanceas", "Qué te haría cambiar de plan"]),
    6: ("Los hábitos hacen el trabajo: aportar en fecha fija, rebalancear y no comerse el capital.",
        "Isa programa su aporte de USD 300 el día 5 de cada mes y deja de mirar el precio a diario.",
        ["Día fijo de aporte", "Monto del aporte", "Regla de rebalanceo (fecha o banda)", "Qué haces con dividendos o intereses", "Alerta que te avisa si te desvías"]),
    7: ("Tendencia, momento y riesgo se leen con reglas escritas antes de entrar, no después.",
        "Isa practica en papel tres meses antes de usar dinero real, con un tope de 2 % de riesgo por operación.",
        ["Regla de entrada", "Regla de salida con pérdida", "Regla de salida con ganancia", "Riesgo máximo por operación (%)", "Cuántas operaciones en papel harás antes"]),
    8: ("El dinero grande deja huellas públicas: 13F, insiders, flujos y calendario. Se leen, no se persiguen.",
        "Isa revisa una vez al mes el calendario de resultados y lock-ups de las empresas que sigue.",
        ["Fuente que revisarás cada mes", "Empresa o fondo que seguirás", "Fecha de su próximo resultado", "Qué señal te haría investigar más", "Qué señal ignorarás"]),
    9: ("Si no puedes verificar quién custodia tu dinero y cómo gana, no inviertas.",
        "Isa rechaza una oferta de 5 % mensual después de aplicar la prueba y no encontrar al emisor en el registro.",
        ["Producto que estás evaluando", "Regulador que lo vigila", "Quién custodia los activos", "Cómo gana dinero (dos frases)", "Monto de tu prueba piloto"]),
    10: ("Un plan de 90 días convierte lo que aprendiste en hábitos medibles.",
         "Isa revisa su plan cada trimestre en 30 minutos y anota cada decisión en su diario.",
         ["Meta de los próximos 90 días", "Hábito semanal", "Fecha de tu revisión trimestral", "Primera decisión que anotarás", "Quién te ayuda a mantener el plan"]),
}


def your_turn(number, title):
    lines = IDEAS[number][2]
    t = Table([[P(f"<b>{escape(l)}</b>", "cell"), ""] for l in lines], colWidths=[(W - 28) * .5, (W - 28) * .5])
    t.setStyle(TableStyle([("LINEBELOW", (1, 0), (1, -1), .8, INK), ("VALIGN", (0, 0), (-1, -1), "BOTTOM"),
                           ("TOPPADDING", (0, 0), (-1, -1), 8), ("LEFTPADDING", (0, 0), (-1, -1), 0)]))
    return [Box([P(f"<b>Tu turno · Parte {number}</b> · {escape(title)}", "box"), t], fill=HexColor("#FFF3D6"), shadow=MUSTARD)]


_LAST_PART = {}


_TITLES = {}


def close_part(story):
    _LAST_PART.clear()


def workbook(story):
    story += [PartMarker("Cuaderno de trabajo"), NextPageTemplate("page"), PageBreak(), P("PARA IMPRIMIR", "kicker"),
              Paragraph("Cuaderno de trabajo", S["h1"]),
              P("Una ficha por parte. Llénala al terminar cada parte con tus propios datos; si una línea queda vacía, esa es la parte que conviene releer.", "lead")]
    for n in sorted(_TITLES):
        story += [Spacer(1, 10), KeepTogether(your_turn(n, _TITLES[n]))]


def part_page(story, number, title, lead, image, points=()):
    close_part(story)
    _LAST_PART.update(n=number, t=title); _TITLES[number] = title
    idea, isa, _ = IDEAS[number]
    story += [NextPageTemplate("part"), PageBreak(), PartMarker(title), Spacer(1, 30),
              Paragraph(f"PARTE {number}", ParagraphStyle("pk", parent=S["kicker"], textColor=MUSTARD, fontSize=12)),
              Paragraph(title, ParagraphStyle("pt", parent=S["h1"], textColor=white, fontSize=38, leading=40)),
              Paragraph(lead, ParagraphStyle("pl", parent=S["lead"], textColor=HexColor("#E8F1F1"), fontSize=13, leading=19)),
              Spacer(1, 10), art(image, W, max_h=190), Spacer(1, 12),
              Paragraph(f"<b>La idea en una frase.</b> {escape(idea)}", ParagraphStyle("pi", parent=S["quote"], textColor=white, fontSize=13.5, leading=18)),
              Paragraph(f"<b>Isa en esta parte:</b> {escape(isa)}", ParagraphStyle("pisa", parent=S["body"], textColor=HexColor("#F3E3B5"))),
              Paragraph(f"Al terminar, llena la ficha {number} del Cuaderno de trabajo, al final de la guía.", ParagraphStyle("pw", parent=S["small"], textColor=HexColor("#D6E4E4"))),
              Spacer(1, 8)]
    if points:
        story.append(Box([P("<b>En esta parte</b>", "box"), *bullets(points)], fill=PANEL, shadow=MUSTARD))
    story += [NextPageTemplate("page"), PageBreak()]


def chapter(story, kicker, title, lead=None):
    story += [CondPageBreak(260), P(kicker, "kicker"), Paragraph(title, S["h1"])]
    if lead: story.append(P(lead, "lead"))



# ---------- índices del mundo: descripción breve, proveedor oficial y un ETF de ejemplo ----------
# Las cifras de nivel y variación salen de indices-data.json (la misma fuente de la página Índices del mundo).
INDICES_DATA = json.loads((APP / "indices-data.json").read_text())
INDEX_GUIDE = [  # (id, nombre, qué mide, cómo pondera, quién lo calcula, ETF o fondo de ejemplo)
    ("spx", "S&P 500", "Unas 500 de las empresas más grandes de EE. UU.", "Tamaño", "S&P Dow Jones Indices", "SPY, IVV, VOO"),
    ("dji", "Dow Jones", "30 compañías emblemáticas de EE. UU.", "Precio", "S&P Dow Jones Indices", "DIA"),
    ("ndx", "Nasdaq 100", "Las 100 no financieras más grandes del Nasdaq", "Tamaño con tope", "Nasdaq", "QQQ"),
    ("ndq", "Nasdaq Composite", "Todas las acciones del Nasdaq (más de 3.000)", "Tamaño", "Nasdaq", "ONEQ"),
    ("rut", "Russell 2000", "2.000 empresas pequeñas de EE. UU.", "Tamaño", "FTSE Russell", "IWM"),
    ("sx5e", "Euro Stoxx 50", "Las 50 más grandes de la zona euro", "Tamaño con tope", "STOXX", "FEZ; UCITS sobre el índice"),
    ("dax", "DAX 40", "Las 40 más grandes de Fráncfort; incluye dividendos", "Tamaño con tope", "STOXX", "iShares Core DAX UCITS"),
    ("ftse", "FTSE 100", "Las 100 más valiosas de Londres", "Tamaño", "FTSE Russell", "iShares Core FTSE 100 UCITS"),
    ("cac", "CAC 40", "40 grandes empresas de París", "Tamaño con tope", "Euronext", "Amundi CAC 40 UCITS"),
    ("ibex", "IBEX 35", "Las 35 más negociadas de España", "Tamaño", "BME", "Amundi IBEX 35 UCITS"),
    ("nky", "Nikkei 225", "225 empresas grandes de Tokio", "Precio", "Nikkei", "NEXT FUNDS Nikkei 225 (1321)"),
    ("hsi", "Hang Seng", "Las más grandes que cotizan en Hong Kong", "Tamaño con tope", "Hang Seng Indexes", "Tracker Fund of Hong Kong (2800)"),
    ("sse", "SSE Composite", "Todas las acciones de Shanghái (más de 2.000)", "Tamaño", "Bolsa de Shanghái", "Sin ETF sencillo que lo copie directo"),
    ("nifty", "Nifty 50", "50 empresas grandes de la bolsa nacional de India", "Tamaño", "NSE Indices", "Nippon India Nifty BeES"),
    ("sensex", "BSE Sensex", "30 empresas grandes de la bolsa de Bombay", "Tamaño", "BSE", "Fondos en India sobre el Sensex"),
    ("msci", "MSCI World", "Unas 1.300 empresas de 23 países desarrollados", "Tamaño", "MSCI", "URTH; UCITS sobre el MSCI World"),
    ("colcap", "MSCI COLCAP", "Las más grandes y negociadas de Colombia (unas 20)", "Tamaño con tope", "MSCI", "iCOLCAP"),
    ("bvsp", "Ibovespa", "Las más negociadas de la bolsa B3 de São Paulo", "Tamaño y negociación", "B3", "BOVA11"),
    ("ipc", "S&P/BMV IPC", "Unas 35 de las más grandes de México", "Tamaño", "S&P Dow Jones Indices", "NAFTRAC"),
]
INDEX_CARD = {c["id"]: c for c in INDICES_DATA["indices"]}
US_IN_WORLD = 0.70  # peso aproximado de EE. UU. en el MSCI World, según la ficha mensual de MSCI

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
                  ["5. Construye tu estrategia", "Carteras modelo educativas, núcleo y satélite, índices y ETF, tu política escrita", "85 min"],
                  ["6. Estrategias en práctica", "Aportes periódicos, rebalanceo, escaleras, ingresos y cripto paso a paso", "75 min"],
                  ["7. El método Arkez", "Fases de Weinstein, entradas antes de la tendencia, riesgo por operación con stop y 12 reglas para no perder dinero", "120 min"],
                  ["8. Radar del inversionista", "Ciclo de tasas, rotación y liquidez, 13F, congresistas, insiders, resultados, lock-ups, vencimientos, dólares y 10 años de pruebas históricas", "150 min"],
                  ["9. Verifica antes de invertir", "Due diligence de 6 pasos, la prueba del 5 % mensual y la prueba piloto", "45 min"],
                  ["10. Plan de 90 días y plantillas", "Semana a semana, diario de decisiones y revisión trimestral", "30 min"]],
                 [0.32, 0.53, 0.15]), Spacer(1, 14),
           Box([P("<b>Tres reglas de la casa.</b>", "box"), *bullets([
               "Todo ejemplo numérico está calculado y es ilustrativo. Cambia los supuestos por los tuyos en el Laboratorio Arkez (Excel).",
               "Cuando hablamos de un inversionista, describimos su método publicado, no una recomendación de copiar sus posiciones.",
               "Si algo de esta guía no encaja con tu situación fiscal o legal, consulta a un profesional autorizado en tu país."])],
               fill=HexColor("#FFF3D6"))]

    # PART 1
    part_page(st, 1, "Tu punto de partida", "Antes de elegir un producto hay que saber cuánto puedes invertir, por cuánto tiempo y cuánta caída puedes soportar sin vender.",
              "app/prototipos/arkez-integrado/visual-stories/escenas/ahorro.webp",
              ["El diagnóstico en cinco preguntas y qué significa cada respuesta.", "Tus cuatro cifras de partida: gasto esencial, colchón, aporte y capital.",
               "Por qué pagar una tarjeta al 30 % le gana a cualquier inversión prudente.", "Dónde guardar el fondo de emergencia sin perderle valor."])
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
                  ["Fondo del mercado monetario", "Rinde cerca de la tasa de corto plazo", "Puede tardar 1 a 2 días hábiles en devolver"],
                  ["CD corto escalonado", "Tasa fija conocida", "Solo una parte: el resto debe estar disponible"]], [0.3, 0.35, 0.35]),
           P("No pongas el fondo de emergencia en acciones ni cripto: el día que lo necesites puede valer 30 % menos.", "body")]

    # PART 2
    part_page(st, 2, "Cinco conceptos que lo explican todo", "Con estos cinco conceptos puedes leer la ficha de cualquier producto y detectar lo que no te dicen.",
              "scripts/guide-art/vs-conceptos.webp",
              ["Interés compuesto con tablas: por qué los últimos diez años valen la mitad.", "Las caídas reales del mercado y cuánto tardaron en recuperarse.",
               "Cuánto te quita una comisión de 1 % o 2 % en 30 años.", "Cómo calcular tu rendimiento real después de inflación."])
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
           P("<b>La brecha de comportamiento.</b> Estudios como «Mind the Gap» de Morningstar muestran que el inversionista promedio gana menos que el fondo que compra: "
             f"aporta después de las subidas y retira después de las caídas. USD 10.000 durante 30 años al 8 % anual llegan a {money(10000 * 1.08 ** 30)}; "
             f"si el comportamiento le quita dos puntos al año, al 6 % llegan a {money(10000 * 1.06 ** 30)}. Mismo fondo, {pct(1 - 1.06 ** 30 / 1.08 ** 30, 0)} menos. "
             "Los aportes automáticos y las reglas escritas antes de invertir son la defensa más barata.", "body"),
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
    st += [P("Rentabilidad real = (1 + rentabilidad nominal) / (1 + inflación) - 1. Si tu CD paga 5 % y la inflación es 3 %, tu poder de compra crece "
             f"{pct(1.05 / 1.03 - 1, 1)}, no 2 %. Y si inviertes en otra moneda, súmale el efecto de la tasa de cambio.", "body"),
           table([["Rendimiento nominal", "Inflación", "Rendimiento real"]] + [[pct(n, 0), pct(i, 0), pct((1 + n) / (1 + i) - 1, 1)] for n, i in ((0.10, 0.07), (0.08, 0.05), (0.05, 0.06), (0.12, 0.04))],
                 [0.34, 0.33, 0.33]), Spacer(1, 10), art("app/prototipos/arkez-integrado/visual-stories/escenas/precio.webp", W * 0.62)]

    # PART 3
    part_page(st, 3, "El mapa de instrumentos", "Veinticuatro formas de invertir en una sola tabla, para comparar antes de profundizar en el mapa del sitio.",
              "scripts/guide-art/vs-prisma.webp",
              ["24 instrumentos comparados por riesgo, liquidez, horizonte y forma de ganar.",
               "Cómo leer la tabla: ninguna fila es mejor que otra. Una buena cartera combina filas de riesgo bajo (para lo que vas a necesitar) con filas de mayor riesgo (para lo que puede esperar).",
               "Opciones, futuros y DeFi exigen formación específica antes de usar dinero real. Cada fila tiene su ficha completa en el mapa de inversiones de Arkez."])
    chapter(st, "PARTE 3", "Todos los instrumentos, comparados")
    inst = [["Instrumento", "Riesgo 1-5", "Liquidez", "Horizonte", "Cómo ganas"],
            ["Cuenta de alto rendimiento", "1", "Alta", "Días", "Intereses"], ["CD", "1", "Baja", "1-24 meses", "Tasa pactada"],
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
    st += [table(inst, [0.3, 0.12, 0.13, 0.17, 0.28])]

    # PART 4
    part_page(st, 4, "Cinco grandes inversionistas", "Cinco métodos probados durante décadas. No para copiar sus posiciones, sino para entender qué regla te sirve a ti.",
              "scripts/guide-art/vs-inversionistas.webp",
              ["Las reglas y las cifras que miran Buffett, Bogle, Graham, Lynch y Dalio.", "Cómo aplicar cada método en cuatro pasos y cuándo no es para ti.",
               "Los cinco lado a lado y una tabla para elegir o armar tu estrategia."])
    investors = [
        ("Warren Buffett", "Calidad a precio razonable, por décadas", "scripts/guide-art/vs-buffett.webp",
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
        ("John Bogle", "Fondos índice de bajo costo", "scripts/guide-art/vs-bogle.webp",
         "Fundó Vanguard en 1975 y lanzó el primer fondo índice para inversionistas individuales en 1976. Su idea: como grupo, los inversionistas obtienen "
         "el rendimiento del mercado menos los costos, así que el que paga menos se queda con más.",
         ["Compra el mercado completo con un fondo índice amplio.", "Minimiza costos: comisión, rotación e impuestos.", "Asigna entre acciones y bonos según tu edad y tolerancia.",
          "Mantén el rumbo: no intentes adivinar el mejor momento para entrar o salir.", "Simplicidad: pocos fondos, aportes periódicos, rebalanceo ocasional."],
         ["Costo total anual (TER)", "Amplitud del índice", "Error de seguimiento", "Proporción acciones/bonos"],
         "Cartera de tres fondos (popularizada por sus seguidores): acciones del mercado local o de EE. UU., acciones internacionales y bonos. "
         "Una regla de partida que él mencionaba: un porcentaje en bonos cercano a tu edad, ajustado a tu tolerancia.",
         "Abandonar el índice tras dos años malos, o llenar la cartera de diez ETF que repiten las mismas empresas.",
         "Tienes poco tiempo, quieres algo simple y aceptas el promedio del mercado como meta."),
        ("Benjamin Graham", "Margen de seguridad", "scripts/guide-art/vs-graham.webp",
         "Profesor y gestor, autor de Security Analysis (1934, con David Dodd) y El inversor inteligente (1949). Fundó el análisis de valor: "
         "estimar lo que vale un negocio y comprarlo claramente por debajo.",
         ["Margen de seguridad: paga bastante menos que el valor estimado para cubrir tus errores.", "El señor Mercado: el precio diario es una oferta, no una orden; úsalo, no lo sigas.",
          "Inversionista defensivo: entre 25 % y 75 % en acciones, el resto en bonos, y rebalancear.", "Diversificar entre muchas empresas grandes y con historial de dividendos.",
          "Distinguir inversión (análisis, seguridad del capital, rendimiento adecuado) de especulación."],
         ["P/E bajo (él sugería menos de 15)", "Precio/valor en libros moderado (menos de 1,5)", "Varios años seguidos de utilidades y dividendos", "Activo corriente al menos el doble del pasivo corriente"],
         "Para el inversionista defensivo: mitad acciones de empresas grandes y sólidas, mitad bonos de alta calidad, rebalanceando cuando la mezcla se desvía.",
         "Comprar cualquier acción barata: a veces lo barato refleja un negocio en declive (trampa de valor).",
         "Eres prudente, te gustan los números y aceptas ir contra la opinión general."),
        ("Peter Lynch", "Crecimiento a precio razonable", "scripts/guide-art/vs-lynch.webp",
         "Dirigió el fondo Magellan de Fidelity entre 1977 y 1990, con un rendimiento promedio cercano a 29 % anual según Fidelity. "
         "Autor de Un paso adelante de Wall Street (1989).",
         ["Invierte en lo que conoces: observa los productos que usas y las tiendas que se llenan.", "Clasifica cada empresa: crecimiento lento, sólida, crecimiento rápido, cíclica, en recuperación o con activos ocultos.",
          "Compara crecimiento y precio con el PEG (P/E dividido por crecimiento anual).", "Escribe la historia en dos minutos: por qué la compras y qué la haría crecer.",
          "Revisa la historia cada trimestre; vende cuando la historia cambia, no cuando el precio baja."],
         ["PEG cerca de 1 o menos", "Crecimiento de utilidades sostenido", "Deuda baja", "Inventarios que no crecen más rápido que las ventas"],
         "Muchas posiciones pequeñas y una revisión constante. Lynch tenía cientos de acciones; un individuo puede aplicar la idea con 10 a 20 empresas bien seguidas.",
         "Comprar lo que conoces sin revisar los números, o confundir un buen producto con una buena acción a cualquier precio.",
         "Te da curiosidad cómo ganan dinero las empresas que ves a diario y vas a seguir sus resultados."),
        ("Ray Dalio", "Equilibrio entre escenarios", "scripts/guide-art/vs-dalio.webp",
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
               Table([[art(img, W * 0.34), [P(bio, "body"), P("<b>Encaja contigo si:</b> " + fits, "body"), P("<b>Lo que mira en los números:</b> " + "; ".join(m[0].lower() + m[1:] for m in metrics) + ".", "body")]]], colWidths=[W * 0.37, W * 0.63],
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
                 [0.16, 0.168, 0.168, 0.168, 0.168, 0.168], bold_first=True, compact=True), Spacer(1, 4),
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
                  ["", "No", "Quédate en el núcleo; el satélite no compensa"]], [0.42, 0.2, 0.38], zebra=False, compact=True),
           P("Tu estrategia propia es la combinación de tus tres respuestas, escrita en la política de inversión de la Parte 5.", "small")]

    # PART 5
    part_page(st, 5, "Construye tu estrategia", "Carteras modelo educativas para ver cómo se combinan los instrumentos, y la política escrita que convierte una idea en un plan.",
              "app/prototipos/arkez-integrado/visual-stories/escenas/fondos.webp",
              ["Siete carteras modelo en gráficos circulares.", "Núcleo y satélite: dos partes con reglas distintas.",
               "Índices y ETF: de qué está hecho un fondo y cómo juntarlos sin repetir.", "Tu política de inversión en una página.", "Un caso completo con números: Isa."])
    chapter(st, "PARTE 5 · CAPÍTULO 1", "Siete carteras modelo, para estudiar",
            "Ilustrativas, no recomendaciones. Sirven para entender cómo cambia el riesgo según la mezcla. Adapta instrumentos a tu país y moneda.")
    models = [
        ("Conservadora", [("Acciones globales", 0.20), ("Renta fija", 0.60), ("Liquidez", 0.20)], "Prioriza estabilidad. Caídas esperadas moderadas; rendimiento cercano a la renta fija."),
        ("Balanceada 60/40", [("Acciones globales", 0.60), ("Bonos", 0.40)], "La referencia clásica. En 2022 cayó a la vez en acciones y bonos: ninguna mezcla protege de todo."),
        ("Crecimiento", [("Acciones globales", 0.80), ("Bonos", 0.20)], "Para horizontes largos y tolerancia alta. Caídas de 30 % o más son posibles."),
        ("Tres fondos (Bogle)", [("Acciones EE. UU.", 0.50), ("Internacionales", 0.30), ("Bonos", 0.20)], "Simple, barata y diversificada. Se ajusta moviendo el peso de bonos."),
        ("90/10 (Buffett 2013)", [("Índice S&P 500", 0.90), ("Bonos corto plazo", 0.10)], "Máxima simplicidad. Concentrada en EE. UU. y con caídas como las del índice."),
        ("Todo tiempo (Dalio, simplificada)", [("Acciones", 0.30), ("Bonos largos", 0.40), ("Bonos intermedios", 0.15), ("Oro", 0.075), ("Materias primas", 0.075)],
         "Busca caídas menores. Sensible a subidas de tasas por el peso en bonos largos."),
        ("Ingresos", [("Escalera de CDs y bonos", 0.40), ("Acciones de dividendos", 0.25), ("REIT", 0.20), ("Liquidez", 0.15)],
         "Flujo periódico. Revisa que dividendos y distribuciones estén cubiertos por utilidades y FFO."),
    ]
    st.append(grid2([Donut(name, parts, note) for name, parts, note in models]))
    chapter(st, "PARTE 5 · CAPÍTULO 2", "Núcleo y satélite")
    st += [P("Divide la cartera en dos partes con reglas distintas:", "body"),
           table([["", "Núcleo", "Satélite"], ["Peso", "70 % a 90 %", "10 % a 30 %"], ["Instrumentos", "ETF amplios, bonos, CDs", "Acciones elegidas, REIT, cripto, temáticos"],
                  ["Decisiones", "Una vez al año: rebalancear", "Con tesis escrita y revisión trimestral"], ["Objetivo", "El promedio del mercado al menor costo", "Aprender y buscar un extra acotado"],
                  ["Si sale mal", "Esperas: es el mercado completo", "La pérdida máxima está limitada por su peso"]], [0.22, 0.39, 0.39]), Spacer(1, 10),
           Paragraph("Tu política de inversión en una página", S["h2"]),
           P("Escribir tus reglas antes de invertir es la herramienta más efectiva contra el pánico y la euforia. Completa la plantilla de la Parte 10:", "body"),
           *bullets(["<b>Objetivo y fecha:</b> para qué es el dinero y cuándo lo necesitas.", "<b>Mezcla objetivo:</b> porcentajes por clase de activo y bandas de tolerancia (por ejemplo, más o menos 5 puntos).",
                     "<b>Instrumentos permitidos y prohibidos:</b> qué sí y qué no vas a usar.", "<b>Aporte:</b> monto y día del mes.",
                     "<b>Rebalanceo:</b> cuándo y cómo.", "<b>Qué harás en una caída de 20 %:</b> escrito hoy, con la cabeza fría."])]

    chapter(st, "PARTE 5 · CAPÍTULO 3", "Índices: la materia prima de los ETF",
            "Un ETF indexado no elige empresas: copia la lista de un índice. Antes de comprar un fondo, mira qué índice copia y qué hay dentro.")
    rows = [["Índice", "Qué mide", "Pondera", "5 años*", "Ejemplo de fondo que lo copia"]]
    for i, name, what, weight, _by, etf in INDEX_GUIDE:
        rows.append([name, what, weight, pct(INDEX_CARD[i]["y5"] / 100, 0), etf])
    st += [table(rows, [0.17, 0.33, 0.14, 0.09, 0.27], compact=True), Spacer(1, 4),
           P(f"*Variación de precio en 5 años, en moneda local, al {INDICES_DATA['asOf'][8:10]}-{INDICES_DATA['asOf'][5:7]}-{INDICES_DATA['asOf'][:4]} "
             "(Yahoo Finance; el COLCAP se mide con el ETF iCOLCAP). Sin dividendos, salvo el DAX, que los incluye. Los fondos son ejemplos para entender, "
             "no recomendaciones: revisa su ficha oficial y si está disponible en tu país.", "small"),
           Paragraph("Cómo copia un ETF a su índice", S["h2"]),
           table([["Concepto", "Qué es", "Qué mirar en la ficha del fondo"],
                  ["Réplica física", "El fondo compra las acciones del índice (todas o una muestra)", "Si es completa o por muestreo"],
                  ["Réplica sintética", "Un contrato (swap) con un banco le entrega el resultado del índice", "Quién es la contraparte y qué garantías hay"],
                  ["Costo anual (TER)", "Lo que el fondo cobra al año sobre tu saldo", "Compara fondos que copian el mismo índice"],
                  ["Diferencia de seguimiento", "Cuánto se separa el fondo de su índice cada año", "Debe ser pequeña y estable"],
                  ["Acumulación o distribución", "Reinvierte los dividendos o te los paga", "Cuál encaja con tu plan y tus impuestos"],
                  ["Domicilio", "País donde está registrado el fondo (EE. UU., Irlanda, Luxemburgo...)", "Cambia la retención sobre dividendos y otros impuestos para no residentes"]],
                 [0.22, 0.43, 0.35]),
           Box([P("<b>Regla práctica.</b> Dos fondos que copian el mismo índice tienen casi la misma cartera. Entre ellos, decide por costo total, "
                  "diferencia de seguimiento, domicilio y facilidad de compra desde tu país. El domicilio puede cambiar lo que pagas de impuestos: "
                  "consúltalo con un asesor tributario de tu país.", "box")], fill=HexColor("#FFF3D6"), shadow=MUSTARD)]

    chapter(st, "PARTE 5 · CAPÍTULO 4", "Cómo juntar índices sin repetir",
            "Sumar fondos no siempre diversifica. Si dos índices comparten las mismas empresas, tienes la misma apuesta dos veces.")
    combos = [  # (nombre, peso EE. UU., nota)
        ("100 % MSCI World", US_IN_WORLD, "Mundo desarrollado en un fondo; sin emergentes"),
        ("50 % MSCI World + 50 % S&P 500", .5 * US_IN_WORLD + .5, "Más EE. UU.: casi todo el MSCI World de EE. UU. ya está en el S&P 500"),
        ("70 % S&P 500 + 30 % Nasdaq 100", 1.0, "Todo EE. UU. y doble dosis de las grandes tecnológicas"),
        ("85 % MSCI World + 15 % emergentes", .85 * US_IN_WORLD, "Agrega China, India, Brasil y otros que el MSCI World no tiene"),
        ("80 % MSCI World + 20 % COLCAP", .8 * US_IN_WORLD, "20 % en unas 20 empresas de un solo país, en pesos"),
    ]
    st += [art("scripts/guide-art/indices-balanza.webp", W, max_h=170), Spacer(1, 6),
           P(f"En el MSCI World, EE. UU. pesa cerca del {pct(US_IN_WORLD, 0)} (ficha mensual de MSCI). Con ese dato se calcula cuánto EE. UU. "
             "queda en cada mezcla. Son mezclas para estudiar, no carteras recomendadas:", "body"),
           Bars([(n, u, pct(u, 0) + " en EE. UU.") for n, u, _ in combos], color=[TEAL, MAROON, MAROON, TEAL, MUSTARD], maxv=1, label_w=200, row_h=22),
           Spacer(1, 6),
           table([["Mezcla", "Lo que de verdad tienes"]] + [[n, note] for n, _, note in combos], [0.42, 0.58], compact=True), Spacer(1, 8)]
    y5 = sorted(((INDEX_CARD[i]["y5"], n) for i, n, *_ in INDEX_GUIDE), reverse=True)
    st += [Paragraph("El ganador cambia: no persigas el último", S["h2"]),
           P(f"En los últimos 5 años el que más subió fue el {y5[0][1]} ({pct(y5[0][0] / 100, 0)}) y el que menos, el {y5[-1][1]} "
             f"({pct(y5[-1][0] / 100, 0)}). Mirar solo el mejor de los últimos años lleva a comprar caro lo que ya subió. "
             "Por eso las mezclas se definen por objetivo, moneda y riesgo, no por el ranking reciente.", "body"),
           Box([P("<b>Cinco reglas para juntar índices</b>", "box"), *bullets([
               "<b>Un núcleo amplio primero</b> (por ejemplo, un índice global o el S&P 500); lo demás es satélite con peso acotado.",
               "<b>Revisa el solapamiento</b>: el Nasdaq 100 y el S&P 500 comparten casi todas sus empresas grandes.",
               "<b>Mira la moneda</b>: un índice de tu país te da exposición a tu moneda; uno global, al dólar y otras.",
               "<b>Pocas empresas, más riesgo</b>: el COLCAP o el Dow tienen 20 y 30; el MSCI World, unas 1.300.",
               "<b>Escríbelo en tu política</b>: qué índice va en el núcleo, cuál en el satélite y con qué pesos."])], fill=PANEL, shadow=MAROON),
           P("Fuentes: S&P Dow Jones Indices, Nasdaq, FTSE Russell, STOXX, Euronext, BME, Nikkei, Hang Seng Indexes, Bolsa de Shanghái, "
             "NSE Indices, BSE, MSCI y B3 (metodología de cada índice); fichas de los emisores de ETF; precios de Yahoo Finance.", "small"), Spacer(1, 14)]

    chapter(st, "PARTE 5 · CAPÍTULO 5", "Un caso completo: Isa")
    st += [P("<b>Situación.</b> 31 años, ingreso neto USD 2.000, gasto esencial USD 1.270, colchón de USD 3.000 (2,4 meses), sin deudas caras.", "body"),
           *bullets(["Le quedan USD 480 al mes. Primero completa el colchón a 6 meses (USD 7.620): unos 10 meses.",
                     "Después aporta USD 300 el día 5 de cada mes: 60 % ETF global, 30 % bonos o CDs, 10 % satélite.",
                     "Satélite: 2 o 3 acciones que estudia; ninguna supera 4 % de la cartera.",
                     "Rebalancea una vez al año, en enero, usando los aportes."]),
           Box([P(f"<b>Los números.</b> USD 300 al mes por 30 años a un 7 % anual supuesto: {money(fv_monthly(300, 0.07, 30))}, "
                  f"habiendo aportado {money(300 * 360)}.", "box")], fill=HexColor("#E3F0F0")), Spacer(1, 8),
           Paragraph("Siete errores al armar la cartera", S["h2"]),
           table([["Error", "Cómo se ve", "Corrección"],
                  ["Diversificación falsa", "Cinco ETF que tienen las mismas 10 empresas", "Revisa el solapamiento de posiciones antes de sumar un fondo"],
                  ["Todo en una moneda", "Ahorros, deudas e inversiones en tu moneda local", "Parte del núcleo en dólares si tus metas lo están"],
                  ["Satélite que crece solo", "La acción favorita pasa de 5 % a 30 %", "Rebalancear con las reglas de la política"],
                  ["Colchón invertido", "El fondo de emergencia en acciones", "Liquidez aparte, siempre"],
                  ["Costos invisibles", "Fondo con 2 % anual y entrada de 3 %", "Comparar el costo total antes de entrar"],
                  ["Cambiar de método cada año", "De Buffett a cripto a trading según la noticia", "Un método por al menos 3 años, medido contra su índice"],
                  ["Sin fecha de revisión", "La cartera se revisa cuando hay pánico", "Revisión trimestral en el calendario"]],
                 [0.24, 0.38, 0.38])]

    # PART 6
    part_page(st, 6, "Estrategias en práctica", "Las técnicas que convierten una estrategia en hábitos: cómo aportar, cómo rebalancear y cómo generar ingresos sin comerse el capital.",
              "scripts/guide-art/vs-practica.webp",
              ["Aportes periódicos con un ejemplo calculado.", "Rebalanceo por calendario, por bandas y con aportes.",
               "Escaleras de CDs y bonos, ingresos sin comerse el capital y la regla del 4 %.", "401(k), IRA y ETF irlandeses: la cuenta también rinde.", "Cripto en ocho pasos: de la primera compra a la custodia propia."])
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
    chapter(st, "PARTE 6 · TÉCNICA 3", "Escalera de CDs o bonos")
    st += [P("Un CD (certificado de depósito) es dinero que prestas a un banco a plazo fijo y tasa fija; en Colombia se llama CDT y en otros países "
             "plazo fijo. Una <b>escalera</b> reparte el monto en varios CDs o bonos que vencen en fechas distintas: siempre tienes una parte que se libera "
             "pronto y no apuestas todo a la tasa de un solo día. Cuando un tramo vence, lo usas o lo reinviertes al plazo más largo.", "body"),
           table([["Tramo", "Monto", "Vence", "Al vencer"]] + [[str(i), money(2000), f"Mes {i * 6}", "Reinvertir a 30 meses o usar"] for i in range(1, 6)], [0.15, 0.25, 0.25, 0.35]),
           P("Ventajas: liquidez cada seis meses y menos riesgo de reinvertir todo cuando las tasas están bajas. En EE. UU., los CDs bancarios están asegurados por la FDIC hasta USD 250.000 por depositante y banco.", "body")]
    chapter(st, "PARTE 6 · TÉCNICA 4", "Ingresos sin comerse el capital")
    st += [P("Para vivir de los rendimientos, el ingreso debe salir de utilidades reales, no de devolverte tu propio dinero.", "body"),
           table([["Fuente", "Qué revisar", "Señal sana", "Señal de alerta"],
                  ["Dividendos", "Razón de pago (dividendo / utilidad)", "Menos de 60 % a 70 %", "Más de 100 % o pagado con deuda"],
                  ["REIT", "Distribución / FFO", "Menos de 90 %", "Distribuye más que el FFO"],
                  ["Bonos y CDs", "Calificación del emisor", "Grado de inversión", "Tasa muy por encima del mercado"],
                  ["Retiros de cartera", "Tasa de retiro anual", "3 % a 4 % del valor", "Retiros fijos altos en años malos"]], [0.18, 0.3, 0.24, 0.28]),
           P("La regla del 4 %, del estudio de William Bengen (1994), muestra que retirar 4 % del valor inicial ajustado por inflación sostuvo carteras "
             "balanceadas de EE. UU. por 30 años en la historia que analizó. Es una referencia, no una garantía, y depende del país y del periodo.", "body"),
           Box([P(f"<b>Para tu meta.</b> Con la regla del 4 %, un ingreso pasivo de USD 4.000 al mes (48.000 al año) requiere cerca de {money(48000 / 0.04)} invertidos. "
                  "Esa es la cifra realista detrás de 'vivir de las inversiones'.", "box")], fill=HexColor("#FFF3D6"))]
    chapter(st, "PARTE 6 · TÉCNICA 5", "La cuenta y el domicilio también rinden",
            "Dónde inviertes cambia lo que te queda: ventajas de impuestos si vives en EE. UU., y el domicilio del ETF si vives en Latinoamérica.")
    st += [Paragraph("Si vives en EE. UU.: primero las cuentas de retiro", S["h2"]),
           table([["Cuenta", "Cómo funciona", "Límite 2026"],
                  ["401(k)", "Aporte desde la nómina antes de impuestos; muchas empresas igualan una parte (match)", "USD 24.500"],
                  ["IRA tradicional", "La abres en un bróker; puede deducir impuestos hoy y pagas al retirar", "USD 7.500"],
                  ["Roth IRA", "Aportas dinero ya gravado; con requisitos cumplidos, retiras sin impuesto sobre lo ganado", "USD 7.500 (con tope de ingresos)"]],
                 [0.2, 0.55, 0.25], compact=True),
           P("Orden habitual: 401(k) hasta el match, luego IRA, luego más 401(k) y al final la cuenta normal. Retirar antes de los 59½ años suele costar 10 % de multa más impuestos. "
             "Confirma los límites de cada año en IRS.gov.", "body"),
           Paragraph("Si vives en Latinoamérica: el mismo índice, en Irlanda", S["h2"]),
           table([["Tema", "ETF de EE. UU.", "ETF UCITS (Irlanda)"],
                  ["Retención sobre dividendos", "30 % salvo tratado", "15 % dentro del fondo"],
                  ["Sucesiones en EE. UU.", "Puede aplicar sobre USD 60.000", "No aplica"],
                  ["Versión que reinvierte (Acc)", "Casi no existe", "Sí existe"]], [0.34, 0.33, 0.33], compact=True),
           P(f"Con un dividendo de 1,3 % anual, la diferencia de retención (30 % frente a 15 %) es cerca de 0,2 puntos al año; sobre USD 100.000 durante 20 años al 7 % son "
             f"unos {money(100000 * (1.07 ** 20 - (1.07 - 0.0013 * 0.15) ** 20))}. Al revés no funciona: un residente de EE. UU. que compra ETF extranjeros cae en las reglas PFIC, muy costosas.", "body")]
    chapter(st, "PARTE 6 · TÉCNICA 6", "Cripto paso a paso, sin regalar tu dinero",
            "Lo que los exchanges no te explican: cuánto poner, cómo comprar sin pagar de más, cómo custodiar y cuándo vender.")
    st += [art("scripts/guide-art/vs-cripto.webp", W, max_h=230), Spacer(1, 10),
           Paragraph("Paso 1 · Decide el peso antes que la moneda", S["h2"]),
           P("Cripto puede caer 75 % a 80 % (Bitcoin lo hizo en 2018 y en 2022). Elige el porcentaje cuya caída de 80 % puedas ver sin vender. "
             "Con una cartera de USD 20.000:", "body"),
           table([["Peso en cripto", "Monto", "Pérdida si cae 80 %", "Efecto en la cartera"]] +
                 [[pct(w, 0), money(20000 * w), money(20000 * w * 0.8), "−" + pct(w * 0.8, 1)] for w in (0.01, 0.03, 0.05, 0.10, 0.25)],
                 [0.22, 0.22, 0.28, 0.28]),
           P("Entre 1 % y 5 % la caída es una anécdota; con 25 % es un problema de vida. Escribe tu número en la política de inversión.", "body"),
           Paragraph("Paso 2 · Elige dónde comprar con cinco verificaciones", S["h2"]),
           table([["Verificación", "Cómo se hace", "Descarta si"],
                  ["Licencia", "Busca el registro en tu país o donde opera (EE. UU.: FinCEN y licencias estatales; Unión Europea: MiCA)", "No encuentras registro con su razón social"],
                  ["Reservas", "Prueba de reservas publicada y verificada por un tercero, reciente", "Solo hay un anuncio sin auditor"],
                  ["Historia", "Años operando, hackeos previos y cómo pagó a los clientes", "Congeló retiros sin explicación"],
                  ["Costos", "Comisión maker/taker, diferencial (spread) y costo de retiro", "No publica la tabla de costos"],
                  ["Retiro", "Retira USD 20 a tu banco o billetera antes de depositar más", "El retiro tarda días o pide más pagos"]],
                 [0.16, 0.5, 0.34]),
           Paragraph("Paso 3 · Blinda la cuenta antes del primer depósito", S["h2"]),
           *bullets(["Correo exclusivo para el exchange y contraseña única de gestor.", "Doble factor con aplicación o llave física, nunca por SMS.",
                     "Lista blanca de direcciones de retiro y código antiphishing activados.", "Nadie del soporte te pedirá la frase de recuperación ni acceso remoto."]),
           Paragraph("Paso 4 · Compra sin pagar de más", S["h2"]),
           P("La compra 'rápida' de las aplicaciones suele cobrar diferencial y comisión a la vez. Compara una compra de USD 1.000:", "body"),
           table([["Forma de compra", "Diferencial", "Comisión", "Costo total"]] +
                 [[n, pct(sp, 1), pct(fe, 1), money(1000 * (sp + fe), 2)] for n, sp, fe in (("Botón de compra rápida", 0.015, 0.015), ("Mercado (taker)", 0.001, 0.006), ("Orden límite (maker)", 0.0, 0.004))],
                 [0.34, 0.2, 0.2, 0.26]),
           P("Usa órdenes límite en la sección de trading avanzado. Empieza por los activos de mayor capitalización y liquidez antes de "
             "explorar tokens pequeños: si no puedes explicar quién usa un token y por qué, no lo compres.", "body"),
           Paragraph("Paso 5 · Aportes periódicos, no apuestas de una vez", S["h2"])]
    wk = [60000, 52000, 47000, 55000, 49000, 58000, 63000, 61000]
    un = [100 / x for x in wk]
    st += [P("Una compra fija semanal reparte el riesgo de entrar en un mal momento. Ejemplo con USD 100 a la semana:", "body"),
           table([["Semana", "Precio", "Compra", "Unidades"]] + [[str(i + 1), money(x), money(100), f"{u:.6f}".replace(".", ",")] for i, (x, u) in enumerate(zip(wk, un))]
                 + [["Total", f"Promedio {money(sum(wk) / len(wk))}", money(800), f"{sum(un):.6f}".replace(".", ",")]], [0.16, 0.34, 0.2, 0.3]),
           P(f"Costo promedio pagado: {money(800 / sum(un))} por unidad, por debajo del precio promedio del periodo ({money(sum(wk) / len(wk))}).", "body"),
           Paragraph("Paso 6 · Custodia propia cuando el monto importe", S["h2"]),
           *bullets(["Cuando tu saldo supere lo que no aceptarías perder si el exchange cierra (para muchos, USD 1.000), pásalo a una billetera física.",
                     "Primero envía un monto de prueba y confirma que llegó; luego el resto.",
                     "La frase de recuperación va en papel o placa de acero, en dos lugares. Nunca en foto, nube ni correo.",
                     "Deja en el exchange solo lo que vas a operar este mes."]),
           Paragraph("Paso 7 · Reglas de salida escritas", S["h2"]),
           *bullets(["<b>Rebalanceo:</b> si cripto pasa de 2 veces tu peso objetivo (por ejemplo, de 5 % a 10 %), vende el exceso y llévalo al núcleo.",
                     "<b>Tendencia:</b> aplica las fases de la Parte 7 al gráfico semanal de Bitcoin. Con cierre semanal bajo la media de 30 semanas y la media bajando (fase 4), "
                     "suspende compras nuevas; reanuda cuando recupere la media.",
                     "<b>Ganancias:</b> cuando un token pequeño se multiplique por 3, retira al menos el capital inicial."]),
           Paragraph("Paso 8 · Registro e impuestos", S["h2"]),
           P("Exporta cada trimestre el historial de compras, ventas, comisiones y transferencias. Declara según las normas de tu país: "
             "sin ese registro no podrás demostrar tu costo y pagarás impuestos sobre ganancias que no tuviste.", "body"),
           Box([P("<b>Señales de alarma.</b> Rendimientos fijos de 1 % diario o semanal, 'bots' que operan por ti, pagos por traer amigos, "
                  "stablecoins que pagan mucho más que la tasa del Tesoro de EE. UU. y cualquier presión para depositar hoy.", "box")],
               fill=HexColor("#F8E1E1"), shadow=MAROON), ]

    # PART 7 · METHOD
    part_page(st, 7, "El método Arkez: tendencia, momento y riesgo",
              "Para quien ya tiene su núcleo y quiere operar un satélite de acciones. Es la parte que más dinero ahorra: dice cuándo no entrar.",
              "scripts/guide-art/vs-fases.webp",
              ["Las cuatro fases de Weinstein: dónde se gana, dónde se pierde y dónde solo se espera.", "Cómo entrar en fase 2 antes de que la acción salga en las noticias.",
               "Los cuatro radares de entrada temprana y el patrón del líder en compresión, con su prueba real.",
               "Tamaño de posición, expectativa y las 12 reglas para no perder dinero."])
    chapter(st, "PARTE 7 · CAPÍTULO 1", "Las cuatro fases de una acción",
            "Stan Weinstein (Secrets for Profiting in Bull and Bear Markets, 1988) observó que toda acción alterna cuatro fases. "
            "Reconocer la fase vale más que cualquier indicador, porque decide si el viento sopla a favor o en contra.")
    st += [StageChart(), Spacer(1, 4), P("Ilustración esquemática con datos simulados. Gráfico semanal, línea gruesa: media móvil de 30 semanas.", "small"), Spacer(1, 6),
           table([["Fase", "Cómo se reconoce (gráfico semanal)", "Qué hacer", "Riesgo"],
                  ["1 · Base", "Precio de lado alrededor de la media de 30 semanas, que se aplana. Volumen bajo.", "Paciencia. Vigilar, no comprar: puede durar meses o años.", "Capital inmovilizado"],
                  ["2 · Avance", "Ruptura de la base con volumen. Precio sobre la media, que sube. Máximos y mínimos crecientes.", "Aquí se gana. Entrar en la ruptura o en el primer retroceso a la media.", "Bajo si respetas el stop"],
                  ["3 · Techo", "La media se aplana, el precio la cruza arriba y abajo, volumen alto sin avance.", "Tomar ganancias y subir stops. No abrir posiciones nuevas.", "Alto: caídas bruscas"],
                  ["4 · Caída", "Precio bajo la media, que baja. Mínimos decrecientes, rebotes débiles.", "Evitar. Nunca promediar a la baja aquí.", "Muy alto"]],
                 [0.13, 0.37, 0.32, 0.18]),
           Paragraph("Cómo calcular la media de 30 semanas", S["h2"]),
           *bullets(["Usa el gráfico semanal: cada vela es una semana y cuenta el precio de cierre del viernes.",
                     "La media de 30 semanas es el promedio de los últimos 30 cierres semanales (en TradingView: SMA 30 en temporalidad 1W; algunos usan la EMA de 30).",
                     "Mira la pendiente de las últimas 8 semanas: subiendo, plana o bajando. La pendiente pesa tanto como la posición del precio.",
                     "Confirma con fuerza relativa: la acción debe comportarse mejor que el S&P 500 y que su sector en las últimas 13 a 26 semanas."])]
    chapter(st, "PARTE 7 · CAPÍTULO 2", "Entrar en fase 2: la lista de verificación")
    st += [P("La ganancia grande está al inicio de la fase 2. Antes de entrar, todo esto debe cumplirse:", "body"),
           table([["#", "Condición", "Por qué"],
                  ["1", "Base de al menos 8 a 12 semanas con la media de 30 aplanada o girando al alza", "Sin base no hay acumulación que sostenga la subida"],
                  ["2", "Cierre semanal sobre la resistencia de la base y sobre la media", "El cierre filtra las rupturas falsas de un día"],
                  ["3", "Volumen de la semana de ruptura de al menos 2 veces el promedio", "Indica compradores grandes; sin volumen se devuelve"],
                  ["4", "Fuerza relativa positiva frente al S&P 500", "Los líderes suben primero y caen último"],
                  ["5", "El sector y el mercado no están en fase 4", "Tres de cada cuatro acciones siguen al mercado"],
                  ["6", "No subió más de 40 % en 30 días sin retroceso", "Comprar tarde convierte un buen patrón en mala entrada"]],
                 [0.06, 0.52, 0.42]),
           Paragraph("Dónde entrar, dónde salir", S["h2"]),
           table([["Momento", "Regla"],
                  ["Entrada A", "En la ruptura confirmada (cierre sobre la base con volumen)"],
                  ["Entrada B", "En el primer retroceso a la línea de ruptura o a la media de 30, si el volumen baja en el retroceso"],
                  ["Stop inicial", "Bajo el mínimo de la base o bajo la media de 30; si queda a más de 10 %, la posición es más pequeña"],
                  ["Stop dinámico", "Se sube bajo cada mínimo de retroceso; nunca se baja"],
                  ["Salida", "Cierre semanal bajo la media de 30 con la media aplanándose (paso a fase 3) o stop tocado"]], [0.2, 0.8])]
    chapter(st, "PARTE 7 · CAPÍTULO 3", "Entrar antes, no después: los cuatro radares",
            "El error más caro de un principiante es comprar lo que ya subió hoy. Estos cuatro radares buscan acciones antes del movimiento.")
    st += [table([["Radar", "Qué buscas", "Señal de que es tarde"],
                  ["1 · Acumulación pre-ruptura", "Volumen inusual con el precio todavía plano (entre -2 % y +3 % en el día), base en fase 1 tardía", "Ya subió 6 % a 15 % hoy: eso es historia, no entrada"],
                  ["2 · Retroceso con giro", "Acción en tendencia que cayó 20 % a 30 % desde su máximo y empieza a girar al alza", "Sigue marcando mínimos nuevos hoy"],
                  ["3 · Rebote desde mínimos", "Sale de mínimos de 52 semanas con cruce alcista de medias cortas en semanal (5 sobre 10)", "El rebote ya lleva varias semanas"],
                  ["4 · Resultados con base", "Dos trimestres seguidos superando estimados, próximo reporte en 1 a 2 semanas, precio en base", "Está en máximos de 52 semanas antes del reporte"]],
                 [0.24, 0.46, 0.3]),
           Box([P("<b>Resultados no garantizan reacción.</b> En septiembre de 2026, BlackBerry (BB) reportó una sorpresa positiva de 67,8 % en utilidades, "
                  "la mayor de su serie, y la acción cayó 5,4 % al día siguiente por dudas sobre la guía y la mezcla de negocio. Operar antes de un reporte "
                  "es un riesgo binario: si lo tomas, que sea con una posición que aceptes perder.", "box")], fill=HexColor("#FFF3D6"))]
    chapter(st, "PARTE 7 · CAPÍTULO 4", "Caso real: el líder en compresión",
            "Un patrón de la bitácora de Arkez: líderes de temas fuertes que corrigen 45 % a 60 % en una cuña bajista, se comprimen y rompen. Prueba real de un mes.")
    bt = [("FPS", -0.54, 0.276, 0.31, -0.08, "Sí, con volumen 4 a 6 veces"), ("RKLB", -0.58, 0.157, 0.18, -0.05, "Sí"), ("CIFR", -0.49, 0.144, 0.27, -0.085, "Sí, volumen 2 veces"),
          ("RDW", -0.60, 0.086, 0.13, -0.05, "Sí, volumen 3 veces"), ("ASTS", -0.56, 0.046, 0.14, -0.06, "Rompió y devolvió"), ("WULF", -0.49, 0.040, 0.20, -0.06, "Rompió y devolvió"),
          ("WYFI", -0.60, 0.037, 0.12, -0.12, "No"), ("ONDS", -0.46, -0.002, 0.04, -0.09, "Volumen sin avance"), ("AMPX", -0.59, -0.013, 0.07, -0.11, "No"), ("LGN", -0.50, -0.020, 0.09, -0.06, "No")]
    avg = sum(r[2] for r in bt) / len(bt); pos = sum(1 for r in bt if r[2] > 0)
    trig = [r for r in bt if r[5].startswith("Sí")]; avg_t = sum(r[2] for r in trig) / len(trig)
    notrig = [r for r in bt if not r[5].startswith("Sí")]; avg_n = sum(r[2] for r in notrig) / len(notrig)
    st += [([table([["Acción", "Caída desde el pico", "Retorno del mes", "Máximo en el mes", "Peor caída", "Gatillo confirmado"]] +
                 [[t, pct(dd, 0), pct(r, 1), pct(mx, 0), pct(mn, 1), g] for t, dd, r, mx, mn, g in bt], [0.12, 0.17, 0.16, 0.16, 0.14, 0.25]),
           P("Corte: cierre del 31 de agosto de 2026 a cierre del 25 de septiembre de 2026, precios diarios.", "small")])[0], P("Corte: cierre del 31 de agosto de 2026 a cierre del 25 de septiembre de 2026, precios diarios.", "small"),
           Bars([("Con gatillo confirmado (4)", avg_t, pct(avg_t, 1)), ("Los 10 del filtro", avg, pct(avg, 1)), ("Sin gatillo (6)", avg_n, pct(avg_n, 1))],
                color=[TEAL, MUSTARD, MAROON], label_w=150, maxv=0.2), Spacer(1, 6),
           P(f"El filtro solo dio {pct(avg, 1)} promedio con {pos} de 10 en positivo. Lo que separó a los ganadores no fue cuánto habían caído "
             f"sino el gatillo: con ruptura confirmada el promedio fue {pct(avg_t, 1)}; sin ella, {pct(avg_n, 1)}.", "body"),
           Paragraph("El gatillo que decidió el resultado", S["h2"]),
           *bullets(["Volumen del día de al menos 2 veces el promedio de 50 días.", "Cierre sobre el máximo de cierre de los últimos 10 días y sobre la directriz bajista.",
                     "Seguimiento: entrar al cierre del 2.º o 3.er día solo si sigue sobre el cierre de la ruptura. Si lo devuelve, se descarta (ASTS y WULF).",
                     "Volumen alto con precio plano es absorción, no gatillo (ONDS).", "Stop bajo el mínimo del día de ruptura o a -10 %; objetivo 1 en +15 % a +20 %."]),
           Box([P("<b>Lectura honesta.</b> Diez acciones y un solo mes no prueban nada estadísticamente. Es un caso de estudio que muestra el método: "
                  "filtro para la lista, gatillo para la entrada, stop para el error. Los menos sólidos (empresas pequeñas, poco dinero institucional) fueron los peores.", "box")])]
    chapter(st, "PARTE 7 · CAPÍTULO 5", "Si operas con stop: cuánto arriesgar por operación",
            "La pregunta no es cuánto puedes ganar sino cuánto pierdes si te equivocas. Se decide antes de comprar, con una fórmula.")
    cap, risk = 50000, 0.01
    st += [Box([P("<b>Antes de seguir: esto es para operaciones de tendencia con stop.</b> El 1 % no es lo que compras: es lo que pierdes si salta el stop. "
                  "Si inviertes a largo plazo, sin stop, esta fórmula no aplica: el tamaño se decide por el peso en la cartera (Parte 5).", "box"),
                *bullets(["<b>Núcleo</b> (ETF amplios, bonos): 70 % a 90 % de la cartera.",
                          "<b>Satélite</b> (acciones elegidas, temáticos, cripto): 10 % a 30 % en total.",
                          "<b>Cada acción individual</b>: máximo 4 % a 5 % de la cartera."])], fill=HexColor("#FFF3D6"), shadow=MUSTARD), Spacer(1, 8),
           Box([P(f"<b>Fórmula.</b> Acciones a comprar = (capital × riesgo por operación) ÷ (precio de entrada − stop). "
                  f"Con capital de {money(cap)} y riesgo de 1 %, arriesgas {money(cap * risk)} por operación.", "box")], fill=HexColor("#E3F0F0")), Spacer(1, 8),
           table([["Entrada", "Stop", "Distancia", "Acciones", "Valor de la posición", "% del capital"]] +
                 [[money(20, 2), money(st_, 2), pct(1 - st_ / 20, 0), f"{int(cap * risk / (20 - st_))}", money(int(cap * risk / (20 - st_)) * 20), pct(int(cap * risk / (20 - st_)) * 20 / cap, 1)]
                  for st_ in (18.6, 18.0, 17.0)], [0.14, 0.14, 0.14, 0.14, 0.24, 0.2]),
           P("Cuanto más lejos el stop, más pequeña la posición: la pérdida máxima es la misma. Así un error nunca te saca del juego.", "body"),
           Paragraph("Expectativa: por qué puedes acertar menos de la mitad y ganar", S["h2"])]
    combos = [(0.30, 3.0), (0.40, 2.5), (0.50, 2.0), (0.60, 1.0), (0.70, 0.5)]
    st += [table([["Aciertos", "Ganancia media (en R)", "Pérdida media", "Expectativa por operación", "En 50 operaciones con R = USD 500"]] +
                 [[pct(w, 0), f"{g:g} R".replace(".", ","), "1 R", f"{w * g - (1 - w):+.2f} R".replace(".", ","), money(50 * 500 * (w * g - (1 - w)))] for w, g in combos],
                 [0.14, 0.22, 0.16, 0.24, 0.24]),
           P("R es lo que arriesgas por operación. Con 40 % de aciertos y ganancias de 2,5 veces el riesgo, el sistema gana. "
             "Con 70 % de aciertos pero ganancias de medio R, pierde: cortar rápido las ganancias y dejar correr las pérdidas es la forma más común de arruinarse.", "body"),
           Paragraph("Las rachas perdedoras llegan seguro", S["h2"])]
    st += [table([["Riesgo por operación", "Capital tras 10 pérdidas seguidas", "Subida necesaria para recuperar"]] +
                 [[pct(r, 1), pct((1 - r) ** 10, 1), pct(1 / (1 - r) ** 10 - 1, 1)] for r in (0.005, 0.01, 0.02, 0.05, 0.10)], [0.3, 0.36, 0.34]),
           P(f"Con 50 % de aciertos, la probabilidad de vivir al menos una racha de 6 pérdidas seguidas en 100 operaciones es {pct(run_prob(100, 6, 0.5), 0)}; "
             f"con 40 % de aciertos, {pct(run_prob(100, 6, 0.6), 0)}. Arriesgando 1 % la racha cuesta cerca de 6 %; arriesgando 10 %, casi la mitad del capital.", "body")]
    chapter(st, "PARTE 7 · CAPÍTULO 6", "Las 12 reglas Arkez para no perder dinero")
    st += [art("scripts/guide-art/vs-riesgo.webp", W, max_h=200), Spacer(1, 8),
           table([["#", "Regla", "Error que evita"],
                  ["1", "Si operas con stop, arriesga 0,5 % a 1 % del capital por operación (nunca más de 2 %). Si inviertes a largo plazo, ninguna acción individual supera el 5 % de la cartera.", "Que una mala racha o una sola empresa te saque del mercado"],
                  ["2", "Define el stop antes de entrar y ponlo en la plataforma junto con la orden.", "Decidir con miedo y en caliente"],
                  ["3", "Nunca promedies a la baja una acción en fase 4 o bajo su media de 30 semanas.", "Convertir un error pequeño en uno grande"],
                  ["4", "No persigas: más de 40 % en 30 días, o más de 5 días o 15 % sobre la ruptura, es tarde.", "Comprar el techo de otro"],
                  ["5", "Ruptura sin volumen de al menos 2 veces el promedio no es gatillo.", "Rupturas falsas"],
                  ["6", "Si la ruptura se devuelve en 3 sesiones, sal sin discutir.", "Esperar que 'vuelva'"],
                  ["7", "No llegues a un reporte de resultados con una posición que no aceptes perder.", "El riesgo binario de los resultados"],
                  ["8", "Máximo 10 % del capital por acción del satélite y 25 % por tema o sector.", "Que un solo tema hunda la cartera"],
                  ["9", "En +15 % a +20 % toma una parte y sube el stop al precio de entrada.", "Ganancias que se vuelven pérdidas"],
                  ["10", "Si el S&P 500 está bajo su media de 30 semanas y esta baja, reduce el tamaño a la mitad o espera.", "Nadar contra el mercado"],
                  ["11", "Sin apalancamiento (margen, CFD, opciones) hasta tener 50 operaciones registradas con expectativa positiva.", "Perder más de lo que tienes"],
                  ["12", "Registra cada operación: tesis, gatillo, stop, objetivo y resultado. Revisa cada mes.", "Repetir el mismo error"]],
                 [0.06, 0.6, 0.34])]
    chapter(st, "PARTE 7 · CAPÍTULO 7", "Bitácora: lecciones que costaron dinero")
    st += [table([["Situación", "Qué pasó", "Lección"],
                  ["Comprar los más subidos del día", "Entradas en acciones con +6 % a +15 % en la sesión que se devolvieron en días", "Los ganadores de hoy son la salida de otros. Busca volumen con precio plano"],
                  ["Ruptura sin seguimiento", "ASTS y WULF rompieron en septiembre de 2026 y devolvieron la ruptura en 3 sesiones", "Espera 2 a 3 días de confirmación o usa el stop bajo el día de ruptura"],
                  ["Volumen sin avance", "ONDS tuvo volumen alto con el precio plano y cerró el mes en negativo", "Volumen alto sin avance es venta absorbida, no compra"],
                  ["Resultados excelentes, acción a la baja", "BB: sorpresa de 67,8 %, caída de 5,4 % al día siguiente", "El mercado reacciona a la guía, no al trimestre pasado"],
                  ["Promesas de 5 % mensual", "Compuesto equivale a casi 80 % anual; ningún negocio lo sostiene", "Separa movimientos puntuales de estrategias repetibles"],
                  ["Calidad baja dentro de un buen patrón", "AMPX, LGN y WYFI: los de menor calidad fueron los peores del filtro", "El patrón elige candidatos; la calidad del negocio decide el tamaño"]],
                 [0.24, 0.4, 0.36]),
           P("La bitácora se actualiza cada ciclo mensual: corte, acciones, retorno, máximo, mínimo, si hubo gatillo y si se sostuvo. "
             "Las reglas solo cambian si el patrón se repite en dos ciclos o más.", "body")]

    # PART 8 · RADAR
    part_page(st, 8, "Radar del inversionista: sigue el dinero",
              "Qué mueve los mercados por encima de cada empresa: las tasas, la liquidez, la rotación entre sectores y lo que hacen quienes manejan "
              "más dinero. Con fuentes públicas, plazos reales y 10 años de datos semanales.", "scripts/guide-art/vs-radar.webp",
              ["Tasas, ciclos, rotación y liquidez con datos reales de 2016 a 2026.",
               "13F, congresistas, insiders, resultados, lock-ups y vencimientos: dónde verlo y sus trampas.",
               "Dólares a largo plazo, 10 años de estrategias probadas y el marco legal."])
    H2 = lambda text: [CondPageBreak(150), Paragraph(text, S["h2"])]
    as_of = RL.WEEKS[-1]
    as_of_txt = datetime.strptime(as_of, "%Y-%m-%d").strftime("%d/%m/%Y")
    R = lambda sym, a, b: pct(RL.period_return(sym, a, b))
    lv = RL.DATA["levels"]
    L = lambda key, iso: lv[key][RL.week_index(iso)]

    chapter(st, "PARTE 8 · CAPÍTULO 1", "El ciclo de tasas: qué gana y qué pierde",
            "La intuición es correcta a medias. Cuando suben las tasas, el efectivo y la deuda corta se vuelven atractivos; cuando bajan, los activos "
            "de riesgo suelen beneficiarse. Pero el resultado depende de por qué se mueven las tasas y de qué tan largo es el plazo.")
    cyc = [["Episodio", "S&P 500", "Nasdaq 100", "Bonos 20+ (TLT)", "Oro", "Energía", "Bitcoin"]]
    for name, a, b in [("2022: subidas agresivas", "2021-12-31", "2022-12-30"), ("Jul–dic 2019: recortes sin recesión", "2019-07-26", "2019-12-27"),
                       ("Feb–mar 2020: recortes de emergencia", "2020-02-21", "2020-03-20"), ("Sep–dic 2024: recortes con inflación pegajosa", "2024-09-13", "2024-12-20")]:
        cyc.append([name] + [R(sym, a, b) for sym in ["SPY", "QQQ", "TLT", "GLD", "XLE", "BTC"]])
    st += [table(cyc, [0.28, 0.12, 0.12, 0.13, 0.11, 0.12, 0.12]),
           P(f"Rendimientos de precio ajustados por dividendos, cierres semanales (Yahoo Finance). En 2022 la letra del Tesoro a 3 meses pasó de "
             f"{L('us3m', '2021-12-31'):.2f} % a {L('us3m', '2022-12-30'):.2f} %: el efectivo fue de lo poco que no perdió.", "small"),
           Spacer(1, 6), *H2("Cinco lecciones de la tabla"),
           *bullets([
               f"<b>Subir tasas castiga la duración.</b> En 2022, los bonos largos cayeron {R('TLT', '2021-12-31', '2022-12-30')}, tanto como las acciones. "
               "«Activo seguro» en un ciclo de subidas significa efectivo y deuda de corto plazo, no bonos largos.",
               f"<b>La inflación favorece lo real.</b> Energía subió {R('XLE', '2021-12-31', '2022-12-30')} en 2022 mientras el Nasdaq caía "
               f"{R('QQQ', '2021-12-31', '2022-12-30')}. Las materias primas protegen en inflación; no en cualquier ciclo.",
               f"<b>Recortar por crisis no es alcista.</b> Con los recortes de emergencia de 2020, el S&amp;P 500 cayó {R('SPY', '2020-02-21', '2020-03-20')} "
               "en cuatro semanas; solo los bonos del Tesoro subieron.",
               f"<b>El banco central controla la tasa corta, no la larga.</b> Entre septiembre y diciembre de 2024 la Fed recortó 1 punto y aun así el bono a "
               f"10 años pasó de {L('us10y', '2024-09-13'):.2f} % a {L('us10y', '2024-12-20'):.2f} %; TLT cayó {R('TLT', '2024-09-13', '2024-12-20')}.",
               "<b>Bitcoin se comporta como el activo de mayor riesgo:</b> sufre con liquidez escasa (2022) y puede dispararse cuando la liquidez vuelve.",
           ]),
           *H2("El reloj de inversión"),
           P("Merrill Lynch publicó en 2004 un mapa que cruza crecimiento e inflación y sigue siendo útil para ordenar ideas. Ray Dalio construyó su "
             "cartera All Weather con la misma lógica de cuatro «estaciones». Úsalo como brújula, no como calendario: las fases no duran lo mismo y a veces se saltan.", "body"),
           KeepTogether(table([["Fase", "Crecimiento", "Inflación", "Tasas", "Históricamente lideró"],
                  ["Reflación", "Bajando", "Bajando", "Bajan", "Bonos de buena calidad"],
                  ["Recuperación", "Subiendo", "Bajando", "Bajas", "Acciones, pequeñas empresas"],
                  ["Sobrecalentamiento", "Subiendo", "Subiendo", "Suben", "Materias primas, energía"],
                  ["Estanflación", "Bajando", "Subiendo", "Altas", "Efectivo y deuda corta"]], [0.25, 0.15, 0.15, 0.11, 0.34])),
           Spacer(1, 8),
           Box([P("<b>Cómo usarlo sin adivinar.</b> No necesitas predecir la próxima decisión del banco central: el mercado ya la descuenta y la publica. "
                  "Mira la probabilidad de cada decisión en CME FedWatch, la pendiente entre el bono a 10 años y la letra a 3 meses (si es negativa, el mercado "
                  "espera desaceleración) y la inflación del último trimestre. Con eso ubicas la fase y decides dónde van tus aportes nuevos, sin vender todo.", "box")],
               fill=HexColor("#FFF3D6"))]

    chapter(st, "PARTE 8 · CAPÍTULO 2", "Ciclos alcistas y bajistas: organiza el portafolio, no lo adivines",
            "Howard Marks lo resume como un péndulo: el mercado oscila entre euforia y pánico y casi nunca se queda en el centro. "
            "No puedes saber cuándo cambia, pero sí puedes decidir de antemano qué haces en cada extremo.")
    dds = [["Activo", "Peor caída en 10 años", "Semana del mínimo"]]
    for sym, name in [("SPY", "S&P 500"), ("QQQ", "Nasdaq 100"), ("TLT", "Bonos del Tesoro 20+"), ("GLD", "Oro"), ("BTC", "Bitcoin")]:
        dd, when = RL.max_drawdown(sym)
        dds.append([name, pct(dd), datetime.strptime(when, "%Y-%m-%d").strftime("%d/%m/%Y")])
    st += [table(dds, [0.4, 0.3, 0.3]), Spacer(1, 8),
           P("Si la peor caída de tu cartera te obligaría a vender, tu cartera tiene demasiado riesgo para ti. Esa es la primera decisión del ciclo.", "body"),
           KeepTogether(table([["Fase del mercado", "Aportes nuevos", "Rebalanceo", "Liquidez", "Error típico"],
                  ["Alcista temprano (fase 2)", "Al plan completo", "Por bandas", "La mínima de tu política", "Esperar «una corrección» que no llega"],
                  ["Alcista maduro (fase 3)", "Al plan, sin aumentar", "Toma ganancias hacia el objetivo", "Repón el colchón", "Subir el riesgo porque «todo sube»"],
                  ["Bajista (fase 4)", "Al plan, en partes", "Compra lo que cayó, dentro de bandas", "No la gastes en la primera caída", "Vender todo en el pánico"],
                  ["Base (fase 1)", "Al plan; prepara la lista", "Normal", "Lista para la fase 2", "Comprar porque «ya está barato»"]],
                 [0.2, 0.18, 0.21, 0.19, 0.22])),
           Spacer(1, 8),
           Box([P("<b>Tres reglas de los grandes, aplicadas al ciclo.</b>", "box"), *bullets([
               "<b>Stanley Druckenmiller:</b> lo que más mueve al mercado en conjunto es la liquidez de los bancos centrales, más que las utilidades del trimestre. "
               "Cuando la liquidez se retira, reduce el riesgo aunque las empresas reporten bien.",
               "<b>Howard Marks:</b> el riesgo es más alto cuando la gente siente que no existe. Las mejores compras aparecen cuando nadie quiere comprar.",
               "<b>John Bogle:</b> si no tienes un método probado para el ciclo, el ciclo no es tu problema: aporta todos los meses y rebalancea una vez al año.",
           ])], fill=PANEL, shadow=TEAL)]

    chapter(st, "PARTE 8 · CAPÍTULO 3", "Rotación sectorial y liquidez: hacia dónde va el dinero",
            "El dinero no sale del mercado de golpe: rota. Primero de los sectores que lideraron hacia los defensivos, o de los defensivos hacia los "
            "cíclicos cuando vuelve el apetito por riesgo. El gráfico de rotación lo muestra en una sola imagen.")
    rows = []
    for sym, name in RL.SECTORS:
        p = RL.rotation_point(sym, RL.END)
        rows.append([f"{sym} · {name}", RL.quadrant(p), pct(RL.price(sym, RL.END) / RL.price(sym, RL.END - 13) - 1),
                     pct(RL.price(sym, RL.END) / RL.price(sym, RL.END - 52) - 1)])
    st += [RotationMap(RL.END), Spacer(1, 4),
           P(f"Los 11 sectores del S&amp;P 500 frente al índice, semana del {as_of_txt}, con sus últimas 5 semanas. Eje horizontal: fuerza relativa "
             "(mejor o peor que el índice). Eje vertical: impulso (si esa ventaja acelera o se frena). El giro normal es en el sentido del reloj.", "small"),
           Spacer(1, 6), table([["Sector", "Cuadrante", "3 meses", "1 año"]] + rows, [0.44, 0.2, 0.18, 0.18]),
           *H2("Cómo leerlo"),
           *bullets(["<b>Liderando:</b> mejor que el mercado y acelerando. Es donde está el dinero ahora; suele ser tarde para entrar con fuerza.",
                     "<b>Debilitándose:</b> sigue mejor que el mercado pero frena. Es donde se toman ganancias.",
                     "<b>Rezagado:</b> peor y empeorando. Ahí no se busca, salvo para la lista de vigilancia.",
                     "<b>Mejorando:</b> todavía peor que el mercado, pero acelerando. Es la zona que se parece a «entrar antes» de la fase 2: "
                     "confírmalo con el gráfico semanal y la media de 30 semanas de la Parte 7.",
                     "Si los defensivos (consumo básico, salud, servicios públicos) lideran mientras tecnología y consumo discrecional se debilitan, "
                     "el mercado está reduciendo riesgo aunque el índice no haya caído todavía."]),
           *H2("Cinco indicadores de liquidez que miran los grandes"),
           table([["Indicador", "Qué mide", "Lectura de riesgo", "Dónde verlo gratis"],
                  ["Bono del Tesoro a 10 años", "Costo del dinero a largo plazo", "Subidas rápidas presionan las valoraciones altas", "FRED (DGS10), Investing"],
                  ["Curva 10 años – 3 meses", "Expectativa de crecimiento", "Negativa: el mercado espera desaceleración", "FRED (T10Y3M)"],
                  ["Índice del dólar (DXY)", "Fuerza del dólar", "Dólar fuerte drena liquidez global y emergentes", "Investing, TradingView"],
                  ["Diferencial de bonos de alto rendimiento", "Miedo en el crédito", "Si se abre, el riesgo sube antes que en acciones", "FRED (BAMLH0A0HYM2)"],
                  ["Balance de la Reserva Federal", "Dinero que inyecta o retira", "Si se reduce, hay menos liquidez", "FRED (WALCL)"]],
                 [0.22, 0.2, 0.32, 0.26]),
           P(f"Al {as_of_txt}: bono a 10 años {lv['us10y'][-1]:.2f} %, letra a 3 meses {lv['us3m'][-1]:.2f} %, índice del dólar {lv['dxy'][-1]:.1f}. "
             "El tablero de flujos del Radar Arkez en la web muestra estos datos junto con el rendimiento de acciones, bonos, oro, bitcoin y sectores.", "small")]

    chapter(st, "PARTE 8 · CAPÍTULO 4", "Sigue al dinero inteligente: fondos, congresistas y directivos",
            "Son fuentes públicas y gratuitas. Su valor no está en copiar, sino en saber qué preguntas hacerse. Cada una tiene un retraso que cambia por completo cómo se usa.")
    st += [KeepTogether(table([["Fuente", "Quién reporta", "Retraso", "Dónde verlo", "La trampa"],
                  ["Formulario 13F", "Gestores con USD 100 M o más en acciones de EE. UU.", "Hasta 45 días tras el trimestre", "SEC EDGAR, Dataroma, WhaleWisdom, 13f.info", "Solo posiciones largas; foto vieja"],
                  ["13D / 13G", "Quien supera el 5 % de una empresa", "Pocos días", "SEC EDGAR", "13D implica intención activista; 13G es pasivo"],
                  ["Formulario 4", "Directivos, consejeros y accionistas de más del 10 %", "2 días hábiles", "OpenInsider, SEC EDGAR, Finviz", "Muchas ventas son planes 10b5-1 o impuestos"],
                  ["Formulario 144", "Quien vende acciones restringidas", "Antes de vender", "SEC EDGAR", "Aviso de intención, no venta confirmada"],
                  ["Ley STOCK", "Congresistas de EE. UU.", "Hasta 45 días; montos en rangos", "Capitol Trades, Quiver, sitios de la Cámara y el Senado", "A veces opera un gestor, no el político"]],
                 [0.14, 0.22, 0.15, 0.25, 0.24])),
           *H2("Paso a paso: leer un 13F en 10 minutos"),
           *bullets(["1. En Dataroma o 13f.info elige un gestor con método conocido y horizonte largo (no un fondo de alta frecuencia).",
                     "2. Ordena por cambio en el trimestre: nuevas posiciones y aumentos de más del 50 %. Ignora movimientos de menos del 1 % de la cartera.",
                     "3. Cruza con otros dos o tres gestores: una idea que aparece en varios fondos de calidad pesa más que una compra aislada.",
                     "4. Mira el precio desde el fin del trimestre: si ya subió 30 %, el dato llegó tarde para ti.",
                     "5. Abre la empresa en tu análisis normal (Parte 7): el 13F es la pista, no la tesis."]),
           *H2("Paso a paso: directivos que compran"),
           *bullets(["En el Formulario 4, el código <b>P</b> es compra en mercado abierto con dinero propio; <b>S</b> es venta; <b>A</b>, <b>M</b> y <b>F</b> son "
                     "otorgamientos, ejercicios de opciones y retenciones de impuestos, que dicen poco.",
                     "Las compras en grupo (tres o más directivos en pocas semanas) y las compras del CEO o del director financiero con montos relevantes frente a su salario "
                     "son la señal más estudiada. Las ventas aisladas casi siempre son diversificación.",
                     "Desde 2023, el formulario marca si la operación se hizo bajo un plan 10b5-1 programado. Una venta fuera de plan, grande y de varios directivos, "
                     "merece una segunda lectura."]),
           Box([P("<b>Lo que no hacemos.</b> No publicamos listas de «compra lo que compró tal fondo o tal congresista». Con 45 días de retraso, sin conocer la "
                  "cobertura ni el precio de salida, copiar no replica su resultado. Estas fuentes sirven para generar ideas y verificar convicción.", "box")],
               fill=HexColor("#FFF3D6"))]

    chapter(st, "PARTE 8 · CAPÍTULO 5", "Resultados trimestrales y fin del lock-up",
            "Dos fechas que se conocen de antemano y mueven el precio con fuerza. La ventaja no es adivinar el resultado: es saber qué está descontado.")
    st += [*H2("Antes, durante y después de los resultados"),
           table([["Momento", "Qué mirar", "Para qué"],
                  ["Una semana antes", "Fecha y hora (antes de abrir o después de cerrar); consenso de ingresos y utilidades", "Saber qué espera el mercado"],
                  ["El día anterior", "Movimiento implícito: precio del straddle (opción de compra + opción de venta en el dinero) dividido por el precio de la acción",
                   "Saber cuánto movimiento ya está pagado"],
                  ["El reporte", "Ingresos, margen, flujo de caja y, sobre todo, la guía del próximo trimestre", "La guía mueve más que el dato pasado"],
                  ["Días siguientes", "Si la acción sostiene el movimiento con volumen alto", "La deriva posresultados: las sorpresas fuertes tienden a continuar semanas"]],
                 [0.18, 0.5, 0.32]),
           P("La deriva posresultados fue documentada por Ball y Brown (1968) y Bernard y Thomas (1989): tras sorpresas grandes, el precio tiende a seguir en la misma "
             "dirección durante semanas. En la Parte 7 viste un caso: una sorpresa de utilidades de +67,8 % que se tradujo en una caída de 5,4 % porque la guía decepcionó.", "body"),
           *H2("Fin del lock-up: el calendario de la oferta"),
           *bullets(["1. En el prospecto (formularios S-1 o 424B4 en EDGAR) busca las secciones <i>Lock-up agreements</i> y <i>Shares eligible for future sale</i>.",
                     "2. Anota la fecha (normalmente 180 días; a veces 90 o escalonada) y las condiciones de liberación anticipada, que suelen depender del precio o de un reporte de resultados.",
                     "3. Calcula la oferta que se libera: acciones bloqueadas divididas por las que hoy cotizan libremente. Si es 2 o 3 veces, el impacto potencial es grande.",
                     "4. Identifica a los dueños: un fondo de capital de riesgo que necesita devolver dinero a sus inversionistas tiende a vender antes que un fundador.",
                     "5. Mira el volumen promedio: si la oferta liberada equivale a muchos días de volumen, el mercado necesitará tiempo para absorberla."]),
           P("Field y Hanka (2001) estudiaron más de 1.900 IPO en EE. UU.: alrededor del vencimiento del lock-up encontraron un rendimiento anormal promedio cercano a "
             "−1,5 % en tres días y un aumento de volumen de alrededor de 40 %, mayor cuando los vendedores eran fondos de capital de riesgo.", "small")]

    chapter(st, "PARTE 8 · CAPÍTULO 6", "Vencimiento de opciones y futuros: cómo se cierran las posiciones",
            "Esto no es una invitación a operar derivados. Es lo mínimo que debes entender si tienes, o vas a tener, una posición con fecha de vencimiento.")
    st += [table([["Concepto", "Qué significa", "Qué cuidar"],
                  ["Vencimiento mensual", "Tercer viernes de cada mes; también hay semanales y diarios", "Anótalo al abrir la posición"],
                  ["Ejercicio automático", "Al vencer, la OCC ejerce las opciones que estén al menos USD 0,01 dentro del dinero", "Puedes amanecer con 100 acciones por contrato"],
                  ["Asignación", "Si vendiste una opción, te pueden obligar a comprar o vender, incluso antes del vencimiento en opciones americanas", "Más probable cerca de dividendos"],
                  ["Americana o europea", "SPY: americana, se entrega la acción. SPX: europea, se liquida en efectivo", "Verifica cuál es la tuya"],
                  ["Valor temporal", "Se desgasta cada día y más rápido en los últimos 30", "Quien compra opciones pierde por el tiempo"],
                  ["Riesgo de pin", "El precio cierra justo en tu precio de ejercicio y no sabes si te asignarán", "Cierra antes en vez de esperar"],
                  ["Traslado (roll)", "Cerrar el contrato actual y abrir uno de fecha posterior", "Cuesta comisiones y diferencial"],
                  ["Futuros: primer día de aviso", "En contratos con entrega física, desde ese día te pueden notificar la entrega", "Sal o traslada antes"],
                  ["Futuros de índices", "Vencen trimestralmente (marzo, junio, septiembre, diciembre) y se liquidan en efectivo", "Coinciden con vencimientos de opciones"]],
                 [0.2, 0.47, 0.33]),
           *H2("Cronograma de cierre de una posición con vencimiento"),
           KeepTogether(table([["Cuándo", "Qué haces"],
                  ["Al abrir", "Escribes tres cosas: precio de salida con ganancia, precio de salida con pérdida y fecha límite para cerrar o trasladar"],
                  ["30 días antes", "Revisas si la tesis sigue viva. Si dependes del tiempo, decide ya si trasladas"],
                  ["7 días antes", "Cierra o traslada las posiciones que no quieras convertir en acciones o en una venta en corto"],
                  ["Día de vencimiento", "Evita llegar: el diferencial se abre, la liquidez cambia y el riesgo de asignación es máximo"]],
                 [0.2, 0.8]))]

    chapter(st, "PARTE 8 · CAPÍTULO 7", "Dólares a largo plazo: fondos y seguros sin costos ocultos",
            "Ahorrar en dólares protege contra la devaluación, pero el vehículo importa tanto como el activo: los impuestos, el domicilio y los costos pueden "
            "quitarte más de lo que ganas.")
    st += [table([["Vehículo", "Costo típico", "Liquidez", "Lo que pocos te dicen"],
                  ["ETF domiciliado en EE. UU.", "0,03 %–0,20 % anual", "Diaria", "Para no residentes: retención de 30 % sobre dividendos si no hay tratado, e impuesto de sucesiones de EE. UU. sobre lo que supere USD 60.000"],
                  ["ETF UCITS (Irlanda, Luxemburgo)", "0,07 %–0,30 % anual", "Diaria", "Dividendos de EE. UU. con retención de 15 % dentro del fondo; no es activo situado en EE. UU. para sucesiones"],
                  ["Letras del Tesoro de EE. UU.", "Bajo", "Al vencer o en mercado", "Rendimiento atado a la tasa de la Fed; se renuevan"],
                  ["Fondos de inversión en dólares", "0,5 %–2 % anual", "Según el reglamento", "Revisa comisión de administración, éxito y permanencia mínima"],
                  ["Seguro de vida con ahorro o inversión", "Cargos de 1 %–3 % anual más primas de riesgo", "Baja los primeros años", "Penalidades de rescate de hasta varios años; la rentabilidad «proyectada» no es garantizada"]],
                 [0.22, 0.17, 0.14, 0.47]),
           *H2("Siete preguntas antes de firmar un seguro con ahorro en dólares"),
           *bullets(["¿Qué entidad lo emite y qué regulador la vigila? Pide el enlace al registro.",
                     "¿Cuál es el costo total anual, en porcentaje, sumando administración, seguro y fondo?",
                     "¿Cuánto recibo si retiro en el año 1, 3, 5 y 10? Pídelo por escrito en la tabla de valores de rescate.",
                     "¿La rentabilidad es garantizada, mínima o solo proyectada? ¿Con qué supuestos?",
                     "¿Qué pasa si dejo de pagar una prima?",
                     "¿Cómo tributa en mi país el rescate y la indemnización?",
                     "¿Qué obtendría con el mismo aporte en un seguro de vida temporal más un ETF de bajo costo? Compara antes de mezclar protección e inversión."]),
           Box([P("<b>Impuestos.</b> Si vives en EE. UU., el IRS grava ganancias y dividendos y pide reportar cuentas en el exterior (FBAR y formulario 8938) "
                  "por encima de ciertos montos. En Latinoamérica, la mayoría de países exige declarar activos en el exterior. Confirma tu caso con un contador.", "box")],
               fill=HexColor("#FFF3D6"))]

    chapter(st, "PARTE 8 · CAPÍTULO 8", "Laboratorio: 10 años de estrategias con datos reales",
            "Las mismas reglas del laboratorio del Radar Arkez en la web, aplicadas a cinco activos durante los últimos 10 años. Sin mirar el futuro: cada decisión usa "
            "el cierre de la semana anterior, se cobra 0,1 % por operación y la liquidez gana la tasa de las letras del Tesoro.")
    bt = [["Activo", "Estrategia", "Total", "Anual", "Peor caída", "Operaciones", "Invertido"]]
    names = {"hold": "Comprar y mantener", "ma30": "Media de 30 semanas", "dca": "Compras mensuales"}
    for sym, label in [("SPY", "S&P 500"), ("QQQ", "Nasdaq 100"), ("GLD", "Oro"), ("TLT", "Bonos 20+"), ("BTC", "Bitcoin")]:
        for k in ["hold", "ma30", "dca"]:
            r = RL.backtest(sym, k, 10)
            bt.append([label if k == "hold" else "", names[k], pct(r["total"], 0), pct(r["cagr"]), pct(r["dd"], 0), str(r["trades"]), pct(r["exposure"], 0)])
    rot = RL.backtest("SPY", "rotation", 10)
    bt.append(["Sectores", "Rotación (3 líderes)", pct(rot["total"], 0), pct(rot["cagr"]), pct(rot["dd"], 0), str(rot["trades"]), "100 %"])
    first = datetime.strptime(rot["start"], "%Y-%m-%d").strftime("%d/%m/%Y")
    st += [table(bt, [0.12, 0.23, 0.11, 0.10, 0.13, 0.17, 0.14]),
           P(f"Periodo: {first} a {as_of_txt}. Rendimientos antes de impuestos. Compras mensuales: el capital se divide en aportes iguales cada 4 semanas.", "small"),
           *H2("Lo que enseñan estos 10 años"),
           *bullets([f"<b>La media de 30 semanas no gana más: pierde menos.</b> En el S&amp;P 500 la peor caída pasó de {pct(RL.backtest('SPY', 'hold', 10)['dd'], 0)} a "
                     f"{pct(RL.backtest('SPY', 'ma30', 10)['dd'], 0)}, a cambio de quedar por debajo en un mercado alcista largo. Es la regla de la Parte 7: "
                     "evitar la fase 4 protege el capital, aunque cueste parte de la subida.",
                     f"<b>En activos que caen mucho, el filtro brilla.</b> En bonos largos convirtió {pct(RL.backtest('TLT', 'hold', 10)['total'], 0)} en "
                     f"{pct(RL.backtest('TLT', 'ma30', 10)['total'], 0)}: estar fuera durante 2022 hizo toda la diferencia.",
                     "<b>Comprar todo al inicio gana cuando el activo sube mucho;</b> comprar en partes reduce la caída y el arrepentimiento. Ninguna de las dos es «la correcta»: "
                     "depende de si tendrías el estómago para soportar la caída completa.",
                     f"<b>La rotación sectorial simple no superó al índice</b> ({pct(rot['total'], 0)} frente a {pct(rot['bench'], 0)} del S&amp;P 500) y generó "
                     f"{rot['trades']} operaciones. Rotar tiene costos y se equivoca en los giros; por eso usamos la rotación para elegir dónde investigar, no para operar sola.",
                     "<b>Pasado no es futuro.</b> Una prueba histórica muestra cómo se comporta una regla, no cuánto va a ganar. Si una estrategia solo funciona en un periodo, no funciona."]),
           Box([P("<b>Pruébalo tú.</b> En la web, Aprende, Radar Arkez, Laboratorio: elige activo, estrategia, periodo y capital, y compara contra comprar y mantener. "
                  "Anota el resultado en tu diario de decisiones antes de aplicar cualquier regla con dinero real.", "box")], fill=PANEL, shadow=TEAL)]

    chapter(st, "PARTE 8 · CAPÍTULO 9", "Lo que Arkez hace y no hace",
            "Enseñar a leer el mercado no es lo mismo que decirte qué comprar. La diferencia también es legal.")
    st += [table([["Arkez hace", "Arkez no hace"],
                  ["Explica métodos, fuentes y riesgos con datos verificables", "Recomendar comprar o vender un valor específico para ti"],
                  ["Publica pruebas históricas con sus supuestos", "Prometer rendimientos ni garantizar resultados"],
                  ["Enseña a leer 13F, Formulario 4, resultados y prospectos", "Administrar tu dinero ni operar por ti"],
                  ["Ofrece consultoría de proyectos y formación", "Asesoría personalizada en valores sin la habilitación que exige cada país"]],
                 [0.5, 0.5], bold_first=False),
           Spacer(1, 6),
           P("En EE. UU., la asesoría personalizada a cambio de una remuneración requiere registro como asesor de inversiones; las publicaciones impersonales, de interés "
             "general y periodicidad regular están cubiertas por una exclusión reconocida por la Corte Suprema en <i>Lowe v. SEC</i> (1985). Esta guía es una publicación "
             "educativa e impersonal. Si un día necesitas una recomendación para tu caso, búscala con un asesor habilitado y verifica su registro.", "body"),
           P("En Latinoamérica la asesoría de inversión también es una actividad regulada (CNBV en México, CMF en Chile, SMV en Perú, Superintendencia Financiera en Colombia, entre otros).", "body"),
           P("Este resumen no es una opinión jurídica. Arkez revisa periódicamente estos criterios con asesoría legal.", "small")]

    # PART 9
    part_page(st, 9, "Verifica antes de invertir", "La due diligence que separa una inversión de una promesa, la prueba del 5 % mensual y la prueba piloto.",
              "scripts/guide-art/vs-due.webp",
              ["Las cuentas que desarman cualquier promesa de 5 % mensual.", "Due diligence en seis pasos con los registros oficiales.",
               "La prueba piloto: dinero real, monto pequeño y 30 días de registro antes de aportar más."])
    chapter(st, "PARTE 9 · CAPÍTULO 1", "La prueba del 5 % mensual")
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
    chapter(st, "PARTE 9 · CAPÍTULO 2", "Due diligence en seis pasos")
    dd = [("1. Verifica la regulación", "Busca la entidad en el registro oficial: SEC y FINRA BrokerCheck en EE. UU. (NFA para futuros); en Latinoamérica, el regulador de tu país. Coincidencia exacta de nombre legal y registro."),
          ("2. Revisa el modelo de negocio", "Explica en una frase de dónde sale el rendimiento. Desconfía de rentabilidades fijas altas sin riesgo, bonos por referidos y urgencia."),
          ("3. Audita finanzas y respaldo", "Estados financieros auditados por una firma independiente, custodia de tus activos separada del intermediario, trayectoria verificable."),
          ("4. Consulta listas de advertencia", "Alertas de reguladores (IOSCO I-SCAN), demandas y sanciones contra la empresa y cada directivo."),
          ("5. Entiende el tipo de activo", "Qué derecho legal recibes, en qué documento, con qué liquidez. Compáralo con la ficha del mapa."),
          ("6. Investiga la plataforma o empresa", "Razón social, dirección, fundadores, antigüedad del dominio, opiniones fuera de su sitio y un retiro de prueba.")]
    st += [table([["Paso", "Qué hacer"]] + [list(r) for r in dd], [0.32, 0.68]), Spacer(1, 8),
           P("En el sitio, la página Due diligence tiene esta lista como checklist interactiva con semáforo y enlaces a cada registro oficial.", "small")]
    chapter(st, "PARTE 9 · CAPÍTULO 3", "Prueba piloto: dinero real, monto pequeño")
    st += [table([["Momento", "Qué haces", "Qué anotas"], ["Día 0", "Apertura y depósito de prueba", "Verificación, mínimo, comisión"], ["Día 1", "Primer movimiento", "¿El saldo coincide?"],
                  ["Día 7", "Primer rendimiento", "¿Coincide con lo anunciado?"], ["Día 14", "Retiro parcial", "Días, costo y pasos extra"], ["Día 30", "Veredicto", "Rentabilidad neta real y soporte"]],
                 [0.18, 0.4, 0.42]),
           P("Regla de oro: no aportes más hasta completar el retiro de prueba.", "body"),
           Paragraph("Ficha de la prueba piloto", S["h2"]),
           table([[l, ""] for l in ["Plataforma y razón social:", "Registro y regulador (enlace):", "Monto de prueba y fecha:", "Rendimiento anunciado:",
                                    "Rendimiento real a 30 días (neto):", "Días y costo del retiro:", "Soporte: tiempo de respuesta:", "Veredicto (seguir, ampliar, salir):"]],
                 [0.42, 0.58], head=False, zebra=False),
           Spacer(1, 8), Box([P("<b>Por qué funciona.</b> Una plataforma fraudulenta casi siempre paga los primeros rendimientos para ganar confianza; "
                  "donde falla es en el retiro. Por eso el día 14 importa más que el día 7: si el retiro parcial no llega completo y a tiempo, "
                  "la prueba terminó y el resultado es 'salir', aunque el saldo en pantalla diga que ganas.", "box")], fill=HexColor("#FFF3D6"))]

    # PART 10
    part_page(st, 10, "Plan de 90 días y plantillas", "Lo que haces cada semana durante tres meses, y las plantillas para escribir tu plan y revisarlo.",
              "scripts/guide-art/vs-travesia.webp",
              ["Qué haces cada dos semanas durante 90 días y qué debes tener al final.", "Plantillas: política de inversión, diario de decisiones y revisión trimestral.",
               "Glosario esencial y fuentes verificadas."])
    chapter(st, "PARTE 10 · CAPÍTULO 1", "Plan de 90 días")
    plan = [["Semanas", "Objetivo", "Tareas", "Entregable"],
            ["1-2", "Diagnóstico", "Cuestionario, gastos reales, deudas por tasa", "Tus cuatro cifras de partida"],
            ["3-4", "Base", "Abrir cuenta para el colchón; plan de pago de deudas", "Colchón en marcha"],
            ["5-6", "Conceptos y mapa", "Partes 2 y 3; simular escenarios en el laboratorio", "Lista de 3 a 5 instrumentos candidatos"],
            ["7-8", "Estrategia", "Parte 4; elegir método y cartera modelo; escribir política", "Política de inversión firmada"],
            ["9-10", "Verificación", "Due diligence del intermediario; prueba piloto con monto pequeño", "Cuenta abierta y retiro de prueba hecho"],
            ["11-12", "Primeros aportes", "Programar aporte mensual; diario de decisiones", "Primer aporte y registro"],
            ["13", "Revisión", "Revisión trimestral con la plantilla", "Ajustes escritos, sin cambios impulsivos"]]
    st += [table(plan, [0.13, 0.18, 0.4, 0.29])]
    chapter(st, "PARTE 10 · PLANTILLA 1", "Política de inversión")
    lines = ["Objetivo del dinero:", "Fecha en que lo necesitaré:", "Aporte mensual y día:", "Mezcla objetivo (%):", "Bandas de rebalanceo:",
             "Instrumentos que sí uso:", "Instrumentos que no uso:", "Tamaño máximo por posición:", "Qué haré si la cartera cae 20 %:", "Fecha de la próxima revisión:"]
    st += [table([[l, ""] for l in lines], [0.42, 0.58], head=False, zebra=False)]
    chapter(st, "PARTE 10 · PLANTILLA 2", "Diario de decisiones")
    st += [P("Una fila por decisión. Revísalo en cada revisión trimestral: aprenderás más de tus razones que de los resultados.", "body"),
           table([["Fecha", "Decisión", "Por qué (tesis)", "Qué me haría cambiar", "Resultado a 1 año"]] + [["", "", "", "", ""] for _ in range(7)],
                 [0.12, 0.18, 0.28, 0.24, 0.18], zebra=False)]
    chapter(st, "PARTE 10 · PLANTILLA 3", "Revisión trimestral en 30 minutos")
    st += [*bullets(["¿Mi situación cambió (ingresos, gastos, metas, fechas)?", "¿La mezcla real está dentro de las bandas? Si no, rebalancear con aportes.",
                     "¿Algún costo subió o apareció uno nuevo?", "¿La tesis de cada posición del satélite sigue vigente?",
                     "¿Hice algo que mi política no permitía? ¿Por qué?", "Rendimiento real neto del trimestre y del año, contra la inflación.", "Próxima fecha de revisión."])]
    chapter(st, "REFERENCIA", "Glosario esencial")
    gl = [("Acción", "Parte de la propiedad de una empresa."), ("Bono", "Préstamo a un gobierno o empresa, con cupones y vencimiento."),
          ("CD", "Certificado de depósito: plazo y tasa fijos en un banco (CDT en Colombia, plazo fijo en otros países)."), ("Cupón", "Pago periódico de intereses de un bono."),
          ("Diversificación", "Repartir entre activos que no caen al mismo tiempo."), ("Dividendo", "Parte de las utilidades que la empresa reparte."),
          ("Drawdown", "Caída desde el máximo anterior hasta el mínimo."), ("Duración", "Sensibilidad del precio de un bono a las tasas."),
          ("ETF", "Fondo que cotiza en bolsa y replica un índice o canasta."), ("FFO", "Flujo de operaciones de un REIT; mide su capacidad de distribuir."),
          ("Fondo mutuo", "Fondo que reúne dinero de muchos inversionistas y lo administra un gestor."), ("Foso", "Ventaja duradera que protege las utilidades de un negocio."),
          ("Índice", "Canasta de referencia, como el S&P 500."), ("Inflación", "Aumento general de precios; reduce el poder de compra."),
          ("Liquidez", "Facilidad para convertir en efectivo sin perder valor."), ("Margen de seguridad", "Diferencia entre el valor estimado y el precio pagado."),
          ("P/E", "Precio dividido por utilidad por acción."), ("PEG", "P/E dividido por el crecimiento anual de utilidades."),
          ("Rebalanceo", "Volver a la mezcla objetivo."), ("REIT", "Empresa que posee inmuebles y reparte la mayor parte de su renta."),
          ("Rentabilidad real", "Rendimiento descontada la inflación."), ("ROE / ROIC", "Rentabilidad sobre el patrimonio / sobre el capital invertido."),
          ("Stablecoin", "Token que busca valer una moneda, como el dólar."), ("TER", "Costo total anual de un fondo."),
          ("Volatilidad", "Cuánto varía el precio; medida habitual del riesgo de corto plazo.")]
    st += [table([["Término", "Definición"]] + [list(g) for g in gl], [0.25, 0.75])]
    workbook(st)
    chapter(st, "REFERENCIA", "Fuentes")
    src = [("Berkshire Hathaway · Carta a los accionistas 2013", "https://www.berkshirehathaway.com/letters/2013ltr.pdf"),
           ("Vanguard · Nuestra historia", "https://corporate.vanguard.com/content/corporatesite/us/en/corp/who-we-are/sets-us-apart/our-history.html"),
           ("Bridgewater · The All Weather Story", "https://www.bridgewater.com/research-and-insights/the-all-weather-story"),
           ("Investor.gov · Calculadora de interés compuesto", "https://www.investor.gov/financial-tools-calculators/calculators/compound-interest-calculator"),
           ("Investor.gov · REITs", "https://www.investor.gov/introduction-investing/investing-basics/investment-products/real-estate-investment-trusts-reits"),
           ("Investor.gov · Esquemas Ponzi", "https://www.investor.gov/protect-your-investments/fraud/types-fraud/ponzi-scheme"),
           ("FINRA · Riesgo de concentración", "https://www.finra.org/investors/insights/concentration-risk"),
           ("CFTC · Riesgos de las monedas virtuales", "https://www.cftc.gov/LearnAndProtect/AdvisoriesAndArticles/understand_risks_of_virtual_currency.html"),
           ("FINRA BrokerCheck", "https://brokercheck.finra.org/"), ("FDIC · Seguro de depósitos", "https://www.fdic.gov/resources/deposit-insurance"),
           ("SEC · Formulario 13F, preguntas frecuentes", "https://www.sec.gov/rules-regulations/staff-guidance/division-investment-management-frequently-asked-questions/frequently-asked-questions-about-form-13f"),
           ("SEC · Formularios 3, 4 y 5 de insiders", "https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins-69"),
           ("SEC · Lock-up agreements", "https://www.investor.gov/introduction-investing/investing-basics/glossary/lock-agreements"),
           ("OCC · Options Education", "https://www.optionseducation.org/"),
           ("FRED · Federal Reserve Bank of St. Louis", "https://fred.stlouisfed.org/"),
           ("Datos de precios: Yahoo Finance, cierres semanales ajustados (radar-full.json)", ""),
           ("Estudios: Ball y Brown (1968); Bernard y Thomas (1989); Field y Hanka, The Expiration of IPO Share Lockups, Journal of Finance (2001); Greetham y Hartnett, The Investment Clock, Merrill Lynch (2004); H. Marks, Mastering the Market Cycle (2018); Lowe v. SEC, 472 U.S. 181 (1985).", ""),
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
