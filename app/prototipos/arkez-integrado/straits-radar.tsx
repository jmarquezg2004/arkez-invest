"use client";

import { useEffect, useMemo, useState } from "react";
import world from "./world-map.json";
import { useLanguage } from "./language";

// Radar de estrechos y puertos: cuántos barcos pasan cada día y de qué tipo (FMI PortWatch),
// frente al mismo periodo de hace un año. Se cruza con el Radar de comercio por tipo de carga.
type Ships = { total: number; tanker: number; container: number; dry_bulk: number; general_cargo: number; roro: number };
type Place = { id: string; name: string; country: string | null; iso3: string | null; lat: number; lon: number; industries: string[];
  now: Ships; yearAgo: Ships | null; change: number | null; months: { month: string; total: number; tanker: number }[] };
type Payload = { ok: true; view: string; latest: string; from: string; yearAgo: string; places: Place[]; source: string; stale?: boolean };
type View = "estrechos" | "puertos";
const countries = world as Record<string, { es: string; en: string; d: string }>;
const types = ["tanker", "container", "dry_bulk", "general_cargo", "roro"] as const;
type ShipType = (typeof types)[number];

const typeInfo: Record<ShipType, { es: string; en: string; carries: string; carriesEn: string; products: string[] }> = {
  tanker: { es: "Petroleros y gaseros", en: "Tankers", carries: "petróleo, combustibles, gas y químicos", carriesEn: "oil, fuels, gas and chemicals", products: ["petroleo", "combustibles", "gas"] },
  container: { es: "Portacontenedores", en: "Container ships", carries: "manufacturas, electrónicos, autopartes, café y alimentos", carriesEn: "manufactures, electronics, car parts, coffee and food", products: ["celulares", "computadores", "autopartes", "cafe"] },
  dry_bulk: { es: "Graneleros", en: "Bulk carriers", carries: "soya, granos, mineral de hierro, cobre y carbón", carriesEn: "soybeans, grains, iron ore, copper and coal", products: ["soya", "cobre"] },
  general_cargo: { es: "Carga general", en: "General cargo", carries: "acero, maquinaria, fruta y carga suelta", carriesEn: "steel, machinery, fruit and loose cargo", products: ["banano", "cobre"] },
  roro: { es: "Portavehículos", en: "Car carriers", carries: "autos, camiones y maquinaria rodante", carriesEn: "cars, trucks and rolling machinery", products: ["autos", "camiones"] },
};
const productNames: Record<string, [string, string]> = {
  petroleo: ["Petróleo crudo", "Crude oil"], combustibles: ["Combustibles", "Fuels"], gas: ["Gas natural", "Natural gas"], celulares: ["Celulares", "Phones"],
  computadores: ["Computadores", "Computers"], autopartes: ["Autopartes", "Car parts"], cafe: ["Café", "Coffee"], soya: ["Soya", "Soybeans"], cobre: ["Cobre", "Copper"],
  banano: ["Banano", "Bananas"], autos: ["Autos", "Cars"], camiones: ["Camiones", "Trucks"],
};
const straitNames: Record<string, string> = {
  "Suez Canal": "Canal de Suez", "Panama Canal": "Canal de Panamá", "Bosporus Strait": "Estrecho del Bósforo", "Bab el-Mandeb Strait": "Bab el-Mandeb (mar Rojo)",
  "Malacca Strait": "Estrecho de Malaca", "Strait of Hormuz": "Estrecho de Ormuz", "Cape of Good Hope": "Cabo de Buena Esperanza", "Gibraltar Strait": "Estrecho de Gibraltar",
  "Dover Strait": "Estrecho de Dover", "Oresund Strait": "Estrecho de Øresund", "Taiwan Strait": "Estrecho de Taiwán", "Korea Strait": "Estrecho de Corea",
  "Tsugaru Strait": "Estrecho de Tsugaru", "Luzon Strait": "Estrecho de Luzón", "Lombok Strait": "Estrecho de Lombok", "Ombai Strait": "Estrecho de Ombai",
  "Bohai Strait": "Estrecho de Bohai", "Torres Strait": "Estrecho de Torres", "Sunda Strait": "Estrecho de la Sonda", "Makassar Strait": "Estrecho de Makassar",
  "Magellan Strait": "Estrecho de Magallanes", "Yucatan Channel": "Canal de Yucatán", "Windward Passage": "Paso de los Vientos", "Mona Passage": "Canal de la Mona",
  "Balabac Strait": "Estrecho de Balabac", "Bering Strait": "Estrecho de Bering", "Mindoro Strait": "Estrecho de Mindoro", "Kerch Strait": "Estrecho de Kerch",
};
const industryNames: Record<string, [string, string]> = {
  "Mineral Products": ["Minerales y combustibles", "Minerals and fuels"], "Vegetable Products": ["Granos, frutas y café", "Grains, fruit and coffee"],
  "Chemical & Allied Industries": ["Químicos", "Chemicals"], Metals: ["Metales", "Metals"], "Wood & Wood Products": ["Madera y papel", "Wood and paper"],
  "Prepared Foodstuffs & Beverages": ["Alimentos y bebidas", "Food and drinks"], "Plastics, Rubber, Leather": ["Plásticos y caucho", "Plastics and rubber"],
  "Machinery & Electrical": ["Maquinaria y electrónicos", "Machinery and electronics"], Transportation: ["Vehículos", "Vehicles"],
  "Animal & Animal Products": ["Productos animales", "Animal products"], Textiles: ["Textiles", "Textiles"], "Stone & Glass": ["Piedra y vidrio", "Stone and glass"],
  Footwear: ["Calzado", "Footwear"], Miscellaneous: ["Varios", "Miscellaneous"],
};

