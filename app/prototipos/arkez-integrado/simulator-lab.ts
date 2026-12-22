// Simulador Arkez (plan Plus): reglas de entrada y salida sobre cierres semanales reales,
// con comisión y deslizamiento por operación. Educativo: muestra resultados históricos, no anticipa nada.
import data from "./radar-data.json" with { type: "json" };
import type { RadarData } from "./radar-lab";

const radar = data as RadarData;

export type SimStrategy = "hold" | "ma30" | "cross" | "wmaRsi" | "breakout";
export const simStrategies: readonly [SimStrategy, string, string][] = [
  ["hold", "Comprar y mantener", "Compra la primera semana y no vende. Es la referencia."],
  ["ma30", "Media de 30 semanas", "Invertido cuando el cierre está sobre su media de 30 semanas y la media sube."],
  ["cross", "Cruce de medias 10/30", "Compra cuando la media de 10 semanas cruza por encima de la de 30; vende al cruce contrario."],
  ["wmaRsi", "WMA 20 + RSI 9", "Entra cuando la media ponderada de 20 semanas gira al alza y el RSI de 9 está por debajo de 70; sale cuando la media gira a la baja. Adaptación semanal de un sistema diario para cripto."],
  ["breakout", "Ruptura de 20 semanas", "Compra cuando el cierre supera el máximo de las 20 semanas anteriores; vende si cae por debajo del mínimo de las 10 anteriores."],
];

export const costPresets = [
  { id: "etf", name: "ETF en bróker sin comisión", commission: 0, slippage: 0.03 },
  { id: "crypto", name: "Exchange cripto", commission: 0.1, slippage: 0.1 },
  { id: "caro", name: "Bróker con comisión alta", commission: 0.5, slippage: 0.1 },
  { id: "cero", name: "Sin costos (irreal)", commission: 0, slippage: 0 },
] as const;

export type SimResult = {
  dates: string[]; gross: number[]; net: number[]; hold: number[];
  grossReturn: number; netReturn: number; holdReturn: number; netCagr: number; holdCagr: number;
  costPaid: number; trades: number; perYear: number; winRate: number; maxDrawdown: number;
  skipToMatch: number | null; losers: number; exposure: number;
};

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

function signals(id: string, strategy: SimStrategy) {
  const p = radar.prices[id];
  const n = p.length;
  const sma = (i: number, len: number) => { if (i < len - 1) return null; const s = p.slice(i - len + 1, i + 1); return s.every((x) => x) ? mean(s as number[]) : null; };
  const wma = (i: number, len: number) => {
    if (i < len - 1) return null; let num = 0, den = 0;
    for (let k = 0; k < len; k += 1) { const v = p[i - k]; if (!v) return null; num += v * (len - k); den += len - k; }
    return num / den;
  };
  const rsi = (i: number, len: number) => {
    if (i < len) return null; let up = 0, down = 0;
    for (let k = i - len + 1; k <= i; k += 1) { const a = p[k - 1], b = p[k]; if (!a || !b) return null; const d = b - a; if (d > 0) up += d; else down -= d; }
    return down === 0 ? 100 : 100 - 100 / (1 + up / down);
  };
  const out: (0 | 1 | null)[] = new Array(n).fill(null);
  let state: 0 | 1 = 0;
  for (let i = 0; i < n; i += 1) {
    if (!p[i]) continue;
    if (strategy === "hold") { out[i] = 1; continue; }
    if (strategy === "ma30") { const m = sma(i, 30), m0 = sma(i - 1, 30); if (m === null || m0 === null) continue; out[i] = p[i]! > m && m > m0 ? 1 : 0; continue; }
    if (strategy === "cross") { const f = sma(i, 10), s = sma(i, 30); if (f === null || s === null) continue; out[i] = f > s ? 1 : 0; continue; }
    if (strategy === "wmaRsi") {
      const w = wma(i, 20), w0 = wma(i - 1, 20), r = rsi(i, 9); if (w === null || w0 === null || r === null) continue;
      if (state === 0 && w > w0 && r < 70) state = 1; else if (state === 1 && w < w0) state = 0;
      out[i] = state; continue;
    }
    if (strategy === "breakout") {
      if (i < 21) continue; const prev = p.slice(i - 20, i) as number[]; if (prev.some((x) => !x)) continue;
      if (state === 0 && p[i]! > Math.max(...prev)) state = 1; else if (state === 1 && p[i]! < Math.min(...prev.slice(-10))) state = 0;
      out[i] = state;
    }
  }
  return out;
}

