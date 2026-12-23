"""Builds deployment/radar/radar-full.json (full, server-only) and the free public snapshot from Yahoo Finance weekly chart downloads.

Usage: python3 scripts/build-radar-data.py <directory with SYMBOL.json files>
Each file is the response of query1.finance.yahoo.com/v8/finance/chart/SYMBOL?range=10y&interval=1wk.
Prices are adjusted closes (dividends and splits); rates and the dollar index are plain closes.
The last, still-open week is dropped so every point is a completed week (label = Friday of that week).
"""
import datetime as dt
import json
import pathlib
import sys

ASSETS = ["SPY", "QQQ", "IWM", "GLD", "TLT", "BTC-USD", "XLK", "XLF", "XLE", "XLV", "XLI", "XLY", "XLP", "XLU", "XLB", "XLRE", "XLC"]
# Industrias por sector (drill-down del gráfico de rotación).
INDUSTRIES = ["SMH", "IGV", "CIBR", "KRE", "KBE", "IAI", "KIE", "XOP", "OIH", "XBI", "IHI", "PPH", "ITA", "IYT", "PAVE", "XHB", "XRT", "GDX", "XME", "ICLN"]
LEVELS = {"TNX": "us10y", "IRX": "us3m", "DX-Y.NYB": "dxy", "MXN=X": "usdmxn", "COP=X": "usdcop"}

source = pathlib.Path(sys.argv[1])
root = pathlib.Path(__file__).resolve().parent.parent


def series(name, adjusted):
    chart = json.loads((source / f"{name}.json").read_text())["chart"]["result"][0]
    values = chart["indicators"]["adjclose"][0]["adjclose"] if adjusted else chart["indicators"]["quote"][0]["close"]
    out = {}
    for stamp, value in zip(chart["timestamp"], values):
        if value is None:
            continue
        monday = dt.datetime.fromtimestamp(stamp, dt.UTC).date()
        monday -= dt.timedelta(days=monday.weekday())
        out[(monday + dt.timedelta(days=4)).isoformat()] = value
    return out


spy = series("SPY", True)
today = dt.datetime.now(dt.UTC).date().isoformat()
weeks = sorted(w for w in spy if w < today)  # solo semanas cerradas (su viernes ya pasó)
data = {"source": "Yahoo Finance, cierres semanales ajustados", "asOf": weeks[-1], "weeks": weeks, "prices": {}, "levels": {}}
for name in ASSETS + INDUSTRIES:
    s = series(name, True)
    data["prices"][name.replace("-USD", "")] = [round(s[w], 2) if w in s else None for w in weeks]
for name, key in LEVELS.items():
    s = series(name, False)
    last = None
    row = []
    for w in weeks:
        last = s.get(w, last)
        row.append(round(last, 3) if last is not None else None)
    data["levels"][key] = row

target = root / "deployment/radar/radar-full.json"
target.write_text(json.dumps(data, separators=(",", ":")) + "\n")
print(target, len(weeks), weeks[0], weeks[-1], target.stat().st_size, "bytes")

# Versión gratuita (foto del mes anterior, 1 año) para la página pública.
import runpy
runpy.run_path(str(root / "scripts/radar-public.py"), run_name="__main__")
