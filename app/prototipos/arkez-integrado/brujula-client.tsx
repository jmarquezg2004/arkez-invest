"use client";

import { useState } from "react";
import raw from "./brujula-data.json";
import { useLanguage } from "./language";

// Brújula histórica: qué hizo cada índice después de un evento del pasado. Todo se mide contra el
// "punto base": el último cierre antes de que el mercado conociera la noticia. Muestra lo que pasó,
// no lo que pasará; con pocos casos por categoría, el rango importa más que el promedio.
type Horizon = "w1" | "m1" | "m3" | "m6" | "m12";
type Series = { b: number; bd: string; s: number[]; lo: [string, number, number]; h: Record<Horizon, number | null>; end: [string, number]; rec: number | null };
type Event = { id: string; cat: string; base: string; es: string; en: string; noteEs: string; noteEn: string; series: Record<string, Series> };
type Data = { source: string; asOf: string; before: number; step: number; indices: { id: string; name: string; from: string }[]; categories: { id: string; es: string; en: string }[]; events: Event[] };
const data = raw as unknown as Data;
const horizons: [Horizon, string, string][] = [["w1", "1 semana", "1 week"], ["m1", "1 mes", "1 month"], ["m3", "3 meses", "3 months"], ["m6", "6 meses", "6 months"], ["m12", "12 meses", "12 months"]];
const indexName = (id: string) => data.indices.find((i) => i.id === id)?.name ?? id;

