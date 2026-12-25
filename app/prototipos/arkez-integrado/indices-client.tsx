"use client";

import raw from "./indices-data.json";
import { useState } from "react";
import { ArrowUpRight, Check, Lightbulb } from "lucide-react";
import type { StaticImageData } from "next/image";
import { useLanguage } from "./language";
import { indexStories } from "./visual-stories/index-stories";
import art_spx from "./visual-stories/indices/spx.webp";
import art_dji from "./visual-stories/indices/dji.webp";
import art_ndx from "./visual-stories/indices/ndx.webp";
import art_ndq from "./visual-stories/indices/ndq.webp";
import art_rut from "./visual-stories/indices/rut.webp";
import art_sx5e from "./visual-stories/indices/sx5e.webp";
import art_dax from "./visual-stories/indices/dax.webp";
import art_ftse from "./visual-stories/indices/ftse.webp";
import art_cac from "./visual-stories/indices/cac.webp";
import art_ibex from "./visual-stories/indices/ibex.webp";
import art_nky from "./visual-stories/indices/nky.webp";
import art_hsi from "./visual-stories/indices/hsi.webp";
import art_sse from "./visual-stories/indices/sse.webp";
import art_nifty from "./visual-stories/indices/nifty.webp";
import art_sensex from "./visual-stories/indices/sensex.webp";
import art_msci from "./visual-stories/indices/msci.webp";
import art_colcap from "./visual-stories/indices/colcap.webp";
import art_bvsp from "./visual-stories/indices/bvsp.webp";
import art_ipc from "./visual-stories/indices/ipc.webp";

// Fichas de los principales índices del mundo y la Visual Story corta "¿Qué es un índice?".
type Card = { id: string; region: string; name: string; date: string; level: number; day: number; y1: number; y5: number; spark: number[] };
const data = raw as unknown as { source: string; asOf: string; indices: Card[] };
type Fact = { what: [string, string]; companies: string; since: string; weight: [string, string]; by: string; url: string };

