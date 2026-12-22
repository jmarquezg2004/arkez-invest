"use client";

import { useEffect, useMemo, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useLanguage } from "./language";
import { assets, backtest, flows, industries, industryColors, levelChange, quadrant, radar, rotationPoint, sectors, strategies, type Strategy } from "./radar-lab";

const end = radar.weeks.length - 1;
const pct = (value: number, digits = 1) => `${value > 0 ? "+" : ""}${value.toLocaleString("es-CO", { maximumFractionDigits: digits, minimumFractionDigits: digits })} %`;
const money = (value: number) => value.toLocaleString("es-CO", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const dateLabel = (iso: string) => new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(iso));

export const radarAsOf = dateLabel(radar.asOf);

const HISTORY = 52;
const TAIL = 5;
const quadrantColors: Record<string, string> = { Liderando: "#2f855a", Debilitándose: "#b7791f", Rezagado: "#7a2333", Mejorando: "#1f6f78" };

export function RotationChart() {
  const { locale } = useLanguage();
  const quadrantEn: Record<string, string> = { Liderando: "Leading", "Debilitándose": "Weakening", Rezagado: "Lagging", Mejorando: "Improving" };
  const tr = (text: string) => locale === "en" ? quadrantEn[text] ?? text : text;
  const first = end - HISTORY;
  const [week, setWeek] = useState(end);
  const [playing, setPlaying] = useState(false);
  const [focus, setFocus] = useState<string | null>(null);
  const focusSector = sectors.find(([id]) => id === focus);
  const series = useMemo(() => {
    const list: readonly (readonly [string, string, string])[] = focusSector
      ? [[focusSector[0], `${focusSector[1]} (sector)`, "#16120f"], ...(industries[focusSector[0]] ?? []).map(([id, name], i) => [id, name, industryColors[i % industryColors.length]] as const)]
      : sectors;
    return list.map(([id, name, color]) => ({ id, name, color, points: radar.weeks.map((_, i) => (i >= first - TAIL ? rotationPoint(id, i) : null)) }));
  }, [first, focusSector]);
  const span = useMemo(() => {
    // 95.º percentil de las distancias al centro: un sector extremo no aplasta a los demás.
    const distances = series.flatMap(({ points }) => points.flatMap((p) => p ? [Math.abs(p.x - 100), Math.abs(p.y - 100)] : [])).sort((a, b) => a - b);
    return Math.max(3, distances[Math.floor(distances.length * 0.95)] ?? 3) * 1.1;
  }, [series]);
  const clamp = (v: number) => Math.min(100 + span, Math.max(100 - span, v));

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setWeek((w) => {
      if (w >= end) { setPlaying(false); return end; }
      return w + 1;
    }), 650);
    return () => window.clearInterval(timer);
  }, [playing]);

  const size = 560;
  const pad = 34;
  const sx = (x: number) => pad + ((clamp(x) - 100 + span) / (2 * span)) * (size - 2 * pad);
  const sy = (y: number) => size - pad - ((clamp(y) - 100 + span) / (2 * span)) * (size - 2 * pad);
  const mid = size / 2;
  const current = series.map((s) => ({ ...s, point: s.points[week] })).filter((s) => s.point);

  return <><div className="rx-tabs rx-drill" role="group" aria-label="Sectores o industrias">
    <button type="button" aria-pressed={!focus} onClick={() => setFocus(null)}>Los 11 sectores</button>
    {sectors.filter(([id]) => industries[id]).map(([id, name]) => <button key={id} type="button" aria-pressed={focus === id} onClick={() => setFocus(id)}>{name}</button>)}
  </div>
  <div className="rx-rotation">
    <figure className="rx-rrg">
      <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-labelledby="rx-rrg-title">
        <title id="rx-rrg-title">{`${focusSector ? `Rotación de las industrias de ${focusSector[1]}` : "Rotación de los 11 sectores del S&P 500"} frente al índice, semana del ${dateLabel(radar.weeks[week])}`}</title>
        <rect x={mid} y={pad} width={mid - pad} height={mid - pad} fill="#2f855a14" />
        <rect x={mid} y={mid} width={mid - pad} height={mid - pad} fill="#b7791f14" />
        <rect x={pad} y={mid} width={mid - pad} height={mid - pad} fill="#7a233314" />
        <rect x={pad} y={pad} width={mid - pad} height={mid - pad} fill="#1f6f7814" />
        <line x1={pad} x2={size - pad} y1={mid} y2={mid} stroke="currentColor" strokeOpacity=".35" />
        <line y1={pad} y2={size - pad} x1={mid} x2={mid} stroke="currentColor" strokeOpacity=".35" />
        <text x={size - pad - 6} y={pad + 18} textAnchor="end" className="rx-q" fill="#2f855a">{tr("Liderando")}</text>
        <text x={size - pad - 6} y={size - pad - 8} textAnchor="end" className="rx-q" fill="#9a6418">{tr("Debilitándose")}</text>
        <text x={pad + 6} y={size - pad - 8} className="rx-q" fill="#7a2333">{tr("Rezagado")}</text>
        <text x={pad + 6} y={pad + 18} className="rx-q" fill="#1f6f78">{tr("Mejorando")}</text>
        <text x={size - pad - 4} y={mid + 16} textAnchor="end" className="rx-axis">{locale === "en" ? "Relative strength →" : "Fuerza relativa →"}</text>
        <text x={mid + 6} y={pad - 10} className="rx-axis">{locale === "en" ? "↑ Momentum" : "↑ Impulso"}</text>
        {current.map(({ id, color, points }) => {
          const tail = points.slice(Math.max(0, week - TAIL), week + 1).filter((p): p is { x: number; y: number } => Boolean(p));
          return <polyline key={id + "-tail"} points={tail.map((p) => `${sx(p.x)},${sy(p.y)}`).join(" ")} fill="none" stroke={color} strokeWidth="2" strokeOpacity=".45" strokeLinecap="round" strokeLinejoin="round" />;
        })}
        {current.map(({ id, color, point }) => <g key={id} className="rx-dot" data-open={!focus && industries[id] ? true : undefined}
          onClick={() => { if (!focus && industries[id]) setFocus(id); }} style={{ transform: `translate(${sx(point!.x)}px, ${sy(point!.y)}px)` }}>
          <circle r="9" fill={color} stroke="#fffaf0" strokeWidth="2" />
          <text x="12" y="4">{id}</text>
        </g>)}
      </svg>
      <figcaption>
        <div className="rx-controls">
          <button type="button" onClick={() => { if (week >= end) setWeek(first); setPlaying(!playing); }} aria-pressed={playing}>
            {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}{playing ? "Pausar" : "Reproducir 52 semanas"}
          </button>
          <button type="button" onClick={() => { setPlaying(false); setWeek(end); }}><RotateCcw size={16} aria-hidden="true" />Última semana</button>
        </div>
        <label className="rx-slider">Semana del <strong>{dateLabel(radar.weeks[week])}</strong>
          <input type="range" min={first} max={end} value={week} onChange={(e) => { setPlaying(false); setWeek(Number(e.target.value)); }} />
        </label>
      </figcaption>
    </figure>
    <div className="rx-legend">
      <h3>{focusSector ? `Industrias de ${focusSector[1]}` : "Dónde está cada sector"}</h3>
      <ul role="list">{current.map(({ id, name, color, point }) => { const q = quadrant(point!); return <li key={id}>
        <span className="rx-swatch" style={{ background: color }} aria-hidden="true" />
        {!focus && industries[id] ? <button type="button" className="rx-open" onClick={() => setFocus(id)}><strong>{id}</strong> {name} <small>ver industrias</small></button> : <span><strong>{id}</strong> {name}</span>}
        <span className="rx-chip" style={{ color: quadrantColors[q] }}>{q}</span>
      </li>; })}</ul>
      {focus && <button type="button" className="rx-back" onClick={() => setFocus(null)}>← Volver a los 11 sectores</button>}
      <p className="rx-note">{focus ? "Todas las industrias se comparan con el S&P 500, igual que su sector (punto negro). " : "Toca un sector para ver sus industrias. "}Las colas muestran las últimas {TAIL} semanas. El giro normal es en el sentido de las agujas del reloj: Mejorando → Liderando → Debilitándose → Rezagado.</p>
    </div>
  </div></>;
}