function useFormat() {
  const { locale } = useLanguage();
  const en = locale === "en";
  const tag = en ? "en-US" : "es-CO";
  const num = (n: number, d = 2) => n.toLocaleString(tag, { minimumFractionDigits: d, maximumFractionDigits: d });
  const pct = (n: number | null) => n === null ? "—" : `${n > 0 ? "+" : n < 0 ? "−" : ""}${num(Math.abs(n), 1)} %`;
  const date = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString(tag, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const days = (n: number) => n >= 365 ? (en ? `${num(n / 365, 1)} years` : `${num(n / 365, 1)} años`) : (en ? `${n} days` : `${n} días`);
  return { en, num, pct, date, days, t: (es: string, english: string) => en ? english : es };
}

const tone = (n: number | null) => n === null ? "" : n >= 0 ? "bj-up" : "bj-down";

function Chart({ s, label }: { s: Series; label: string }) {
  const { num, pct, date, t } = useFormat();
  const W = 900, H = 430, l = 70, r = 870, top = 30, bot = 380;
  const pts = s.s.map((p) => s.b * (1 + p / 100));
  const lo = Math.min(...pts, s.lo[1]), hi = Math.max(...pts, s.b);
  const pad = (hi - lo) * 0.12 || s.b * 0.02, mn = lo - pad, mx = hi + pad * 1.6;
  const off = (k: number) => k * data.step - data.before, last = (pts.length - 1) * data.step - data.before;
  const X = (d: number) => l + (d + data.before) / (last + data.before) * (r - l), Y = (v: number) => bot - (v - mn) / (mx - mn) * (bot - top);
  const raw = (mx - mn) / 5, mag = 10 ** Math.floor(Math.log10(raw)), tick = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((m) => m >= raw) ?? raw;
  const ticks = []; for (let v = Math.ceil(mn / tick) * tick; v <= mx; v += tick) ticks.push(v);
  const line = pts.map((v, k) => `${X(off(k)).toFixed(1)},${Y(v).toFixed(1)}`).join(" L");
  const lowDay = Math.max(1, Math.round((Date.parse(s.lo[0]) - Date.parse(s.bd)) / 864e5 * 252 / 365));
  const endPct = s.h.m12 ?? (s.end[1] / s.b - 1) * 100;
  const fell = s.lo[2] < 0;
  const lx = X(Math.min(lowDay, last)), ly = Y(s.lo[1]), ex = X(last), ey = Y(s.end[1]), bx = X(0), by = Y(s.b);
  return <svg className="bj-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
    {ticks.map((v) => <g key={v}><line x1={l} x2={r} y1={Y(v)} y2={Y(v)} className="bj-grid" /><text x={l - 8} y={Y(v) + 4} textAnchor="end" className="bj-axis">{num(v, v < 100 ? 1 : 0)}</text></g>)}
    {[[63, t("+3 meses", "+3 months")], [126, t("+6 meses", "+6 months")], [252, t("+12 meses", "+12 months")]].filter(([d]) => Number(d) <= last).map(([d, txt]) =>
      <text key={d} x={X(Number(d))} y={bot + 22} textAnchor={Number(d) === 252 ? "end" : "middle"} className="bj-axis">{txt}</text>)}
    <text x={bx} y={bot + 22} textAnchor="start" className="bj-axis bj-strong">{t("Día base", "Base day")}</text>
    <path d={`M${line} L${X(last)},${bot} L${X(-data.before)},${bot} Z`} className="bj-area" />
    <line x1={bx} x2={r} y1={by} y2={by} className="bj-base" />
    <text x={r} y={by - 7} textAnchor="end" className="bj-axis bj-halo bj-callout">{t("PUNTO BASE", "BASE POINT")} · {num(s.b)}</text>
    <path d={`M${line}`} className="bj-line" />
    <g className="bj-mark"><circle cx={bx} cy={by} r="14" /><circle cx={bx} cy={by} r="5.5" /></g>
    <g className="bj-callout"><text x={bx + 10} y={top + 6} className="bj-small bj-halo">{date(s.bd)}</text>
    <text x={bx + 10} y={top + 30} className="bj-big bj-halo">{num(s.b)}</text>
    <text x={bx + 10} y={top + 48} className="bj-label bj-halo">{t("Último cierre antes del evento", "Last close before the event")}</text>
    <line x1={bx} x2={bx} y1={top + 52} y2={by - 14} className="bj-lead" /></g>
    {fell && <g>
      <g className="bj-mark"><circle cx={lx} cy={ly} r="14" /><circle cx={lx} cy={ly} r="5.5" /></g>
      <g className="bj-callout" textAnchor={lx > W * 0.62 ? "end" : "start"} transform={`translate(${lx > W * 0.62 ? lx - 22 : lx + 22},${Math.min(ly + 2, bot - 26)})`}>
        <text y="-18" className="bj-small bj-halo">{date(s.lo[0])} · {t("peor momento", "worst point")}</text>
        <text y="6" className="bj-big bj-down bj-halo">{num(s.lo[1])} {pct(s.lo[2])}</text>
      </g></g>}
    <g className="bj-mark"><circle cx={ex} cy={ey} r="14" /><circle cx={ex} cy={ey} r="5.5" /></g>
    <g className="bj-callout" textAnchor="end" transform={`translate(${ex - 22},${ey < (top + bot) / 2 ? ey + 34 : ey - 32})`}>
      <text y="-18" className="bj-small bj-halo">{date(s.end[0])} · {s.h.m12 === null ? t("último dato", "latest data") : t("12 meses después", "12 months later")}</text>
      <text y="6" className={`bj-big bj-halo ${tone(endPct)}`}>{num(s.end[1])} {pct(Math.round(endPct * 10) / 10)}</text>
    </g>
  </svg>;
}

function Mini({ e, s, active, onPick }: { e: Event; s: Series; active: boolean; onPick: () => void }) {
  const { num, pct, t, en } = useFormat();
  const from = data.before / data.step, v = s.s.slice(from), mn = Math.min(...v, 0), mx = Math.max(...v, 0);
  const X = (k: number) => 4 + k / Math.max(1, v.length - 1) * 152, Y = (p: number) => 70 - (p - mn) / ((mx - mn) || 1) * 62;
  const end = s.h.m12 ?? v[v.length - 1];
  return <button type="button" className="bj-mini" aria-pressed={active} onClick={onPick}>
    <span className="bj-mini-name">{en ? e.en : e.es}</span>
    <span className="bj-mini-year">{s.bd.slice(0, 4)}</span>
    <svg viewBox="0 0 160 76" aria-hidden="true"><line x1="4" x2="156" y1={Y(0)} y2={Y(0)} className="bj-base" />
      <path d={"M" + v.map((p, k) => `${X(k).toFixed(1)},${Y(p).toFixed(1)}`).join(" L")} className={`bj-mini-line ${tone(end)}`} /><circle cx="4" cy={Y(0)} r="4" className="bj-dot" /></svg>
    <b className={tone(end)}>{pct(end)}</b>
    <small>{num(s.b, 0)} → {num(s.h.m12 === null ? s.end[1] : s.b * (1 + s.h.m12 / 100), 0)} {t("pts", "pts")}</small>
    <small>{t("Peor momento", "Worst point")}: {s.lo[2] < 0 ? pct(s.lo[2]) : t("no bajó", "never fell")}</small>
    {s.h.m12 === null && <small>{t("Aún no se cumplen 12 meses", "12 months not yet reached")}</small>}
  </button>;
}

const median = (xs: number[]) => { const a = [...xs].sort((x, y) => x - y), m = a.length >> 1; return a.length ? (a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2) : null; };

export function Brujula() {
  const { en, num, pct, date, days, t } = useFormat();
  const [cat, setCat] = useState("guerra");
  const [eventId, setEventId] = useState("ucrania");
  const [index, setIndex] = useState("spx");
  const inCat = data.events.filter((e) => e.cat === cat);
  const event = inCat.find((e) => e.id === eventId) ?? inCat[inCat.length - 1];
  const available = data.indices.filter((i) => event.series[i.id]);
  const idx = event.series[index] ? index : available[0].id;
  const s = event.series[idx];
  const pickCat = (c: string) => { setCat(c); const list = data.events.filter((e) => e.cat === c); setEventId(list[list.length - 1].id); };
  const peers = inCat.filter((e) => e.series[idx]);
  const done = peers.filter((e) => e.series[idx].h.m12 !== null);
  const higher = done.filter((e) => (e.series[idx].h.m12 ?? 0) > 0).length;
  const medLow = median(peers.map((e) => Math.min(0, e.series[idx].lo[2])));
  const recs = peers.map((e) => e.series[idx].rec).filter((n): n is number => n !== null);
  const medRec = median(recs);
  const name = en ? event.en : event.es;
  return <div className="bj">
    <div className="rx-tabs bj-cats" role="group" aria-label={t("Tipo de evento", "Event type")}>
      {data.categories.map((c) => <button key={c.id} type="button" aria-pressed={c.id === cat} onClick={() => pickCat(c.id)}>{en ? c.en : c.es}</button>)}
    </div>
    <div className="bj-events" role="group" aria-label={t("Evento", "Event")}>
      {inCat.map((e) => <button key={e.id} type="button" aria-pressed={e.id === event.id} onClick={() => setEventId(e.id)}>{en ? e.en : e.es} <span>{e.base.slice(0, 4)}</span></button>)}
    </div>

    <div className="bj-main">
      <figure className="bj-panel bj-figure">
        <div className="bj-figure-head"><span className="lx-kicker">{name} · {indexName(idx)} {t("en puntos · cierre diario", "in points · daily close")}</span>
          <div className="bj-index" role="group" aria-label={t("Índice", "Index")}>
            {data.indices.map((i) => <button key={i.id} type="button" disabled={!event.series[i.id]} aria-pressed={i.id === idx} onClick={() => setIndex(i.id)}>{i.name}</button>)}
          </div></div>
        <Chart s={s} label={`${name}: ${indexName(idx)}`} />
        <figcaption className="bj-note">{en ? event.noteEn : event.noteEs}</figcaption>
      </figure>
      <aside className="bj-side">
        <div className="bj-panel bj-explain"><p className="lx-kicker">{t("¿Contra qué se mide?", "Measured against what?")}</p>
          <p>{t("Cada porcentaje compara el índice con su ", "Every percentage compares the index with its ")}<b>{t("último cierre antes del evento", "last close before the event")}</b>{t(": el punto base, la línea punteada.", ": the base point, the dotted line.")}</p>
          <p className="bj-math">{date(s.bd)}: <b>{num(s.b)}</b> {t("pts", "pts")}</p>
          {s.lo[2] < 0 && <p className="bj-math">{num(s.b)} → {num(s.lo[1])} = <b className="bj-down">{pct(s.lo[2])}</b></p>}
          <p className="bj-math">{num(s.b)} → {num(s.end[1])} = <b className={tone((s.end[1] / s.b - 1) * 100)}>{pct(Math.round((s.end[1] / s.b - 1) * 1000) / 10)}</b></p>
          <p className="bj-rec">{s.lo[2] >= 0 ? t("No bajó del punto base en los 12 meses siguientes.", "It never fell below the base point in the next 12 months.")
            : s.rec === null ? t(`Aún no vuelve al punto base (datos al ${date(data.asOf)}).`, `Not yet back to the base point (data to ${date(data.asOf)}).`)
            : t(`Volvió al punto base en ${days(s.rec)}.`, `Back to the base point in ${days(s.rec)}.`)}</p></div>
        <div className="bj-panel"><p className="lx-kicker">{t("Lo que muestra la historia", "What history shows")}</p>
          <p>{done.length ? <>{t("En ", "In ")}<b>{higher} {t("de", "of")} {done.length}</b>{t(` eventos de este tipo, el ${indexName(idx)} estaba más alto 12 meses después.`, ` events of this type, the ${indexName(idx)} was higher 12 months later.`)}</> : t("Todavía no hay 12 meses de datos para estos eventos.", "There are no 12 months of data for these events yet.")}
            {medLow !== null && medLow < 0 && <>{t(" Caída mediana: ", " Median fall: ")}<b className="bj-down">{pct(Math.round(medLow * 10) / 10)}</b>.</>}
            {medRec !== null && <>{t(" Recuperación mediana: ", " Median recovery: ")}<b>{days(Math.round(medRec))}</b>.</>}</p>
          <p className="bj-fine">{t(`Son ${peers.length} casos: mira el rango, no solo la mediana. Coincidir en el tiempo no prueba que el evento causara el movimiento.`, `${peers.length} cases: look at the range, not just the median. Happening at the same time does not prove the event caused the move.`)}</p></div>
      </aside>
    </div>

    <div className="bj-panel bj-table-wrap">
      <table className="bj-table"><caption className="lx-kicker">{t(`${name}: cuánto cambió cada índice desde su punto base`, `${name}: how much each index moved from its base point`)}</caption>
        <thead><tr><th scope="col">{t("Índice", "Index")}</th><th scope="col">{t("Punto base", "Base point")}</th>{horizons.map(([h, es, english]) => <th key={h} scope="col">{en ? english : es}</th>)}<th scope="col">{t("Peor momento", "Worst point")}</th><th scope="col">{t("Volvió al punto base", "Back to base")}</th></tr></thead>
        <tbody>{available.map((i) => { const x = event.series[i.id]; return <tr key={i.id} className={i.id === idx ? "bj-row-on" : ""}>
          <th scope="row"><button type="button" onClick={() => setIndex(i.id)}>{i.name}</button></th><td>{num(x.b)}</td>
          {horizons.map(([h]) => <td key={h} className={tone(x.h[h])}>{pct(x.h[h])}</td>)}
          <td className={x.lo[2] < 0 ? "bj-down" : ""}>{x.lo[2] < 0 ? pct(x.lo[2]) : t("no bajó", "never fell")}</td>
          <td>{x.lo[2] >= 0 ? "—" : x.rec === null ? t("aún no", "not yet") : days(x.rec)}</td></tr>; })}</tbody>
      </table>
      <p className="bj-fine">{t("Plazos en días hábiles: 1 semana = 5, 1 mes = 21, 12 meses = 252. El COLCAP se mide con el ETF iCOLCAP, que lo replica, desde 2013: sus puntos son el precio del ETF en pesos. Los índices de otros husos horarios usan el mismo día base.", "Horizons in trading days: 1 week = 5, 1 month = 21, 12 months = 252. The COLCAP is measured with the iCOLCAP ETF, which tracks it, since 2013: its points are the ETF price in pesos. Indices in other time zones use the same base day.")}</p>
    </div>

    <h3 className="bj-peers-title">{t(`Todos los eventos de «${en ? data.categories.find((c) => c.id === cat)?.en : data.categories.find((c) => c.id === cat)?.es}» en el ${indexName(idx)}`, `Every “${data.categories.find((c) => c.id === cat)?.en}” event in the ${indexName(idx)}`)}</h3>
    <p className="bj-fine">{t("Del punto base a 12 meses después. Toca uno para verlo arriba.", "From the base point to 12 months later. Tap one to see it above.")}</p>
    <div className="bj-minis">{peers.map((e) => <Mini key={e.id} e={e} s={e.series[idx]} active={e.id === event.id} onPick={() => setEventId(e.id)} />)}</div>
    <p className="bj-fine">{t(`Fuente: ${data.source}, datos al ${date(data.asOf)}. Educativo: muestra lo que pasó, no lo que pasará. No es una recomendación de inversión.`, `Source: Yahoo Finance, daily closes, data to ${date(data.asOf)}. Educational: it shows what happened, not what will happen. Not investment advice.`)}</p>
  </div>;
}