/** La señal del cierre de la semana t se aplica al rendimiento de la semana t+1. La liquidez gana la tasa de las letras a 3 meses. */
export function simulate(id: string, strategy: SimStrategy, years: number, commission: number, slippage: number, capital = 10_000): SimResult | null {
  const p = radar.prices[id];
  if (!p) return null;
  const end = radar.weeks.length - 1;
  const sig = signals(id, strategy);
  let start = Math.max(31, end - Math.round(years * 52));
  while (start < end && (sig[start] === null || !p[start])) start += 1;
  if (end - start < 26) return null;
  const side = (commission + slippage) / 100;
  const cash = (i: number) => (radar.levels.us3m[i] ?? 0) / 100 / 52;
  let gross = capital, net = capital, hold = capital * (1 - side), pos: 0 | 1 = 0, trades = 0, costPaid = 0, inWeeks = 0;
  let entryNet = 0; const tradeReturns: number[] = [];
  const g = [capital], nt = [capital], h = [hold];
  const flip = (to: 0 | 1) => {
    costPaid += net * side; net *= 1 - side; trades += 1;
    if (to === 1) entryNet = net; else tradeReturns.push(net / entryNet - 1);
    pos = to;
  };
  if (sig[start] === 1) flip(1);
  for (let i = start + 1; i <= end; i += 1) {
    const r = p[i] && p[i - 1] ? p[i]! / p[i - 1]! - 1 : 0;
    const growth = pos ? 1 + r : 1 + cash(i);
    gross *= growth; net *= growth; hold *= 1 + r;
    if (pos) inWeeks += 1;
    const s = sig[i];
    if (s !== null && s !== pos && i < end) flip(s);
    g.push(gross); nt.push(net); h.push(hold);
  }
  if ((pos as number) === 1) tradeReturns.push(net / entryNet - 1);
  let peak = nt[0], dd = 0;
  for (const v of nt) { peak = Math.max(peak, v); dd = Math.min(dd, v / peak - 1); }
  const span = (end - start) / 52;
  // Discrecionalidad: cuántas de las operaciones perdedoras habría que evitar (de la peor a la menos mala) para igualar a comprar y mantener.
  const losers = tradeReturns.filter((r) => r < 0).sort((a, b) => a - b);
  let skipToMatch: number | null = net >= hold ? 0 : null, adjusted = net;
  for (let k = 0; k < losers.length && skipToMatch === null; k += 1) { adjusted /= 1 + losers[k]; if (adjusted >= hold) skipToMatch = (k + 1) / losers.length; }
  return {
    dates: radar.weeks.slice(start, end + 1), gross: g, net: nt, hold: h,
    grossReturn: (gross / capital - 1) * 100, netReturn: (net / capital - 1) * 100, holdReturn: (hold / capital - 1) * 100,
    netCagr: (Math.pow(net / capital, 1 / span) - 1) * 100, holdCagr: (Math.pow(hold / capital, 1 / span) - 1) * 100,
    costPaid, trades, perYear: trades / span, winRate: tradeReturns.length ? tradeReturns.filter((r) => r > 0).length / tradeReturns.length * 100 : 0,
    maxDrawdown: dd * 100, skipToMatch, losers: losers.length, exposure: inWeeks / (end - start) * 100,
  };
}