export function FlowBoard() {
  const [weeks, setWeeks] = useState(13);
  const rows = flows(end, weeks);
  const max = Math.max(...rows.map(({ change }) => Math.abs(change)));
  const ten = levelChange("us10y", end, weeks);
  const bill = levelChange("us3m", end, weeks);
  const dxy = levelChange("dxy", end, weeks);
  return <div className="rx-flows">
    <div className="rx-tabs" role="group" aria-label="Periodo">
      {[4, 13, 52].map((w) => <button key={w} type="button" aria-pressed={weeks === w} onClick={() => setWeeks(w)}>{w === 4 ? "1 mes" : w === 13 ? "3 meses" : "1 año"}</button>)}
    </div>
    <div className="rx-levels">
      {ten && <div><span>Bono del Tesoro a 10 años</span><strong>{ten.now.toFixed(2)} %</strong><em>{ten.change >= 0 ? "+" : ""}{Math.round(ten.change * 100)} pb</em></div>}
      {bill && <div><span>Letras del Tesoro a 3 meses</span><strong>{bill.now.toFixed(2)} %</strong><em>{bill.change >= 0 ? "+" : ""}{Math.round(bill.change * 100)} pb</em></div>}
      {dxy && <div><span>Índice del dólar (DXY)</span><strong>{dxy.now.toFixed(1)}</strong><em>{pct(dxy.change / (dxy.now - dxy.change) * 100)}</em></div>}
    </div>
    <ol className="rx-bars" role="list">{rows.map(({ id, name, change }) => <li key={id}>
      <span className="rx-bar-name">{name}</span>
      <span className="rx-bar-track"><span className="rx-bar" data-negative={change < 0 || undefined} style={{ width: `${Math.abs(change) / max * 50}%`, [change < 0 ? "right" : "left"]: "50%" }} /></span>
      <span className="rx-bar-value" data-negative={change < 0 || undefined}>{pct(change)}</span>
    </li>)}</ol>
  </div>;
}

