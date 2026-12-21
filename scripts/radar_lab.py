"""Port de app/prototipos/arkez-integrado/radar-lab.ts para la Guía Premium (mismos resultados)."""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "app/prototipos/arkez-integrado/radar-data.json").read_text())
WEEKS = DATA["weeks"]
END = len(WEEKS) - 1
COST = 0.001
SECTORS = [("XLK", "Tecnología"), ("XLF", "Financiero"), ("XLE", "Energía"), ("XLV", "Salud"), ("XLI", "Industria"),
           ("XLY", "Consumo discrecional"), ("XLP", "Consumo básico"), ("XLU", "Servicios públicos"), ("XLB", "Materiales"),
           ("XLRE", "Inmobiliario"), ("XLC", "Comunicaciones")]


def price(sym, i):
    s = DATA["prices"].get(sym)
    return s[i] if s and 0 <= i < len(s) else None


def mean(v):
    return sum(v) / len(v)


def week_index(iso):
    """Índice de la primera semana con fecha >= iso."""
    return next(i for i, w in enumerate(WEEKS) if w >= iso)


def period_return(sym, a, b):
    pa, pb = price(sym, week_index(a)), price(sym, week_index(b))
    return pb / pa - 1 if pa and pb else None


def rotation_point(sym, at, short=4, long=26, lag=4):
    def rs(i):
        p, s = price(sym, i), price("SPY", i)
        return p / s if p and s else None

    def avg(i, n):
        v = [rs(i - k) for k in range(n)]
        return mean(v) if all(x is not None for x in v) else None

    def ratio(i):
        a, b = avg(i, short), avg(i, long)
        return 100 * a / b if a and b else None

    r, before = ratio(at), ratio(at - lag)
    if r is None or before is None:
        return None
    return r, 100 + (r - before)


def quadrant(p):
    x, y = p
    return ("Liderando" if y >= 100 else "Debilitándose") if x >= 100 else ("Mejorando" if y >= 100 else "Rezagado")


def backtest(sym, strategy, years, capital=10_000.0):
    end = END
    start = max(30, end - round(years * 52))
    cash_rate = lambda i: (DATA["levels"]["us3m"][i] or 0) / 100 / 52
    ret = lambda s, i: (price(s, i) / price(s, i - 1) - 1) if price(s, i - 1) and price(s, i) else 0.0

    def sma(i, n=30):
        v = [price(sym, i - k) for k in range(n)]
        return mean(v) if all(x is not None for x in v) else None

    def momentum(s, i):
        a, b = price(s, i - 12), price(s, i)
        return b / a - 1 if a and b else None

    def pick(i):
        rows = [(s, momentum(s, i)) for s, _ in SECTORS]
        rows = sorted([r for r in rows if r[1] is not None], key=lambda r: -r[1])
        return [s for s, _ in rows[:3]]

    def signal(i):
        m, prev, p = sma(i), sma(i - 1), price(sym, i)
        return 1 if m and prev and p and p > m and m > prev else 0

    invested = 1 if strategy == "hold" else 0
    cash = capital if strategy == "dca" else 0.0
    units, basket, trades, in_weeks = 0.0, [], 0, 0
    installments = max(1, (end - start) // 4 + 1)
    equity = [capital]
    if strategy == "hold":
        trades = 1
    if strategy == "dca":
        units = capital / installments / price(sym, start); cash -= capital / installments; trades = 1
    if strategy == "rotation":
        basket = pick(start); trades = len(basket)
    if strategy == "ma30":
        invested = signal(start); trades = invested
    value = capital * (1 - (COST if invested or strategy == "rotation" else 0))

    for i in range(start + 1, end + 1):
        if strategy == "dca":
            value = units * price(sym, i) + cash * (1 + cash_rate(i))
            cash *= 1 + cash_rate(i)
            if (i - start) % 4 == 0 and cash > 1:
                amount = min(cash, capital / installments)
                units += amount * (1 - COST) / price(sym, i); cash -= amount; trades += 1
            if units > 0: in_weeks += 1
        elif strategy == "rotation":
            value *= 1 + mean([ret(s, i) for s in basket]); in_weeks += 1
            if (i - start) % 4 == 0:
                nxt = pick(i)
                changed = len([s for s in nxt if s not in basket])
                if changed:
                    value *= 1 - COST * changed * 2 / 3; trades += changed * 2
                basket = nxt
        else:
            value *= (1 + ret(sym, i)) if invested else (1 + cash_rate(i))
            if invested: in_weeks += 1
            if strategy == "ma30":
                s = signal(i)
                if s != invested:
                    value *= 1 - COST; trades += 1; invested = s
        equity.append(value)
    peak, dd = equity[0], 0.0
    for v in equity:
        peak = max(peak, v); dd = min(dd, v / peak - 1)
    span = (end - start) / 52
    bench = "SPY" if strategy == "rotation" else sym
    return {"total": value / capital - 1, "cagr": (value / capital) ** (1 / span) - 1, "dd": dd, "trades": trades,
            "exposure": in_weeks / max(1, end - start), "bench": price(bench, end) / price(bench, start) - 1,
            "start": WEEKS[start], "end": WEEKS[end], "equity": equity}


def max_drawdown(sym, a=None, b=None):
    i0 = week_index(a) if a else 0
    i1 = week_index(b) if b else END
    peak, dd, when = 0, 0, None
    for i in range(i0, i1 + 1):
        p = price(sym, i)
        if p is None: continue
        peak = max(peak, p)
        if p / peak - 1 < dd: dd, when = p / peak - 1, WEEKS[i]
    return dd, when
