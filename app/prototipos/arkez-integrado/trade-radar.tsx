"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Banana, Bean, BatteryCharging, Beef, Car, Coffee, Cog, Coins, Cpu, Droplets, Flame, Flower2, Fuel, HardDrive, Laptop, Leaf, Pickaxe, Pill, Plane, Shrimp, Smartphone, Sprout, Stethoscope, Syringe, Truck, Wine, type LucideIcon } from "lucide-react";
import world from "./world-map.json";
import data from "./trade-radar-data.json";
import countryData from "./trade-radar-countries.json";
import { useLanguage } from "./language";
import { consultPath } from "./routes";

// Radar de comercio: eliges un producto y ves en el mapa quién lo compra y quién lo vende,
// con su participación, su crecimiento en 5 años y, para los compradores, el arancel general.
// Sector de cada producto: da el color y el ícono de su ficha.
const sectors = {
  tec: { es: "Tecnología", en: "Technology", color: "#6f9cf0" },
  energia: { es: "Energía", en: "Energy", color: "#e9a53b" },
  transporte: { es: "Transporte", en: "Transport", color: "#e4715f" },
  salud: { es: "Salud", en: "Health", color: "#4cc3a4" },
  metales: { es: "Metales", en: "Metals", color: "#d2a85a" },
  agro: { es: "Agro y alimentos", en: "Food and farming", color: "#93c35d" },
} as const;
const productLook: Record<string, [keyof typeof sectors, LucideIcon]> = {
  chips: ["tec", Cpu], computadores: ["tec", Laptop], celulares: ["tec", Smartphone], "partes-pc": ["tec", HardDrive],
  petroleo: ["energia", Droplets], combustibles: ["energia", Fuel], gas: ["energia", Flame],
  autos: ["transporte", Car], autopartes: ["transporte", Cog], camiones: ["transporte", Truck], turbinas: ["transporte", Plane],
  medicamentos: ["salud", Pill], vacunas: ["salud", Syringe], "equipo-medico": ["salud", Stethoscope],
  oro: ["metales", Coins], cobre: ["metales", Pickaxe], litio: ["metales", BatteryCharging],
  cafe: ["agro", Coffee], cacao: ["agro", Bean], aguacate: ["agro", Leaf], banano: ["agro", Banana], flores: ["agro", Flower2],
  soya: ["agro", Sprout], carne: ["agro", Beef], camaron: ["agro", Shrimp], vino: ["agro", Wine],
};

type Tariff = { rate: number; year: number; eu: boolean } | null | "pendiente";
type CountryInfo = { population: { value: number; year: number; source: string } | null; tax: { rate: number | null; name: string; note?: string } | null };
const countryInfo = countryData.countries as Record<string, CountryInfo>;
// Miembros de la Unión Europea en el radar: comparten el arancel externo común.
const euMembers = new Set(["AUT", "BEL", "CZE", "DEU", "ESP", "FRA", "IRL", "ITA", "NLD", "POL", "SVK", "SWE"]);
type Row = { iso: string; value: number; share: number; growth: number | null; tariff?: Tariff; estimated?: boolean };
type Product = Omit<(typeof data.products)[number], "sellers" | "buyers" | "groups"> & { sellers: Row[]; buyers: Row[]; groups: string[] };
type Group = "mundo" | "latam";
type Country = { n: number | null; es: string; en: string; at: number[]; d: string };
const countries = world as Record<string, Country>;
const products = data.products as unknown as Product[];
const latam = new Set(["MEX", "GTM", "SLV", "HND", "NIC", "CRI", "PAN", "COL", "VEN", "ECU", "PER", "BOL", "CHL", "ARG", "URY", "PRY", "BRA", "DOM", "CUB", "HTI", "JAM", "TTO", "GUY", "SUR", "BLZ"]);

