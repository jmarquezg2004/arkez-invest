"""Guía de comparación gratuita: "Antes de invertir", contada con el caso de Isa.

Usa el mismo sistema visual de la Guía Premium (La edición Arkez) y las mismas cifras del Laboratorio Arkez,
para que la guía, el Excel y la web cuenten una sola historia. Cada número se calcula aquí.
Salida: deployment/research/privado/guia-de-comparacion.pdf (fuera de la exportación pública).
"""
import importlib.util
import os
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib.colors import HexColor, white
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import CondPageBreak, NextPageTemplate, PageBreak, Paragraph, Spacer, Table, TableStyle

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("premium", ROOT / "scripts/generate-premium-guide.py")
G = importlib.util.module_from_spec(spec)
spec.loader.exec_module(G)
P, Box, Bars, art, table, bullets, money, pct = G.P, G.Box, G.Bars, G.art, G.table, G.bullets, G.money, G.pct
S, F, W, M = G.S, G.F, G.W, G.M
INK, MAROON, TEAL, MUSTARD, PANEL, PAPER2, NIGHT, MUTED = G.INK, G.MAROON, G.TEAL, G.MUSTARD, G.PANEL, G.PAPER2, G.NIGHT, G.MUTED
PAGE_W, PAGE_H, NOTICE = G.PAGE_W, G.PAGE_H, G.NOTICE
DEST = ROOT / "deployment/research/privado/guia-de-comparacion.pdf"
ARTDIR = "scripts/guide-art"
SITE = os.environ.get("ARKEZ_SITE_URL", "https://arkezinvest.com")
PLANS_URL = SITE + "/planes/"
LAB_URL = SITE + "/recursos/archivos/laboratorio-financiero.xlsx"

# ---------- el caso de Isa: las mismas cifras del Laboratorio Arkez ----------
INCOME, FIXED, VARIABLE = 2000, 970, 550
SPEND = FIXED + VARIABLE
SAVING = INCOME - SPEND
ESSENTIAL = FIXED + 300
CASH, TARGET_MONTHS = 3000, 6
GOAL, YEARS, START, MONTHLY, RATE, INFL = 25000, 5, 1000, 300, .06, .035


def fv(rate, months, payment, present):
    r = rate / 12
    g = (1 + r) ** months
    return present * g + payment * (g - 1) / r


def needed(rate, months, present, goal):
    r = rate / 12
    g = (1 + r) ** months
    return (goal - present * g) * r / (g - 1)


FUTURE = fv(RATE, YEARS * 12, MONTHLY, START)
PUT_IN = START + MONTHLY * YEARS * 12
NEED = needed(RATE, YEARS * 12, START, GOAL)
REAL = FUTURE / (1 + INFL) ** YEARS
OPTS = [("Cuenta remunerada", .04, 0, 0, 0, 0), ("ETF global de acciones", .07, .002, .005, 2, -.35)]
AMOUNT, CYEARS = 5000, 10


def opt(r, fee, entry):
    return AMOUNT * (1 - entry) * (1 + r - fee) ** CYEARS, AMOUNT * (1 - entry) * (1 + r) ** CYEARS


STRESS = [("Efectivo y CDs", 3000, 0), ("Bonos", 1000, -.10), ("ETF de acciones", 4000, -.35),
          ("Acciones individuales", 1000, -.50), ("Criptoactivos", 500, -.75)]
TOTAL = sum(v for _, v, _ in STRESS)
LOSS = sum(v * d for _, v, d in STRESS)
ACCEPT = -.15


class Doc(G.Doc):
    def __init__(self, path):
        super().__init__(path)
        self.title = "Antes de invertir · Guía de comparación Arkez"

    def chrome(self, c, doc):
        c.setFillColor(G.PAPER); c.rect(0, 0, PAGE_W, PAGE_H, stroke=0, fill=1)
        c.setFillColor(INK); c.setFont(F["mono"], 8.5); c.drawString(M, PAGE_H - 40, "ARKEZ INVEST · GUÍA GRATIS")
        c.setFillColor(MAROON); c.drawRightString(PAGE_W - M, PAGE_H - 40, self.part.upper())
        c.setStrokeColor(INK); c.setLineWidth(1.6); c.line(M, PAGE_H - 48, PAGE_W - M, PAGE_H - 48)
        self.footer(c, doc)


