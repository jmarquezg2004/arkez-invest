"""Laboratorio Arkez: libro de trabajo guiado en seis pasos, con el caso de Isa como ejemplo editable.

Cada hoja responde una sola pregunta. Solo las celdas amarillas se escriben; el resto se calcula.
Los valores en caché se calculan aquí mismo para que la vista previa (sin recalcular) muestre cifras correctas.
"""
from datetime import datetime
from pathlib import Path

import xlsxwriter

ROOT = Path(__file__).resolve().parents[1]
WORKBOOK = ROOT / "public/recursos/archivos/laboratorio-financiero.xlsx"

PAPER, INK, MAROON, GOLD, TEAL, SOFT = "#FBF6EC", "#17120D", "#7B2335", "#C9A24B", "#20686B", "#EFE6D3"
INPUT, CALC, GOOD, WARN, BAD = "#FFF0A8", "#F4EEE2", "#DCEFE3", "#FFF1D6", "#F8DCDC"
MONEY = '"USD" #,##0;[Red]-"USD" #,##0'
MONEY2 = '"USD" #,##0.00;[Red]-"USD" #,##0.00'
PCT = '0.0%;[Red]-0.0%'
MONTHS = '0.0" meses"'

SHEETS = ["Empieza aquí", "1 Mi caja", "2 Mi colchón", "3 Mi meta", "4 Comparar", "5 Prueba de estrés", "6 Mi tablero"]
QUESTIONS = {
    "1 Mi caja": "¿Cuánto me queda cada mes?",
    "2 Mi colchón": "¿Cuántos meses aguanto si dejo de recibir ingresos?",
    "3 Mi meta": "¿Llego a mi meta con lo que aporto?",
    "4 Comparar": "¿Cuál de dos opciones me deja más, y qué arriesgo?",
    "5 Prueba de estrés": "¿Cuánto podría perder en un año malo?",
    "6 Mi tablero": "Todo en una página",
}

# ---------------- Caso de Isa (ejemplo editable) ----------------
INCOME = [("Salario neto", 1800), ("Ingresos extra", 200)]
FIXED = [("Vivienda", 550), ("Servicios", 120), ("Transporte", 90), ("Cuotas de deudas", 150), ("Seguros", 60)]
VARIABLE = [("Mercado", 300), ("Ocio y salidas", 150), ("Otros", 100)]
SAVED_CASH, TARGET_MONTHS = 3000, 6
GOAL_NAME, GOAL, YEARS, START, MONTHLY, RATE, INFLATION = "Cuota inicial de vivienda", 25000, 5, 1000, 300, .06, .035
OPTIONS = [  # nombre, rentabilidad anual supuesta, comisión anual, costo de entrada, días para retirar, caída en un año malo
    ("Cuenta remunerada", .04, 0, 0, 0, 0),
    ("ETF global de acciones", .07, .002, .005, 2, -.35),
]
COMPARE_AMOUNT, COMPARE_YEARS = 5000, 10
STRESS = [("Efectivo y CDs", 3000, 0), ("Bonos", 1000, -.10), ("ETF de acciones", 4000, -.35),
          ("Acciones individuales", 1000, -.50), ("Criptoactivos", 500, -.75)]
ACCEPTED_LOSS = -.15


def fv(rate, months, payment, present):
    """Valor futuro como FV(r/12, n, -aporte, -inicial)."""
    r = rate / 12
    if r == 0:
        return present + payment * months
    growth = (1 + r) ** months
    return present * growth + payment * (growth - 1) / r


def pmt_needed(rate, months, present, goal):
    """Aporte mensual que cumple la meta: PMT(r/12, n, inicial, -meta)."""
    r = rate / 12
    if r == 0:
        return (goal - present) / months
    growth = (1 + r) ** months
    return (goal - present * growth) * r / (growth - 1)


