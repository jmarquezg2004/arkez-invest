"use client";

import { useState } from "react";
import shapes from "./americas-map.json";
import { sendRoutes } from "./monitor-data";
import { useLanguage } from "./language";

// Remesas recibidas en 2025 (millones de USD), Banco Mundial, indicador BX.TRF.PWKR.CD.DT.
// Incluyen envíos desde cualquier país; la mayor parte de estos corredores sale de EE. UU.
// ytd: 2026 hasta el último mes publicado por cada banco central, frente al mismo periodo de 2025 (m = último mes, 1-12).
type Ytd = { m: number; volume: number; change: number; src: string };
type Country = { id: keyof typeof shapes; name: string; en: string; volume: number; change: number; gdp: number; at: [number, number]; from: [number, number]; ytd: Ytd };
const hubs = { LA: [100, 224], HOU: [333, 267], CHI: [412, 144], NY: [551, 156], MIA: [488, 308] } as const;
export const remittances: readonly Country[] = [
  { id: "MX", name: "México", en: "Mexico", volume: 65087, change: -4.2, gdp: 3.6, at: [295, 373], from: [...hubs.LA], ytd: { m: 10, volume: 53255, change: 2.6, src: "Banxico" } },
  { id: "GT", name: "Guatemala", en: "Guatemala", volume: 25675, change: 18.6, gdp: 20.8, at: [383, 422], from: [...hubs.HOU], ytd: { m: 11, volume: 24602, change: 5.6, src: "Banguat" } },
  { id: "CO", name: "Colombia", en: "Colombia", volume: 13129, change: 10.6, gdp: 2.9, at: [550, 523], from: [...hubs.MIA], ytd: { m: 9, volume: 9977, change: 2.2, src: "Banco de la República" } },
  { id: "DO", name: "República Dominicana", en: "Dominican Republic", volume: 12411, change: 9.4, gdp: 9.7, at: [593, 383], from: [...hubs.NY], ytd: { m: 11, volume: 11613, change: 7.9, src: "BCRD" } },
  { id: "HN", name: "Honduras", en: "Honduras", volume: 11927, change: 25.3, gdp: 30.1, at: [416, 428], from: [...hubs.HOU], ytd: { m: 11, volume: 12378, change: 11.5, src: "BCH" } },
  { id: "SV", name: "El Salvador", en: "El Salvador", volume: 10099, change: 19.0, gdp: 27.5, at: [396, 432], from: [...hubs.CHI], ytd: { m: 10, volume: 8485, change: 3.3, src: "BCR" } },
  { id: "EC", name: "Ecuador", en: "Ecuador", volume: 7733, change: 18.2, gdp: 5.9, at: [505, 573], from: [...hubs.NY], ytd: { m: 6, volume: 3898, change: 4.6, src: "BCE" } },
  { id: "PE", name: "Perú", en: "Peru", volume: 5299, change: 7.4, gdp: 1.6, at: [520, 694], from: [...hubs.MIA], ytd: { m: 6, volume: 2640, change: 1.7, src: "BCRP" } },
];
const total = remittances.reduce((sum, { volume }) => sum + volume, 0);
const sample = 300;
/** Costo de enviar USD 300 por una ruta del Monitor: tarifa + diferencia de tipo de cambio + impuesto de 1 % al efectivo. */
export const routeCost = (id: string) => {
  const route = sendRoutes.find((r) => r.id === id) ?? sendRoutes[0];
  return (route.fee + sample * route.spread / 100 + (route.cashTax ? sample * .01 : 0)) / sample;
};
const curve = ({ from: [x1, y1], at: [x2, y2] }: Country) => `M${x1} ${y1} Q${(x1 + x2) / 2 + (y2 - y1) * .18} ${Math.min(y1, y2) - 40} ${x2} ${y2}`;