class Cover(G.Flowable):
    def wrap(self, *_):
        return PAGE_W, PAGE_H

    def draw(self):
        c = self.canv
        from PIL import Image
        import io
        from reportlab.lib.utils import ImageReader
        im = Image.open(ROOT / ARTDIR / "free-cover.webp").convert("RGB")
        im.thumbnail((1200, 1600))
        buf = io.BytesIO(); im.save(buf, "JPEG", quality=78); buf.seek(0)
        ih = PAGE_W * im.size[1] / im.size[0]
        top_h = PAGE_H * .62
        c.saveState(); p = c.beginPath(); p.rect(0, PAGE_H - top_h, PAGE_W, top_h); c.clipPath(p, stroke=0)
        c.drawImage(ImageReader(buf), 0, PAGE_H - top_h - (ih - top_h) * .35, PAGE_W, ih); c.restoreState()
        c.setFillColor(NIGHT); c.rect(0, 0, PAGE_W, PAGE_H - top_h, stroke=0, fill=1)
        c.setFillColor(MUSTARD); c.rect(0, PAGE_H - top_h - 6, PAGE_W, 8, stroke=0, fill=1)
        y = PAGE_H - top_h - 52
        c.setFillColor(MUSTARD); c.setFont(F["mono"], 11); c.drawString(M, y, "ARKEZ INVEST · GUÍA GRATIS · EDICIÓN 2027")
        c.setFillColor(white); c.setFont(F["display"], 46); c.drawString(M, y - 54, "Antes de invertir")
        c.setFont(F["italic"], 24); c.setFillColor(HexColor("#F1C9CF")); c.drawString(M, y - 88, "Seis preguntas para comparar con criterio")
        c.setFillColor(HexColor("#E9DCC6")); c.setFont(F["text"], 12)
        for i, line in enumerate(["Sigue a Isa: cuánto le queda al mes, cuánto aguanta, si llega a su meta,",
                                  "cómo compara dos opciones y qué pasaría en un año malo."]):
            c.drawString(M, y - 120 - i * 17, line)
        c.setFont(F["text"], 8.5); c.setFillColor(HexColor("#BDB3A3"))
        c.drawString(M, 52, NOTICE); c.drawString(M, 40, "Caso ilustrativo con cifras calculadas; no son pronósticos ni recomendaciones.")


def step(st, number, title, question, image, lead):
    st += [G.PartMarker(f"Paso {number} · {title}"), NextPageTemplate("page"), PageBreak(),
           P(f"PASO {number} DE 6", "kicker"), Paragraph(title, S["h1"]),
           Paragraph(question, ParagraphStyle("q", parent=S["quote"], textColor=MAROON, fontSize=16, leading=20)),
           Spacer(1, 4), art(f"{ARTDIR}/{image}", W, ratio=16 / 5.4), Spacer(1, 8), P(lead, "lead")] if image else \
          [G.PartMarker(f"Paso {number} · {title}"), NextPageTemplate("page"), PageBreak(), P(f"PASO {number} DE 6", "kicker"),
           Paragraph(title, S["h1"]), Paragraph(question, ParagraphStyle("q", parent=S["quote"], textColor=MAROON, fontSize=16, leading=20)), Spacer(1, 6), P(lead, "lead")]


def your_turn(lines):
    rows = [[P(f"<b>{escape(l)}</b>", "cell"), ""] for l in lines]
    t = Table(rows, colWidths=[W * .5, W * .4])
    t.setStyle(TableStyle([("LINEBELOW", (1, 0), (1, -1), .8, INK), ("VALIGN", (0, 0), (-1, -1), "BOTTOM"),
                           ("TOPPADDING", (0, 0), (-1, -1), 5), ("LEFTPADDING", (0, 0), (-1, -1), 0)]))
    return Box([P("<b>Tu turno</b> · escribe tus cifras", "box"), t], fill=HexColor("#FFF3D6"), shadow=MUSTARD)


def isa_says(text):
    return Box([P(f"<b>Isa</b> · {text}", "box")], fill=PANEL, shadow=MAROON)


