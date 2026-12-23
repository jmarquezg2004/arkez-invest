"use client";

import { useEffect, useMemo, useState } from "react";
import { base } from "./routes";
import { assets, loadFullRadar } from "./radar-lab";
import { costPresets, simStrategies, simulate, type SimStrategy } from "./simulator-lab";

const pct = (v: number, d = 0) => `${v > 0 ? "+" : ""}${v.toLocaleString("es-CO", { maximumFractionDigits: d, minimumFractionDigits: d })} %`;
const money = (v: number) => "USD " + Math.round(v).toLocaleString("es-CO");
const industryAssets = [["SMH", "Semiconductores (SMH)"], ["IGV", "Software (IGV)"], ["XBI", "Biotecnología (XBI)"], ["KRE", "Bancos regionales (KRE)"], ["ITA", "Aeroespacial y defensa (ITA)"], ["GDX", "Mineras de oro (GDX)"]] as const;

// Solo para Plus: lo confirma el servidor con el último cobro de Plus de los últimos 31 días.
export function PlusSimulator() {
  const [access, setAccess] = useState<"loading" | "plus" | "signed-out" | "other">("loading");
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/research/cuenta", { signal: controller.signal }).then(async (response) => {
      if (response.status === 401) return setAccess("signed-out");
      const body = response.ok ? await response.json() : null;
      const month = Date.now() - 31 * 86_400_000;
      const plus = body?.payments?.some((p: { plan: string; created_at: number }) => p.plan === "plus" && p.created_at > month);
      // El simulador trabaja sobre la historia completa, que el servidor entrega solo a planes pagados.
      setAccess(plus && await loadFullRadar() === "full" ? "plus" : "other");
    }).catch(() => { if (!controller.signal.aborted) setAccess("other"); });
    return () => controller.abort();
  }, []);
  if (access === "plus") return <StrategySimulator />;
  return <div className="sx-lock" role="status">
    <strong>{access === "loading" ? "Comprobando tu plan…" : "El simulador de estrategias es parte del plan Plus."}</strong>
    {access === "signed-out" && <p>Entra con tu cuenta para usarlo. <a href={"/api/research/cuenta/google?consent=0&volver=" + encodeURIComponent(base + "/radar/#simulador")}>Entrar con Google</a></p>}
    {access === "other" && <p>Con Plus ves cuánto ganaría la regla antes y después de comisiones y deslizamiento. <a href={base + "/research/pedido/?plan=plus"}>Suscribirme a Plus</a></p>}
  </div>;
}

