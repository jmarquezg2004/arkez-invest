// Radar Arkez: cálculos educativos sobre datos semanales reales (Yahoo Finance, cierres ajustados).
// Sin recomendaciones: todo es simulación histórica y no anticipa resultados futuros.
import data from "./radar-data.json" with { type: "json" };

export type RadarData = { asOf: string; source: string; tier?: string; weeks: string[]; prices: Record<string, (number | null)[]>; levels: Record<string, (number | null)[]> };
/** Datos vigentes: la foto gratuita del mes anterior hasta que el servidor entrega los completos a un plan pagado. */
export let radar = data as RadarData;
let radarVersion = 0;
const radarListeners = new Set<() => void>();
export const radarStore = {
  subscribe(listener: () => void) { radarListeners.add(listener); return () => { radarListeners.delete(listener); }; },
  version: () => radarVersion,
};
/** Reemplaza los datos vigentes (los completos del servidor) y avisa a los gráficos. */
export function setRadarData(full: RadarData) {
  radar = full; radarVersion += 1;
  radarListeners.forEach((listener) => listener());
}
let fullRequest: Promise<"full" | "signed-out" | "plan-required" | "error"> | null = null;
/** Pide al servidor el Radar completo (solo Básico o Plus). Se pide una vez por visita. */
export function loadFullRadar() {
  fullRequest ??= fetch("/api/radar/datos", { credentials: "same-origin" }).then(async (response) => {
    if (response.status === 401 || response.status === 403) {
      // Sin plan: la foto gratuita más reciente del servidor (cambia una vez al mes).
      const free = await fetch("/api/radar/datos?nivel=gratis").then((r) => r.ok ? r.json() as Promise<RadarData> : null).catch(() => null);
      if (free?.weeks?.length && free.prices?.SPY && free.asOf > radar.asOf) setRadarData(free);
      return response.status === 401 ? "signed-out" as const : "plan-required" as const;
    }
    if (!response.ok) return "error" as const;
    const full = await response.json() as RadarData;
    if (!Array.isArray(full.weeks) || !full.prices?.SPY) return "error" as const;
    setRadarData(full);
    return "full" as const;
  }).catch(() => "error" as const);
  return fullRequest;
}

export const sectors = [
  ["XLK", "Tecnología", "#1f6f78"], ["XLF", "Financiero", "#7a2333"], ["XLE", "Energía", "#c2410c"],
  ["XLV", "Salud", "#2f855a"], ["XLI", "Industria", "#4b5563"], ["XLY", "Consumo discrecional", "#b7791f"],
  ["XLP", "Consumo básico", "#6b46c1"], ["XLU", "Servicios públicos", "#2b6cb0"], ["XLB", "Materiales", "#8d6e63"],
  ["XLRE", "Inmobiliario", "#d53f8c"], ["XLC", "Comunicaciones", "#0f766e"],
] as const;

/** Industrias dentro de cada sector: ETF de industria con al menos 10 años de historia. */
export const industries: Record<string, readonly (readonly [string, string])[]> = {
  XLK: [["SMH", "Semiconductores"], ["IGV", "Software"], ["CIBR", "Ciberseguridad"]],
  XLF: [["KRE", "Bancos regionales"], ["KBE", "Bancos"], ["IAI", "Corredores y bolsas"], ["KIE", "Seguros"]],
  XLE: [["XOP", "Exploración y producción"], ["OIH", "Servicios petroleros"]],
  XLV: [["XBI", "Biotecnología"], ["IHI", "Equipos médicos"], ["PPH", "Farmacéuticas"]],
  XLI: [["ITA", "Aeroespacial y defensa"], ["IYT", "Transporte"], ["PAVE", "Infraestructura"]],
  XLY: [["XHB", "Construcción de vivienda"], ["XRT", "Comercio minorista"]],
  XLB: [["GDX", "Mineras de oro"], ["XME", "Metales y minería"]],
  XLU: [["ICLN", "Energía limpia"]],
};
export const industryColors = ["#1f6f78", "#7a2333", "#c2410c", "#2f855a", "#6b46c1"] as const;

