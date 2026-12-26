"""Radar Arkez mensual: PDF corto para la Biblioteca del suscriptor (Plan Plus).

Usa los mismos datos de la web (radar-full.json, indices-data.json, brujula-data.json) y el estilo de la Guía Premium.
Contenido educativo: describe lo que pasó; no da señales de compra ni de venta.
Uso: python3 scripts/generate-radar-monthly.py [AAAA-MM] [id-evento-brujula]
"""
import importlib.util
import json
import sys
from datetime import datetime
from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.platypus import Paragraph, Spacer

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("premium", ROOT / "scripts/generate-premium-guide.py")
G = importlib.util.module_from_spec(spec)
spec.loader.exec_module(G)
RL = G.RL
P, Box, art, table, bullets, pct = G.P, G.Box, G.art, G.table, G.bullets, G.pct
S, F, W, M, INK, MAROON, TEAL, MUSTARD, MUTED = G.S, G.F, G.W, G.M, G.INK, G.MAROON, G.TEAL, G.MUSTARD, G.MUTED
PAGE_W, PAGE_H = G.PAGE_W, G.PAGE_H

EDITION = sys.argv[1] if len(sys.argv) > 1 else RL.WEEKS[-1][:7]
EVENT_ID = sys.argv[2] if len(sys.argv) > 2 else "svb"
MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]
EDITION_TXT = f"{MONTHS[int(EDITION[5:7]) - 1]} de {EDITION[:4]}"
DEST = ROOT / f"deployment/research/privado/biblioteca/radar-arkez-{EDITION}.pdf"
APP = G.APP
INDICES = json.loads((APP / "indices-data.json").read_text())
BRUJULA = json.loads((APP / "brujula-data.json").read_text())
INDUSTRIES = [("SMH", "Semiconductores"), ("IGV", "Software"), ("CIBR", "Ciberseguridad"), ("KRE", "Bancos regionales"),
              ("KBE", "Bancos"), ("IAI", "Corredores y bolsas"), ("KIE", "Seguros"), ("XOP", "Exploración de petróleo"),
              ("OIH", "Servicios petroleros"), ("XBI", "Biotecnología"), ("IHI", "Equipos médicos"), ("PPH", "Farmacéuticas"),
              ("ITA", "Aeroespacial y defensa"), ("IYT", "Transporte"), ("PAVE", "Infraestructura"), ("XHB", "Construcción de vivienda"),
              ("XRT", "Comercio minorista"), ("GDX", "Mineras de oro"), ("XME", "Metales y minería"), ("ICLN", "Energía limpia")]
ASSETS = [("SPY", "S&P 500 (SPY)"), ("QQQ", "Nasdaq 100 (QQQ)"), ("IWM", "Russell 2000 (IWM)"), ("GLD", "Oro (GLD)"),
          ("TLT", "Bonos del Tesoro 20+ años (TLT)"), ("BTC", "Bitcoin")]
LEVELS = [("us10y", "Bono del Tesoro a 10 años", "%"), ("us3m", "Letra del Tesoro a 3 meses", "%"),
          ("dxy", "Índice del dólar (DXY)", ""), ("usdmxn", "Dólar en pesos mexicanos", ""), ("usdcop", "Dólar en pesos colombianos", "")]

END = RL.END
AS_OF = datetime.strptime(RL.WEEKS[END], "%Y-%m-%d").strftime("%d/%m/%Y")
R = lambda sym, weeks: RL.price(sym, END) / RL.price(sym, END - weeks) - 1
rel = lambda sym, weeks: (1 + R(sym, weeks)) / (1 + R("SPY", weeks)) - 1


def num(v, d=2):
    return f"{v:,.{d}f}".replace(",", "X").replace(".", ",").replace("X", ".")


def signed(v, d=1):
    return ("+" if v > 0 else "") + pct(v, d)


class Doc(G.Doc):
    def __init__(self, path):
        super().__init__(path)
        self.title = f"Radar Arkez · Edición de {EDITION_TXT}"
        self.pageTemplates.sort(key=lambda t: t.id != "page")  # sin portada: la primera hoja ya es de contenido

    def chrome(self, c, doc):
        c.setFillColor(G.PAPER); c.rect(0, 0, PAGE_W, PAGE_H, stroke=0, fill=1)
        c.setFillColor(INK); c.setFont(F["mono"], 8.5); c.drawString(M, PAGE_H - 40, "ARKEZ INVEST · RADAR MENSUAL")
        c.setFillColor(MAROON); c.drawRightString(PAGE_W - M, PAGE_H - 40, f"EDICIÓN DE {EDITION_TXT.upper()}")
        c.setStrokeColor(INK); c.setLineWidth(1.6); c.line(M, PAGE_H - 48, PAGE_W - M, PAGE_H - 48)
        self.footer(c, doc)