def build():
    st = [Cover(), NextPageTemplate("page"), PageBreak(), G.PartMarker("Cómo usar esta guía")]
    st += [P("ANTES DE EMPEZAR", "kicker"), Paragraph("Una historia, seis preguntas", S["h1"]),
           P("Esta guía no te dice qué comprar. Te enseña a hacer las preguntas que casi nadie hace antes de invertir, "
             "con un caso completo y números calculados. Al final tendrás tu propia hoja de decisión.", "lead"),
           isa_says(f"Tengo 31 años, gano {money(INCOME)} netos al mes y quiero juntar {money(GOAL)} para la cuota inicial de "
                    f"un apartamento en {YEARS} años. Tengo {money(CASH)} ahorrados y una cartera pequeña. ¿Voy bien?"),
           Spacer(1, 12),
           table([["Paso", "La pregunta", "Lo que descubre Isa"],
                  ["1 · Mi caja", "¿Cuánto me queda cada mes?", f"Ahorra {money(SAVING)}, el {pct(SAVING / INCOME, 0)} de lo que gana"],
                  ["2 · Mi colchón", "¿Cuántos meses aguanto sin ingresos?", f"{CASH / ESSENTIAL:.1f} meses; le faltan {money(ESSENTIAL * TARGET_MONTHS - CASH)}".replace(".", ",", 1)],
                  ["3 · Mi meta", "¿Llego con lo que aporto?", f"Llega a {money(FUTURE)}: le faltan {money(GOAL - FUTURE)}"],
                  ["4 · Comparar", "¿Cuál de dos opciones me deja más?", "La que rinde más también puede caer más"],
                  ["5 · Costos", "¿Cuánto se va en comisiones?", "Un 0,2 % anual se nota en 10 años"],
                  ["6 · Año malo", "¿Cuánto podría perder?", f"{pct(LOSS / TOTAL, 0)} de su cartera: más de lo que acepta"]],
                 [.2, .38, .42]),
           Spacer(1, 12),
           Box([P("<b>Cómo leerla.</b> Cada paso tiene una pregunta, la respuesta de Isa y un recuadro <b>Tu turno</b> para tus cifras. "
                  "El Laboratorio Arkez en Excel hace los mismos cálculos con tus datos en minutos.", "box")], fill=PAPER2)]

    # ---- Paso 1
    step(st, 1, "Mi caja", "¿Cuánto me queda cada mes?", "free-caja.webp",
         "Antes de hablar de rentabilidad hay que saber cuánto dinero queda libre. Es la cifra que alimenta todo lo demás: "
         "el colchón, la meta y cuánto puedes arriesgar.")
    st += [Bars([("Ingresos", INCOME, money(INCOME)), ("Gastos fijos", -FIXED, money(FIXED)), ("Gastos variables", -VARIABLE, money(VARIABLE)),
                 ("Le queda", SAVING, money(SAVING))], color=[TEAL, MAROON, MAROON, MUSTARD], row_h=24, label_w=120),
           Spacer(1, 8),
           P(f"Isa ahorra <b>{money(SAVING)} al mes, el {pct(SAVING / INCOME, 0)}</b>. La referencia común es ahorrar al menos el 20 %: "
             "va bien. Si estuviera por debajo, lo primero a revisar son los gastos variables, no los fijos.", "body"),
           your_turn(["Ingresos netos del mes", "Gastos fijos", "Gastos variables", "Te queda (ingresos − gastos)", "Tasa de ahorro (te queda ÷ ingresos)"])]

    # ---- Paso 2
    step(st, 2, "Mi colchón", "¿Cuántos meses aguanto si dejo de recibir ingresos?", "free-colchon.webp",
         "El colchón es dinero para emergencias. Va en una cuenta que puedas retirar en uno o dos días, porque en una emergencia "
         "no puedes esperar a que el mercado se recupere.")
    target = ESSENTIAL * TARGET_MONTHS
    st += [table([["Cifra", "Cálculo", "Isa"],
                  ["Gasto esencial al mes", "Fijos + mercado", money(ESSENTIAL)],
                  ["Colchón objetivo", f"Gasto esencial × {TARGET_MONTHS} meses", money(target)],
                  ["Hoy aguanta", "Ahorro ÷ gasto esencial", f"{CASH / ESSENTIAL:.1f} meses".replace(".", ",")],
                  ["Le falta", "Objetivo − ahorro", money(target - CASH)],
                  ["Lo completa en", "Lo que falta ÷ ahorro mensual", f"{(target - CASH) / SAVING:.1f} meses".replace(".", ",")]],
                 [.34, .4, .26]), Spacer(1, 10),
           isa_says("Primero completo el colchón en unos 10 meses. Invertir antes sería arriesgar el dinero que me protege."),
           Spacer(1, 10),
           your_turn(["Gasto esencial × meses a cubrir", "Ahorro disponible hoy", "Meses que aguantas"])]

    # ---- Paso 3
    step(st, 3, "Mi meta", "¿Llego a mi meta con lo que aporto?", "free-meta.webp",
         f"Isa pone {money(START)} al inicio y {money(MONTHLY)} al mes durante {YEARS} años, con una rentabilidad supuesta de "
         f"{pct(RATE, 0)} anual. El interés compuesto hace que el dinero gane sobre lo que ya ganó.")
    rows = [(f"Año {y}", fv(RATE, y * 12, MONTHLY, START), money(fv(RATE, y * 12, MONTHLY, START))) for y in range(1, YEARS + 1)]
    st += [Bars(rows + [("Meta", GOAL, money(GOAL))], color=[TEAL] * YEARS + [MUSTARD], row_h=21, label_w=70, maxv=GOAL),
           Spacer(1, 8),
           table([["Resultado", "Isa"],
                  ["Tendrá al final", money(FUTURE)], ["Lo que aportó ella", money(PUT_IN)], ["Lo que generó el interés compuesto", money(FUTURE - PUT_IN)],
                  [f"En dinero de hoy (inflación {pct(INFL, 1)})", money(REAL)], ["Aporte mensual que sí cumple la meta", money(NEED)]], [.6, .4]),
           Spacer(1, 8),
           P(f"<b>No llega</b>: le faltan {money(GOAL - FUTURE)}. Tiene tres palancas: subir el aporte a unos {money(NEED)}, "
             "alargar el plazo o ajustar la meta. Subir la rentabilidad supuesta no es una palanca: es un deseo.", "body")]

    # ---- Paso 4
    step(st, 4, "Comparar dos opciones", "¿Cuál me deja más, y qué arriesgo?", "free-comparar.webp",
         f"Para comparar se usan los mismos datos: {money(AMOUNT)} durante {CYEARS} años. Luego se miran cinco criterios, no uno.")
    (na, ga), (nb, gb) = opt(*OPTS[0][1:4]), opt(*OPTS[1][1:4])
    st += [table([["Criterio", OPTS[0][0], OPTS[1][0]],
                  ["Rentabilidad anual supuesta", pct(OPTS[0][1], 0), pct(OPTS[1][1], 0)],
                  ["Costos (comisión anual / entrada)", "0 % / 0 %", "0,2 % / 0,5 %"],
                  ["Días para tener el dinero", "0", "2"],
                  ["Caída posible en un año malo", "0 %", "−35 %"],
                  ["Valor final después de costos", money(na), money(nb)],
                  ["Pérdida si el año malo llega al empezar", money(0), money(AMOUNT * -.35)]],
                 [.4, .3, .3]), Spacer(1, 10),
           Box([P("<b>Los cinco criterios</b>", "box"), *bullets([
               "<b>Costo total</b>: comisión, spread, cambio de moneda y retiro, no solo la comisión anunciada.",
               "<b>Riesgo</b>: la peor caída histórica del producto, no el promedio.",
               "<b>Liquidez</b>: cuántos días tarda el dinero en volver a tu cuenta.",
               "<b>Plazo</b>: si necesitas el dinero antes, el riesgo pesa más que la rentabilidad.",
               "<b>Regulación</b>: quién vigila al emisor y quién custodia tus activos."])], fill=PANEL),
           Spacer(1, 8),
           isa_says(f"La opción B me deja {money(nb - na)} más en 10 años, pero mi cuota inicial es en 5. "
                    "Para esa meta pesa más que no caiga justo cuando la necesito.")]

    # ---- Paso 5
    step(st, 5, "Los costos que no ves", "¿Cuánto se va en comisiones?", None,
         "Una comisión pequeña se cobra cada año sobre un saldo que crece. Por eso su efecto también crece.")
    fees = [0, .002, .005, .01, .02]
    vals = [(f"Comisión {pct(f, 1)}", AMOUNT * (1 + .07 - f) ** CYEARS, money(AMOUNT * (1 + .07 - f) ** CYEARS)) for f in fees]
    st += [P(f"{money(AMOUNT)} a {CYEARS} años con la misma rentabilidad supuesta de 7 %, cambiando solo la comisión anual:", "body"),
           Bars(vals, color=[TEAL, TEAL, MUSTARD, MAROON, MAROON], row_h=24, label_w=110), Spacer(1, 8),
           P(f"Entre pagar 0 % y 2 % al año hay <b>{money(vals[0][1] - vals[-1][1])}</b> de diferencia al final: "
             f"el {pct((vals[0][1] - vals[-1][1]) / vals[0][1], 0)} del resultado.", "body"),
           your_turn(["Comisión anual del producto (TER)", "Costo de entrada (comisión y cambio)", "Costo de retiro", "Costo total del primer año"])]

    # ---- Paso 6
    step(st, 6, "Un año malo", "¿Cuánto podría perder, y lo aguantaría sin vender?", "free-estres.webp",
         "Una prueba de estrés supone caídas fuertes para cada tipo de activo y suma el golpe. No predice: te prepara.")
    st += [Bars([(n, v * d, money(v * d)) for n, v, d in STRESS if d], color=MAROON, row_h=24, label_w=130), Spacer(1, 8),
           table([["Resultado", "Isa"], ["Cartera total", money(TOTAL)], ["Pérdida en el año malo", money(LOSS)],
                  ["Caída de la cartera", pct(LOSS / TOTAL, 0)], ["Pérdida máxima que acepta sin vender", pct(ACCEPT, 0)],
                  ["La pérdida equivale a", f"{-LOSS / ESSENTIAL:.1f} meses de gasto esencial".replace(".", ",")]], [.6, .4]),
           Spacer(1, 8),
           P(f"La caída supuesta ({pct(LOSS / TOTAL, 0)}) supera lo que Isa acepta ({pct(ACCEPT, 0)}). Si llegara, probablemente vendería en "
             "el peor momento. La solución no es adivinar el mercado: es bajar el peso de lo más volátil hasta que la caída sea soportable.", "body")]

    # ---- Bonus: los índices del mundo
    st += [G.PartMarker("Los índices del mundo"), NextPageTemplate("page"), PageBreak(), P("BONUS · PARA ENTENDER LAS NOTICIAS", "kicker"),
           Paragraph("Los índices del mundo, de un vistazo", S["h1"]),
           P("Cuando dicen «la bolsa subió», casi siempre hablan de un índice: una canasta de empresas que se resume en un número. "
             "Estos son los 19 que más vas a escuchar.", "lead"),
           art(f"{ARTDIR}/free-indices.webp", W, max_h=105), Spacer(1, 6)]
    rows = [["Índice", "Qué mide", "Quién lo calcula"]]
    for _i, name, what, _w, by, _etf in G.INDEX_GUIDE:
        rows.append([name, what, by])
    st += [table(rows, [.22, .52, .26], compact=True), Spacer(1, 8),
           Box([P("<b>Tres claves para leerlos.</b>", "box"), *bullets([
               "<b>No compares puntos entre índices</b>: cada uno empezó en un número distinto. Compara porcentajes.",
               "<b>Mira cómo pondera</b>: la mayoría da más peso a las empresas más grandes; el Dow y el Nikkei, a las de precio más alto.",
               "<b>Un índice no se compra directo</b>: se sigue con un fondo o ETF que copia su lista. Antes, revisa qué índice copia y cuánto cobra."])],
               fill=PANEL, shadow=MUSTARD),
           P("Fuentes: la página oficial de cada proveedor (S&P Dow Jones Indices, Nasdaq, FTSE Russell, STOXX, Euronext, BME, Nikkei, "
             "Hang Seng Indexes, Bolsa de Shanghái, NSE Indices, BSE, MSCI y B3). Fichas, cifras y una Visual Story por índice en "
             f"{SITE.split('//')[-1]}/explore/indices/.", "small")]

    # ---- Señales de alerta
    st += [G.PartMarker("Señales de alerta"), NextPageTemplate("page"), PageBreak(), P("ANTES DE FIRMAR", "kicker"),
           Paragraph("Siete señales para alejarte", S["h1"]), Spacer(1, 4),
           art(f"{ARTDIR}/free-alerta.webp", W, ratio=16 / 5.4), Spacer(1, 10),
           table([["Señal", "Por qué preocupa"],
                  ["Rentabilidad fija y alta, por ejemplo 5 % al mes", "5 % mensual compuesto es casi 80 % al año. Ningún negocio legítimo lo garantiza."],
                  ["Presión para decidir hoy", "La prisa impide comparar. Una buena opción sigue ahí mañana."],
                  ["Te pagan por traer a otros", "Si el rendimiento depende de nuevos clientes, es una pirámide."],
                  ["No sabes quién la vigila", "Busca al emisor en el registro del regulador de tu país."],
                  ["No puedes retirar cuando quieras", "Revisa plazos, penalidades y bloqueos antes de entrar."],
                  ["No entiendes cómo gana dinero", "Si no puedes explicarlo en dos frases, no inviertas aún."],
                  ["Solo te muestran ganancias", "Pide la peor caída histórica y los costos por escrito."]], [.42, .58])]

    # ---- Hoja de decisión
    st += [G.PartMarker("Tu hoja de decisión"), NextPageTemplate("page"), PageBreak(), P("PARA IMPRIMIR", "kicker"),
           Paragraph("Tu hoja de decisión", S["h1"]),
           P("Complétala antes de poner dinero en cualquier producto. Si no puedes llenar una línea, esa es la pregunta que debes resolver primero.", "lead")]
    lines = ["¿Para qué es este dinero?", "¿Cuándo lo voy a necesitar?", "¿Mi colchón está completo?", "Producto que estoy evaluando",
             "Quién lo emite y quién lo vigila", "Costo total al año", "Días para recuperar el dinero", "Peor caída histórica",
             "¿Aguanto esa caída sin vender?", "¿Con qué lo comparé?", "Decisión y fecha de revisión"]
    t = Table([[P(f"<b>{escape(l)}</b>", "cell"), ""] for l in lines], colWidths=[W * .42, W * .58])
    t.setStyle(TableStyle([("GRID", (0, 0), (-1, -1), .6, INK), ("BOX", (0, 0), (-1, -1), 1.6, INK),
                           ("BACKGROUND", (0, 0), (0, -1), PANEL), ("TOPPADDING", (0, 0), (-1, -1), 11), ("BOTTOMPADDING", (0, 0), (-1, -1), 11)]))
    st += [t]

    # ---- Siguiente paso
    st += [G.PartMarker("Siguiente paso"), NextPageTemplate("part"), PageBreak(), Spacer(1, 20),
           Paragraph("SIGUIENTE PASO", ParagraphStyle("pk", parent=S["kicker"], textColor=MUSTARD, fontSize=12)),
           Paragraph("Haz estos cálculos con tus números", ParagraphStyle("pt", parent=S["h1"], textColor=white, fontSize=34, leading=37)),
           Paragraph("El Laboratorio Arkez en Excel repite los seis pasos con tus datos: solo escribes en las celdas amarillas y el tablero se arma solo. "
                     "Viene gratis con tu cuenta.", ParagraphStyle("pl", parent=S["lead"], textColor=HexColor("#E8F1F1"))),
           Spacer(1, 12),
           table([["Plan", "Precio", "Lo principal"],
                  ["Gratis", "USD 0", "Todo el contenido público, esta guía, el Laboratorio Arkez y 20 créditos al mes"],
                  ["Básico", "USD 20 al mes", "200 créditos e informes y modelos Research del catálogo"],
                  ["Plus", "USD 49 al mes", "600 créditos, 1 sesión en vivo incluida, Taller y Guía Premium, rutina de estudio"]], [.16, .2, .64]),
           Spacer(1, 12),
           Paragraph(f'<link href="{PLANS_URL}" color="#E3A83B"><b>Ver planes y créditos: {escape(PLANS_URL)}</b></link>',
                     ParagraphStyle("u", parent=S["body"], textColor=MUSTARD, fontSize=12)),
           Paragraph(f'<link href="{LAB_URL}" color="#E3A83B">Descargar el Laboratorio Arkez</link>',
                     ParagraphStyle("u2", parent=S["body"], textColor=MUSTARD)),
           Spacer(1, 16),
           Paragraph("ESTA SEMANA", ParagraphStyle("pk2", parent=S["kicker"], textColor=MUSTARD, fontSize=11)),
           table([["Día", "Qué hacer", "Tiempo"],
                  ["Lunes", "Anota ingresos y gastos del último mes (paso 1)", "20 min"],
                  ["Miércoles", "Calcula tu colchón y cuántos meses aguantas (paso 2)", "15 min"],
                  ["Viernes", "Escribe tu meta con monto y fecha, y prueba el aporte (paso 3)", "20 min"],
                  ["Domingo", "Llena la hoja de decisión con un producto que estés mirando", "30 min"]], [.18, .64, .18]),
           Spacer(1, 14),
           Paragraph("Fuentes: Investor.gov (interés compuesto, fraudes y esquemas Ponzi), FINRA (riesgo de concentración), "
                     "proveedores oficiales de cada índice (bonus de índices), "
                     "SEC y FINRA BrokerCheck (registro de intermediarios en EE. UU.), FDIC (seguro de depósitos). " + NOTICE,
                     ParagraphStyle("fn", parent=S["small"], textColor=HexColor("#D6E4E4")))]
    return st


def main():
    DEST.parent.mkdir(parents=True, exist_ok=True)
    doc = Doc(DEST)
    doc.build(build())
    print(DEST.relative_to(ROOT), DEST.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