export const assets = [
  ["SPY", "S&P 500 (SPY)"], ["QQQ", "Nasdaq 100 (QQQ)"], ["IWM", "Russell 2000 (IWM)"], ["GLD", "Oro (GLD)"],
  ["TLT", "Bonos del Tesoro 20+ años (TLT)"], ["BTC", "Bitcoin (BTC)"], ...sectors.map(([id, name]) => [id, `${name} (${id})`] as const),
] as const;

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/**
 * Relative rotation (aproximación del gráfico RRG): fuerza relativa suavizada (media de 4 semanas)
 * contra su promedio de 26 semanas, e impulso como el cambio de esa fuerza en 4 semanas.
 */
export function rotationPoint(id: string, at: number, { short = 4, long = 26, lag = 4 } = {}) {
  const rs = (i: number) => {
    const price = radar.prices[id]?.[i];
    const spy = radar.prices.SPY[i];
    return price && spy ? price / spy : null;
  };
  const avg = (i: number, n: number) => {
    const values = Array.from({ length: n }, (_, k) => rs(i - k));
    return values.every((v): v is number => v !== null) ? mean(values) : null;
  };
  const ratio = (i: number) => { const a = avg(i, short); const b = avg(i, long); return a && b ? 100 * a / b : null; };
  const r = ratio(at);
  const before = ratio(at - lag);
  if (r === null || before === null) return null;
  return { x: r, y: 100 + (r - before) };
}

export function quadrant(point: { x: number; y: number }) {
  return point.x >= 100 ? point.y >= 100 ? "Liderando" : "Debilitándose" : point.y >= 100 ? "Mejorando" : "Rezagado";
}

/** Variación porcentual de cada activo en las últimas `weeks` semanas, ordenada de mayor a menor. */
export const industryAssets = Object.entries(industries).flatMap(([sector, list]) =>
  list.map(([id, name]) => [id, `${name} (${id})`, sector] as const));

export function flows(at: number, weeks = 13, list: readonly (readonly [string, string, ...string[]])[] = assets) {
  return list.flatMap(([id, name]) => {
    const now = radar.prices[id][at];
    const then = radar.prices[id][at - weeks];
    return now && then ? [{ id, name, change: (now / then - 1) * 100 }] : [];
  }).sort((a, b) => b.change - a.change);
}

export function levelChange(key: "us10y" | "us3m" | "dxy", at: number, weeks = 13) {
  const now = radar.levels[key][at];
  const then = radar.levels[key][at - weeks];
  return now === null || then === null ? null : { now, change: now - then };
}

export type Strategy = "hold" | "ma30" | "dca" | "rotation";
export const strategies: readonly [Strategy, string, string][] = [
  ["hold", "Comprar y mantener", "Compra todo el primer día y no vende."],
  ["ma30", "Media de 30 semanas (Weinstein)", "Invertido solo cuando el cierre semanal está sobre su media de 30 semanas y la media sube; si no, liquidez."],
  ["dca", "Compras mensuales (DCA)", "Divide el capital en aportes iguales cada 4 semanas; lo no invertido espera en liquidez."],
  ["rotation", "Rotación sectorial (3 líderes)", "Cada 4 semanas reparte el capital en los 3 sectores con mejor rendimiento de las últimas 12 semanas. Ignora el activo elegido."],
];

export type BacktestResult = {
  equity: number[]; dates: string[]; finalValue: number; totalReturn: number; cagr: number; maxDrawdown: number;
  trades: number; exposure: number; benchmark: number;
};

const COST = 0.001; // 0,1 % por operación (comisión + diferencial)

/**
 * Simula una estrategia semanal sin mirar el futuro: la señal se calcula con el cierre de la semana t
 * y se aplica al rendimiento de la semana t+1. La liquidez gana la tasa de las letras del Tesoro a 3 meses.
 */
