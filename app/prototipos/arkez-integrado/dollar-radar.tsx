"use client";

import { useEffect, useRef, useState } from "react";
import shapes from "./americas-map.json";
import { useLanguage } from "./language";

// Radar del dólar en Latinoamérica: un punto por país con el mejor precio de hoy por cada USDT
// frente a la tasa de referencia. Se actualiza cada 5 minutos; el punto parpadea si el precio cambió.
type Best = { id: string; name: string; p2p: boolean; bid: number; gap: number };
type Row = { country: string; ok: boolean; currency?: string; reference?: { rate: number; label: string; source: string; date: string }; best?: Best; count?: number; asOf?: string; stale?: boolean };
export const radarCountries = [
  { id: "mx", es: "México", en: "Mexico", at: [260, 330] }, { id: "co", es: "Colombia", en: "Colombia", at: [560, 530] },
  { id: "ve", es: "Venezuela", en: "Venezuela", at: [646, 498] }, { id: "pe", es: "Perú", en: "Peru", at: [540, 665] },
  { id: "br", es: "Brasil", en: "Brazil", at: [796, 677] }, { id: "bo", es: "Bolivia", en: "Bolivia", at: [667, 750] },
  { id: "py", es: "Paraguay", en: "Paraguay", at: [731, 813] }, { id: "uy", es: "Uruguay", en: "Uruguay", at: [753, 912] },
  { id: "cl", es: "Chile", en: "Chile", at: [590, 922] }, { id: "ar", es: "Argentina", en: "Argentina", at: [660, 960] },
] as const;
const dollarized = [
  { id: "ec", es: "Ecuador", en: "Ecuador", at: [505, 588] }, { id: "sv", es: "El Salvador", en: "El Salvador", at: [400, 430] },
  { id: "pa", es: "Panamá", en: "Panama", at: [496, 483] },
] as const;
export type RadarCountry = (typeof radarCountries)[number]["id"];