// Cada ficha enlaza a la página oficial de quien calcula el índice. Precios: Yahoo Finance.
const size: [string, string] = ["Por tamaño (capitalización)", "By size (market cap)"];
const capped: [string, string] = ["Por tamaño, con tope por empresa", "By size, with a cap per company"];
const facts: Record<string, Fact> = {
  spx: { what: ["Las 500 empresas más grandes de EE. UU.", "The 500 largest US companies"], companies: "500", since: "1957", weight: size, by: "S&P Dow Jones Indices", url: "https://www.spglobal.com/spdji/en/indices/equity/sp-500/" },
  dji: { what: ["30 compañías emblemáticas de EE. UU.", "30 iconic US companies"], companies: "30", since: "1896", weight: ["Por precio de la acción", "By share price"], by: "S&P Dow Jones Indices", url: "https://www.spglobal.com/spdji/en/indices/equity/dow-jones-industrial-average/" },
  ndx: { what: ["Las 100 empresas no financieras más grandes del Nasdaq", "The 100 largest non-financial Nasdaq companies"], companies: "100", since: "1985", weight: capped, by: "Nasdaq", url: "https://indexes.nasdaqomx.com/Index/Overview/NDX" },
  ndq: { what: ["Todas las acciones del Nasdaq; pesa mucho la tecnología", "Every Nasdaq-listed stock; tech weighs heavily"], companies: "3.000+", since: "1971", weight: size, by: "Nasdaq", url: "https://indexes.nasdaqomx.com/Index/Overview/COMP" },
  rut: { what: ["2.000 empresas pequeñas de EE. UU.", "2,000 small US companies"], companies: "2.000", since: "1984", weight: size, by: "FTSE Russell", url: "https://www.lseg.com/en/ftse-russell/indices/russell-us" },
  sx5e: { what: ["Las 50 empresas más grandes de la zona euro", "The 50 largest euro-area companies"], companies: "50", since: "1998", weight: capped, by: "STOXX", url: "https://www.stoxx.com/index/sx5e/" },
  dax: { what: ["Las 40 empresas más grandes de la bolsa de Fráncfort", "The 40 largest companies on the Frankfurt exchange"], companies: "40", since: "1988", weight: capped, by: "STOXX", url: "https://www.stoxx.com/index/dax/" },
  ftse: { what: ["Las 100 empresas más valiosas de la bolsa de Londres", "The 100 most valuable companies on the London exchange"], companies: "100", since: "1984", weight: size, by: "FTSE Russell", url: "https://www.lseg.com/en/ftse-russell/indices/uk" },
  cac: { what: ["40 grandes empresas de la bolsa de París", "40 large companies on the Paris exchange"], companies: "40", since: "1987", weight: capped, by: "Euronext", url: "https://live.euronext.com/en/product/indices/FR0003500008-XPAR" },
  ibex: { what: ["Las 35 empresas más negociadas de la bolsa española", "The 35 most traded companies on the Spanish exchange"], companies: "35", since: "1992", weight: size, by: "BME", url: "https://www.bolsasymercados.es/bme-exchange/es/Indices/Ibex" },
  nky: { what: ["225 empresas grandes de la bolsa de Tokio", "225 large companies on the Tokyo exchange"], companies: "225", since: "1950", weight: ["Por precio de la acción", "By share price"], by: "Nikkei", url: "https://indexes.nikkei.co.jp/en/nkave/index/profile?idx=nk225" },
  hsi: { what: ["Las empresas más grandes que cotizan en Hong Kong", "The largest companies listed in Hong Kong"], companies: "80+", since: "1969", weight: capped, by: "Hang Seng Indexes", url: "https://www.hsi.com.hk/eng/indexes/all-indexes/hsi" },
  sse: { what: ["Todas las acciones de la bolsa de Shanghái", "Every stock on the Shanghai exchange"], companies: "2.000+", since: "1991", weight: size, by: "Shanghai Stock Exchange", url: "https://english.sse.com.cn/markets/indices/overview/" },
  nifty: { what: ["50 empresas grandes de la Bolsa Nacional de India", "50 large companies on India's National Stock Exchange"], companies: "50", since: "1996", weight: size, by: "NSE Indices", url: "https://www.niftyindices.com/indices/equity/broad-based-indices/nifty--50" },
  sensex: { what: ["30 empresas grandes de la bolsa de Bombay", "30 large companies on the Bombay exchange"], companies: "30", since: "1986", weight: size, by: "BSE", url: "https://www.bseindia.com/sensex/code/16/" },
  msci: { what: ["Grandes y medianas empresas de 23 países desarrollados", "Large and mid-size companies from 23 developed countries"], companies: "1.300+", since: "1969", weight: size, by: "MSCI", url: "https://www.msci.com/indexes/index/990100" },
  colcap: { what: ["Las acciones más grandes y negociadas de la Bolsa de Valores de Colombia", "The largest, most traded stocks on the Colombian exchange"], companies: "~20", since: "2008", weight: capped, by: "MSCI", url: "https://www.msci.com/indexes/index/737809" },
  bvsp: { what: ["Las acciones más negociadas de la bolsa B3 de São Paulo", "The most traded stocks on São Paulo's B3"], companies: "80+", since: "1968", weight: ["Por tamaño y negociación", "By size and trading"], by: "B3", url: "https://www.b3.com.br/en_us/market-data-and-indices/indices/broad-indices/ibovespa.htm" },
  ipc: { what: ["Las 35 empresas más grandes de la Bolsa Mexicana de Valores", "The 35 largest companies on the Mexican exchange"], companies: "35", since: "1978", weight: size, by: "S&P Dow Jones Indices", url: "https://www.spglobal.com/spdji/en/indices/equity/sp-bmv-ipc/" },
};
const regions: [string, string, string][] = [["us", "Estados Unidos", "United States"], ["eu", "Europa", "Europe"], ["asia", "Asia y Pacífico", "Asia-Pacific"], ["latam", "Global y América Latina", "Global and Latin America"]];

