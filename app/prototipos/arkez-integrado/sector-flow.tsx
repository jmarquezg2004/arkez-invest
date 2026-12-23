"use client";

import { useState } from "react";
import { flows, radar, sectors } from "./radar-lab";
import { radarAsOf } from "./radar-client";

// Rotación de sectores como flujo: compara el rendimiento de cada sector contra el S&P 500.
// No mide dinero real que entra o sale (eso exige datos de flujos de fondos): muestra hacia dónde rotó el rendimiento.
const windows = [[4, "1 mes"], [13, "3 meses"], [26, "6 meses"]] as const;
const color = Object.fromEntries(sectors.map(([id, , c]) => [id, c]));

export function SectorFlow() {
  const [weeks, setWeeks] = useState<number>(13);
  const end = radar.weeks.length - 1;
  const spy = flows(end, weeks, [["SPY", "S&P 500"]])[0]?.change ?? 0;
  const ranked = flows(end, weeks, sectors).map((s) => ({ ...s, rel: s.change - spy }));
  const losers = ranked.slice(-3).reverse(), winners = ranked.slice(0, 3);
  const fmt = (n: number) => `${n > 0 ? "+" : ""}${n.toFixed(1).replace(".", ",")} pp`;
  const y = (i: number) => 70 + i * 110;
  return <div className="sf">
    <div className="sf-controls" role="group" aria-label="Periodo">
      {windows.map(([w, label]) => <button key={w} type="button" aria-pressed={weeks === w} onClick={() => setWeeks(w)}>{label}</button>)}
    </div>
    <div className="sf-body">
      <svg className="sf-svg" viewBox="0 0 720 360" role="img" aria-label={`El rendimiento rotó de ${losers.map((s) => s.name).join(", ")} hacia ${winners.map((s) => s.name).join(", ")}`}>
        {losers.map((l, i) => winners.map((w, j) => {
          const d = `M190 ${y(i)} C360 ${y(i)} 360 ${y(j)} 530 ${y(j)}`;
          const width = 2 + Math.min(14, (Math.abs(l.rel) + Math.abs(w.rel)) / 3);
          return <g key={l.id + w.id}>
            <path d={d} fill="none" stroke={color[w.id]} strokeOpacity=".28" strokeWidth={width} strokeLinecap="round" />
            <circle r="4" fill={color[w.id]} className="sf-dot"><animateMotion dur={`${3 + i * .4 + j * .3}s`} repeatCount="indefinite" path={d} /></circle>
          </g>;
        }))}
        {losers.map((s, i) => <g key={s.id}><rect x="10" y={y(i) - 34} width="180" height="68" rx="6" className="sf-node sf-out" />
          <text x="24" y={y(i) - 6} className="sf-name">{s.name}</text><text x="24" y={y(i) + 20} className={`sf-val ${s.rel < 0 ? "sf-neg" : "sf-pos"}`}>{fmt(s.rel)}</text></g>)}
        {winners.map((s, i) => <g key={s.id}><rect x="530" y={y(i) - 34} width="180" height="68" rx="6" className="sf-node" style={{ stroke: color[s.id] }} />
          <text x="544" y={y(i) - 6} className="sf-name">{s.name}</text><text x="544" y={y(i) + 20} className="sf-val sf-pos">{fmt(s.rel)}</text></g>)}
        <text x="100" y="22" className="sf-head" textAnchor="middle">Más rezagados</text>
        <text x="620" y="22" className="sf-head" textAnchor="middle">Lideraron</text>
      </svg>
      <ol className="sf-list">
        {ranked.map((s) => <li key={s.id}><span>{s.name}</span><i style={{ width: `${Math.min(100, Math.abs(s.rel) * 4)}%`, background: s.rel >= 0 ? "#1f6f73" : "#9b2c2c" }} /><b data-neg={s.rel < 0 || undefined}>{fmt(s.rel)}</b></li>)}
      </ol>
    </div>
    <p className="sf-note">Puntos porcentuales frente al S&P 500 (SPY) en las últimas {weeks} semanas, al cierre del {radarAsOf}. Las líneas no son dinero medido: muestran hacia dónde se movió el rendimiento relativo. Es contexto histórico, no una señal de compra o venta.</p>
  </div>;
}
