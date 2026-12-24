"use client";

import { useState } from "react";
import { flows, sectors } from "./radar-lab";
import { RadarAsOf, useRadar } from "./radar-client";

// Rotación de sectores en pendientes: rendimiento de cada sector contra el S&P 500 en el periodo
// anterior (izquierda) y en el más reciente (derecha). Una línea que sube cruzando el cero es un sector
// que pasó de rezagado a líder. No mide dinero que entra o sale: solo rendimiento relativo.
const windows = [[4, "1 mes"], [13, "3 meses"], [26, "6 meses"]] as const;

export function SectorFlow() {
  const [weeks, setWeeks] = useState<number>(13);
  const { end } = useRadar();
  const relative = (at: number) => {
    const spy = flows(at, weeks, [["SPY", "S&P 500"]])[0]?.change ?? 0;
    return Object.fromEntries(flows(at, weeks, sectors).map((s) => [s.id, s.change - spy]));
  };
  const before = relative(end - weeks), now = relative(end);
  const ranked = sectors.filter(([id]) => id in now && id in before)
    .map(([id, name]) => ({ id, name, before: before[id], rel: now[id] }))
    .sort((a, b) => b.rel - a.rel);
  const fmt = (n: number) => `${n > 0 ? "+" : ""}${n.toFixed(1).replace(".", ",")} pp`;
  const values = ranked.flatMap((s) => [s.before, s.rel]).concat(0);
  const hi = Math.max(...values), lo = Math.min(...values), span = hi - lo || 1;
  const top = 60, bottom = 420, xa = 320, xb = 620;
  const y = (v: number) => top + (hi - v) / span * (bottom - top);
  // Etiquetas sin superponerse: separa al menos 21 px en cada lado.
  const spread = (key: "before" | "rel") => {
    const out: Record<string, number> = {};
    let last = -Infinity;
    for (const s of [...ranked].sort((a, b) => y(a[key]) - y(b[key]))) { last = Math.max(y(s[key]), last + 21); out[s.id] = last; }
    return out;
  };
  const labelA = spread("before"), labelB = spread("rel");
  const tone = (s: { before: number; rel: number }) => s.before < 0 && s.rel >= 0 ? "sf-up" : s.before >= 0 && s.rel < 0 ? "sf-down" : "sf-flat";
  const risers = ranked.filter((s) => tone(s) === "sf-up").map((s) => s.name);
  const fallers = ranked.filter((s) => tone(s) === "sf-down").map((s) => s.name);
  const sentences = [risers.length ? `Pasaron de rezagados a líderes: ${risers.join(", ")}.` : "", fallers.length ? `Pasaron de líderes a rezagados: ${fallers.join(", ")}.` : ""].filter(Boolean);
  if (!sentences.length) sentences.push("Ningún sector cruzó la línea del S&P 500 entre los dos periodos.");
  const label = sentences.join(" ");
  return <div className="sf">
    <div className="sf-controls" role="group" aria-label="Periodo">
      {windows.map(([w, text]) => <button key={w} type="button" aria-pressed={weeks === w} onClick={() => setWeeks(w)}>{text}</button>)}
    </div>
    <div className="sf-body">
      <svg className="sf-svg" viewBox={`0 0 960 ${Math.max(450, ...Object.values(labelA), ...Object.values(labelB)) + 24}`} role="img" aria-label={label}>
        <text x={xa} y="26" className="sf-head" textAnchor="middle">{weeks} semanas antes</text>
        <text x={xb} y="26" className="sf-head" textAnchor="middle">Últimas {weeks} semanas</text>
        <line x1={xa} x2={xb} y1={y(0)} y2={y(0)} className="sf-zero" />
        <text x={(xa + xb) / 2} y={y(0) - 7} textAnchor="middle" className="sf-zero-label">Igual que el S&P 500</text>
        {ranked.map((s) => <g key={s.id} className={tone(s)}>
          <line x1={xa} y1={y(s.before)} x2={xb} y2={y(s.rel)} className="sf-line" />
          <circle cx={xa} cy={y(s.before)} r="5" className="sf-pt" /><circle cx={xb} cy={y(s.rel)} r="5" className="sf-pt" />
          <text x={xa - 12} y={labelA[s.id] + 5} textAnchor="end" className="sf-name">{s.name} <tspan className="sf-small">{fmt(s.before)}</tspan></text>
          <text x={xb + 12} y={labelB[s.id] + 5} className="sf-name">{s.name} <tspan className="sf-small">{fmt(s.rel)}</tspan></text>
        </g>)}
      </svg>
      <ol className="sf-mobile">
        {ranked.map((s) => <li key={s.id} className={tone(s)}><span>{s.name}</span><b data-neg={s.before < 0 || undefined}>{fmt(s.before)}</b><i aria-hidden="true">→</i><b data-neg={s.rel < 0 || undefined}>{fmt(s.rel)}</b></li>)}
      </ol>
    </div>
    <p className="sf-note">{sentences.map((t) => <span key={t}>{t} </span>)}Cada línea une el rendimiento de un sector frente al S&P 500 (SPY), en puntos porcentuales, en las {weeks} semanas anteriores y en las últimas {weeks}, al cierre del <RadarAsOf />. Verde: pasó de rezagado a líder; rojo: al revés. Es contexto histórico, no una señal de compra o venta.</p>
  </div>;
}
