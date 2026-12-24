"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useLanguage } from "./language";
import { base } from "./routes";
import { assets, backtest, flows, loadFullRadar, radarStore, industries, industryAssets, industryColors, levelChange, quadrant, radar, rotationPoint, sectors, strategies, type Strategy } from "./radar-lab";

/** Vuelve a dibujar cuando llegan los datos completos (Básico o Plus). */
export function useRadar() {
  useSyncExternalStore(radarStore.subscribe, radarStore.version, () => 0);
  return { end: radar.weeks.length - 1, asOf: radar.asOf, full: radar.tier !== "free" };
}
const pct = (value: number, digits = 1) => `${value > 0 ? "+" : ""}${value.toLocaleString("es-CO", { maximumFractionDigits: digits, minimumFractionDigits: digits })} %`;
const money = (value: number) => value.toLocaleString("es-CO", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const dateLabel = (iso: string) => new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(iso));

export function RadarAsOf() { return <>{dateLabel(useRadar().asOf)}</>; }

/** Avisa qué versión del Radar se está viendo y pide los datos completos si la cuenta tiene plan. */
export function RadarAccess() {
  const { asOf, full } = useRadar();
  const [state, setState] = useState<"loading" | "full" | "signed-out" | "plan-required" | "error">("loading");
  useEffect(() => { void loadFullRadar().then(setState); }, []);
  if (full) return <p className="rx-access" data-full="">Datos completos y actualizados de tu plan · semana del {dateLabel(asOf)}</p>;
  return <div className="rx-access" role="status">
    <p><strong>Vista gratuita:</strong> la foto del Radar al cierre del {dateLabel(asOf)}, con 1 año de historia. Se actualiza una vez al mes.</p>
    {state === "signed-out" && <p>Con Básico o Plus ves la semana más reciente, la historia completa y el laboratorio. <a href={"/api/research/cuenta/google?consent=0&volver=" + encodeURIComponent(base + "/radar/")}>Entrar con Google</a> · <a href={base + "/planes/#planes"}>Ver planes</a></p>}
    {state === "plan-required" && <p>Con Básico o Plus ves la semana más reciente, la historia completa y el laboratorio. <a href={base + "/planes/#planes"}>Ver planes</a></p>}
  </div>;
}

const HISTORY = 52;
const TAIL = 5;
const quadrantColors: Record<string, string> = { Liderando: "#2f855a", Debilitándose: "#b7791f", Rezagado: "#7a2333", Mejorando: "#1f6f78" };