def build():
    st = [G.PartMarker(""), P(f"RADAR ARKEZ · EDICIÓN DE {EDITION_TXT.upper()}", "kicker"),
          Paragraph("Qué movió el mercado este mes", S["h1"]),
          P(f"Un resumen para leer en 15 minutos: tasas, dólar, rotación de sectores, índices del mundo y un caso de la historia. "
            f"Datos semanales al cierre del {AS_OF}.", "lead"),
          Box([P("<b>Cómo leer esta edición.</b> Describe lo que pasó con datos públicos; no dice qué comprar ni qué vender. "
                 "Úsala para revisar tu política de inversión y tu diario, no para cambiar la cartera por impulso.", "box")],
              fill=HexColor("#FFF3D6"), shadow=MUSTARD), Spacer(1, 10)]

    # 1 · Tasas y dólar
    lv = RL.DATA["levels"]
    rows = [["Indicador", "Ahora", "Hace 4 semanas", "Hace 13 semanas", "Cambio en 4 semanas"]]
    for key, name, unit in LEVELS:
        now, m1, m3 = lv[key][END], lv[key][END - 4], lv[key][END - 13]
        if unit == "%":
            ch = f"{(now - m1) * 100:+.0f} pb".replace("+-", "-")
            fmt = lambda v: num(v, 2) + " %"
        else:
            ch = signed(now / m1 - 1)
            fmt = lambda v: num(v, 2 if v < 1000 else 0)
        rows.append([name, fmt(now), fmt(m1), fmt(m3), ch])
    st += [Paragraph("Tasas y dólar", S["h2"]), table(rows, [.34, .15, .17, .17, .17], compact=True),
           P("pb = puntos básicos (100 pb = 1 punto porcentual). Si la tasa a 10 años sube, los bonos largos bajan de precio.", "small"),
           Spacer(1, 8)]

    # 2 · Grandes activos
    rows = [["Activo", "4 semanas", "13 semanas", "52 semanas"]] + \
           [[name, signed(R(sym, 4)), signed(R(sym, 13)), signed(R(sym, 52))] for sym, name in ASSETS]
    best = max(ASSETS, key=lambda a: R(a[0], 13)); worst = min(ASSETS, key=lambda a: R(a[0], 13))
    st += [Paragraph("Los grandes activos", S["h2"]), table(rows, [.4, .2, .2, .2], compact=True),
           P(f"En 13 semanas el mejor fue {best[1]} ({signed(R(best[0], 13))}) y el peor, {worst[1]} ({signed(R(worst[0], 13))}). "
             "Precios ajustados por dividendos; el bitcoin no los paga.", "body")]

    # 3 · Rotación de sectores
    G.chapter(st, "ROTACIÓN", "Dónde está el dinero: los 11 sectores",
              "El mismo mapa de la página Radar: cada punto compara un sector con el S&amp;P 500 y la cola muestra sus últimas 5 semanas.")
    st += [RL_map(), Spacer(1, 6)]
    rows = [["Sector", "Hoy", "Hace 4 semanas", "13 semanas vs S&P 500"]]
    moves = []
    for sym, name in RL.SECTORS:
        now, before = RL.rotation_point(sym, END), RL.rotation_point(sym, END - 4)
        q, qb = RL.quadrant(now), RL.quadrant(before)
        if q != qb: moves.append(f"{name}: de {qb.lower()} a {q.lower()}")
        rows.append([f"{name} ({sym})", q, qb, signed(rel(sym, 13))])
    rows[1:] = sorted(rows[1:], key=lambda r: -float(r[3].replace("+", "").replace(" %", "").replace(".", "").replace(",", ".")))
    st += [table(rows, [.36, .2, .22, .22], compact=True),
           P(("<b>Cambios de cuadrante en el mes:</b> " + "; ".join(moves) + ".") if moves else
             "<b>Ningún sector cambió de cuadrante en el mes.</b>", "body")]

    # 4 · Industrias
    ranked = sorted(INDUSTRIES, key=lambda a: rel(a[0], 13), reverse=True)
    rows = [["Industria (ETF)", "13 semanas", "vs S&P 500"]]
    for sym, name in ranked[:5] + ranked[-5:]:
        rows.append([f"{name} ({sym})", signed(R(sym, 13)), signed(rel(sym, 13))])
    st += [Paragraph("Industrias: las 5 más fuertes y las 5 más débiles", S["h2"]), table(rows, [.5, .25, .25], compact=True),
           P("De 20 industrias que sigue el Radar. La fuerza de 13 semanas describe el pasado: no garantiza que siga.", "small")]

    # 5 · Índices del mundo
    G.chapter(st, "ÍNDICES DEL MUNDO", "Los 19 índices, de un vistazo",
              f"Cierre del {datetime.strptime(INDICES['asOf'], '%Y-%m-%d').strftime('%d/%m/%Y')}, en moneda local.")
    names = {i[0]: i[1] for i in G.INDEX_GUIDE}
    cards = [c for c in INDICES["indices"]]
    rows = [["Índice", "Nivel", "1 año", "5 años"]] + \
           [[names.get(c["id"], c["name"]), num(c["level"], 0), signed(c["y1"] / 100), signed(c["y5"] / 100, 0)] for c in cards]
    top = max(cards, key=lambda c: c["y1"]); low = min(cards, key=lambda c: c["y1"])
    st += [table(rows, [.4, .2, .2, .2], compact=True),
           P(f"En un año lideró {names.get(top['id'], top['name'])} ({signed(top['y1'] / 100)}) y quedó último "
             f"{names.get(low['id'], low['name'])} ({signed(low['y1'] / 100)}). En moneda local: para un inversionista en dólares, "
             "el tipo de cambio puede sumar o restar.", "body")]

    # 6 · Brújula del mes
    ev = next(e for e in BRUJULA["events"] if e["id"] == EVENT_ID)
    G.chapter(st, "BRÚJULA DEL MES", ev["es"], ev["noteEs"])
    labels = [("w1", "1 semana"), ("m1", "1 mes"), ("m3", "3 meses"), ("m6", "6 meses"), ("m12", "12 meses")]
    rows = [["Índice"] + [l for _, l in labels]]
    idx_names = {i["id"]: i["name"] for i in BRUJULA["indices"]}
    for k, s in ev["series"].items():
        rows.append([idx_names.get(k, k)] + [signed(s["h"][h] / 100) if s["h"].get(h) is not None else "—" for h, _ in labels])
    base = datetime.strptime(ev["base"], "%Y-%m-%d").strftime("%d/%m/%Y")
    st += [table(rows, [.28] + [.144] * 5, compact=True),
           P(f"Variación frente al último cierre antes del evento ({base}). Fuente: Yahoo Finance; la misma de la Brújula histórica de la web.", "small"),
           Box([P("<b>Por qué lo elegimos este mes.</b> Con la tasa a 10 años cerca de "
                  f"{num(lv['us10y'][END], 1)} %, conviene recordar qué pasó la última vez que unas tasas altas rompieron algo: "
                  "un banco con bonos largos que perdieron valor. Mira cuánto duró la caída y cuánto tardó cada índice en volver.", "box")],
               fill=HexColor("#E3F0F0")), Spacer(1, 10)]

    # 7 · Tarea del mes y fuentes
    st += [Paragraph("Tu tarea del mes (15 minutos)", S["h2"]),
           *bullets(["Anota en tu diario la tasa a 10 años, el DXY y el cuadrante de los sectores que tienes.",
                     "Revisa si algún sector o activo superó el peso máximo que fijaste en tu política.",
                     "Si algo cambió de cuadrante, escribe qué harías según tu política, no según el titular.",
                     "Compara tu cartera con el índice que usas de referencia a 1 año."]),
           Spacer(1, 8),
           P(f"Fuentes: Yahoo Finance (cierres semanales ajustados al {AS_OF}; índices al cierre del "
             f"{datetime.strptime(INDICES['asOf'], '%Y-%m-%d').strftime('%d/%m/%Y')}); proveedores oficiales de cada índice "
             "(metodología); Departamento del Tesoro de EE. UU. (tasas). Mismo cálculo de rotación que la página Radar de arkezinvest.com.",
             "small")]
    return st


def RL_map():
    return G.RotationMap(END, size=W * 0.5)


def main():
    DEST.parent.mkdir(parents=True, exist_ok=True)
    doc = Doc(DEST)
    doc.build(build())
    print(DEST.relative_to(ROOT), DEST.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