// Misma proyección (Equal Earth) con la que se dibujó world-map.json.
const scale = 186.74837507712687, tx = 500, ty = 276.017321720731;
function project(lon: number, lat: number) {
  const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, M = Math.sqrt(3) / 2;
  const lambda = lon * Math.PI / 180, l = Math.asin(M * Math.sin(lat * Math.PI / 180)), l2 = l * l, l6 = l2 * l2 * l2;
  const x = lambda * Math.cos(l) / (M * (A1 + 3 * A2 * l2 + l6 * (7 * A3 + 9 * A4 * l2)));
  const y = l * (A1 + A2 * l2 + l6 * (A3 + A4 * l2));
  return [x * scale + tx, -y * scale + ty];
}
// Encuadre del mapa: el mundo para los estrechos, las Américas para los puertos.
const frames: Record<View, [number, number, number, number]> = { estrechos: [0, 20, 1000, 440], puertos: [170, 150, 300, 300] };
const minBase: Record<View, number> = { estrechos: 5, puertos: 1.5 };

export function StraitsRadar() {
  const { locale } = useLanguage();
  const es = locale === "es";
  const [view, setView] = useState<View>("estrechos");
  const [data, setData] = useState<Partial<Record<View, Payload | "error">>>({});
  const [hover, setHover] = useState<string>();
  const [pinned, setPinned] = useState<string>();
  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") setPinned(undefined); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);
  useEffect(() => {
    if (data[view]) return;
    let live = true;
    fetch(`/api/radar/estrechos?vista=${view}`).then((r) => r.ok ? r.json() : Promise.reject(r.status))
      .then((body: Payload) => { if (live) setData((d) => ({ ...d, [view]: body })); })
      .catch(() => { if (live) setData((d) => ({ ...d, [view]: "error" })); });
    return () => { live = false; };
  }, [view, data]);
  const payload = data[view];
  const fmt = (v: number, d = 0) => v.toLocaleString(es ? "es-CO" : "en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  const pct = (v: number) => `${v > 0 ? "+" : ""}${fmt(v, 0)}${es ? " %" : "%"}`;
  const date = (iso: string, year = false) => new Date(iso + "T12:00:00Z").toLocaleDateString(es ? "es-CO" : "en-US", { day: "numeric", month: "short", ...(year && { year: "numeric" }), timeZone: "UTC" });
  const month = (ym: string) => new Date(ym + "-15T12:00:00Z").toLocaleDateString(es ? "es-CO" : "en-US", { month: "short", year: "numeric", timeZone: "UTC" });
  const placeName = (p: Place) => es ? (view === "estrechos" ? straitNames[p.name] ?? p.name : p.name) : p.name;
  const countryName = (p: Place) => p.iso3 && countries[p.iso3] ? countries[p.iso3][es ? "es" : "en"] : p.country ?? "";
  const changeOf = (p: Place) => p.yearAgo && p.yearAgo.total >= minBase[view] ? p.change : null;
  const places = useMemo(() => payload && payload !== "error" ? [...payload.places].sort((a, b) => b.now.total - a.now.total) : [], [payload]);
  const max = places[0]?.now.total || 1;
  const shown = places.find((p) => p.id === (hover ?? pinned));
  // La frase destaca el lugar que más barcos perdió (y el que más ganó) en números absolutos, no en porcentaje.
  const delta = (p: Place) => p.now.total - (p.yearAgo?.total ?? p.now.total);
  const ranked = places.filter((p) => changeOf(p) !== null);
  const drop = [...ranked].sort((a, b) => delta(a) - delta(b))[0];
  const rise = [...ranked].sort((a, b) => delta(b) - delta(a))[0];
  // "por el estrecho de Ormuz", "por el puerto de Santos".
  const via = (p: Place) => es ? (view === "puertos" ? `el puerto de ${p.name}` : placeName(p).replace(/^(Estrecho|Canal|Cabo|Paso)/, (w) => "el " + w.toLowerCase())) : view === "puertos" ? `the port of ${p.name}` : `the ${p.name}`;
  const [fx, fy, fw, fh] = frames[view];
  const tone = (p: Place) => { const c = changeOf(p); return c === null ? "st-even" : c <= -10 ? "st-down" : c >= 10 ? "st-up" : "st-even"; };

  const card = shown ? (() => {
    const [x, y] = project(shown.lon, shown.lat);
    const left = Math.min(Math.max((x - fx) / fw * 100, 0), 100), top = (y - fy) / fh * 100;
    const c = changeOf(shown);
    // Productos relacionados según lo que la ruta mueve normalmente (hace un año), no solo hoy.
    const usual = shown.yearAgo ?? shown.now;
    const top2 = [...types].sort((a, b) => usual[b] - usual[a]).filter((t) => usual[t] > 0).slice(0, 2);
    const related = [...new Set(top2.flatMap((t) => typeInfo[t].products))].slice(0, 4);
    const series = shown.months; const peak = Math.max(...series.map((m) => m.total), 1);
    const isPinned = !hover && pinned === shown.id;
    return <div className={`st-card${isPinned ? " st-pinned" : ""}`} style={{ left: `clamp(min(10rem, 44vw), ${left}%, calc(100% - min(10rem, 44vw)))`, top: `${top}%`, transform: top < 45 ? "translate(-50%, 18px)" : undefined }} role="status">
      {isPinned && <button type="button" className="st-close" aria-label={es ? "Cerrar" : "Close"} onClick={() => setPinned(undefined)}>×</button>}
      <strong>{placeName(shown)}</strong>{view === "puertos" && <span className="st-country">{countryName(shown)}</span>}
      <p className="st-big"><b>{fmt(shown.now.total, 1)}</b> {es ? "barcos al día" : "ships a day"} {c !== null && <em className={tone(shown)}>{pct(c)} {es ? `vs. hace un año (${fmt(shown.yearAgo!.total, 1)})` : `vs. a year ago (${fmt(shown.yearAgo!.total, 1)})`}</em>}</p>
      <ul className="st-types">
        {types.filter((t) => shown.now[t] > 0).map((t) => <li key={t}><span className={`st-sw st-${t}`} /><span>{es ? typeInfo[t].es : typeInfo[t].en}</span><b>{fmt(shown.now[t], 1)}</b></li>)}
      </ul>
      {series.length > 2 && <svg className="st-spark" viewBox={`0 0 ${series.length * 10} 30`} aria-label={es ? "Barcos al día por mes, último año" : "Ships a day by month, last year"}>
        {series.map((m, i) => <rect key={m.month} x={i * 10 + 1} width="8" y={30 - m.total / peak * 28} height={Math.max(m.total / peak * 28, 0.5)} />)}
      </svg>}
      {series.length > 2 && <p className="st-axis"><span>{month(series[0].month)}</span><span>{es ? "barcos al día, por mes" : "ships a day, by month"}</span><span>{month(series[series.length - 1].month)}</span></p>}
      {shown.industries.length > 0 && <p className="st-ind">{es ? "Lo que más mueve: " : "Mostly moves: "}{shown.industries.map((i) => industryNames[i]?.[es ? 0 : 1] ?? i).join(" · ")}</p>}
      {related.length > 0 && <p className="st-rel">{es ? "Ver quién compra y vende:" : "See who buys and sells:"} {related.map((id, i) => <span key={id}>{i ? " · " : " "}<a href={`#producto-${id}`}>{productNames[id][es ? 0 : 1]}</a></span>)}</p>}
    </div>;
  })() : null;

  return <div className="st">
    <div className="tr-groups" role="group" aria-label={es ? "Qué ver" : "What to show"}>
      <button type="button" aria-pressed={view === "estrechos"} onClick={() => { setView("estrechos"); setPinned(undefined); }}>{es ? "Estrechos y canales del mundo" : "World straits and canals"}</button>
      <button type="button" aria-pressed={view === "puertos"} onClick={() => { setView("puertos"); setPinned(undefined); }}>{es ? "Puertos de Latinoamérica" : "Latin American ports"}</button>
    </div>
    {!payload && <p className="st-status">{es ? "Cargando datos del FMI…" : "Loading IMF data…"}</p>}
    {payload === "error" && <p className="st-status">{es ? "PortWatch del FMI no responde ahora. Intenta de nuevo en unos minutos." : "IMF PortWatch is not responding right now. Try again in a few minutes."}</p>}
    {payload && payload !== "error" && <>
      <p className="tr-finding">{es
        ? <>Del {date(payload.from)} al {date(payload.latest, true)}, {drop && <>por <b>{via(drop)}</b> {view === "puertos" ? "llegaron" : "pasaron"} <b>{fmt(drop.now.total, 1)} barcos al día</b>, {pct(changeOf(drop)!)} frente al mismo periodo de hace un año</>}{rise && changeOf(rise)! > 0 && <>; el que más sube es <b>{via(rise)}</b> ({pct(changeOf(rise)!)})</>}.</>
        : <>From {date(payload.from)} to {date(payload.latest, true)}, {drop && <><b>{via(drop)}</b> saw <b>{fmt(drop.now.total, 1)} ships a day</b>, {pct(changeOf(drop)!)} versus the same period a year ago</>}{rise && changeOf(rise)! > 0 && <>; the biggest rise is <b>{via(rise)}</b> ({pct(changeOf(rise)!)})</>}.</>}</p>
      <div className="tr-body">
        <div className="tr-map st-map" onMouseLeave={() => setHover(undefined)} onClick={(e) => { const t = e.target as Element; if (t.tagName === "svg" || t.classList.contains("tr-land")) setPinned(undefined); }}>
          <svg viewBox={`${fx} ${fy} ${fw} ${fh}`} role="group" aria-label={es ? "Mapa de barcos por día" : "Map of ships per day"}>
            {Object.entries(countries).map(([iso, c]) => <path key={iso} d={c.d} className="tr-land" />)}
            {places.map((p) => {
              const [x, y] = project(p.lon, p.lat);
              const size = (view === "puertos" ? 1.5 : 4) + (view === "puertos" ? 5 : 14) * Math.sqrt(p.now.total / max);
              return <g key={p.id} className={`st-dot ${tone(p)}${shown?.id === p.id ? " st-on" : ""}`} tabIndex={0} role="button"
                aria-label={`${placeName(p)}: ${fmt(p.now.total, 1)} ${es ? "barcos al día" : "ships a day"}`}
                onMouseEnter={() => setHover(p.id)} onMouseLeave={() => setHover(undefined)} onFocus={() => setHover(p.id)} onBlur={() => setHover(undefined)} onClick={() => setPinned((v) => v === p.id ? undefined : p.id)}>
                <circle className="tr-hitarea" cx={x} cy={y} r={Math.max(size, view === "puertos" ? 4 : 12)} />
                <circle className="tr-ring" cx={x} cy={y} r={size * 1.7} />
                <circle className="tr-core" cx={x} cy={y} r={size} />
              </g>;
            })}
          </svg>
          {card}
          <p className="st-legend"><span><i className="st-down" />{es ? "Baja más de 10 %" : "Down over 10%"}</span><span><i className="st-even" />{es ? "Estable" : "Stable"}</span><span><i className="st-up" />{es ? "Sube más de 10 %" : "Up over 10%"}</span><span>{es ? "Tamaño: barcos al día" : "Size: ships a day"}</span></p>
        </div>
        <div className="tr-board">
          <h3>{es ? "Barcos al día · últimos 7 días" : "Ships a day · last 7 days"}</h3>
          <ol className="st-list">
            {places.map((p, i) => { const c = changeOf(p); return <li key={p.id}>
              <button type="button" aria-pressed={shown?.id === p.id} onMouseEnter={() => setHover(p.id)} onMouseLeave={() => setHover(undefined)} onClick={() => setPinned((v) => v === p.id ? undefined : p.id)}>
                <span className="tr-rank">{i + 1}</span><span className="tr-name">{placeName(p)}{view === "puertos" && <small> · {countryName(p)}</small>}</span>
                <b>{fmt(p.now.total, 1)}</b><em className={c === null ? "" : c >= 0 ? "tr-up" : "tr-down"}>{c === null ? "—" : pct(c)}</em>
              </button>
            </li>; })}
          </ol>
          <p className="tr-note">{es ? "Promedio de barcos al día y cambio frente a la misma semana de hace un año. «—»: muy pocos barcos para comparar." : "Average ships a day and change versus the same week a year ago. “—”: too few ships to compare."}</p>
        </div>
      </div>
      <div className="st-key">
        {types.map((t) => <p key={t}><span className={`st-sw st-${t}`} /><b>{es ? typeInfo[t].es : typeInfo[t].en}:</b> {es ? typeInfo[t].carries : typeInfo[t].carriesEn}.</p>)}
      </div>
      <p className="tr-source">{es
        ? `Fuente: FMI PortWatch (portwatch.imf.org), que estima los cruces y llegadas con señales AIS de los barcos; datos al ${date(payload.latest, true)}${payload.stale ? " (copia guardada: PortWatch no respondió en la última actualización)" : ""}. Cuenta barcos, no toneladas ni productos exactos: el tipo de barco indica la familia de carga. Es información educativa, no una recomendación de inversión ni de negocio.`
        : `Source: IMF PortWatch (portwatch.imf.org), which estimates transits and port calls from ship AIS signals; data to ${date(payload.latest, true)}${payload.stale ? " (saved copy: PortWatch did not respond at the last update)" : ""}. It counts ships, not tons or exact products: the ship type points to the cargo family. Educational information, not an investment or business recommendation.`}</p>
    </>}
  </div>;
}