export function TradeRadar() {
  const { locale } = useLanguage();
  const es = locale === "es";
  const [group, setGroup] = useState<Group>("mundo");
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const list = products.filter((p) => p.groups.includes(group));
  // Enlaces "#producto-<id>" (desde el radar de estrechos) eligen el producto y llevan al radar.
  useEffect(() => {
    const pick = () => {
      const id = window.location.hash.match(/^#producto-([a-z-]+)$/)?.[1];
      const target = id && products.find((p) => p.id === id);
      if (!target) return;
      setGroup((g) => target.groups.includes(g) ? g : target.groups[0] as Group);
      setProductId(target.id); setPinned(undefined);
      document.getElementById("radar")?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    pick();
    window.addEventListener("hashchange", pick);
    return () => window.removeEventListener("hashchange", pick);
  }, []);
  const [side, setSide] = useState<"buyers" | "sellers">("buyers");
  const [hover, setHover] = useState<string>();
  const [pinned, setPinned] = useState<string>();
  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") setPinned(undefined); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);
  const product = list.find((p) => p.id === productId) ?? list[0];
  const rows: Row[] = product ? product[side] : [];
  // Orden de la tabla: por valor total o por habitante (entre los mismos 12 países).
  const [order, setOrder] = useState<"total" | "persona">("total");
  const per = (r: Row) => { const pop = countryInfo[r.iso]?.population?.value; return pop ? r.value / pop : 0; };
  const listed = order === "total" ? rows : [...rows].sort((a, b) => per(b) - per(a));
  const byIso = useMemo(() => new Map<string, Row & { rank: number }>(rows.map((r, i) => [r.iso, { ...r, rank: i + 1 }])), [rows]);
  const max = rows[0]?.value ?? 1;
  const name = (iso: string) => countries[iso]?.[es ? "es" : "en"] ?? iso;
  const fmt = (v: number, d = 0) => v.toLocaleString(es ? "es-CO" : "en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  const money = (v: number) => v >= 1e12 ? `US$ ${fmt(v / 1e12, 2)} ${es ? "bill." : "T"}` : v >= 1e9 ? `US$ ${fmt(v / 1e9, 1)} ${es ? "mil M" : "B"}` : `US$ ${fmt(v / 1e6, 0)} M`;
  const [look, setLook] = useState("is-cards");
  useEffect(() => { if (new URLSearchParams(location.search).get("selector") === "mosaico") setLook("is-mosaic"); }, []);
  const listMax = Math.max(...list.map((p) => p.importTotal), 1);
  if (!product) return null;
  const top3 = rows.slice(0, 3).reduce((s, r) => s + r.share, 0);
  const fastest = rows.filter((r) => r.growth !== null).sort((a, b) => (b.growth ?? 0) - (a.growth ?? 0))[0];
  const latamRows = rows.filter((r) => latam.has(r.iso));
  const shown = hover ?? pinned;
  const card = shown && countries[shown] ? (() => {
    const c = countries[shown]; const r = byIso.get(shown);
    const info = countryInfo[shown];
    const perPerson = r && info?.population ? r.value / info.population.value : null;
    // Si un país de la UE no trae arancel, usa el arancel común que ya tenga otro miembro para el mismo producto.
    const euTariff = euMembers.has(shown) && !(r && typeof r.tariff === "object" && r.tariff)
      ? rows.map((x) => x.tariff).find((t): t is { rate: number; year: number; eu: boolean } => typeof t === "object" && !!t && t.eu) : undefined;
    const tariffObj = r && typeof r.tariff === "object" && r.tariff ? r.tariff : euTariff ?? null;
    const tariffRate = tariffObj ? tariffObj.rate : null;
    const taxRate = info?.tax?.rate ?? null;
    // Costo de entrada: el impuesto al consumo se cobra sobre el valor del producto más el arancel.
    const landed = side === "buyers" && tariffRate !== null && taxRate !== null ? 100 * (1 + tariffRate / 100) * (1 + taxRate / 100) : null;
    const perMoney = (v: number) => v >= 100 ? `US$ ${fmt(v, 0)}` : `US$ ${fmt(v, 2)}`;
    const [x, y] = c.at; const half = "min(9rem, 42vw)";
    const style = { left: `clamp(${half}, ${x / 10}%, calc(100% - ${half}))`, top: `${y / 5}%`, transform: y < 200 ? "translate(-50%, 22px)" : undefined };
    return <div className="tr-card" style={style} role="status">
      <strong>{name(shown)}</strong>
      {r ? <dl>
        <div><dt>{side === "buyers" ? (es ? "Compró en " : "Bought in ") : (es ? "Vendió en " : "Sold in ")}{data.year}</dt><dd>{money(r.value)}</dd></div>
        <div><dt>{es ? "Puesto en el mundo" : "World rank"}</dt><dd>{es ? `${r.rank}.º` : `#${r.rank}`}</dd></div>
        <div><dt>{es ? "Parte del total" : "Share of total"}</dt><dd>{fmt(r.share, 1)} %</dd></div>
        <div><dt>{es ? `Desde ${data.base}` : `Since ${data.base}`}</dt><dd className={r.growth === null ? "" : r.growth >= 0 ? "tr-up" : "tr-down"}>{r.growth === null ? (es ? "sin dato" : "no data") : `${r.growth > 0 ? "+" : ""}${fmt(r.growth, 0)} %`}</dd></div>
        {r.estimated && <div><dt>{es ? "Dato" : "Figure"}</dt><dd>{es ? "estimado" : "estimated"}</dd></div>}
        {perPerson !== null && <div><dt>{side === "buyers" ? (es ? "Compra por habitante" : "Bought per person") : (es ? "Venta por habitante" : "Sold per person")}</dt><dd>{perMoney(perPerson)}</dd></div>}
        {side === "buyers" && <div><dt>{es ? "Arancel general (hasta 2024)" : "General tariff (to 2024)"}</dt><dd>{r.tariff === "pendiente" ? (es ? "pendiente" : "pending") : tariffObj ? `${fmt(tariffObj.rate, 1)} %` : (es ? "sin dato" : "no data")}</dd></div>}
        {side === "buyers" && info?.tax && <div><dt>{es ? `Impuesto al consumo (${info.tax.name})` : "Consumption tax"}</dt><dd>{info.tax.rate === null ? (es ? "varía" : "varies") : `${fmt(info.tax.rate, 1)} %`}</dd></div>}
        {landed !== null && <div className="tr-landed"><dt>{es ? "US$ 100 de producto llegan costando" : "US$ 100 of product lands at"}</dt><dd>US$ {fmt(landed, 0)}</dd></div>}
      </dl> : <p>{es ? `No está entre los ${rows.length} primeros.` : `Not among the top ${rows.length}.`}</p>}
      {r?.estimated && <p>{es ? "No reporta a la ONU: se estima con lo que sus socios dicen que le compraron o vendieron." : "Does not report to the UN: estimated from what its partners say they bought from or sold to it."}</p>}
      {r && side === "buyers" && info?.tax?.note && es && <p>{info.tax.note}</p>}
      {r && side === "buyers" && tariffObj?.eu && <p>{es ? "Arancel común de la Unión Europea." : "Common European Union tariff."}</p>}
    </div>;
  })() : null;
  return <div className="tr">
    <div className="tr-groups" role="group" aria-label={es ? "Lista de productos" : "Product list"}>
      <button type="button" aria-pressed={group === "mundo"} onClick={() => { setGroup("mundo"); setPinned(undefined); }}>{es ? "Lo que más se comercia en el mundo" : "Most traded in the world"}</button>
      <button type="button" aria-pressed={group === "latam"} onClick={() => { setGroup("latam"); setPinned(undefined); }}>{es ? "Donde compite Latinoamérica" : "Where Latin America competes"}</button>
    </div>
    <div className={`tr-index ${look}`} role="group" aria-label={es ? "Producto" : "Product"}>
      {list.map((p) => {
        const [sector, Icon] = productLook[p.id] ?? ["tec", Cpu];
        const sec = sectors[sector];
        return <button key={p.id} type="button" aria-pressed={p.id === product.id} style={{ "--c": sec.color, flexGrow: Math.round(p.importTotal / listMax * 100) } as React.CSSProperties} onClick={() => { setProductId(p.id); setPinned(undefined); }}>
          <span className="tr-ix-ic" aria-hidden="true"><Icon size={18} strokeWidth={1.8} /></span>
          <span className="tr-ix-sec">{es ? sec.es : sec.en}</span>
          <span className="tr-ix-name">{es ? p.es : p.en}</span>
          <span className="tr-ix-val">{money(p.importTotal)}</span>
        </button>;
      })}
    </div>
    <div className="tr-side" role="group" aria-label={es ? "Qué ver" : "What to show"}>
      <button type="button" aria-pressed={side === "buyers"} onClick={() => setSide("buyers")}>{es ? "Quién compra" : "Who buys"}</button>
      <button type="button" aria-pressed={side === "sellers"} onClick={() => setSide("sellers")}>{es ? "Quién vende" : "Who sells"}</button>
    </div>
    <p className="tr-finding">{es
      ? <>{side === "buyers" ? "El mundo importó" : "El mundo exportó"} <b>{money(side === "buyers" ? product.importTotal : product.exportTotal)}</b> en {(es ? product.es : product.en).toLowerCase()} en {data.year}. Los 3 primeros {side === "buyers" ? "compran" : "venden"} el <b>{fmt(top3, 0)} %</b>.{fastest && <> El que más creció desde {data.base}: <b>{name(fastest.iso)}</b> ({fastest.growth! > 0 ? "+" : ""}{fmt(fastest.growth!, 0)} %).</>}</>
      : <>The world {side === "buyers" ? "imported" : "exported"} <b>{money(side === "buyers" ? product.importTotal : product.exportTotal)}</b> of {product.en.toLowerCase()} in {data.year}. The top 3 {side === "buyers" ? "buy" : "sell"} <b>{fmt(top3, 0)}%</b>.{fastest && <> Fastest growth since {data.base}: <b>{name(fastest.iso)}</b> ({fastest.growth! > 0 ? "+" : ""}{fmt(fastest.growth!, 0)}%).</>}</>}</p>
    <div className="tr-body">
      <div className="tr-map" onMouseLeave={() => setHover(undefined)} onClick={(e) => { if ((e.target as Element).tagName === "svg") setPinned(undefined); }}>
        <svg viewBox="0 0 1000 500" role="group" aria-label={es ? `Mapa: quién ${side === "buyers" ? "compra" : "vende"} ${product.es.toLowerCase()}` : `Map: who ${side === "buyers" ? "buys" : "sells"} ${product.en.toLowerCase()}`}>
          {Object.entries(countries).map(([iso, c]) => {
            const r = byIso.get(iso);
            const level = r ? 0.25 + 0.75 * Math.sqrt(r.value / max) : 0;
            return <path key={iso} d={c.d} className={`tr-land${r ? " tr-hit" : ""}${shown === iso ? " tr-on" : ""}`} style={r ? { fillOpacity: level } : undefined}
              onMouseEnter={() => setHover(iso)} onMouseLeave={() => setHover(undefined)} onClick={() => setPinned((v) => v === iso ? undefined : iso)} />;
          })}
          {rows.map((r, i) => {
            const c = countries[r.iso]; if (!c) return null;
            const size = 4 + 14 * Math.sqrt(r.value / max);
            return <g key={r.iso} className={`tr-dot${latam.has(r.iso) ? " tr-latam" : ""}`} tabIndex={0} role="button"
              aria-label={`${i + 1}. ${name(r.iso)}: ${money(r.value)}, ${fmt(r.share, 1)} %`}
              onMouseEnter={() => setHover(r.iso)} onMouseLeave={() => setHover(undefined)} onFocus={() => setHover(r.iso)} onBlur={() => setHover(undefined)} onClick={() => setPinned((v) => v === r.iso ? undefined : r.iso)}>
              <circle className="tr-hitarea" cx={c.at[0]} cy={c.at[1]} r={Math.max(size, 14)} />
              <circle className="tr-ring" cx={c.at[0]} cy={c.at[1]} r={size * 1.6} />
              <circle className="tr-core" cx={c.at[0]} cy={c.at[1]} r={size} />
            </g>;
          })}
        </svg>
        {card}
      </div>
      <div className="tr-left-end">
        <div className="tr-cta">
          <div>
            <h3>{latamRows.length
              ? (es ? `Latinoamérica en este mercado: ${latamRows.map((r) => name(r.iso)).join(", ")}` : `Latin America in this market: ${latamRows.map((r) => name(r.iso)).join(", ")}`)
              : (es ? "Latinoamérica no aparece entre los primeros: ¿hueco o barrera?" : "Latin America is not among the leaders: a gap or a barrier?")}</h3>
            <p>{es
              ? `¿Quieres ${side === "buyers" ? "venderle" : "comprarle"} ${product.es.toLowerCase()} a ${name(shown ?? rows[0].iso)}? Pide un estudio de mercado con requisitos de entrada, competidores, precios y un modelo de negocio, o un prototipo de tu proyecto.`
              : `Want to ${side === "buyers" ? "sell" : "buy"} ${product.en.toLowerCase()} ${side === "buyers" ? "to" : "from"} ${name(shown ?? rows[0].iso)}? Ask for a market study with entry requirements, competitors, prices and a business model, or a prototype of your project.`}</p>
          </div>
          <a className="lx-btn" href={consultPath}>{es ? "Pedir análisis o prototipo" : "Ask for an analysis or prototype"} <ArrowUpRight size={16} /></a>
        </div>
      </div>
      <div className="tr-board">
        <h3>{side === "buyers" ? (es ? "Los que más compran" : "Top buyers") : (es ? "Los que más venden" : "Top sellers")}</h3>
        <div className="tr-order" role="group" aria-label={es ? "Ordenar" : "Sort"}>
          <button type="button" aria-pressed={order === "total"} onClick={() => setOrder("total")}>{es ? "Total" : "Total"}</button>
          <button type="button" aria-pressed={order === "persona"} onClick={() => setOrder("persona")}>{es ? "Por habitante" : "Per person"}</button>
        </div>
        <ol>
          {listed.map((r, i) => <li key={r.iso}>
            <button type="button" aria-pressed={shown === r.iso} className={latam.has(r.iso) ? "tr-latam" : undefined}
              onMouseEnter={() => setHover(r.iso)} onMouseLeave={() => setHover(undefined)} onClick={() => setPinned(r.iso)}>
              <span className="tr-rank">{i + 1}</span><span className="tr-name">{name(r.iso)}</span>
              <b>{order === "total" ? money(r.value) : per(r) >= 100 ? `US$ ${fmt(per(r), 0)}` : `US$ ${fmt(per(r), 2)}`}{r.estimated && <sup title={es ? "Estimado" : "Estimated"}>*</sup>}</b>
              <em className={r.growth === null ? "" : r.growth >= 0 ? "tr-up" : "tr-down"}>{r.growth === null ? "—" : `${r.growth > 0 ? "+" : ""}${fmt(r.growth, 0)} %`}</em>
            </button>
          </li>)}
        </ol>
        {order === "persona" && <p className="tr-note">{es ? "Dólares por habitante entre los 12 mayores por valor total. Los puertos de paso (Hong Kong, Singapur, Países Bajos) salen altos porque mucho de lo que compran lo reexportan." : "US dollars per person among the 12 largest by total value. Transit hubs (Hong Kong, Singapore, the Netherlands) rank high because they re-export much of what they buy."}</p>}
        <p className="tr-note">{es ? `Valor en dólares de ${data.year} y cambio frente a ${data.base}; el cambio incluye la variación de precios, no solo de volumen. En dorado, Latinoamérica. * Estimado: el país no reporta a la ONU.` : `US dollar value in ${data.year} and change versus ${data.base}; the change includes price moves, not only volume. Latin America in gold. * Estimated: the country does not report to the UN.`}</p>
      </div>
    </div>
    <p className="tr-source">{es
      ? `Fuentes: ONU Comtrade (lo que cada país reporta: ${product.reporters.buyers} compradores y ${product.reporters.sellers} vendedores en ${data.year}; Taiwán, Vietnam, Emiratos y Rusia se estiman con los datos de sus socios) y Banco Mundial WITS-TRAINS para el arancel general (nación más favorecida), el más reciente disponible. La compra por habitante divide el valor por la población del Banco Mundial: mide lo que el país importa, no todo lo que consume, porque no incluye su propia producción. El impuesto al consumo es la tasa general de 2026 según la autoridad tributaria de cada país; algunos productos pagan una tasa reducida o están exentos. El costo de entrada suma arancel e impuesto sobre US$ 100 de producto y no incluye flete, seguro, cambio de moneda ni márgenes. Con un tratado de libre comercio el arancel puede ser menor o cero. No incluye aranceles extraordinarios posteriores (como los aranceles adicionales de EE. UU. de 2025 y 2026) ni todos los cobros por tonelada o por cuota: confírmalos con la aduana del país. Datos preparados el ${data.built}. Es información educativa, no una recomendación de inversión ni de negocio.`
      : `Sources: UN Comtrade (what each country reports: ${product.reporters.buyers} buyers and ${product.reporters.sellers} sellers in ${data.year}; Taiwan, Vietnam, the UAE and Russia are estimated from their partners' data) and World Bank WITS-TRAINS for the general (most-favored-nation) tariff, the latest available. Per-person figures divide the value by World Bank population: they measure imports, not total consumption. The consumption tax is each country's general 2026 rate; some products pay a reduced rate or are exempt. The landed cost adds tariff and tax on US$ 100 of product, without freight, insurance, exchange rates or margins. With a free trade agreement the tariff may be lower or zero. It does not include later extraordinary tariffs (such as the additional US tariffs of 2025 and 2026) or every per-ton or quota charge: confirm them with the country's customs. Data prepared on ${data.built}. Educational information, not an investment or business recommendation.`}</p>
  </div>;
}