export function backtest(id: string, strategy: Strategy, years: number, capital = 10_000): BacktestResult | null {
  const end = radar.weeks.length - 1;
  const start = Math.max(30, end - Math.round(years * 52)); // 30 semanas previas para medias e impulso
  const price = (sym: string, i: number) => radar.prices[sym]?.[i] ?? null;
  const ret = (sym: string, i: number) => { const a = price(sym, i - 1); const b = price(sym, i); return a && b ? b / a - 1 : 0; };
  const cashRate = (i: number) => (radar.levels.us3m[i] ?? 0) / 100 / 52;
  const sma = (i: number, n = 30) => {
    const values = Array.from({ length: n }, (_, k) => price(id, i - k));
    return values.every((v): v is number => v !== null) ? mean(values) : null;
  };
  if (strategy !== "rotation" && price(id, start) === null) return null;

  let value = capital;
  let invested = strategy === "hold" ? 1 : 0; // fracción invertida (hold/ma30/dca)
  let cash = strategy === "dca" ? capital : 0;
  let units = 0;
  let basket: string[] = [];
  let trades = 0;
  let inWeeks = 0;
  const installments = Math.max(1, Math.floor((end - start) / 4) + 1);
  const equity = [capital];
  if (strategy === "hold") trades = 1;
  if (strategy === "dca") { units = capital / installments / price(id, start)!; cash -= capital / installments; trades = 1; }

  const momentum = (sym: string, i: number) => { const a = price(sym, i - 12); const b = price(sym, i); return a && b ? b / a - 1 : null; };
  const pickBasket = (i: number) => sectors.map(([sym]) => [sym, momentum(sym, i)] as const)
    .filter((row): row is readonly [typeof row[0], number] => row[1] !== null).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([sym]) => sym as string);
  if (strategy === "rotation") { basket = pickBasket(start); trades = basket.length; }
  if (strategy === "ma30") {
    const m = sma(start); const prev = sma(start - 1); const p = price(id, start);
    invested = m && prev && p && p > m && m > prev ? 1 : 0;
    if (invested) trades = 1;
  }
  value = capital * (1 - (invested || strategy === "rotation" ? COST : 0));

  for (let i = start + 1; i <= end; i += 1) {
    if (strategy === "dca") {
      value = units * price(id, i)! + cash * (1 + cashRate(i));
      cash *= 1 + cashRate(i);
      if ((i - start) % 4 === 0 && cash > 1) {
        const amount = Math.min(cash, capital / installments);
        units += amount * (1 - COST) / price(id, i)!;
        cash -= amount; trades += 1;
      }
      if (units > 0) inWeeks += 1;
    } else if (strategy === "rotation") {
      value *= 1 + mean(basket.map((sym) => ret(sym, i)));
      inWeeks += 1;
      if ((i - start) % 4 === 0) {
        const next = pickBasket(i);
        const changed = next.filter((sym) => !basket.includes(sym)).length;
        if (changed) { value *= 1 - COST * changed * 2 / 3; trades += changed * 2; }
        basket = next;
      }
    } else {
      value *= invested ? 1 + ret(id, i) : 1 + cashRate(i);
      if (invested) inWeeks += 1;
      if (strategy === "ma30") {
        const m = sma(i); const prev = sma(i - 1); const p = price(id, i);
        const signal = m && prev && p && p > m && m > prev ? 1 : 0;
        if (signal !== invested) { value *= 1 - COST; trades += 1; invested = signal; }
      }
    }
    equity.push(value);
  }
  let peak = equity[0];
  let maxDrawdown = 0;
  for (const point of equity) { peak = Math.max(peak, point); maxDrawdown = Math.min(maxDrawdown, point / peak - 1); }
  const span = (end - start) / 52;
  const benchSym = strategy === "rotation" ? "SPY" : id;
  const benchmark = (price(benchSym, end)! / price(benchSym, start)! - 1) * 100;
  return {
    equity, dates: radar.weeks.slice(start, end + 1), finalValue: value, totalReturn: (value / capital - 1) * 100,
    cagr: (Math.pow(value / capital, 1 / span) - 1) * 100, maxDrawdown: maxDrawdown * 100, trades,
    exposure: inWeeks / Math.max(1, end - start) * 100, benchmark,
  };
}