function useT() {
  const { locale } = useLanguage();
  const en = locale === "en", tag = en ? "en-US" : "es-CO";
  return { en, t: (es: string, english: string) => en ? english : es, num: (n: number, d = 0) => n.toLocaleString(tag, { minimumFractionDigits: d, maximumFractionDigits: d }),
    date: (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString(tag, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) };
}

const path = (v: number[], w: number, h: number) => {
  const mn = Math.min(...v), mx = Math.max(...v);
  const p = v.map((y, i) => [i / (v.length - 1) * w, h - 3 - (y - mn) / ((mx - mn) || 1) * (h - 6)]);
  // Curva suave (Catmull-Rom → Bézier) para que la línea respire como un precio real y no como una regla.
  return p.reduce((d, [x, y], i) => {
    if (!i) return `M${x.toFixed(1)},${y.toFixed(1)}`;
    const [x0, y0] = p[Math.max(0, i - 2)], [x1, y1] = p[i - 1], [x3, y3] = p[Math.min(p.length - 1, i + 1)];
    return d + ` C${(x1 + (x - x0) / 6).toFixed(1)},${(y1 + (y - y0) / 6).toFixed(1)} ${(x - (x3 - x1) / 6).toFixed(1)},${(y - (y3 - y1) / 6).toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}`;
  }, "");
};

export function IndexStory() {
  const { t } = useT();
  const spx = data.indices.find((i) => i.id === "spx")!.spark;
  return <div className="ix-story">
    <article className="ix-panel"><div className="ix-art ix-teal"><svg viewBox="0 0 190 120" aria-hidden="true"><path d="M25 50h140l-16 60H41z" className="ix-basket" /><path d="M55 50l25-34M135 50l-25-34" className="ix-stroke" />
      {[["AAPL", 44, 30], ["MSFT", 80, 24], ["NVDA", 116, 32]].map(([n, x, y]) => <g key={n}><rect x={Number(x)} y={Number(y)} width="34" height="22" className="ix-tag" /><text x={Number(x) + 4} y={Number(y) + 16} className="ix-tag-text">{n}</text></g>)}
      <text x="95" y="92" textAnchor="middle" className="ix-basket-text">500</text></svg></div>
      <p><b>{t("1. Una canasta.", "1. A basket.")}</b> {t("Un índice junta muchas empresas en un solo número. El S&P 500 reúne 500 grandes empresas de EE. UU.; el COLCAP, las más grandes de Colombia.", "An index puts many companies into a single number. The S&P 500 gathers 500 large US companies; the COLCAP, Colombia's largest.")}</p></article>
    <article className="ix-panel"><div className="ix-art ix-maroon"><svg viewBox="0 0 200 120" aria-hidden="true"><rect x="20" y="70" width="40" height="40" className="ix-block" /><rect x="72" y="40" width="40" height="70" className="ix-block ix-gold" /><rect x="124" y="12" width="56" height="98" className="ix-block" /><text x="152" y="66" textAnchor="middle" className="ix-tag-text">{t("GRANDE", "LARGE")}</text></svg></div>
      <p><b>{t("2. No todas pesan igual.", "2. Not all weigh the same.")}</b> {t("En casi todos, las empresas más grandes mueven más el número. Si suben las gigantes, sube el índice aunque muchas pequeñas bajen.", "In most, the largest companies move the number the most. If the giants rise, the index rises even if many small ones fall.")}</p></article>
    <article className="ix-panel"><div className="ix-art ix-ink"><svg viewBox="0 0 220 120" aria-hidden="true"><path d={path(spx, 200, 84)} transform="translate(10,22)" className="ix-trend" /><text x="12" y="16" className="ix-copy">{t("ETF = copia del índice", "ETF = copy of the index")}</text></svg></div>
      <p><b>{t("3. No se compra directo.", "3. You can't buy it directly.")}</b> {t("El índice es una medida. Para invertir en él se usa un fondo o ETF que lo copia: por ejemplo VOO o SPY para el S&P 500, o iCOLCAP para el COLCAP. Sube y baja como el mercado.", "An index is a measure. To invest in it you use a fund or ETF that copies it: for example VOO or SPY for the S&P 500, or iCOLCAP for the COLCAP. It rises and falls with the market.")}</p></article>
  </div>;
}

const signed = (n: number, num: (n: number, d?: number) => string, d = 1) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${num(Math.abs(n), d)} %`;

export function IndexFeature() {
  const { t, num, date } = useT();
  const c = data.indices.find((i) => i.id === "msci")!, f = facts.msci;
  return <article className="ix-feature">
    <div><p className="lx-kicker">{t("El mundo en un índice", "The world in one index")}</p><h2>MSCI World</h2>
      <p className="ix-feature-lead">{t("Unas 1.300 grandes y medianas empresas de 23 países desarrollados en un solo número. EE. UU. pesa cerca del 70 %, así que también se mueve mucho con Wall Street.", "About 1,300 large and mid-size companies from 23 developed countries in a single number. The US weighs close to 70%, so it also moves a lot with Wall Street.")}</p>
      <b className="ix-feature-level">{num(c.level, 2)}</b> <span className="ix-unit">{t("puntos", "points")} · {date(c.date)}</span>
      <dl className="ix-feature-stats"><div><dt>{t("Día", "Day")}</dt><dd className={c.day >= 0 ? "bj-up" : "bj-down"}>{signed(c.day, num, 2)}</dd></div>
        <div><dt>{t("1 año", "1 year")}</dt><dd className={c.y1 >= 0 ? "bj-up" : "bj-down"}>{signed(c.y1, num)}</dd></div>
        <div><dt>{t("5 años", "5 years")}</dt><dd className={c.y5 >= 0 ? "bj-up" : "bj-down"}>{signed(c.y5, num)}</dd></div></dl>
      <p className="bj-fine">{t("Fuente oficial", "Official source")}: <a href={f.url} target="_blank" rel="noreferrer">MSCI</a>. {t("Precio: Yahoo Finance.", "Price: Yahoo Finance.")}</p></div>
    <svg viewBox="0 0 400 200" className="ix-feature-chart" role="img" aria-label={t("MSCI World: últimos 5 años", "MSCI World: last 5 years")}><path d={path(c.spark, 400, 200)} /></svg>
  </article>;
}

export function IndexCards() {
  const { en, t, num, date } = useT();
  const i = en ? 1 : 0;
  return <>{regions.map(([id, es, english]) => <section key={id} className="ix-region" aria-label={en ? english : es}>
    <h3>{en ? english : es}</h3>
    <div className="ix-cards">{data.indices.filter((c) => c.region === id).map((c) => { const f = facts[c.id]; return <article key={c.id} className="ix-card">
      <h4>{c.name}</h4><p className="ix-what">{f.what[i]}</p>
      <b className="ix-level">{num(c.level, c.level < 10000 ? 2 : 0)}</b><span className="ix-unit">{t("puntos", "points")} · <span className={c.day >= 0 ? "bj-up" : "bj-down"}>{signed(c.day, num, 2)}</span></span>
      <svg viewBox="0 0 200 50" className="ix-spark" role="img" aria-label={t(`${c.name}: últimos 5 años`, `${c.name}: last 5 years`)}><path d={path(c.spark, 200, 50)} /></svg>
      <dl><dt>{t("Empresas", "Companies")}</dt><dd>{f.companies}</dd><dt>{t("Desde", "Since")}</dt><dd>{f.since}</dd><dt>{t("Pondera", "Weighting")}</dt><dd>{f.weight[i]}</dd>
        <dt>{t("1 año", "1 year")}</dt><dd className={c.y1 >= 0 ? "bj-up" : "bj-down"}>{signed(c.y1, num)}</dd>
        <dt>{t("5 años", "5 years")}</dt><dd className={c.y5 >= 0 ? "bj-up" : "bj-down"}>{signed(c.y5, num)}</dd></dl>
      <a className="ix-source" href={f.url} target="_blank" rel="noreferrer">{t("Fuente oficial", "Official source")}: {f.by}</a>
    </article>; })}</div></section>)}
  <p className="bj-fine">{t(`Puntos en moneda local al ${date(data.asOf)} (el último cierre de cada bolsa). Los puntos no se comparan entre índices porque cada uno empezó en un número distinto: se comparan los porcentajes. El COLCAP a 1 y 5 años se mide con el ETF iCOLCAP. Precios: Yahoo Finance; descripción de cada índice: su proveedor oficial. Educativo, no es una recomendación.`, `Points in local currency as of ${date(data.asOf)} (each exchange's latest close). Points can't be compared across indices because each started at a different number: compare the percentages. COLCAP 1- and 5-year change measured with the iCOLCAP ETF. Prices: Yahoo Finance; index descriptions: each official provider. Educational, not a recommendation.`)}</p></>;
}

const comicArt: Record<string, StaticImageData> = { spx: art_spx, dji: art_dji, ndx: art_ndx, ndq: art_ndq, rut: art_rut, sx5e: art_sx5e, dax: art_dax, ftse: art_ftse, cac: art_cac, ibex: art_ibex, nky: art_nky, hsi: art_hsi, sse: art_sse, nifty: art_nifty, sensex: art_sensex, msci: art_msci, colcap: art_colcap, bvsp: art_bvsp, ipc: art_ipc };

// Una Visual Story de cuatro viñetas por índice, con selector por región.
export function IndexComics() {
  const { en, t } = useT();
  const [id, setId] = useState("msci");
  const story = indexStories.find((s) => s.id === id)!, copy = en ? story.en : story.es, art = comicArt[id];
  return <div className="ix-comics">
    <div className="ix-comic-picker" role="group" aria-label={t("Elige un índice", "Choose an index")}>
      {regions.map(([r, es, english]) => <div key={r}><span>{en ? english : es}</span>
        <div className="rx-tabs">{data.indices.filter((c) => c.region === r).map((c) => <button key={c.id} type="button" aria-pressed={c.id === id} onClick={() => setId(c.id)}>{c.name}</button>)}</div></div>)}
    </div>
    <figure className="avs avs-company-comic" data-panels="4" aria-label={copy.title} data-arkez-localized>
      <header><div className="avs-company-masthead"><img src="/brand/logo.webp" width={340} height={123} alt="Arkez Invest" /><span>Visual Stories</span></div>
        <h3><span>{story.name}</span> {copy.title}</h3></header>
      <ol className="avs-panels" aria-label={t("Historia en cuatro viñetas", "Four-panel story")}>
        {copy.captions.map((caption, i) => <li key={i} data-panel={i + 1}>
          <div className="avs-art"><img src={art.src} width={art.width} height={art.height} alt="" loading="lazy" decoding="async" />
            <span className="avs-dialogue">{copy.prompts[i]}</span><span className="avs-panel-number" aria-hidden="true">{i + 1}</span></div>
          <div className="avs-company-caption"><p>{caption}</p>
            {i === 3 && <div className="avs-company-watch"><strong>{t("Claves a vigilar", "What to watch")}</strong>
              <ul role="list">{copy.watch.map((w) => <li key={w}><Check size={14} aria-hidden="true" />{w}</li>)}</ul></div>}</div>
        </li>)}
      </ol>
      <figcaption><p><Lightbulb size={24} aria-hidden="true" />{copy.takeaway}</p>
        <a href={story.source} target="_blank" rel="noopener noreferrer">{t("Fuente oficial del índice", "Official index source")} <ArrowUpRight size={15} aria-hidden="true" /></a></figcaption>
    </figure>
    <p className="bj-fine">{t("Los ETF y fondos se nombran como ejemplos para entender cómo se sigue un índice, no como recomendación. Revisa siempre la ficha oficial del fondo, su costo anual (TER) y si está disponible en tu país.", "ETFs and funds are named as examples of how an index is followed, not as recommendations. Always check the fund's official factsheet, its yearly cost (TER) and whether it's available in your country.")}</p>
  </div>;
}