export function RemittanceMap({ ctaHref = "#enviar" }: { ctaHref?: string }) {
  const { locale } = useLanguage();
  const es = locale === "es";
  const [selected, setSelected] = useState<Country["id"]>("MX");
  const [route, setRoute] = useState("agente");
  const money = new Intl.NumberFormat(es ? "es-CO" : "en-US", { maximumFractionDigits: 0 });
  const pct = new Intl.NumberFormat(es ? "es-CO" : "en-US", { maximumFractionDigits: 1, signDisplay: "exceptZero" });
  const country = remittances.find(({ id }) => id === selected)!;
  const cost = routeCost(route);
  const best = routeCost("multi");
  const name = (c: Country) => es ? c.name : c.en;
  const month = (m: number) => new Intl.DateTimeFormat(es ? "es-CO" : "en-US", { month: "long", timeZone: "UTC" }).format(Date.UTC(2026, m - 1, 1));
  return <section className="rm" aria-labelledby="rm-title">
    <div className="rm-head">
      <p className="rm-kicker">{es ? "Mapa de remesas · 2025 y 2026" : "Remittance map · 2025 and 2026"}</p>
      <h2 id="rm-title">{es ? <>USD {money.format(total / 1000)} mil millones viajaron a 8 países. <em>¿Cuánto se quedó en el camino?</em></> : <>USD {money.format(total / 1000)} billion traveled to 8 countries. <em>How much was lost on the way?</em></>}</h2>
      <p>{es ? "Cada línea es un corredor de remesas; el grosor, cuánto dinero recibe ese país al año. Elige una ruta de envío y mira cuánto se perdería en comisiones y tipo de cambio." : "Each line is a remittance corridor; its thickness, how much money that country receives a year. Pick a sending route and see how much would be lost to fees and exchange rates."}</p>
    </div>
    <div className="rm-body">
      <figure className="rm-map">
        <svg viewBox="40 90 640 640" role="img" aria-label={es ? "Mapa de América con los corredores de remesas desde Estados Unidos" : "Map of the Americas with remittance corridors from the United States"}>
          <path className="rm-land" d={shapes.rest} />
          <path className="rm-us" d={shapes.US} />
          {remittances.map((c) => <path key={c.id} className="rm-country" data-on={c.id === selected || undefined} d={shapes[c.id]} />)}
          {remittances.map((c) => {
            const d = curve(c), w = 1.5 + Math.sqrt(c.volume / 1000) * 1.6, on = c.id === selected;
            return <g key={c.id} className="rm-flow" data-on={on || undefined}>
              <path d={d} strokeWidth={w} />
              {[0, 1, 2].map((i) => <circle key={i} r={on ? 4 : 2.6} className="rm-dot">
                <animateMotion dur={`${4.2 - Math.min(2, c.volume / 40000)}s`} begin={`${i * 1.3}s`} repeatCount="indefinite" path={d} />
              </circle>)}
            </g>;
          })}
          {remittances.map((c) => <g key={c.id} className="rm-pin" data-on={c.id === selected || undefined} onClick={() => setSelected(c.id)}>
            <circle cx={c.at[0]} cy={c.at[1]} r={7 + Math.sqrt(c.volume / 1000) * 1.4} />
            <text x={c.at[0] + 12} y={c.at[1] + 4}>{c.id}</text>
          </g>)}
          <text className="rm-us-label" x="300" y="200">{es ? "Estados Unidos" : "United States"}</text>
        </svg>
        <figcaption>{es ? "Origen ilustrativo: las líneas salen de ciudades con grandes comunidades de cada país." : "Illustrative origin: lines start in cities with large communities from each country."}</figcaption>
      </figure>
      <div className="rm-panel">
        <div className="rm-tabs" role="group" aria-label={es ? "País que recibe" : "Receiving country"}>
          {remittances.map((c) => <button key={c.id} type="button" aria-pressed={c.id === selected} onClick={() => setSelected(c.id)}>{name(c)}</button>)}
        </div>
        <div className="rm-card">
          <h3>{name(country)}</h3>
          <dl>
            <div><dt>{es ? "Recibió en 2025" : "Received in 2025"}</dt><dd>USD {money.format(country.volume)} M</dd></div>
            <div><dt>{es ? "Frente a 2024" : "Versus 2024"}</dt><dd data-neg={country.change < 0 || undefined}>{pct.format(country.change)} %</dd></div>
            <div className="rm-ytd"><dt>{es ? `2026 hasta ${month(country.ytd.m)}` : `2026 through ${month(country.ytd.m)}`}</dt><dd>USD {money.format(country.ytd.volume)} M <small data-neg={country.ytd.change < 0 || undefined}>{pct.format(country.ytd.change)} %</small></dd></div>
            <div><dt>{es ? "Peso en la economía" : "Share of GDP"}</dt><dd>{pct.format(country.gdp).replace("+", "")} %</dd></div>
          </dl>
          <label className="rm-route"><span>{es ? "Si todo se enviara por…" : "If everything were sent by…"}</span>
            <select value={route} onChange={(e) => setRoute(e.currentTarget.value)}>{sendRoutes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
          </label>
          <p className="rm-loss"><strong>USD {money.format(country.volume * cost)} M</strong>{es ? ` al año se quedarían en comisiones y tipo de cambio (${pct.format(cost * 100).replace("+", "")} % de cada envío de USD 300).` : ` a year would go to fees and exchange rates (${pct.format(cost * 100).replace("+", "")}% of each USD 300 transfer).`}</p>
          {route !== "multi" && <p className="rm-save">{es ? `Con una cuenta multimoneda serían USD ${money.format(country.volume * best)} M: la diferencia es USD ${money.format(country.volume * (cost - best))} M que llegarían a las familias.` : `With a multi-currency account it would be USD ${money.format(country.volume * best)} M: the gap is USD ${money.format(country.volume * (cost - best))} M that would reach families.`}</p>}
          <a className="rm-cta" href={ctaHref}>{es ? "Calcula tu propio envío" : "Calculate your own transfer"} →</a>
        </div>
      </div>
    </div>
    <p className="rm-source">{es
      ? "Fuente: Banco Mundial, remesas personales recibidas (BX.TRF.PWKR.CD.DT), 2025, consultado en diciembre de 2026. Incluyen envíos desde cualquier país. Banxico reporta USD 61.791 M para México porque no suma la compensación de trabajadores temporales. 2026: acumulado del año según el último dato de cada banco central (Banxico, Banguat, Banco de la República, BCRD, BCH, BCR, BCE y BCRP), frente al mismo periodo de 2025; en Ecuador y Perú son cifras trimestrales hasta junio y la variación la calcula Arkez. Los costos por ruta son el ejemplo del Monitor, no tarifas de una empresa."
      : "Source: World Bank, personal remittances received (BX.TRF.PWKR.CD.DT), 2025, accessed December 2026. Includes transfers from any country. Banxico reports USD 61,791 M for Mexico because it excludes temporary workers' compensation. 2026: year-to-date total from each central bank's latest release (Banxico, Banguat, Banco de la República, BCRD, BCH, BCR, BCE and BCRP), versus the same period of 2025; for Ecuador and Peru these are quarterly figures through June and Arkez calculates the change. Route costs are the Monitor's example, not any company's fees."}</p>
  </section>;
}