export function StrategySimulator() {
  const [asset, setAsset] = useState("BTC");
  const [strategy, setStrategy] = useState<SimStrategy>("wmaRsi");
  const [years, setYears] = useState(5);
  const [preset, setPreset] = useState<string>("crypto");
  const [commission, setCommission] = useState(0.1);
  const [slippage, setSlippage] = useState(0.1);
  const r = useMemo(() => simulate(asset, strategy, years, commission, slippage), [asset, strategy, years, commission, slippage]);
  const sensitivity = useMemo(() => [0, 0.05, 0.2, 0.5].map((side) => ({ side, res: simulate(asset, strategy, years, side, 0) })), [asset, strategy, years]);
  const description = simStrategies.find(([id]) => id === strategy)![2];
  if (!r) return <p>No hay datos suficientes para ese periodo.</p>;
  const all = [...r.gross, ...r.net, ...r.hold];
  const lo = Math.min(...all), hi = Math.max(...all);
  const w = 640, h = 240;
  const line = (v: number[]) => v.map((x, i) => `${(i / (v.length - 1)) * w},${h - 8 - ((x - lo) / (hi - lo || 1)) * (h - 16)}`).join(" ");
  const beat = r.netReturn >= r.holdReturn;
  const edge = r.grossReturn - r.holdReturn;
  const discretion = strategy === "hold" ? "Es la referencia: no hay operaciones que evitar."
    : r.skipToMatch === 0 ? "Ya supera a comprar y mantener después de costos."
    : r.skipToMatch === null ? `Ni evitando las ${r.losers} operaciones perdedoras alcanza a comprar y mantener.`
    : `Para igualar a comprar y mantener habría que adivinar y evitar el ${Math.round(r.skipToMatch * 100)} % de las ${r.losers} operaciones perdedoras.`;
  return <div className="rx-lab sx">
    <form className="rx-form sx-form" onSubmit={(e) => e.preventDefault()}>
      <label htmlFor="sx-asset">Activo
        <select id="sx-asset" value={asset} onChange={(e) => { setAsset(e.target.value); const crypto = e.target.value === "BTC"; const p = costPresets.find((c) => c.id === (crypto ? "crypto" : "etf"))!; setPreset(p.id); setCommission(p.commission); setSlippage(p.slippage); }}>
          <optgroup label="Índices, bonos, oro y cripto">{assets.slice(0, 6).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</optgroup>
          <optgroup label="Sectores">{assets.slice(6).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</optgroup>
          <optgroup label="Industrias">{industryAssets.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</optgroup>
        </select></label>
      <label htmlFor="sx-strategy">Estrategia
        <select id="sx-strategy" value={strategy} onChange={(e) => setStrategy(e.target.value as SimStrategy)}>
          {simStrategies.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select></label>
      <label htmlFor="sx-years">Periodo
        <select id="sx-years" value={years} onChange={(e) => setYears(Number(e.target.value))}>
          {[3, 5, 10].map((y) => <option key={y} value={y}>Últimos {y} años</option>)}
        </select></label>
      <label htmlFor="sx-preset">Costos
        <select id="sx-preset" value={preset} onChange={(e) => { const p = costPresets.find((c) => c.id === e.target.value); setPreset(e.target.value); if (p) { setCommission(p.commission); setSlippage(p.slippage); } }}>
          {costPresets.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          <option value="manual">Manual</option>
        </select></label>
      <label htmlFor="sx-commission">Comisión por operación (%)
        <input id="sx-commission" type="number" step={0.01} min={0} max={3} value={commission} onChange={(e) => { setPreset("manual"); setCommission(Math.max(0, Number(e.target.value) || 0)); }} /></label>
      <label htmlFor="sx-slippage">Deslizamiento por operación (%)
        <input id="sx-slippage" type="number" step={0.01} min={0} max={3} value={slippage} onChange={(e) => { setPreset("manual"); setSlippage(Math.max(0, Number(e.target.value) || 0)); }} /></label>
    </form>
    <p className="rx-desc">{description}</p>
    <div className="sx-split">
      <div className="sx-tile"><span>Antes de costos</span><strong>{pct(r.grossReturn)}</strong><em>{edge >= 0 ? "Ventaja bruta" : "Desventaja bruta"} frente a mantener: {pct(edge)}</em></div>
      <div className="sx-tile sx-cost"><span>Costos pagados</span><strong>{money(r.costPaid)}</strong><em>{r.trades} operaciones · {r.perYear.toFixed(1).replace(".", ",")} al año</em></div>
      <div className="sx-tile" data-beat={beat || undefined}><span>Después de costos</span><strong>{pct(r.netReturn)}</strong><em>Comprar y mantener: {pct(r.holdReturn)}</em></div>
    </div>
    <dl className="rx-stats sx-stats">
      <div><dt>Rentabilidad anual neta</dt><dd>{pct(r.netCagr, 1)}</dd></div>
      <div><dt>Si mantienes</dt><dd>{pct(r.holdCagr, 1)}</dd></div>
      <div><dt>Peor caída</dt><dd>{pct(r.maxDrawdown)}</dd></div>
      <div><dt>Operaciones ganadoras</dt><dd>{Math.round(r.winRate)} %</dd></div>
      <div><dt>Tiempo invertido</dt><dd>{Math.round(r.exposure)} %</dd></div>
      <div><dt>Capital inicial</dt><dd>USD 10.000</dd></div>
    </dl>
    <p className="sx-discretion"><strong>Discrecionalidad necesaria.</strong> {discretion}</p>
    <figure className="rx-equity">
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label="Capital antes de costos, después de costos y comprando y manteniendo">
        <polyline points={line(r.hold)} fill="none" stroke="#5b4f45" strokeWidth="1.5" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
        <polyline points={line(r.gross)} fill="none" stroke="#e3a83b" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        <polyline points={line(r.net)} fill="none" stroke={beat ? "#1f6f78" : "#7a2333"} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption><span className="rx-key" />Después de costos <span className="rx-key sx-key-gross" />Antes de costos <span className="rx-key rx-key-hold" />Comprar y mantener</figcaption>
    </figure>
    <div className="lx-table-wrap"><table className="cx-table sx-table">
      <caption>Misma estrategia, distinto costo por operación</caption>
      <thead><tr><th scope="col">Costo por operación</th><th scope="col">Resultado neto</th><th scope="col">Rentabilidad anual</th></tr></thead>
      <tbody>{sensitivity.map(({ side, res }) => res && <tr key={side}><th scope="row">{side.toLocaleString("es-CO")} %</th><td>{pct(res.netReturn)}</td><td>{pct(res.netCagr, 1)}</td></tr>)}</tbody>
    </table></div>
    <p className="rx-desc">Cierres semanales reales de Yahoo Finance; la señal de una semana se aplica a la siguiente y la liquidez gana la tasa de las letras del Tesoro. No incluye impuestos: en una cuenta normal, cada venta con ganancia los genera. Es un resultado histórico, en un periodo concreto: no anticipa el futuro ni es una recomendación.</p>
  </div>;
}
