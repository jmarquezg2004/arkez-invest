"use client";

import { useState } from "react";
import { flows, radar, sectors } from "./radar-lab";
import { RadarAsOf, useRadar } from "./radar-client";
import { useLanguage } from "./language";

// Rotación de sectores como diagrama de Sankey: cada sector es una cinta que va del grupo en que estaba
// (líder, en línea o rezagado frente al S&P 500) al grupo en que está ahora. El grosor de la cinta es el
// peso aproximado del sector en el S&P 500, así se ve qué parte del índice cambió de grupo.
// No mide dinero que entra o sale de un sector: solo rendimiento relativo.
const windows = [[4, "1 mes"], [13, "3 meses"], [26, "6 meses"]] as const;

// Peso aproximado de cada sector en el S&P 500 (S&P Dow Jones Indices, fin de 2025), en %.
const weight: Record<string, number> = {
  XLK: 34, XLF: 13, XLC: 10, XLY: 10.5, XLV: 9, XLI: 8.5, XLP: 4.9, XLE: 2.9, XLU: 2.3, XLRE: 1.9, XLB: 1.8,
};

const groups = [
  { id: 0, name: "Líderes", color: "#3fb79b", ink: "#1d7a66" },
  { id: 1, name: "En línea", color: "#e8b54d", ink: "#97691a" },
  { id: 2, name: "Rezagados", color: "#ea7a66", ink: "#b1402d" },
] as const;
const sectorEn: Record<string, string> = { "Tecnología": "Technology", "Financiero": "Financials", "Energía": "Energy", "Salud": "Health care", "Industria": "Industrials",
  "Consumo discrecional": "Consumer discretionary", "Consumo básico": "Consumer staples", "Servicios públicos": "Utilities", "Materiales": "Materials", "Inmobiliario": "Real estate", "Comunicaciones": "Communication services" };
const groupOf = (v: number) => v > 1.5 ? 0 : v < -1.5 ? 2 : 1;
const shortDate = (iso?: string) => iso ? new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(iso)).replace(".", "") : "";