export function RotationChart() {
  const { locale } = useLanguage();
  const quadrantEn: Record<string, string> = { Liderando: "Leading", "Debilitándose": "Weakening", Rezagado: "Lagging", Mejorando: "Improving" };
  const tr = (text: string) => locale === "en" ? quadrantEn[text] ?? text : text;
  const { end } = useRadar();
  const first = end - HISTORY;
  const [week, setWeek] = useState(end);
  useEffect(() => { setWeek(end); setPlaying(false); }, [end]);
  const [playing, setPlaying] = useState(false);
  const [focus, setFocus] = useState<string | null>(null);
  const focusSector = sectors.find(([id]) => id === focus);
  const series = useMemo(() => {
    const list: readonly (readonly [string, string, string])[] = focusSector
      ? [[focusSector[0], `${focusSector[1]} (sector)`, "#16120f"], ...(industries[focusSector[0]] ?? []).map(([id, name], i) => [id, name, industryColors[i % industryColors.length]] as const)]
      : sectors;
    return list.map(([id, name, color]) => ({ id, name, color, points: radar.weeks.map((_, i) => (i >= first - TAIL ? rotationPoint(id, i) : null)) }));
  }, [first, focusSector, end]);
  const span = useMemo(() => {
    // 95.º percentil de las distancias al centro: un sector extremo no aplasta a los demás.
    const distances = series.flatMap(({ points }) => points.flatMap((p) => p ? [Math.abs(p.x - 100), Math.abs(p.y - 100)] : [])).sort((a, b) => a - b);
    // Cubre el punto más lejano de la semana mostrada si no es extremo (máx. 1,6 veces el percentil 95).
    const p95 = Math.max(3, distances[Math.floor(distances.length * 0.95)] ?? 3);
    return Math.min(distances[distances.length - 1] ?? p95, p95 * 1.6) * 1.08;
  }, [series]);
  const clamp = (v: number) => Math.min(100 + span, Math.max(100 - span, v));

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setWeek((w) => {
      if (w >= end) { setPlaying(false); return end; }
      return w + 1;
    }), 650);
    return () => window.clearInterval(timer);
  }, [playing, end]);

  const W = 600, H = 540;
  const pl = 52, pr = 14, pt = 14, pb = 46;
  const sx = (x: number) => pl + ((clamp(x) - 100 + span) / (2 * span)) * (W - pl - pr);
  const sy = (y: number) => H - pb - ((clamp(y) - 100 + span) / (2 * span)) * (H - pt - pb);
  const cx = sx(100), cy = sy(100);
  const step = span <= 2 ? 0.5 : span <= 5 ? 1 : span <= 10 ? 2 : 5;
  const ticks: number[] = [];
  for (let v = Math.ceil((100 - span) / step) * step; v <= 100 + span + 1e-9; v += step) ticks.push(Math.round(v * 10) / 10);
  const tick = (v: number) => (locale === "en" ? v.toFixed(step < 1 ? 1 : 0) : v.toFixed(step < 1 ? 1 : 0).replace(".", ","));
  const current = series.map((s) => ({ ...s, point: s.points[week] })).filter((s) => s.point);

  return <><div className="rx-tabs rx-drill" role="group" aria-label="Sectores o industrias">
    <button type="button" aria-pressed={!focus} onClick={() => setFocus(null)}>Los 11 sectores</button>
    {sectors.filter(([id]) => industries[id]).map(([id, name]) => <button key={id} type="button" aria-pressed={focus === id} onClick={() => setFocus(id)}>{name}</button>)}
  </div>
  <div className="rx-rotation">
    <figure className="rx-rrg">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="rx-rrg-title">
        <title id="rx-rrg-title">{`${focusSector ? `Rotación de las industrias de ${focusSector[1]}` : "Rotación de los 11 sectores del S&P 500"} frente al índice, semana del ${dateLabel(radar.weeks[week])}`}</title>
        <rect x={pl} y={pt} width={W - pl - pr} height={H - pt - pb} fill="#fffdf8" />
        <rect x={cx} y={pt} width={W - pr - cx} height={cy - pt} fill="#2f855a" fillOpacity=".07" />
        <rect x={cx} y={cy} width={W - pr - cx} height={H - pb - cy} fill="#b7791f" fillOpacity=".07" />
        <rect x={pl} y={cy} width={cx - pl} height={H - pb - cy} fill="#7a2333" fillOpacity=".06" />
        <rect x={pl} y={pt} width={cx - pl} height={cy - pt} fill="#1f6f78" fillOpacity=".07" />
        {ticks.map((v) => <g key={v} className="rx-grid">
          <line x1={sx(v)} x2={sx(v)} y1={pt} y2={H - pb} />
          <line x1={pl} x2={W - pr} y1={sy(v)} y2={sy(v)} />
          <text x={sx(v)} y={H - pb + 15} textAnchor="middle">{tick(v)}</text>
          <text x={pl - 6} y={sy(v) + 3.5} textAnchor="end">{tick(v)}</text>
        </g>)}
        <line x1={pl} x2={W - pr} y1={cy} y2={cy} className="rx-cross" />
        <line x1={cx} x2={cx} y1={pt} y2={H - pb} className="rx-cross" />
        <rect x={pl} y={pt} width={W - pl - pr} height={H - pt - pb} fill="none" className="rx-frame" />
        <text x={W - pr - 8} y={pt + 16} textAnchor="end" className="rx-q" fill="#2f6b45">{tr("Liderando")}</text>
        <text x={W - pr - 8} y={H - pb - 8} textAnchor="end" className="rx-q" fill="#8a5a12">{tr("Debilitándose")}</text>
        <text x={pl + 8} y={H - pb - 8} className="rx-q" fill="#7a2333">{tr("Rezagado")}</text>
        <text x={pl + 8} y={pt + 16} className="rx-q" fill="#1f5f66">{tr("Mejorando")}</text>
        <text x={pl + (W - pl - pr) / 2} y={H - 8} textAnchor="middle" className="rx-axis">{locale === "en" ? "Relative strength vs. S&P 500 (RS-Ratio)" : "Fuerza relativa frente al S&P 500 (RS-Ratio)"}</text>
        <text transform={`translate(13 ${pt + (H - pt - pb) / 2}) rotate(-90)`} textAnchor="middle" className="rx-axis">{locale === "en" ? "Momentum (RS-Momentum)" : "Impulso (RS-Momentum)"}</text>
        {current.map(({ id, color, points }) => {
          const tail = points.slice(Math.max(0, week - TAIL), week + 1).filter((p): p is { x: number; y: number } => Boolean(p));
          return <g key={id + "-tail"} className="rx-tail">
            {tail.slice(1).map((p, i) => <line key={i} x1={sx(tail[i].x)} y1={sy(tail[i].y)} x2={sx(p.x)} y2={sy(p.y)} stroke={color} strokeWidth="1.6" strokeOpacity={0.2 + 0.7 * ((i + 1) / tail.length)} strokeLinecap="round" />)}
            {tail.slice(0, -1).map((p, i) => <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r="2" fill={color} fillOpacity={0.25 + 0.6 * (i / tail.length)} />)}
          </g>;
        })}
        {current.map(({ id, color, point }) => <g key={id} className="rx-dot" data-open={!focus && industries[id] ? true : undefined}
          onClick={() => { if (!focus && industries[id]) setFocus(id); }} style={{ transform: `translate(${sx(point!.x)}px, ${sy(point!.y)}px)` }}>
          <circle r="5.5" fill={color} stroke="#fffdf8" strokeWidth="1.5" />
          <text x="8" y="3.5">{id}</text>
        </g>)}
      </svg>
      <figcaption>
        <div className="rx-controls">
          <button type="button" onClick={() => { if (week >= end) setWeek(first); setPlaying(!playing); }} aria-pressed={playing}>
            {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}{playing ? "Pausar" : "Reproducir 52 semanas"}
          </button>
          <button type="button" onClick={() => { setWeek(Math.max(first, end - 4)); setPlaying(true); }}><RotateCcw size={16} aria-hidden="true" />Repasar el último mes</button>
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

