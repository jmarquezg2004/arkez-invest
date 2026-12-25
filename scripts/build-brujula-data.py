"""Builds the data for the Brújula histórica and the world-index cards from Yahoo Finance daily chart downloads.

Usage: python3 scripts/build-brujula-data.py <directory with SYMBOL.json files>
Each file is the response of query1.finance.yahoo.com/v8/finance/chart/%5ESYMBOL?period1=-1325635200&period2=<today>&interval=1d
(GSPC, IXIC, STOXX50E, N225, BVSP and, for the cards, the symbols listed in CARDS) plus ICOLCAP.CL (the iShares ETF that tracks the MSCI COLCAP) and COLCAP.json,
the ?range=5d response for ^737809-COP-STRD (MSCI COLCAP in COP), used only for today's index level.
Writes app/prototipos/arkez-integrado/brujula-data.json and indices-data.json.

Every move is measured against the BASE: the last close on or before the base date of the event, i.e. the last
close before the market knew. Series are stored as % change against that close.
"""
import datetime as dt
import json
import pathlib
import sys

source = pathlib.Path(sys.argv[1])
root = pathlib.Path(__file__).resolve().parent.parent
out_dir = root / "app/prototipos/arkez-integrado"

INDICES = [
    ("spx", "GSPC", "S&P 500"), ("ndq", "IXIC", "Nasdaq"), ("sx5e", "STOXX50E", "Euro Stoxx 50"),
    ("nky", "N225", "Nikkei 225"), ("bvsp", "BVSP", "Ibovespa"), ("colcap", "ICOLCAP.CL", "MSCI COLCAP"),
]
CATEGORIES = [
    ("guerra", "Guerras y conflictos", "Wars and conflicts"),
    ("elecciones", "Elecciones", "Elections"),
    ("pandemia", "Pandemias y salud", "Pandemics and health"),
    ("desastre", "Desastres y medio ambiente", "Disasters and environment"),
    ("crisis", "Crisis financieras", "Financial crises"),
    ("energia", "Energía y materias primas", "Energy and commodities"),
    ("politica", "Choques políticos y sociales", "Political and social shocks"),
    ("innovacion", "Inventos, hallazgos y revoluciones", "Inventions, discoveries and revolutions"),
]
# id, category, base date (last close before the news), es, en, note es, note en
EVENTS = [
    ("cuba", "guerra", "1962-10-22", "Crisis de los misiles en Cuba", "Cuban missile crisis", "Trece días al borde de una guerra nuclear entre EE. UU. y la URSS.", "Thirteen days on the edge of nuclear war between the US and the USSR."),
    ("kuwait", "guerra", "1990-08-01", "Irak invade Kuwait", "Iraq invades Kuwait", "El petróleo se duplica en dos meses y EE. UU. entra en recesión.", "Oil doubles in two months and the US slips into recession."),
    ("11s", "guerra", "2001-09-10", "Atentados del 11 de septiembre", "September 11 attacks", "La bolsa de Nueva York cerró cuatro días; ya venía cayendo por el fin de la burbuja punto com.", "The New York exchange closed for four days; stocks were already falling after the dot-com bubble."),
    ("irak", "guerra", "2003-03-19", "Comienza la guerra de Irak", "Iraq war begins", "El mercado había caído antes de la invasión y subió cuando empezó.", "Markets fell before the invasion and rose once it began."),
    ("ucrania", "guerra", "2022-02-23", "Rusia invade Ucrania", "Russia invades Ukraine", "Coincidió con alzas de tasas e inflación alta: dos fuerzas a la vez.", "It came with rising rates and high inflation: two forces at once."),
    ("israel", "guerra", "2023-10-06", "Ataque de Hamás a Israel", "Hamas attack on Israel", "El choque regional no frenó el rally de fin de año.", "The regional shock did not stop the year-end rally."),
    ("usa2000", "elecciones", "2000-11-07", "EE. UU. 2000: Bush", "US 2000: Bush", "Recuento de 36 días en Florida y fin de la burbuja punto com.", "A 36-day Florida recount and the end of the dot-com bubble."),
    ("usa2004", "elecciones", "2004-11-02", "EE. UU. 2004: Bush", "US 2004: Bush", "Reelección sin sorpresa en plena recuperación.", "An unsurprising re-election in the middle of a recovery."),
    ("usa2008", "elecciones", "2008-11-04", "EE. UU. 2008: Obama", "US 2008: Obama", "Elección en medio de la crisis financiera global.", "An election in the middle of the global financial crisis."),
    ("usa2012", "elecciones", "2012-11-06", "EE. UU. 2012: Obama", "US 2012: Obama", "Reelección y debate por el abismo fiscal.", "Re-election and the fiscal-cliff debate."),
    ("usa2016", "elecciones", "2016-11-08", "EE. UU. 2016: Trump", "US 2016: Trump", "Resultado inesperado: los futuros cayeron de noche y la bolsa subió al día siguiente.", "A surprise result: futures fell overnight and stocks rose the next day."),
    ("usa2020", "elecciones", "2020-11-03", "EE. UU. 2020: Biden", "US 2020: Biden", "Seis días después llegó la noticia de la primera vacuna.", "Six days later came news of the first vaccine."),
    ("usa2024", "elecciones", "2024-11-05", "EE. UU. 2024: Trump", "US 2024: Trump", "Cinco meses después, el anuncio de aranceles provocó la mayor caída del periodo.", "Five months later, the tariff announcement caused the period's biggest fall."),
    ("brexit", "elecciones", "2016-06-23", "Referendo del Brexit", "Brexit referendum", "Reino Unido vota salir de la Unión Europea contra lo que esperaban las encuestas.", "The UK votes to leave the European Union, against what the polls expected."),
    ("lula", "elecciones", "2022-10-28", "Brasil 2022: Lula", "Brazil 2022: Lula", "Segunda vuelta muy reñida en Brasil.", "A very close run-off in Brazil."),
    ("petro", "elecciones", "2022-06-17", "Colombia 2022: Petro", "Colombia 2022: Petro", "Primera vez que la izquierda gana la presidencia en Colombia.", "The first time the left wins Colombia's presidency."),
    ("sars", "pandemia", "2003-03-11", "Alerta mundial por el SARS", "Global SARS alert", "La OMS lanza una alerta mundial por un nuevo virus respiratorio.", "The WHO issues a global alert over a new respiratory virus."),
    ("h1n1", "pandemia", "2009-04-24", "Gripe A (H1N1)", "H1N1 swine flu", "Nueva gripe detectada en México y EE. UU.", "A new flu detected in Mexico and the US."),
    ("covid", "pandemia", "2020-02-21", "COVID-19 llega a Europa", "COVID-19 reaches Europe", "Italia cierra ciudades el fin de semana: empieza la caída más rápida de la historia.", "Italy locks down towns over the weekend: the fastest crash in history begins."),
    ("katrina", "desastre", "2005-08-26", "Huracán Katrina", "Hurricane Katrina", "Inunda Nueva Orleans y frena refinerías del golfo de México.", "It floods New Orleans and halts Gulf of Mexico refineries."),
    ("bp", "desastre", "2010-04-20", "Derrame de petróleo de BP", "BP oil spill", "Explosión de la plataforma Deepwater Horizon en el golfo de México.", "The Deepwater Horizon rig explodes in the Gulf of Mexico."),
    ("japon", "desastre", "2011-03-10", "Terremoto y tsunami de Japón", "Japan earthquake and tsunami", "Terremoto de magnitud 9 y accidente nuclear de Fukushima.", "A magnitude-9 earthquake and the Fukushima nuclear accident."),
    ("lunesnegro", "crisis", "1987-10-16", "Lunes negro", "Black Monday", "El S&P 500 cayó más del 20 % en un solo día.", "The S&P 500 fell more than 20% in a single day."),
    ("puntocom", "crisis", "2000-03-10", "Estalla la burbuja punto com", "The dot-com bubble bursts", "El Nasdaq tocó su máximo y tardó 15 años en volver a él.", "The Nasdaq peaked and took 15 years to get back."),
    ("lehman", "crisis", "2008-09-12", "Quiebra de Lehman Brothers", "Lehman Brothers collapses", "El cuarto banco de inversión de EE. UU. quiebra: crisis financiera global.", "The fourth-largest US investment bank fails: global financial crisis."),
    ("rebaja", "crisis", "2011-08-05", "Rebaja de la nota de EE. UU.", "US credit downgrade", "S&P quita a EE. UU. la máxima calificación por primera vez.", "S&P strips the US of its top rating for the first time."),
    ("svb", "crisis", "2023-03-09", "Quiebra de Silicon Valley Bank", "Silicon Valley Bank fails", "La mayor quiebra bancaria desde 2008, contenida en semanas.", "The largest bank failure since 2008, contained within weeks."),
    ("embargo", "energia", "1973-10-16", "Embargo petrolero árabe", "Arab oil embargo", "El precio del petróleo se cuadruplica; inflación y recesión.", "Oil prices quadruple; inflation and recession follow."),
    ("petroleo2014", "energia", "2014-11-26", "La OPEP no recorta y el petróleo se desploma", "OPEC holds output and oil collapses", "El barril pasa de más de 100 a menos de 30 dólares en un año.", "A barrel goes from over 100 to under 30 dollars in a year."),
    ("negativo", "energia", "2020-04-17", "El petróleo cotiza en negativo", "Oil trades below zero", "El contrato de mayo del WTI cerró en −37 dólares por falta de almacenamiento.", "The May WTI contract closed at −37 dollars as storage ran out."),
    ("jfk", "politica", "1963-11-21", "Asesinato de John F. Kennedy", "John F. Kennedy assassinated", "La bolsa cerró antes de hora y abrió al alza tres días después.", "The exchange closed early and opened higher three days later."),
    ("nixon", "politica", "1974-08-08", "Renuncia de Nixon", "Nixon resigns", "Escándalo Watergate en medio de una dura caída del mercado.", "The Watergate scandal amid a severe bear market."),
    ("paro", "politica", "2021-04-27", "Paro nacional en Colombia", "National strike in Colombia", "Protestas masivas contra una reforma tributaria.", "Mass protests against a tax reform."),
    ("aranceles", "politica", "2025-04-02", "Aranceles del 2 de abril", "April 2 tariffs", "EE. UU. anuncia aranceles a casi todos sus socios comerciales.", "The US announces tariffs on almost all its trading partners."),
    ("luna", "innovacion", "1969-07-18", "Llegada a la Luna", "Moon landing", "Hito de la carrera espacial; la bolsa ya venía en una caída que no tenía que ver con la misión.", "A space-race milestone; stocks were already in a slide unrelated to the mission."),
    ("netscape", "innovacion", "1995-08-08", "Salida a bolsa de Netscape", "Netscape IPO", "Arranca la era comercial de internet.", "The commercial internet era begins."),
    ("genoma", "innovacion", "2000-06-23", "Primer borrador del genoma humano", "First draft of the human genome", "Gran hallazgo científico, en plena caída por el fin de la burbuja punto com.", "A major scientific milestone, in the middle of the dot-com crash."),
    ("iphone", "innovacion", "2007-01-08", "Presentación del iPhone", "iPhone unveiled", "Empieza la era del teléfono inteligente.", "The smartphone era begins."),
    ("vacuna", "innovacion", "2020-11-06", "Primera vacuna contra el COVID-19", "First COVID-19 vaccine", "Pfizer anuncia más del 90 % de eficacia.", "Pfizer announces over 90% efficacy."),
    ("chatgpt", "innovacion", "2022-11-29", "Lanzamiento de ChatGPT", "ChatGPT launches", "Arranca la carrera de la inteligencia artificial generativa.", "The generative AI race begins."),
]
HORIZONS = {"w1": 5, "m1": 21, "m3": 63, "m6": 126, "m12": 252}
BEFORE, AFTER, STEP = 20, 252, 2