export function SectorFlow() {
  const [weeks, setWeeks] = useState<number>(13);
  const [focus, setFocus] = useState<string>();
  const { end } = useRadar();
  const { locale } = useLanguage();
  const en = locale === "en";
  const relative = (at: number) => {
    const spy = flows(at, weeks, [["SPY", "S&P 500"]])[0]?.change ?? 0;
    return Object.fromEntries(flows(at, weeks, sectors).map((s) => [s.id, s.change - spy]));
  };
  const before = relative(end - weeks), now = relative(end);
  const list = sectors.filter(([id]) => id in now && id in before)
    .map(([id, name]) => ({ id, name, before: before[id], rel: now[id], w: weight[id] ?? 2, from: groupOf(before[id]), to: groupOf(now[id]) }));
  type Row = (typeof list)[number];
  const total = list.reduce((a, s) => a + s.w, 0) || 1;
  const fmt = (n: number) => `${n > 0 ? "+" : ""}${n.toFixed(1).replace(".", ",")} pp`;
  const pct = (n: number) => `${Math.round(n / total * 100)} %`;
  const tone = (s: Row) => s.to < s.from ? "sf-up" : s.to > s.from ? "sf-down" : "sf-flat";
  const periodA = `${shortDate(radar.weeks[end - 2 * weeks])} – ${shortDate(radar.weeks[end - weeks])}`;
  const periodB = `${shortDate(radar.weeks[end - weeks])} – ${shortDate(radar.weeks[end])}`;

  // Geometría: altura de cada grupo proporcional al peso, con aire entre sectores y entre grupos.
  const top = 104, usable = 560, gap = 40, pad = 5, xa = 290, xb = 630, nodeW = 22;
  const k = (usable - gap * 2 - pad * (list.length - 3)) / total;
  const layout = (key: "from" | "to", value: "before" | "rel") => {
    const nodes: { y: number; h: number; w: number }[] = [];
    const slot: Record<string, number> = {};
    let y = top;
    for (const g of groups) {
      const members = list.filter((s) => s[key] === g.id).sort((a, b) => b[value] - a[value]);
      const h = members.reduce((a, s) => a + s.w * k, 0) + pad * Math.max(0, members.length - 1);
      nodes.push({ y, h, w: members.reduce((a, s) => a + s.w, 0) });
      let inner = y;
      for (const s of members) { slot[s.id] = inner; inner += s.w * k + pad; }
      y += h + (members.length ? gap : 0);
    }
    return { nodes, slot };
  };
  const left = layout("from", "before"), right = layout("to", "rel");
  const ribbon = (s: Row) => {
    const y0 = left.slot[s.id], y1 = right.slot[s.id], h = s.w * k, x0 = xa + nodeW + 2, x1 = xb - 2, mx = (x0 + x1) / 2;
    return `M${x0},${y0} C${mx},${y0} ${mx},${y1} ${x1},${y1} L${x1},${y1 + h} C${mx},${y1 + h} ${mx},${y0 + h} ${x0},${y0 + h} Z`;
  };
  // Etiquetas a cada lado sin superponerse: el título de cada grupo y luego sus sectores.
  const spread = (side: typeof left, key: "from" | "to") => {
    const out: Record<string, number> = {}, heads: number[] = [];
    let last = -Infinity;
    groups.forEach((g, i) => {
      const members = list.filter((s) => s[key] === g.id).sort((a, b) => side.slot[a.id] - side.slot[b.id]);
      if (!members.length) { heads.push(NaN); return; }
      last = Math.max(side.nodes[i].y - 8, last + 40); heads.push(last);
      for (const s of members) { last = Math.max(side.slot[s.id] + s.w * k / 2 + 5, last + 28); out[s.id] = last; }
    });
    return { out, heads };
  };
  const sa = spread(left, "from"), sb = spread(right, "to");
  const bottom = Math.max(top + usable, ...Object.values(sa.out), ...Object.values(sb.out));
  const height = bottom + 76;

  const up = list.filter((s) => tone(s) === "sf-up"), down = list.filter((s) => tone(s) === "sf-down");
  const sum = (xs: Row[]) => xs.reduce((a, s) => a + s.w, 0);
  const names = (xs: Row[]) => xs.map((s) => en ? sectorEn[s.name] ?? s.name : s.name).join(", ");
  const sentences = [
    up.length ? (en ? `Moved up a group: ${names(up)}, about ${pct(sum(up))} of the S&P 500.` : `Subieron de grupo ${names(up)}: cerca del ${pct(sum(up))} del S&P 500.`) : "",
    down.length ? (en ? `Moved down a group: ${names(down)}, about ${pct(sum(down))} of the S&P 500.` : `Bajaron de grupo ${names(down)}: cerca del ${pct(sum(down))} del S&P 500.`) : "",
  ].filter(Boolean);
  if (!sentences.length) sentences.push(en ? "No sector changed group between the two periods." : "Ningún sector cambió de grupo entre los dos periodos.");
  const label = sentences.join(" ");
  const dim = (id: string) => focus && focus !== id ? " sk-dim" : focus === id ? " sk-on" : "";
  const badgeW = (v: number) => fmt(v).length * 6.9 + 14;
  const badge = (x: number, y: number, v: number, anchor: "start" | "end") => {
    const w = badgeW(v);
    return <g className="sk-badge" data-neg={v < 0 || undefined}>
      <rect x={anchor === "end" ? x - w : x} y={y - 14} width={w} height="19" rx="9.5" />
      <text x={anchor === "end" ? x - w / 2 : x + w / 2} y={y} textAnchor="middle">{fmt(v)}</text>
    </g>;
  };
  const card = focus ? list.find((s) => s.id === focus) : undefined;

  return <div className="sf sk6">
    <div className="sf-controls" role="group" aria-label="Periodo">
      {windows.map(([w, text]) => <button key={w} type="button" aria-pressed={weeks === w} onClick={() => setWeeks(w)}>{text}</button>)}
    </div>
    <p className="sf-finding">{sentences.map((t) => <span key={t}>{t} </span>)}</p>
    <div className="sf-body">
      <svg className="sf-svg sk" viewBox={`0 0 960 ${height}`} role="img" aria-label={label} onMouseLeave={() => setFocus(undefined)}>
        <defs>
          {list.map((s) => <linearGradient key={s.id} id={`sk-${s.id}`} x1="0" x2="1">
            <stop offset="0" stopColor={groups[s.from].color} /><stop offset="1" stopColor={groups[s.to].color} />
          </linearGradient>)}
          {groups.map((g) => <linearGradient key={g.id} id={`sk-node-${g.id}`} x1="0" x2="1">
            <stop offset="0" stopColor={g.color} /><stop offset="1" stopColor={g.ink} />
          </linearGradient>)}
          <filter id="sk-shadow" x="-60%" y="-10%" width="220%" height="120%"><feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#14110f" floodOpacity=".18" /></filter>
          <filter id="sk-card-shadow" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#14110f" floodOpacity=".22" /></filter>
        </defs>
        {([[xa, en ? `${weeks} weeks ago` : `Hace ${weeks} semanas`, periodA], [xb, en ? `Last ${weeks} weeks` : `Últimas ${weeks} semanas`, periodB]] as const).map(([x, title, period]) => <g key={title}>
          <text x={x + nodeW / 2} y="34" textAnchor="middle" className="sk-col">{title}</text>
          <text x={x + nodeW / 2} y="56" textAnchor="middle" className="sk-period">{period}</text>
        </g>)}
        <line x1="40" x2="920" y1="76" y2="76" className="sk-rule" />
        {list.map((s) => <path key={s.id} d={ribbon(s)} fill={`url(#sk-${s.id})`} className={`sk-ribbon ${tone(s)}${dim(s.id)}`}
          onMouseEnter={() => setFocus(s.id)} onClick={() => setFocus(s.id)} />)}
        {[left, right].map((side, i) => side.nodes.map((n, g) => n.h > 0 && <g key={`${i}-${g}`}>
          <rect x={i ? xb : xa} y={n.y} width={nodeW} height={n.h} rx="11" fill={`url(#sk-node-${g})`} filter="url(#sk-shadow)" />
          <text x={i ? xb + nodeW + 14 : xa - 14} y={(i ? sb : sa).heads[g]} textAnchor={i ? "start" : "end"} className="sk-group" style={{ fill: groups[g].ink }}>
            {groups[g].name.toUpperCase()}<tspan className="sk-group-pct" dx="8">{pct(n.w)} del índice</tspan>
          </text>
        </g>))}
        {list.map((s) => {
          const ya = sa.out[s.id], yb = sb.out[s.id];
          return <g key={s.id} className={`sk-label ${tone(s)}${dim(s.id)}`} onMouseEnter={() => setFocus(s.id)}>
            {badge(xa - 14, ya, s.before, "end")}
            <text x={xa - 22 - badgeW(s.before)} y={ya} textAnchor="end" className="sf-name">{s.name}</text>
            <circle cx={xb + nodeW + 19} cy={yb - 5} r="4" fill={groups[s.to].color} />
            <text x={xb + nodeW + 30} y={yb} className="sf-name">{s.name}</text>
            {badge(xb + nodeW + 232, yb, s.rel, "start")}
          </g>;
        })}
        {card && (() => {
          const mid = (left.slot[card.id] + right.slot[card.id]) / 2 + card.w * k / 2;
          const cy = Math.min(Math.max(mid - 46, 86), height - 150);
          return <g className="sk-card" pointerEvents="none">
            <rect x="346" y={cy} width="228" height="92" rx="14" filter="url(#sk-card-shadow)" />
            <rect x="346" y={cy} width="6" height="92" rx="3" style={{ fill: groups[card.to].color }} />
            <text x="366" y={cy + 28} className="sk-card-title">{card.name}</text>
            <text x="366" y={cy + 51} className="sk-card-line">{groups[card.from].name} → <tspan style={{ fill: groups[card.to].ink, fontWeight: 700 }}>{groups[card.to].name}</tspan></text>
            <text x="366" y={cy + 74} className="sk-card-line">{fmt(card.before)} → {fmt(card.rel)} · pesa {String(card.w).replace(".", ",")} %</text>
          </g>;
        })()}
        <g className="sk-legend" transform={`translate(40 ${bottom + 50})`}>
          <rect x="0" y="-10" width="28" height="10" rx="5" style={{ fill: groups[0].color }} /><text x="36" y="0">Líder</text>
          <rect x="96" y="-10" width="28" height="10" rx="5" style={{ fill: groups[1].color }} /><text x="132" y="0">En línea (±1,5 pp)</text>
          <rect x="276" y="-10" width="28" height="10" rx="5" style={{ fill: groups[2].color }} /><text x="312" y="0">Rezagado</text>
          <text x="880" y="0" textAnchor="end">Grosor de cada cinta = peso aproximado en el S&P 500</text>
        </g>
      </svg>
      <ol className="sf-mobile">
        {[...list].sort((a, b) => b.rel - a.rel).map((s) => <li key={s.id} className={tone(s)} style={{ borderColor: groups[s.to].color }}>
          <span>{s.name}<small>{groups[s.from].name} → {groups[s.to].name}</small></span>
          <b data-neg={s.before < 0 || undefined}>{fmt(s.before)}</b><i aria-hidden="true">→</i><b data-neg={s.rel < 0 || undefined}>{fmt(s.rel)}</b></li>)}
      </ol>
    </div>
    <p className="sf-note">Cada cinta es un sector: sale del grupo en que estaba frente al S&P 500 (SPY) en las {weeks} semanas anteriores y llega al grupo en que está en las últimas {weeks}, al cierre del <RadarAsOf />. Líder: más de 1,5 puntos porcentuales sobre el S&P 500; rezagado: más de 1,5 por debajo. El grosor es el peso aproximado del sector en el S&P 500 (S&P Dow Jones Indices, fin de 2025), no dinero que entró o salió. Pasa el cursor por una cinta para verla sola. Es contexto histórico, no una señal de compra o venta.</p>
  </div>;
}