export function DollarRadar({ selected, onSelect }: { selected: RadarCountry; onSelect: (id: RadarCountry) => void }) {
  const { locale } = useLanguage();
  const es = locale === "es";
  const [rows, setRows] = useState<Row[]>();
  const [error, setError] = useState(false);
  const [hover, setHover] = useState<string>();
  const [pinned, setPinned] = useState<string>();
  const [changed, setChanged] = useState<string[]>([]);
  const last = useRef<Record<string, number>>({});
  useEffect(() => {
    let alive = true;
    const load = () => fetch("/api/monitor/usdt?pais=todos")
      .then((r) => r.ok ? r.json() : Promise.reject(new Error(String(r.status))))
      .then((data: { countries: Row[] }) => {
        if (!alive) return;
        const moved = data.countries.filter((c) => c.best && last.current[c.country] !== undefined && last.current[c.country] !== c.best.bid).map((c) => c.country);
        for (const c of data.countries) if (c.best) last.current[c.country] = c.best.bid;
        setRows(data.countries); setError(false); setChanged(moved);
      })
      .catch(() => { if (alive) setError(true); });
    load();
    const timer = setInterval(load, 5 * 60_000);
    return () => { alive = false; clearInterval(timer); };
  }, []);
  const n = (v: number, d = 2) => v.toLocaleString(es ? "es-CO" : "en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  const row = (id: string) => rows?.find((r) => r.country === id);
  const tone = (gap: number) => gap > 0.5 ? "dr-up" : gap < -0.5 ? "dr-down" : "dr-even";
  const card = (() => {
    const shown = hover ?? pinned;
    const country = radarCountries.find((c) => c.id === shown) ?? dollarized.find((c) => c.id === shown);
    if (!country) return null;
    const [x, y] = country.at;
    const half = "min(8.5rem, 40vw)";
    const top = (y - 200) / 880 * 100;
    const style = { left: `clamp(${half}, ${(x - 80) / 820 * 100}%, calc(100% - ${half}))`, top: `${top}%`, transform: top < 40 ? "translate(-50%, 22px)" : undefined };
    const r = row(country.id);
    const name = es ? country.es : country.en;
    if (dollarized.some((d) => d.id === country.id)) return <div className="dr-card" style={style} role="status"><strong>{name}</strong><p>{es ? "Usa el dólar: no hay conversión." : "Uses the US dollar: there is no conversion."}</p></div>;
    if (!r?.ok || !r.best || !r.reference) return <div className="dr-card" style={style} role="status"><strong>{name}</strong><p>{es ? "Sin datos en este momento." : "No data right now."}</p></div>;
    const time = r.asOf ? new Date(r.asOf).toLocaleTimeString(es ? "es-CO" : "en-US", { hour: "2-digit", minute: "2-digit" }) : "";
    return <div className="dr-card" style={style} role="status">
      <strong>{name} <small>{r.currency}</small></strong>
      <dl>
        <div><dt>{r.reference.label === "TRM oficial" ? (es ? "TRM oficial" : "Official TRM") : (es ? "Tasa de referencia" : "Reference rate")}</dt><dd>{n(r.reference.rate)}</dd></div>
        <div><dt>{es ? "Mejor precio por USDT" : "Best price per USDT"}</dt><dd>{n(r.best.bid)}</dd></div>
        <div><dt>{es ? "Dónde" : "Where"}</dt><dd translate="no">{r.best.name}</dd></div>
        <div><dt>{es ? "Frente a la referencia" : "Versus reference"}</dt><dd className={tone(r.best.gap)}>{r.best.gap > 0 ? "+" : ""}{n(r.best.gap, 1)} %</dd></div>
        <div><dt>{es ? "Por US$ 300 recibes" : "For US$300 you get"}</dt><dd>{n(r.best.bid * 300, 0)}</dd></div>
      </dl>
      <p>{es ? `Actualizado ${time}${r.stale ? " (último dato)" : ""} · abajo verás todas las plataformas` : `Updated ${time}${r.stale ? " (latest available)" : ""} · every platform is listed below`}</p>
    </div>;
  })();
  return <div className="dr">
    <div className="dr-map" onMouseLeave={() => setHover(undefined)}>
      <svg viewBox="80 200 820 880" role="group" aria-label={es ? "Radar del dólar en Latinoamérica" : "Latin America dollar radar"}>
        <path className="dr-land" d={shapes.rest} />
        {(["PE", "MX", "HN", "GT", "SV", "EC", "DO", "CO"] as const).map((k) => <path key={k} className="dr-land" d={shapes[k]} />)}
        {dollarized.map((c) => <g key={c.id} className="dr-dot dr-usd" tabIndex={0} role="button" aria-label={`${es ? c.es : c.en}: ${es ? "usa el dólar" : "uses the US dollar"}`}
          onMouseEnter={() => setHover(c.id)} onFocus={() => setHover(c.id)} onBlur={() => setHover(undefined)} onClick={() => setPinned(c.id)}>
          <circle className="dr-hit" cx={c.at[0]} cy={c.at[1]} r="22" /><circle cx={c.at[0]} cy={c.at[1]} r="9" />
        </g>)}
        {radarCountries.map((c) => {
          const r = row(c.id);
          const gap = r?.best?.gap ?? 0;
          const size = 15 + Math.min(18, Math.abs(gap) * 1.8);
          const label = r?.best ? `${es ? c.es : c.en}: ${n(r.best.bid)} ${r.currency} ${es ? "por USDT" : "per USDT"}, ${gap > 0 ? "+" : ""}${n(gap, 1)} %` : (es ? c.es : c.en);
          return <g key={c.id} className={`dr-dot ${r?.best ? tone(gap) : "dr-none"}${selected === c.id ? " dr-on" : ""}${changed.includes(c.id) ? " dr-blink" : ""}`} tabIndex={0} role="button" aria-label={label} aria-pressed={selected === c.id}
            onMouseEnter={() => setHover(c.id)} onFocus={() => setHover(c.id)} onBlur={() => setHover(undefined)}
            onClick={() => { setPinned(c.id); onSelect(c.id); }} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPinned(c.id); onSelect(c.id); } }}>
            <circle className="dr-hit" cx={c.at[0]} cy={c.at[1]} r={Math.max(size, 26)} />
            <circle className="dr-ring" cx={c.at[0]} cy={c.at[1]} r={size} />
            <circle className="dr-core" cx={c.at[0]} cy={c.at[1]} r={size * 0.55} />
            <text x={c.at[0] + size * 0.55 + 8} y={c.at[1] + 6}>{es ? c.es : c.en}</text>
          </g>;
        })}
      </svg>
      {card}
    </div>
    <div className="dr-board">
      <h3>{es ? "Tablero de hoy" : "Today's board"}</h3>
      <ol>
        {[...radarCountries].map((c) => ({ c, r: row(c.id) })).filter(({ r }) => r?.best).sort((a, b) => b.r!.best!.gap - a.r!.best!.gap).map(({ c, r }) => <li key={c.id}>
          <button type="button" aria-pressed={selected === c.id} className={changed.includes(c.id) ? "dr-blink" : undefined}
            onMouseEnter={() => setHover(c.id)} onMouseLeave={() => setHover(undefined)} onClick={() => { setPinned(c.id); onSelect(c.id); }}>
            <span>{es ? c.es : c.en}</span><b>{n(r!.best!.bid)} <small>{r!.currency}</small></b>
            <em className={tone(r!.best!.gap)}>{r!.best!.gap > 0 ? "+" : ""}{n(r!.best!.gap, 1)} %</em>
          </button>
        </li>)}
      </ol>
      {!rows && !error && <p className="ub-status">{es ? "Cargando el radar…" : "Loading the radar…"}</p>}
      <p className="dr-note">{es ? "Mejor precio por USDT hoy, con comisiones, y su diferencia con la tasa de referencia del país." : "Best price per USDT today, after fees, and its gap with the country's reference rate."}</p>
    </div>
    <ul className="dr-legend">
      <li><i className="dr-up" />{es ? "Te pagan más que la referencia" : "Pays more than the reference"}</li>
      <li><i className="dr-even" />{es ? "Casi igual (±0,5 %)" : "About the same (±0.5%)"}</li>
      <li><i className="dr-down" />{es ? "Te pagan menos" : "Pays less"}</li>
      <li><i className="dr-usd" />{es ? "Usa el dólar" : "Uses the US dollar"}</li>
    </ul>
    {error && !rows && <p className="ub-status" role="status">{es ? "El radar no tiene datos en este momento." : "The radar has no data right now."}</p>}
  </div>;
}