export function FlowBoard({ scope = "assets" }: { scope?: "assets" | "industries" }) {
  const [weeks, setWeeks] = useState(13);
  const { end } = useRadar();
  const rows = flows(end, weeks, scope === "industries" ? industryAssets : undefined);
  const max = Math.max(...rows.map(({ change }) => Math.abs(change)));
  const ten = levelChange("us10y", end, weeks);
  const bill = levelChange("us3m", end, weeks);
  const dxy = levelChange("dxy", end, weeks);
  return <div className="rx-flows">
    <div className="rx-tabs" role="group" aria-label="Periodo">
      {[4, 13, 52].map((w) => <button key={w} type="button" aria-pressed={weeks === w} onClick={() => setWeeks(w)}>{w === 4 ? "1 mes" : w === 13 ? "3 meses" : "1 año"}</button>)}
    </div>
    {scope === "assets" && <div className="rx-levels">
      {ten && <div><span>Bono del Tesoro a 10 años</span><strong>{ten.now.toFixed(2)} %</strong><em>{ten.change >= 0 ? "+" : ""}{Math.round(ten.change * 100)} pb</em></div>}
      {bill && <div><span>Letras del Tesoro a 3 meses</span><strong>{bill.now.toFixed(2)} %</strong><em>{bill.change >= 0 ? "+" : ""}{Math.round(bill.change * 100)} pb</em></div>}
      {dxy && <div><span>Índice del dólar (DXY)</span><strong>{dxy.now.toFixed(1)}</strong><em>{pct(dxy.change / (dxy.now - dxy.change) * 100)}</em></div>}
    </div>}
    <ol className="rx-bars" role="list">{rows.map(({ id, name, change }) => <li key={id}>
      <span className="rx-bar-name">{name}</span>
      <span className="rx-bar-track"><span className="rx-bar" data-negative={change < 0 || undefined} style={{ width: `${Math.abs(change) / max * 50}%`, left: `${change < 0 ? 50 - Math.abs(change) / max * 50 : 50}%` }} /></span>
      <span className="rx-bar-value" data-negative={change < 0 || undefined}>{pct(change)}</span>
    </li>)}</ol>
  </div>;
}