def load(name):
    chart = json.loads((source / f"{name}.json").read_text())["chart"]["result"][0]
    rows = []
    for stamp, value in zip(chart["timestamp"], chart["indicators"]["quote"][0]["close"]):
        if value:
            rows.append((dt.datetime.fromtimestamp(stamp, dt.UTC).date().isoformat(), value))
    return rows


def pct(v, b):
    return round((v / b - 1) * 100, 1)


data = {key: load(file) for key, file, _ in INDICES}
as_of = max(rows[-1][0] for rows in data.values())
events = []
for eid, cat, base, es, en, note_es, note_en in EVENTS:
    series = {}
    for key, _, _ in INDICES:
        rows = data[key]
        i = max((n for n, (d, _) in enumerate(rows) if d <= base), default=None)
        if i is None or i < BEFORE or rows[0][0] > base or (dt.date.fromisoformat(base) - dt.date.fromisoformat(rows[i][0])).days > 5:
            continue
        b = rows[i][1]
        window = rows[i - BEFORE:i + AFTER + 1]
        after = rows[i + 1:i + AFTER + 1]
        low = min(after, key=lambda r: r[1]) if after else rows[i]
        low_at = rows.index(low)
        rec = next((r[0] for r in rows[low_at:] if r[1] >= b), None) if low[1] < b else rows[i][0]
        series[key] = {
            "b": round(b, 2), "bd": rows[i][0],
            "s": [pct(v, b) for _, v in window[::STEP]],
            "lo": [low[0], round(low[1], 2), pct(low[1], b)],
            "h": {h: (pct(rows[i + n][1], b) if i + n < len(rows) else None) for h, n in HORIZONS.items()},
            "end": [rows[min(i + AFTER, len(rows) - 1)][0], round(rows[min(i + AFTER, len(rows) - 1)][1], 2)],
            "rec": (dt.date.fromisoformat(rec) - dt.date.fromisoformat(rows[i][0])).days if rec else None,
        }
    events.append({"id": eid, "cat": cat, "base": base, "es": es, "en": en, "noteEs": note_es, "noteEn": note_en, "series": series})