def build():
    WORKBOOK.parent.mkdir(parents=True, exist_ok=True)
    book = xlsxwriter.Workbook(WORKBOOK, {"strings_to_formulas": False, "strings_to_urls": False})
    book.set_properties({"title": "Laboratorio Arkez", "author": "Arkez Invest", "created": datetime(2026, 12, 21),
                         "comments": "Libro de trabajo educativo en seis pasos. No constituye asesoría de inversión personalizada."})
    book.set_calc_mode("auto")
    book.set_size(1500, 950)
    F = {}

    def fmt(name, **props):
        base = {"font_name": "Arial", "font_size": 11, "font_color": INK, "valign": "vcenter"}
        base.update(props)
        F[name] = book.add_format(base)
        return F[name]

    fmt("title", font_size=22, bold=True, font_color="#FFFFFF", bg_color=MAROON, indent=1)
    fmt("question", font_size=14, bold=True, font_color=INK, bg_color=SOFT, indent=1)
    fmt("help", font_color="#4A4038", text_wrap=True, valign="top")
    fmt("helpbox", font_color="#4A4038", text_wrap=True, valign="top", bg_color=PAPER, border=1, border_color="#E2D6BF")
    fmt("section", bold=True, font_size=12, font_color=MAROON, bottom=2, bottom_color=MAROON)
    fmt("label", text_wrap=True)
    fmt("labelb", bold=True, text_wrap=True)
    fmt("head", bold=True, font_color="#FFFFFF", bg_color=INK, text_wrap=True, align="center")
    for kind, number in (("text", None), ("money", MONEY), ("pct", PCT), ("int", "0"), ("money2", MONEY2)):
        extra = {"num_format": number} if number else {}
        fmt(f"in_{kind}", bg_color=INPUT, border=1, border_color=GOLD, locked=False, **extra)
        fmt(f"out_{kind}", bg_color=CALC, border=1, border_color="#E2D6BF", **extra)
        fmt(f"big_{kind}", bg_color=CALC, bold=True, font_size=16, border=1, border_color="#E2D6BF", **extra)
    fmt("out_year", bg_color=CALC, border=1, border_color="#E2D6BF", num_format="0.0")
    fmt("out_months", bg_color=CALC, border=1, border_color="#E2D6BF", num_format=MONTHS)
    fmt("big_months", bg_color=CALC, bold=True, font_size=16, border=1, border_color="#E2D6BF", num_format=MONTHS)
    fmt("status", bold=True, text_wrap=True, bg_color=CALC, border=1, border_color="#E2D6BF")
    fmt("good", bg_color=GOOD)
    fmt("warn", bg_color=WARN)
    fmt("bad", bg_color=BAD)
    fmt("link", font_color=TEAL, underline=1, bold=True)
    fmt("next", font_color="#FFFFFF", bg_color=TEAL, bold=True, align="center", underline=1)
    fmt("notice", font_size=9, italic=True, font_color="#6B5F53", text_wrap=True)
    fmt("hidden_na", font_color=CALC, bg_color=CALC, border=1, border_color="#E2D6BF", num_format=MONEY)
    fmt("legend_in", bg_color=INPUT, border=1, border_color=GOLD, align="center", bold=True)
    fmt("legend_out", bg_color=CALC, border=1, border_color="#E2D6BF", align="center", bold=True)

    sheets = {}

    def sheet(name, widths):
        ws = book.add_worksheet(name)
        sheets[name] = ws
        ws.hide_gridlines(2)
        ws.set_tab_color(GOLD if name in ("Empieza aquí", "6 Mi tablero") else MAROON)
        for col, width in enumerate(widths):
            ws.set_column(col, col, width)
        last = len(widths) - 1
        ws.set_row(0, 40)
        ws.merge_range(0, 0, 0, last, "Laboratorio Arkez · " + name, F["title"])
        if name in QUESTIONS:
            ws.set_row(1, 28)
            ws.merge_range(1, 0, 1, last, QUESTIONS[name], F["question"])
        ws.set_landscape()
        ws.set_paper(9)
        ws.fit_to_pages(1, 1)
        ws.set_margins(.4, .4, .5, .5)
        ws.set_footer("&L&8Arkez Invest · Material educativo, no constituye asesoría de inversión personalizada.&R&8&P/&N")
        return ws

    def inp(ws, cell, value, kind="money", minimum=None, maximum=None, message=None):
        ws.write(cell, value, F[f"in_{kind}"])
        if kind != "text":
            rule = {"validate": "decimal", "criteria": "between", "minimum": -1e12 if minimum is None else minimum,
                    "maximum": 1e12 if maximum is None else maximum, "error_title": "Revisa el dato",
                    "error_message": message or "Escribe un número en el rango esperado."}
            ws.data_validation(cell, rule)

    def out(ws, cell, formula, value, kind="money"):
        ws.write_formula(cell, formula, F[f"out_{kind}"] if not kind.startswith("big") else F[kind], value)

    def nav(ws, row, current, width):
        index = SHEETS.index(current)
        if index + 1 < len(SHEETS):
            target = SHEETS[index + 1]
            ws.merge_range(row, 0, row, width, "", F["next"])
            ws.write_url(row, 0, f"internal:'{target}'!A1", F["next"], f"Siguiente paso: {target} →")

    # ---------------- Empieza aquí ----------------
    ws = sheet("Empieza aquí", [4, 30, 62, 18])
    ws.set_row(2, 66)
    ws.merge_range("B3:D3", "Seis preguntas, una por hoja. Sigue el orden: cada paso usa el resultado del anterior. "
                   "El libro trae el caso de Isa como ejemplo; reemplaza sus datos por los tuyos.", F["helpbox"])
    ws.write("B5", "Cómo se usa", F["section"])
    ws.write("B6", "Escribe", F["legend_in"]); ws.write("C6", "Celdas amarillas: tus datos. Solo esas se pueden editar.", F["label"])
    ws.write("B7", "Se calcula", F["legend_out"]); ws.write("C7", "Celdas beige: resultados automáticos. Están protegidas para que no se borren.", F["label"])
    ws.write("B8", "¿Volver al ejemplo?", F["labelb"]); ws.write("C8", "Descarga el archivo de nuevo desde tu cuenta Arkez.", F["label"])
    ws.write("B10", "El recorrido", F["section"])
    steps = [("1 Mi caja", "Ingresos y gastos del mes", "10 min"), ("2 Mi colchón", "Fondo para emergencias", "5 min"),
             ("3 Mi meta", "Interés compuesto y aporte necesario", "10 min"), ("4 Comparar", "Dos opciones lado a lado", "10 min"),
             ("5 Prueba de estrés", "Un año malo para tu cartera", "10 min"), ("6 Mi tablero", "Resumen en una página", "2 min")]
    for i, (name, text, time) in enumerate(steps):
        row = 10 + i
        ws.set_row(row, 24)
        ws.write_url(row, 1, f"internal:'{name}'!A1", F["link"], name)
        ws.write(row, 2, f"{QUESTIONS[name]} {text}.", F["label"])
        ws.write(row, 3, time, F["label"])
    ws.write("B18", "El caso de Isa", F["section"])
    ws.set_row(18, 64)
    ws.merge_range("B19:D19", "Isa tiene 31 años, gana USD 2.000 netos al mes y quiere juntar USD 25.000 para la cuota inicial de "
                   "un apartamento en 5 años. Tiene USD 3.000 ahorrados y una cartera pequeña. ¿Va bien? Cada hoja responde una parte.",
                   F["helpbox"])
    ws.set_row(20, 42)
    ws.merge_range("B21:D21", "Material educativo con supuestos. Las rentabilidades y caídas son hipótesis que tú defines, no "
                   "pronósticos. No constituye asesoría de inversión personalizada.", F["notice"])
    nav(ws, 22, "Empieza aquí", 3)
    ws.protect("", {"select_locked_cells": True, "select_unlocked_cells": True})
    ws.activate()

    # ---------------- 1 Mi caja ----------------
    ws = sheet("1 Mi caja", [4, 30, 18, 4, 46])
    ws.write("B4", "Ingresos del mes", F["section"])
    row = 4
    for name, value in INCOME:
        ws.write(row, 1, name, F["label"]); inp(ws, f"C{row+1}", value, minimum=0); row += 1
    income_total = sum(v for _, v in INCOME)
    ws.write(row, 1, "Total ingresos", F["labelb"]); out(ws, f"C{row+1}", f"=SUM(C5:C{row})", income_total)
    r_income = row + 1
    ws.write("B9", "Gastos fijos (llegan todos los meses)", F["section"])
    row = 9
    for name, value in FIXED:
        ws.write(row, 1, name, F["label"]); inp(ws, f"C{row+1}", value, minimum=0); row += 1
    fixed_total = sum(v for _, v in FIXED)
    ws.write(row, 1, "Total fijos", F["labelb"]); out(ws, f"C{row+1}", f"=SUM(C10:C{row})", fixed_total)
    r_fixed = row + 1  # 15
    ws.write("B17", "Gastos variables (puedes ajustarlos)", F["section"])
    row = 17
    for name, value in VARIABLE:
        ws.write(row, 1, name, F["label"]); inp(ws, f"C{row+1}", value, minimum=0); row += 1
    variable_total = sum(v for _, v in VARIABLE)
    ws.write(row, 1, "Total variables", F["labelb"]); out(ws, f"C{row+1}", f"=SUM(C18:C{row})", variable_total)
    r_var = row + 1  # 21
    ws.write("B23", "Resultado", F["section"])
    spend = fixed_total + variable_total
    saving = income_total - spend
    rate = saving / income_total
    ws.write("B24", "Gasto total", F["labelb"]); out(ws, "C24", f"=C{r_fixed}+C{r_var}", spend)
    ws.write("B25", "Te queda cada mes", F["labelb"]); out(ws, "C25", f"=C{r_income}-C24", saving, "big_money")
    ws.write("B26", "Tasa de ahorro", F["labelb"]); out(ws, "C26", f'=IF(C{r_income}>0,C25/C{r_income},0)', rate, "pct")
    status = "Bien: ahorras 20 % o más de lo que ganas." if rate >= .2 else ("Aceptable: entre 10 % y 20 %." if rate >= .1 else "Alerta: ahorras menos del 10 %.")
    ws.set_row(26, 34)
    ws.merge_range("B27:C27", "", F["status"])
    ws.write_formula("B27", '=IF(C26>=0.2,"Bien: ahorras 20 % o más de lo que ganas.",IF(C26>=0.1,"Aceptable: entre 10 % y 20 %.","Alerta: ahorras menos del 10 %."))', F["status"], status)
    for rule, color in (('$C$26>=0.2', "good"), ('AND($C$26>=0.1,$C$26<0.2)', "warn"), ('$C$26<0.1', "bad")):
        ws.conditional_format("B27:C27", {"type": "formula", "criteria": rule, "format": F[color]})
    help_rows = [(4, "Escribe lo que entra al mes después de impuestos. Si tu ingreso varía, usa el promedio de los últimos 6 meses."),
                 (9, "Lo que pagas aunque no quieras: arriendo o cuota, servicios, transporte, deudas y seguros."),
                 (17, "Lo que depende de tus decisiones. Es lo primero que puedes recortar si el mes viene apretado."),
                 (23, "La regla de referencia es ahorrar al menos el 20 %. Si estás por debajo, revisa primero los variables.")]
    for r, text in help_rows:
        ws.set_row(r, 18)
        ws.merge_range(r, 4, r + 3, 4, text, F["helpbox"])
    nav(ws, 29, "1 Mi caja", 4)
    ws.protect("", {"select_locked_cells": True, "select_unlocked_cells": True})

    # ---------------- 2 Mi colchón ----------------
    ws = sheet("2 Mi colchón", [4, 36, 18, 4, 46])
    essentials = fixed_total + VARIABLE[0][1]
    ws.write("B4", "Tus datos", F["section"])
    ws.write("B5", "Ahorro disponible hoy (en efectivo o cuenta)", F["label"]); inp(ws, "C5", SAVED_CASH, minimum=0)
    ws.write("B6", "Meses que quieres cubrir", F["label"]); inp(ws, "C6", TARGET_MONTHS, "int", 1, 24, "Escribe entre 1 y 24 meses.")
    ws.write("B8", "Lo que necesitas", F["section"])
    ws.write("B9", "Gasto esencial al mes (fijos + mercado)", F["label"]); out(ws, "C9", "='1 Mi caja'!C15+'1 Mi caja'!C18", essentials)
    target = essentials * TARGET_MONTHS
    months_covered = SAVED_CASH / essentials
    gap = max(target - SAVED_CASH, 0)
    months_to_fill = gap / saving if saving > 0 else 0
    ws.write("B10", "Colchón objetivo", F["labelb"]); out(ws, "C10", "=C9*C6", target)
    ws.write("B12", "Resultado", F["section"])
    ws.write("B13", "Hoy aguantas", F["labelb"]); out(ws, "C13", "=IF(C9>0,C5/C9,0)", months_covered, "big_months")
    ws.write("B14", "Te falta", F["labelb"]); out(ws, "C14", "=MAX(C10-C5,0)", gap)
    ws.write("B15", "Lo completas en (con tu ahorro mensual)", F["label"]); out(ws, "C15", "=IF('1 Mi caja'!C25>0,C14/'1 Mi caja'!C25,0)", months_to_fill, "out_months".replace("out_", ""))
    status = ("Listo: tu colchón cubre lo que te propusiste." if SAVED_CASH >= target else
              "Primero completa el colchón; después invierte a largo plazo." if months_covered < 3 else
              "Vas bien: ya cubres 3 meses o más; termina de completarlo.")
    ws.set_row(15, 34)
    ws.merge_range("B16:C16", "", F["status"])
    ws.write_formula("B16", '=IF(C5>=C10,"Listo: tu colchón cubre lo que te propusiste.",IF(C13<3,"Primero completa el colchón; después invierte a largo plazo.","Vas bien: ya cubres 3 meses o más; termina de completarlo."))', F["status"], status)
    for rule, color in (('$C$5>=$C$10', "good"), ('AND($C$5<$C$10,$C$13>=3)', "warn"), ('$C$13<3', "bad")):
        ws.conditional_format("B16:C16", {"type": "formula", "criteria": rule, "format": F[color]})
    ws.merge_range("E4:E10", "El colchón es dinero para emergencias: pérdida de empleo, salud o una reparación. Va en una "
                   "cuenta que puedas retirar en uno o dos días, no en acciones ni cripto, porque en una emergencia no "
                   "puedes esperar a que el mercado se recupere.", F["helpbox"])
    ws.merge_range("E12:E16", "Referencia común: de 3 a 6 meses de gasto esencial. Con ingresos variables o personas a cargo, "
                   "conviene acercarse a 6 o más.", F["helpbox"])
    nav(ws, 18, "2 Mi colchón", 4)
    ws.protect("", {"select_locked_cells": True, "select_unlocked_cells": True})
    sheets["2 Mi colchón"].write_formula("C15", "=IF('1 Mi caja'!C25>0,C14/'1 Mi caja'!C25,0)", F["out_months"], months_to_fill)

    # ---------------- 3 Mi meta ----------------
    ws = sheet("3 Mi meta", [4, 36, 18, 4, 10, 16, 16, 4, 40])
    ws.write("B4", "Tu meta", F["section"])
    ws.write("B5", "¿Para qué es?", F["label"]); inp(ws, "C5", GOAL_NAME, "text")
    ws.write("B6", "Monto que necesitas", F["label"]); inp(ws, "C6", GOAL, minimum=0)
    ws.write("B7", "En cuántos años", F["label"]); inp(ws, "C7", YEARS, "int", 1, 30, "Escribe entre 1 y 30 años.")
    ws.write("B9", "Lo que pones", F["section"])
    ws.write("B10", "Dinero inicial", F["label"]); inp(ws, "C10", START, minimum=0)
    ws.write("B11", "Aporte mensual", F["label"]); inp(ws, "C11", MONTHLY, minimum=0)
    ws.write("B12", "Rentabilidad anual supuesta", F["label"]); inp(ws, "C12", RATE, "pct", -.5, .5, "Escribe un porcentaje entre -50 % y 50 %.")
    ws.write("B13", "Inflación anual supuesta", F["label"]); inp(ws, "C13", INFLATION, "pct", -.1, .5, "Escribe un porcentaje entre -10 % y 50 %.")
    months = YEARS * 12
    future = fv(RATE, months, MONTHLY, START)
    real = future / (1 + INFLATION) ** YEARS
    contributed = START + MONTHLY * months
    needed = pmt_needed(RATE, months, START, GOAL)
    ws.write("B15", "Resultado", F["section"])
    ws.write("B16", "Tendrás al final", F["labelb"]); out(ws, "C16", "=IF(C12=0,C10+C11*C7*12,FV(C12/12,C7*12,-C11,-C10))", future, "big_money")
    ws.write("B17", "De eso, lo que aportaste tú", F["label"]); out(ws, "C17", "=C10+C11*C7*12", contributed)
    ws.write("B18", "Lo que generó el interés compuesto", F["label"]); out(ws, "C18", "=C16-C17", future - contributed)
    ws.write("B19", "En dinero de hoy (descontando inflación)", F["label"]); out(ws, "C19", "=C16/(1+C13)^C7", real)
    ws.write("B20", "Aporte mensual que cumple la meta", F["labelb"])
    out(ws, "C20", "=MAX(IF(C12=0,(C6-C10)/(C7*12),PMT(C12/12,C7*12,C10,-C6)),0)", max(needed, 0), "money2")
    status = "Llegas a la meta con tu aporte actual." if future >= GOAL else "No llegas: sube el aporte, alarga el plazo o ajusta la meta."
    ws.set_row(20, 34)
    ws.merge_range("B21:C21", "", F["status"])
    ws.write_formula("B21", '=IF(C16>=C6,"Llegas a la meta con tu aporte actual.","No llegas: sube el aporte, alarga el plazo o ajusta la meta.")', F["status"], status)
    ws.conditional_format("B21:C21", {"type": "formula", "criteria": "$C$16>=$C$6", "format": F["good"]})
    ws.conditional_format("B21:C21", {"type": "formula", "criteria": "$C$16<$C$6", "format": F["bad"]})
    ws.write("E4", "Año", F["head"]); ws.write("F4", "Tu dinero", F["head"]); ws.write("G4", "Meta", F["head"])
    for k in range(0, 31):
        r = 4 + k
        excel_row = r + 1
        year = k * YEARS / 30
        ws.write_formula(r, 4, f"=ROUND({k}*$C$7/30,1)", F["out_year"], round(year, 1))
        months_k = round(k * YEARS * 12 / 30)
        ws.write_formula(r, 5, f"=IF($C$12=0,$C$10+$C$11*ROUND({k}*$C$7*12/30,0),FV($C$12/12,ROUND({k}*$C$7*12/30,0),-$C$11,-$C$10))",
                         F["out_money"], fv(RATE, months_k, MONTHLY, START))
        ws.write_formula(r, 6, "=$C$6", F["out_money"], GOAL)
    chart = book.add_chart({"type": "line"})
    chart.add_series({"name": "Tu dinero", "categories": "='3 Mi meta'!$E$5:$E$35", "values": "='3 Mi meta'!$F$5:$F$35",
                      "line": {"color": MAROON, "width": 2.5}})
    chart.add_series({"name": "Meta", "categories": "='3 Mi meta'!$E$5:$E$35", "values": "='3 Mi meta'!$G$5:$G$35",
                      "line": {"color": GOLD, "width": 2, "dash_type": "dash"}})
    chart.set_title({"name": "Cómo crece tu dinero frente a la meta", "name_font": {"size": 12, "color": INK}})
    chart.set_x_axis({"name": "Años", "num_format": "0", "interval_unit": 6}); chart.set_y_axis({"num_format": MONEY, "major_gridlines": {"visible": True, "line": {"color": "#E8E0D0"}}})
    chart.set_legend({"position": "bottom"}); chart.show_blanks_as("gap"); chart.set_size({"width": 560, "height": 320})
    ws.insert_chart("I4", chart)
    ws.merge_range("I22:I28", "La línea de tu dinero se curva hacia arriba con los años: eso es el interés compuesto, "
                   "ganar rendimiento sobre el rendimiento anterior. La rentabilidad es un supuesto: prueba con uno "
                   "pesimista (por ejemplo 2 %) para ver si aún llegas.", F["helpbox"])
    # ---- Tres escenarios: dónde cruza cada línea la meta ----
    import math
    def nper_years(rate, pay, pv, goal):
        r = rate / 12
        if r == 0: return (goal - pv) / pay / 12 if pay > 0 else None
        num, den = goal * r + pay, pv * r + pay
        if den <= 0 or num / den <= 0: return None
        return math.log(num / den) / math.log(1 + r) / 12
    SPREAD = 0.03
    scen = [("Pesimista", "$C$12-0.03", RATE - SPREAD, TEAL), ("Base", "$C$12", RATE, MAROON), ("Optimista", "$C$12+0.03", RATE + SPREAD, "#3E7B4F")]
    ws.write("B39", "Tres escenarios: cuándo llegas", F["section"])
    ws.write("B40", "Escenario", F["head"]); ws.write("C40", "Llegas en (años)", F["head"])
    for i, (name, ref, rate_v, _) in enumerate(scen):
        r = 40 + i
        ws.write(r, 1, f"{name} ({'−3 pts' if i == 0 else ('+3 pts' if i == 2 else 'tu supuesto')})", F["label"])
        y = nper_years(rate_v, MONTHLY, START, GOAL)
        ws.write_formula(r, 2, f'=IFERROR(IF(({ref})=0,($C$6-$C$10)/$C$11/12,NPER(({ref})/12,-$C$11,-$C$10,$C$6)/12),"No llega")',
                         F["out_year"], round(y, 1) if y else "No llega")
    ws.merge_range("B44:C47", "Cada punto donde una línea cruza la meta es el momento en que llegarías con esa rentabilidad. "
                   "Si los tres cruces quedan lejos, cambia el aporte, no el supuesto.", F["helpbox"])
    ws.set_column("Q:Q", 8); ws.set_column("R:U", 13)
    ws.write("Q4", "Año", F["head"])
    for j, (name, _, _, _) in enumerate(scen): ws.write(3, 17 + j, name, F["head"])
    ws.write("U4", "Meta", F["head"])
    for k in range(0, 31):
        r = 4 + k
        months_k = round(k * 2 * YEARS * 12 / 30)
        ws.write_formula(r, 16, f"=ROUND({k}*2*$C$7/30,2)", F["out_year"], round(k * 2 * YEARS / 30, 2))
        for j, (_, ref, rate_v, _) in enumerate(scen):
            mk = f"ROUND({k}*2*$C$7*12/30,0)"
            ws.write_formula(r, 17 + j, f"=IF(({ref})=0,$C$10+$C$11*{mk},FV(({ref})/12,{mk},-$C$11,-$C$10))", F["out_money"], fv(rate_v, months_k, MONTHLY, START))
        ws.write_formula(r, 20, "=$C$6", F["out_money"], GOAL)
    chart = book.add_chart({"type": "scatter", "subtype": "straight_with_markers"})
    for j, (name, _, _, color) in enumerate(scen):
        col = chr(ord("R") + j)
        chart.add_series({"name": name, "categories": "='3 Mi meta'!$Q$5:$Q$35", "values": f"='3 Mi meta'!${col}$5:${col}$35",
                          "line": {"color": color, "width": 2.25},
                          "marker": {"type": ["diamond", "circle", "triangle"][j], "size": 5, "fill": {"color": color}, "border": {"color": color}}})
    chart.add_series({"name": "Meta", "categories": "='3 Mi meta'!$Q$5:$Q$35", "values": "='3 Mi meta'!$U$5:$U$35",
                      "line": {"color": GOLD, "width": 2.5, "dash_type": "dash"}, "marker": {"type": "none"}})
    chart.set_title({"name": "Tres escenarios frente a tu meta", "name_font": {"size": 12, "color": INK}})
    chart.set_x_axis({"name": "Años", "num_format": "0", "min": 0, "major_gridlines": {"visible": True, "line": {"color": "#EFE8DA"}}})
    chart.set_y_axis({"num_format": MONEY, "min": 0, "major_gridlines": {"visible": True, "line": {"color": "#E8E0D0"}}})
    chart.set_legend({"position": "bottom"}); chart.set_plotarea({"fill": {"color": "#FFFDF8"}}); chart.set_size({"width": 620, "height": 340})
    ws.insert_chart("E39", chart)
    nav(ws, 58, "3 Mi meta", 8)
    ws.protect("", {"select_locked_cells": True, "select_unlocked_cells": True})

    # ---------------- 4 Comparar ----------------
    ws = sheet("4 Comparar", [4, 40, 20, 20, 4, 44])
    ws.write("B4", "Monto que vas a poner", F["label"]); inp(ws, "C4", COMPARE_AMOUNT, minimum=0)
    ws.write("B5", "Durante cuántos años", F["label"]); inp(ws, "C5", COMPARE_YEARS, "int", 1, 40, "Escribe entre 1 y 40 años.")
    ws.write("B7", "", F["head"]); ws.write("C7", "Opción A", F["head"]); ws.write("D7", "Opción B", F["head"])
    labels = [("Nombre", "text"), ("Rentabilidad anual supuesta", "pct"), ("Comisión anual (administración)", "pct"),
              ("Costo de entrada (comisión, cambio de moneda)", "pct"), ("Días para tener el dinero en tu cuenta", "int"),
              ("Caída posible en un año malo", "pct")]
    for i, (label, kind) in enumerate(labels):
        r = 8 + i
        ws.write(r, 1, label, F["label"])
        for j, option in enumerate(OPTIONS):
            limits = {"pct": (-1, 1), "int": (0, 365)}.get(kind, (None, None))
            inp(ws, xlsxwriter.utility.xl_rowcol_to_cell(r, 2 + j), option[i], kind, *limits)
    ws.write("B15", "Resultado", F["section"])
    results = []
    for j, (_, r_, fee, entry, days, drop) in enumerate(OPTIONS):
        net = COMPARE_AMOUNT * (1 - entry) * (1 + r_ - fee) ** COMPARE_YEARS
        gross = COMPARE_AMOUNT * (1 - entry) * (1 + r_) ** COMPARE_YEARS
        results.append((net, COMPARE_AMOUNT * entry + gross - net, COMPARE_AMOUNT * drop))
    for j, column in enumerate("CD"):
        net, costs, worst = results[j]
        out(ws, f"{column}16", f"=$C$4*(1-{column}12)*(1+{column}10-{column}11)^$C$5", net, "big_money")
        out(ws, f"{column}17", f"=$C$4*{column}12+$C$4*(1-{column}12)*((1+{column}10)^$C$5-(1+{column}10-{column}11)^$C$5)", costs)
        out(ws, f"{column}18", f"=$C$4*{column}14", worst)
    ws.write("B16", "Valor final después de costos", F["labelb"])
    ws.write("B17", "Lo que se fue en costos", F["label"])
    ws.write("B18", "Lo que perderías si el año malo llega al empezar", F["label"])
    diff = results[1][0] - results[0][0]
    ws.write("B19", "Diferencia B − A al final", F["labelb"]); out(ws, "C19", "=D16-C16", diff)
    msg = ("B termina con más dinero, pero puede caer más en un año malo. Úsala solo con dinero que no necesites en ese plazo."
           if diff > 0 and results[1][2] < results[0][2] else
           "A termina con más dinero o con menos riesgo. Revisa si los supuestos de B son realistas.")
    ws.set_row(19, 48)
    ws.merge_range("B20:D20", "", F["status"])
    ws.write_formula("B20", '=IF(AND(C19>0,D18<C18),"B termina con más dinero, pero puede caer más en un año malo. Úsala solo con dinero que no necesites en ese plazo.","A termina con más dinero o con menos riesgo. Revisa si los supuestos de B son realistas.")', F["status"], msg)
    ws.conditional_format("B20:D20", {"type": "no_errors", "format": F["warn"]})
    ws.merge_range("F4:F12", "Compara siempre con los mismos datos: monto, plazo y supuestos. Una diferencia de 0,5 % "
                   "al año en comisiones parece pequeña, pero en 10 años se nota. Mira también cuántos días tarda el "
                   "dinero en volver a tu cuenta y cuánto podría caer: rentabilidad sin liquidez ni riesgo es media historia.", F["helpbox"])
    ws.merge_range("F14:F20", "La rentabilidad y la caída son hipótesis tuyas, no promesas. Busca la caída histórica más "
                   "fuerte del producto en su ficha o en la Biblioteca Arkez antes de escribirla.", F["helpbox"])
    nav(ws, 22, "4 Comparar", 5)
    ws.protect("", {"select_locked_cells": True, "select_unlocked_cells": True})

    # ---------------- 5 Prueba de estrés ----------------
    ws = sheet("5 Prueba de estrés", [4, 30, 18, 18, 14, 18, 4, 40])
    ws.write("B4", "Dónde está tu dinero", F["head"]); ws.write("C4", "Monto", F["head"]); ws.write("D4", "Caída supuesta", F["head"])
    ws.write("E4", "Peso", F["head"]); ws.write("F4", "Pérdida", F["head"])
    total = sum(v for _, v, _ in STRESS)
    losses = []
    for i, (name, value, drop) in enumerate(STRESS):
        r = 4 + i
        x = r + 1
        inp(ws, f"B{x}", name, "text"); inp(ws, f"C{x}", value, minimum=0); inp(ws, f"D{x}", drop, "pct", -1, 1)
        out(ws, f"E{x}", f"=IF($C$10>0,C{x}/$C$10,0)", value / total, "pct")
        out(ws, f"F{x}", f"=C{x}*D{x}", value * drop)
        losses.append(value * drop)
    loss = sum(losses)
    ws.write("B10", "Total", F["labelb"]); out(ws, "C10", "=SUM(C5:C9)", total); out(ws, "E10", "=SUM(E5:E9)", 1, "pct"); out(ws, "F10", "=SUM(F5:F9)", loss)
    ws.write("B12", "Resultado", F["section"])
    ws.write("B13", "Tu cartera caería", F["labelb"]); out(ws, "C13", "=IF(C10>0,F10/C10,0)", loss / total, "big_pct")
    ws.write("B14", "Pérdida máxima que aceptas sin vender", F["label"]); inp(ws, "C14", ACCEPTED_LOSS, "pct", -1, 0, "Escribe un porcentaje negativo, por ejemplo -15 %.")
    ws.write("B15", "La pérdida equivale a", F["label"]); out(ws, "C15", "=IF('2 Mi colchón'!C9>0,-F10/'2 Mi colchón'!C9,0)", -loss / essentials, "out_months".replace("out_", ""))
    status = ("La caída supuesta supera lo que aceptas: reduce el peso de lo más volátil o sube tu tolerancia solo si puedes sostenerla."
              if loss / total < ACCEPTED_LOSS else "La caída supuesta está dentro de lo que aceptas.")
    ws.set_row(15, 48)
    ws.merge_range("B16:F16", "", F["status"])
    ws.write_formula("B16", '=IF(C13<C14,"La caída supuesta supera lo que aceptas: reduce el peso de lo más volátil o sube tu tolerancia solo si puedes sostenerla.","La caída supuesta está dentro de lo que aceptas.")', F["status"], status)
    ws.conditional_format("B16:F16", {"type": "formula", "criteria": "$C$13<$C$14", "format": F["bad"]})
    ws.conditional_format("B16:F16", {"type": "formula", "criteria": "$C$13>=$C$14", "format": F["good"]})
    sheets["5 Prueba de estrés"].write_formula("C15", "=IF('2 Mi colchón'!C9>0,-F10/'2 Mi colchón'!C9,0)", F["out_months"], -loss / essentials)
    chart = book.add_chart({"type": "column"})
    chart.add_series({"name": "Pérdida", "categories": "='5 Prueba de estrés'!$B$5:$B$9", "values": "='5 Prueba de estrés'!$F$5:$F$9",
                      "fill": {"color": MAROON}, "invert_if_negative": False, "data_labels": {"value": True, "num_format": MONEY, "position": "outside_end"}})
    chart.set_title({"name": "Pérdida por tipo de activo en un año malo", "name_font": {"size": 12, "color": INK}})
    chart.set_legend({"none": True}); chart.set_y_axis({"num_format": MONEY, "major_gridlines": {"visible": True, "line": {"color": "#E8E0D0"}}})
    chart.set_x_axis({"label_position": "low"})
    chart.set_size({"width": 520, "height": 300})
    ws.insert_chart("H4", chart)
    ws.merge_range("H20:H25", "Caídas de referencia en años muy malos (supuestos de trabajo, no pronósticos): bonos −10 %, "
                   "un ETF amplio de acciones −35 %, una acción individual −50 % o más, cripto −75 %. Si la pérdida total "
                   "te haría vender, la cartera es demasiado arriesgada para ti.", F["helpbox"])
    nav(ws, 27, "5 Prueba de estrés", 7)
    ws.protect("", {"select_locked_cells": True, "select_unlocked_cells": True})

    # ---------------- 6 Mi tablero ----------------
    ws = sheet("6 Mi tablero", [4, 34, 20, 4, 34, 20, 4])
    kpis = [
        ("B4", "Te queda cada mes", "='1 Mi caja'!C25", saving, "big_money", "1 Mi caja"),
        ("B6", "Tasa de ahorro", "='1 Mi caja'!C26", rate, "big_pct", "1 Mi caja"),
        ("B8", "Meses que aguantas", "='2 Mi colchón'!C13", months_covered, "big_months", "2 Mi colchón"),
        ("E4", "Tendrás para tu meta", "='3 Mi meta'!C16", future, "big_money", "3 Mi meta"),
        ("E6", "Aporte que cumple la meta", "='3 Mi meta'!C20", max(needed, 0), "big_money", "3 Mi meta"),
        ("E8", "Caída en un año malo", "='5 Prueba de estrés'!C13", loss / total, "big_pct", "5 Prueba de estrés"),
    ]
    for cell, label, formula, value, kind, link in kpis:
        col = cell[0]
        row = int(cell[1:])
        ws.write_url(f"{col}{row}", f"internal:'{link}'!A1", F["link"], label)
        nxt = chr(ord(col) + 1)
        ws.set_row(row - 1, 30)
        ws.write_formula(f"{nxt}{row}", formula, F[kind], value)
    ws.write("B10", "Qué te dice cada paso", F["section"])
    for i, (label, ref, cached) in enumerate([("Caja", "'1 Mi caja'!B27", None), ("Colchón", "'2 Mi colchón'!B16", None),
                                              ("Meta", "'3 Mi meta'!B21", None), ("Riesgo", "'5 Prueba de estrés'!B16", None)]):
        r = 10 + i
        ws.set_row(r, 32)
        ws.write(r, 1, label, F["labelb"])
        ws.merge_range(r, 2, r, 5, "", F["status"])
    caja = "Bien: ahorras 20 % o más de lo que ganas." if rate >= .2 else ("Aceptable: entre 10 % y 20 %." if rate >= .1 else "Alerta: ahorras menos del 10 %.")
    colchon = sheets  # placeholder to keep names short
    ws.write_formula("C11", "='1 Mi caja'!B27", F["status"], caja)
    ws.write_formula("C12", "='2 Mi colchón'!B16", F["status"], (
        "Listo: tu colchón cubre lo que te propusiste." if SAVED_CASH >= target else
        "Primero completa el colchón; después invierte a largo plazo." if months_covered < 3 else
        "Vas bien: ya cubres 3 meses o más; termina de completarlo."))
    ws.write_formula("C13", "='3 Mi meta'!B21", F["status"], "Llegas a la meta con tu aporte actual." if future >= GOAL else "No llegas: sube el aporte, alarga el plazo o ajusta la meta.")
    ws.write_formula("C14", "='5 Prueba de estrés'!B16", F["status"], status)
    # Datos auxiliares de los gráficos (columnas ocultas a la derecha)
    ws.write("I2", "Mes"); ws.write("J2", "USD")
    for i, (name, formula, value) in enumerate([("Ingresos", "='1 Mi caja'!C7", income_total), ("Gastos", "='1 Mi caja'!C24", spend),
                                                ("Te queda", "='1 Mi caja'!C25", saving)]):
        ws.write(2 + i, 8, name); ws.write_formula(2 + i, 9, formula, None, value)
    ws.set_column("I:J", None, None, {"hidden": True})
    chart = book.add_chart({"type": "column"})
    chart.add_series({"categories": "='6 Mi tablero'!$I$3:$I$5", "values": "='6 Mi tablero'!$J$3:$J$5",
                      "points": [{"fill": {"color": TEAL}}, {"fill": {"color": MAROON}}, {"fill": {"color": GOLD}}],
                      "data_labels": {"value": True, "num_format": MONEY}})
    chart.set_title({"name": "Tu mes", "name_font": {"size": 12, "color": INK}}); chart.set_legend({"none": True})
    chart.set_y_axis({"num_format": MONEY, "major_gridlines": {"visible": True, "line": {"color": "#E8E0D0"}}})
    chart.show_hidden_data(); chart.set_size({"width": 400, "height": 290})
    ws.insert_chart("B17", chart)
    chart = book.add_chart({"type": "line"})
    chart.add_series({"name": "Tu dinero", "categories": "='3 Mi meta'!$E$5:$E$35", "values": "='3 Mi meta'!$F$5:$F$35", "line": {"color": MAROON, "width": 2.5}})
    chart.add_series({"name": "Meta", "categories": "='3 Mi meta'!$E$5:$E$35", "values": "='3 Mi meta'!$G$5:$G$35", "line": {"color": GOLD, "dash_type": "dash"}})
    chart.set_title({"name": "Tu meta", "name_font": {"size": 12, "color": INK}}); chart.set_legend({"position": "bottom"})
    chart.set_y_axis({"num_format": MONEY}); chart.show_blanks_as("gap"); chart.set_size({"width": 420, "height": 290})
    ws.insert_chart("E17", chart)
    ws.merge_range("B33:F33", "Material educativo con supuestos definidos por ti. No constituye asesoría de inversión personalizada.", F["notice"])
    ws.protect("", {"select_locked_cells": True, "select_unlocked_cells": True})

    book.close()
    print(f"Laboratorio Arkez: {WORKBOOK.relative_to(ROOT)} · ahorro {saving} · meta {future:.2f} · caída {loss/total:.4f}")


if __name__ == "__main__":
    build()