export function BacktestLab() {
  const [asset, setAsset] = useState("SPY");
  const [strategy, setStrategy] = useState<Strategy>("ma30");
  const [years, setYears] = useState(5);
  const [capital, setCapital] = useState(10_000);
  const [capitalText, setCapitalText] = useState("10000");
  // Cada prueba cuesta 2 créditos: el servidor los descuenta y solo entonces se muestra el resultado de esa combinación.
  const key = [asset, strategy, years, capital].join("|");
  const [ran, setRan] = useState<string | null>(null);
  const [gate, setGate] = useState<"idle" | "busy" | "signed-out" | "plan" | "credits" | "error">("idle");
  const { end } = useRadar();
  const [left, setLeft] = useState<number | null>(null);
  // Sin prueba pagada se muestra un ejemplo gratis con los datos públicos: S&P 500, media de 30 semanas, último año.
  const shown = ran ?? "SPY|ma30|1|10000";
  const isExample = !ran;
  const result = useMemo(() => backtest(...(shown.split("|").map((v, i) => i === 0 || i === 1 ? v : Number(v)) as [string, Strategy, number, number])), [shown, end]);
  const hold = useMemo(() => {
    const [a, st, y, c] = shown.split("|");
    return backtest(st === "rotation" ? "SPY" : a, "hold", Number(y), Number(c));
  }, [ran, end]);
  const description = strategies.find(([id]) => id === strategy)![2];
  async function runTest() {
    setGate("busy");
    // Primero los datos completos: solo Básico o Plus pueden usar el laboratorio.
    const access = await loadFullRadar();
    if (access === "signed-out") return setGate("signed-out");
    if (access === "plan-required") return setGate("plan");
    if (access === "error") return setGate("error");
    try {
      const response = await fetch("/api/research/cuenta", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "spend", item: "backtest" }) });
      if (response.status === 401) return setGate("signed-out");
      if (response.status === 402) return setGate("credits");
      if (response.status === 403) return setGate("plan");
      if (!response.ok) return setGate("error");
      const body = await response.json().catch(() => ({}));
      setLeft(typeof body.available === "number" ? body.available : null);
      setRan(key); setGate("idle");
    } catch { setGate("error"); }
  }
  const current = ran === key || isExample;
  const runner = <div className="rx-run">
    <button type="button" className="rx-run-button" disabled={gate === "busy" || ran === key} onClick={() => void runTest()}>
      {ran === key ? "Resultado de esta prueba" : gate === "busy" ? "Calculando…" : "Probar estrategia · 2 créditos"}</button>
    {left !== null && ran === key && <span>Te quedan {left} créditos</span>}
    {gate === "signed-out" && <p role="status">El laboratorio es para los planes Básico y Plus. Entra con tu cuenta. <a href={"/api/research/cuenta/google?consent=0&volver=" + encodeURIComponent(base + "/radar/#laboratorio")}>Entrar con Google</a></p>}
    {gate === "plan" && <p role="status">El laboratorio es para los planes Básico y Plus. <a href={base + "/planes/#planes"}>Ver planes</a></p>}
    {gate === "credits" && <p role="status">No te alcanzan los créditos para esta prueba. <a href={base + "/planes/#planes"}>Ver planes</a></p>}
    {gate === "error" && <p role="status">No pudimos iniciar la prueba. Intenta de nuevo.</p>}
  </div>;
  const form = <form className="rx-form" onSubmit={(e) => e.preventDefault()}>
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
        <input id="rx-capital" type="text" inputMode="numeric" value={capitalText} onChange={(e) => { const digits = e.target.value.replace(/[^0-9]/g, ""); setCapitalText(digits); if (Number(digits) >= 100) setCapital(Number(digits)); }} onBlur={() => { const value = Math.max(100, Number(capitalText) || 100); setCapital(value); setCapitalText(String(value)); }} /></label>
    </form>;
  if (!result || !hold) return <div className="rx-lab">
    {form}
    <p className="rx-desc">{description}</p>
    {runner}
    {ran && <p>No hay datos suficientes para ese periodo.</p>}
  </div>;
  const all = [...result.equity, ...hold.equity];
  const lo = Math.min(...all); const hi = Math.max(...all);
  const w = 640; const h = 240;
  const path = (equity: number[]) => equity.map((v, i) => `${(i / (equity.length - 1)) * w},${h - 8 - ((v - lo) / (hi - lo || 1)) * (h - 16)}`).join(" ");
  const won = result.totalReturn >= 0;
  const beat = result.totalReturn >= hold.totalReturn;
  return <div className="rx-lab">
    {form}
    <p className="rx-desc">{description}</p>
    {runner}
    {isExample && <p className="rx-example"><b>Ejemplo gratis:</b> 10.000 USD en el S&P 500 con la media de 30 semanas durante el último año. Elige tu activo, estrategia y periodo, y pruébalo por 2 créditos.</p>}
    <div className="rx-result" data-current={current || undefined} data-won={won || undefined}>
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
    <figure className="rx-equity" data-current={current || undefined}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label={`Evolución del capital desde ${dateLabel(result.dates[0])} hasta ${dateLabel(result.dates.at(-1)!)}`}>
        <polyline points={path(hold.equity)} fill="none" stroke="#5b4f45" strokeWidth="1.5" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
        <polyline points={path(result.equity)} fill="none" stroke={won ? "#1f6f78" : "#7a2333"} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption><span className="rx-key rx-key-main" style={{ borderTopColor: won ? "#1f6f78" : "#7a2333" }} />Estrategia <span className="rx-key rx-key-hold" />Comprar y mantener · {dateLabel(result.dates[0])} – {dateLabel(result.dates.at(-1)!)}</figcaption>
    </figure>
  </div>;
}