brujula = {"source": "Yahoo Finance, cierres diarios", "asOf": as_of, "before": BEFORE, "step": STEP,
           "indices": [{"id": k, "name": "COLCAP (iCOLCAP)" if k == "colcap" else n, "from": data[k][0][0]} for k, _, n in INDICES],
           "categories": [{"id": c, "es": es, "en": en} for c, es, en in CATEGORIES], "events": events}
(out_dir / "brujula-data.json").write_text(json.dumps(brujula, ensure_ascii=False, separators=(",", ":")) + "\n")

# Index cards: today's level, day / 1-year / 5-year change and a weekly 5-year sparkline, grouped by region.
# Cards also need DJI, NDX, RUT, GDAXI, FTSE, FCHI, IBEX, HSI, 000001.SS, NSEI, BSESN, MXX and 990100-USD-STRD (MSCI World).
CARDS = [
    ("us", [("spx", "GSPC", "S&P 500"), ("dji", "DJI", "Dow Jones"), ("ndx", "NDX", "Nasdaq 100"), ("ndq", "IXIC", "Nasdaq Composite"), ("rut", "RUT", "Russell 2000")]),
    ("eu", [("sx5e", "STOXX50E", "Euro Stoxx 50"), ("dax", "GDAXI", "DAX 40"), ("ftse", "FTSE", "FTSE 100"), ("cac", "FCHI", "CAC 40"), ("ibex", "IBEX", "IBEX 35")]),
    ("asia", [("nky", "N225", "Nikkei 225"), ("hsi", "HSI", "Hang Seng"), ("sse", "000001.SS", "SSE Composite"), ("nifty", "NSEI", "Nifty 50"), ("sensex", "BSESN", "BSE Sensex")]),
    ("latam", [("msci", "990100-USD-STRD", "MSCI World"), ("colcap", "ICOLCAP.CL", "MSCI COLCAP"), ("bvsp", "BVSP", "Ibovespa"), ("ipc", "MXX", "S&P/BMV IPC")]),
]
colcap_meta = json.loads((source / "COLCAP.json").read_text())["chart"]["result"][0]["meta"]
cards = []
for region, items in CARDS:
    for key, file, name in items:
        rows = list(data.get(key) or load(file))
        meta = json.loads((source / f"{file}.json").read_text())["chart"]["result"][0]["meta"]
        meta_d = dt.datetime.fromtimestamp(meta["regularMarketTime"], dt.UTC).date().isoformat()
        if key != "colcap" and meta.get("regularMarketPrice") and meta_d > rows[-1][0]:
            rows.append((meta_d, meta["regularMarketPrice"]))  # Today's close, not yet in the daily series.
        last_d, last_v = rows[-1]
        end = dt.date.fromisoformat(last_d)
        def back(years):
            return [v for d, v in rows if d <= end.replace(year=end.year - years).isoformat()][-1]
        five = [v for d, v in rows if d >= end.replace(year=end.year - 5).isoformat()]
        card = {"id": key, "region": region, "name": name, "date": last_d, "level": round(last_v, 2), "day": round((last_v / rows[-2][1] - 1) * 100, 2),
                "y1": pct(last_v, back(1)), "y5": pct(last_v, back(5)),
                "spark": [round(v / five[0] * 100, 1) for v in five[::5]] + [round(last_v / five[0] * 100, 1)]}
        if key == "colcap":  # Level and day change of the index itself; 1 and 5 years from the iCOLCAP ETF.
            card.update(level=round(colcap_meta["regularMarketPrice"], 2), day=round(colcap_meta["regularMarketChangePercent"], 2),
                        date=dt.datetime.fromtimestamp(colcap_meta["regularMarketTime"], dt.UTC).date().isoformat())
        cards.append(card)
(out_dir / "indices-data.json").write_text(json.dumps({"source": "Yahoo Finance", "asOf": max(c["date"] for c in cards), "indices": cards}, ensure_ascii=False, separators=(",", ":")) + "\n")
print(as_of, len(events), "eventos", len(cards), "índices")