export function BacktestLab() {
  const [asset, setAsset] = useState("SPY");
  const [strategy, setStrategy] = useState<Strategy>("ma30");
  const [years, setYears] = useState(5);
  const [capital, setCapital] = useState(10_000);
  const result = useMemo(() => backtest(asset, strategy, years, capital), [asset, strategy, years, capital]);
  const hold = useMemo(() => backtest(strategy === "rotation" ? "SPY" : asset, "hold", years, capital), [asset, strategy, years, capital]);
  const description = strategies.find(([id]) => id === strategy)![2];
  if (!result || !hold) return <p>No hay datos suficientes para ese periodo.</p>;
  const all = [...result.equity, ...hold.equity];
  const lo = Math.min(...all); const hi = Math.max(...all);
  const w = 640; const h = 240;
  const path = (equity: number[]) => equity.map((v, i) => `${(i / (equity.length - 1)) * w},${h - 8 - ((v - lo) / (hi - lo || 1)) * (h - 16)}`).join(" ");
  const won = result.totalReturn >= 0;
  const beat = result.totalReturn >= hold.totalReturn;
  return <div className="rx-lab">
    <form className="rx-form" onSubmit={(e) => e.preventDefault()}>
      <label htmlFor="rx-asset">Activo
        <select id="rx-asset" value={asset} onChange={(e) => setAsset(e.target.value)} disabled={strategy === "rotation"}>
          {assets.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select></label>
      <label htmlFor="rx-strategy">Estrategia
        <select id="rx-strategy" value={strategy} onChange={(e) => setStrategy(e.target.value as Strategy)}>
          {strategies.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select></label>
      <label htmlFor="rx-years">Periodo
        <select id="rx-years" value={years} onChange={(e) => setYears(Number(e.target.value))}>
          {[1, 3, 5, 10].map((y) => <option key={y} value={y}>{y === 1 ? "Último año" : `Últimos ${y} años`}</option>)}
        </select></label>
      <label htmlFor="rx-capital">Capital inicial (USD)
        <input id="rx-capital" type="number" min={100} step={100} value={capital} onChange={(e) => setCapital(Math.max(100, Number(e.target.value) || 100))} /></label>
    </form>
    <p className="rx-desc">{description}</p>
    <div className="rx-result" data-won={won || undefined}>
      <div className="rx-verdict"><span>{won ? "Ganadora" : "Perdedora"}</span><strong>{pct(result.totalReturn)}</strong>
        <em>{beat ? "Mejor" : "Peor"} que comprar y mantener ({pct(hold.totalReturn)})</em></div>
      <dl className="rx-stats">
        <div><dt>Valor final</dt><dd>{money(result.finalValue)}</dd></div>
        <div><dt>Rentabilidad anual</dt><dd>{pct(result.cagr)}</dd></div>
        <div><dt>Peor caída</dt><dd>{pct(result.maxDrawdown)}</dd></div>
        <div><dt>Peor caída si mantienes</dt><dd>{pct(hold.maxDrawdown)}</dd></div>
        <div><dt>Operaciones</dt><dd>{result.trades}</dd></div>
        <div><dt>Tiempo invertido</dt><dd>{Math.round(result.exposure)} %</dd></div>
      </dl>
    </div>
    <figure className="rx-equity">
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label={`Evolución del capital desde ${dateLabel(result.dates[0])} hasta ${dateLabel(result.dates.at(-1)!)}`}>
        <polyline points={path(hold.equity)} fill="none" stroke="#5b4f45" strokeWidth="1.5" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
        <polyline points={path(result.equity)} fill="none" stroke={won ? "#1f6f78" : "#7a2333"} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption><span className="rx-key rx-key-main" />Estrategia <span className="rx-key rx-key-hold" />Comprar y mantener · {dateLabel(result.dates[0])} – {dateLabel(result.dates.at(-1)!)}</figcaption>
    </figure>
  </div>;
}
