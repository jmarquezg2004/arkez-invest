"use client";

import { useEffect, useState } from "react";
import { flows, sectors } from "./radar-lab";
import { RadarAsOf, useRadar } from "./radar-client";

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
  { id: 0, name: "Líderes", note: "más de 1,5 pp sobre el S&P 500" },
  { id: 1, name: "En línea", note: "a ±1,5 pp del S&P 500" },
  { id: 2, name: "Rezagados", note: "más de 1,5 pp bajo el S&P 500" },
] as const;
const groupOf = (v: number) => v > 1.5 ? 0 : v < -1.5 ? 2 : 1;

export function SectorFlow() {
  const [weeks, setWeeks] = useState<number>(13);
  const [focus, setFocus] = useState<string>();
  // Prueba de estilos visuales: ?grafica=1..5 (temporal, mientras se elige uno).
  const [look, setLook] = useState(1);
  useEffect(() => { const n = Number(new URLSearchParams(location.search).get("grafica")); if (n >= 1 && n <= 9) setLook(n); }, []);
  const { end } = useRadar();
  const relative = (at: number) => {
    const spy = flows(at, weeks, [["SPY", "S&P 500"]])[0]?.change ?? 0;
    return Object.fromEntries(flows(at, weeks, sectors).map((s) => [s.id, s.change - spy]));
  };
  const before = relative(end - weeks), now = relative(end);
  const list = sectors.filter(([id]) => id in now && id in before)
    .map(([id, name, color]) => ({ id, name, color, before: before[id], rel: now[id], w: weight[id] ?? 2, from: groupOf(before[id]), to: groupOf(now[id]) }));
  const total = list.reduce((a, s) => a + s.w, 0) || 1;
  const fmt = (n: number) => `${n > 0 ? "+" : ""}${n.toFixed(1).replace(".", ",")} pp`;
  const pct = (n: number) => `${Math.round(n / total * 100)} %`;
  const tone = (s: (typeof list)[number]) => s.to < s.from ? "sf-up" : s.to > s.from ? "sf-down" : "sf-flat";

  // Geometría: dos columnas de nodos con 18 px entre grupos; la altura es proporcional al peso.
  const top = 78, usable = 560, gap = 34, pad = 5, xa = 300, xb = 660, nodeW = look === 6 || look === 7 ? 40 : look === 4 ? 18 : look === 5 || look === 8 ? 4 : 12;
  const wide = look === 6 || look === 7;
  // Colores de grupo por estilo (líderes, en línea, rezagados) para las cintas que van de un grupo a otro.
  const groupColor = look === 6 ? ["#5cc8b0", "#f2c76e", "#f08a76"] : look === 7 ? ["#19c39a", "#f4b740", "#ff6b5b"]
    : look === 8 ? ["#e7c873", "#8c7444", "#5a4526"] : ["#2b7a78", "#c9962b", "#b8442e"];
  const chipW = (text: string) => text.length * 7.6 + 22;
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
      y += h + gap;
    }
    return { nodes, slot };
  };
  // En el lado derecho, las cintas que llegan a un grupo se ordenan para cruzarse lo menos posible.
  const left = layout("from", "before"), right = layout("to", "rel");
  const ribbon = (s: (typeof list)[number]) => {
    const y0 = left.slot[s.id], y1 = right.slot[s.id], h = s.w * k, x0 = xa + nodeW, x1 = xb, mx = (x0 + x1) / 2;
    return `M${x0},${y0} C${mx},${y0} ${mx},${y1} ${x1},${y1} L${x1},${y1 + h} C${mx},${y1 + h} ${mx},${y0 + h} ${x0},${y0 + h} Z`;
  };
  // Etiquetas a cada lado sin superponerse: el título de cada grupo y luego sus sectores.
  const spread = (side: typeof left, key: "from" | "to") => {
    const out: Record<string, number> = {}, heads: number[] = [];
    let last = -Infinity;
    groups.forEach((g, i) => {
      const members = list.filter((s) => s[key] === g.id).sort((a, b) => side.slot[a.id] - side.slot[b.id]);
      if (!members.length) { heads.push(NaN); return; }
      last = Math.max(side.nodes[i].y - 4, last + 36); heads.push(last);
      for (const s of members) { last = Math.max(side.slot[s.id] + s.w * k / 2 + 5, last + 27); out[s.id] = last; }
    });
    return { out, heads };
  };
  const sa = spread(left, "from"), sb = spread(right, "to");
  const labelA = sa.out, labelB = sb.out;
  const height = Math.max(top + usable, ...Object.values(labelA), ...Object.values(labelB)) + 40;

  const up = list.filter((s) => tone(s) === "sf-up"), down = list.filter((s) => tone(s) === "sf-down");
  const sum = (xs: typeof list) => xs.reduce((a, s) => a + s.w, 0);
  const names = (xs: typeof list) => xs.map((s) => s.name).join(", ");
  const sentences = [
    up.length ? `Subieron de grupo ${names(up)}: cerca del ${pct(sum(up))} del S&P 500.` : "",
    down.length ? `Bajaron de grupo ${names(down)}: cerca del ${pct(sum(down))} del S&P 500.` : "",
  ].filter(Boolean);
  if (!sentences.length) sentences.push("Ningún sector cambió de grupo entre los dos periodos.");
  const label = sentences.join(" ");
  const dim = (id: string) => focus && focus !== id ? " sf-dim" : "";

  return <div className="sf">
    <div className="sf-controls" role="group" aria-label="Periodo">
      {windows.map(([w, text]) => <button key={w} type="button" aria-pressed={weeks === w} onClick={() => setWeeks(w)}>{text}</button>)}
    </div>
    <p className="sf-finding">{sentences.map((t) => <span key={t}>{t} </span>)}</p>
    <div className="sf-body">
      <svg className={`sf-svg sk sk-s${look}`} viewBox={`0 0 960 ${height}`} role="img" aria-label={label} onMouseLeave={() => setFocus(undefined)}>
        <defs>
          <filter id="sk-paint" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" /><feDisplacementMap in="SourceGraphic" scale="7" /></filter>
          <pattern id="sk-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#1d2f47" strokeWidth="1" /></pattern>
          {list.map((s) => {
            const t = tone(s);
            const c = look === 1 ? { "sf-up": ["#1f6f73", "#1f6f73"], "sf-down": ["#b5452f", "#b5452f"], "sf-flat": ["#cfc4b1", "#cfc4b1"] }[t]
              : look === 2 ? { "sf-up": ["#00a98f", "#7cffd4"], "sf-down": ["#ff5a3c", "#ffb38a"], "sf-flat": ["#22324a", "#33476a"] }[t]
              : look === 3 ? [s.color, s.color]
              : look === 4 ? { "sf-up": ["#2f9e8f", "#2f9e8f"], "sf-down": ["#e4715f", "#e4715f"], "sf-flat": ["#e8dcc3", "#e8dcc3"] }[t]
              : look === 5 ? { "sf-up": ["#0a8f6a", "#0a8f6a"], "sf-down": ["#d6452f", "#d6452f"], "sf-flat": ["#e4e4e4", "#e4e4e4"] }[t]
              : look === 8 ? (t === "sf-flat" ? ["#2a2418", "#3a3020"] : t === "sf-up" ? ["#8c7444", "#f3d98a"] : ["#f3d98a", "#6b4a2a"])
              : [groupColor[s.from], groupColor[s.to]];
            return <linearGradient key={s.id} id={`sk-${s.id}`} x1="0" x2="1"><stop offset="0" stopColor={c[0]} /><stop offset="1" stopColor={c[1]} /></linearGradient>;
          })}
        </defs>
        {look === 7 && <rect width="960" height={height} fill="url(#sk-grid)" />}
        <text x={xa + nodeW / 2} y="26" className="sf-head" textAnchor="middle">Hace {weeks} semanas</text>
        <text x={xb + nodeW / 2} y="26" className="sf-head" textAnchor="middle">Últimas {weeks} semanas</text>
        {list.map((s) => <path key={s.id} d={ribbon(s)} fill={`url(#sk-${s.id})`} className={`sk-ribbon ${tone(s)}${dim(s.id)}`} filter={look === 9 ? "url(#sk-paint)" : undefined}
          onMouseEnter={() => setFocus(s.id)}><title>{`${s.name}: ${fmt(s.before)} → ${fmt(s.rel)} · peso ≈ ${s.w} % del S&P 500`}</title></path>)}
        {[left, right].map((side, i) => side.nodes.map((n, g) => n.h > 0 && <g key={`${i}-${g}`} className={`sk-node sk-g${g}`}>
          <rect x={i ? xb : xa} y={n.y} width={nodeW} height={n.h} rx={wide ? 10 : 3} style={wide ? { fill: groupColor[g] } : undefined} />
          {wide
            ? <text transform={`translate(${(i ? xb : xa) + nodeW / 2 + 5},${n.y + n.h / 2}) rotate(-90)`} textAnchor="middle" className="sk-group sk-inside">{n.h > 125 ? `${groups[g].name} · ${pct(n.w)}` : pct(n.w)}</text>
            : <text x={i ? xb + nodeW + 10 : xa - 10} y={(i ? sb : sa).heads[g]} textAnchor={i ? "start" : "end"} className="sk-group">{groups[g].name} · {pct(n.w)}</text>}
        </g>))}
        {list.map((s) => <g key={s.id} className={`${tone(s)}${dim(s.id)}`} style={{ "--c": s.color } as React.CSSProperties} onMouseEnter={() => setFocus(s.id)}>
          {look === 7 && <>
            <rect x={xa - 12 - chipW(s.name + fmt(s.before))} y={labelA[s.id] - 17} width={chipW(s.name + fmt(s.before))} height="24" rx="12" className="sk-chip" />
            <rect x={xb + nodeW + 12} y={labelB[s.id] - 17} width={chipW(s.name + fmt(s.rel))} height="24" rx="12" className="sk-chip" />
          </>}
          {look === 6 && <>
            <circle cx={xa - 14} cy={labelA[s.id] - 5} r="4" className="sk-dot" style={{ fill: groupColor[s.from] }} />
            <circle cx={xb + nodeW + 14} cy={labelB[s.id] - 5} r="4" className="sk-dot" style={{ fill: groupColor[s.to] }} />
          </>}
          <text x={xa - (look === 6 ? 26 : look === 7 ? 23 : 10)} y={labelA[s.id]} textAnchor="end" className="sf-name">{s.name} <tspan className="sf-small" data-neg={s.before < 0 || undefined}>{fmt(s.before)}</tspan></text>
          <text x={xb + nodeW + (look === 6 ? 26 : look === 7 ? 23 : 10)} y={labelB[s.id]} className="sf-name">{s.name} <tspan className="sf-small" data-neg={s.rel < 0 || undefined}>{fmt(s.rel)}</tspan></text>
        </g>)}
      </svg>
      <ol className="sf-mobile">
        {[...list].sort((a, b) => b.rel - a.rel).map((s) => <li key={s.id} className={tone(s)}><span>{s.name}<small>{groups[s.from].name} → {groups[s.to].name}</small></span><b data-neg={s.before < 0 || undefined}>{fmt(s.before)}</b><i aria-hidden="true">→</i><b data-neg={s.rel < 0 || undefined}>{fmt(s.rel)}</b></li>)}
      </ol>
    </div>
    <p className="sf-note">Cada cinta es un sector: sale del grupo en que estaba frente al S&P 500 (SPY) en las {weeks} semanas anteriores y llega al grupo en que está en las últimas {weeks}, al cierre del <RadarAsOf />. Su grosor es el peso aproximado del sector en el S&P 500 (S&P Dow Jones Indices, fin de 2025), no dinero que entró o salió. Verde: subió de grupo; coral: bajó. Es contexto histórico, no una señal de compra o venta.</p>
  </div>;
}
