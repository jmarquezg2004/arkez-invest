"use client";

import raw from "./indices-data.json";
import { useLanguage } from "./language";

// Fichas de los principales índices del mundo y la Visual Story corta "¿Qué es un índice?".
type Card = { id: string; name: string; date: string; level: number; y1: number; y5: number; spark: number[] };
const data = raw as unknown as { source: string; asOf: string; indices: Card[] };

const facts: Record<string, { region: [string, string]; what: [string, string]; companies: string; since: string; weight: [string, string] }> = {
  spx: { region: ["EE. UU.", "US"], what: ["Las 500 empresas más grandes de EE. UU.", "The 500 largest US companies"], companies: "500", since: "1957", weight: ["Por tamaño (capitalización)", "By size (market cap)"] },
  ndq: { region: ["EE. UU.", "US"], what: ["Todas las de la bolsa Nasdaq; pesa mucho la tecnología", "Every Nasdaq-listed stock; tech weighs heavily"], companies: "3.000+", since: "1971", weight: ["Por tamaño (capitalización)", "By size (market cap)"] },
  sx5e: { region: ["Zona euro", "Euro area"], what: ["Las 50 empresas más grandes de los países del euro", "The 50 largest companies in euro countries"], companies: "50", since: "1998", weight: ["Por tamaño, con tope por empresa", "By size, with a cap per company"] },
  nky: { region: ["Japón", "Japan"], what: ["225 empresas grandes de la bolsa de Tokio", "225 large companies on the Tokyo exchange"], companies: "225", since: "1950", weight: ["Por precio de la acción", "By share price"] },
  bvsp: { region: ["Brasil", "Brazil"], what: ["Las acciones más negociadas de la bolsa B3 de São Paulo", "The most traded stocks on São Paulo's B3"], companies: "~85", since: "1968", weight: ["Por tamaño y negociación", "By size and trading"] },
  colcap: { region: ["Colombia", "Colombia"], what: ["Las acciones más grandes y negociadas de la Bolsa de Valores de Colombia", "The largest, most traded stocks on the Colombian exchange"], companies: "~20", since: "2008", weight: ["Por tamaño, con tope por empresa", "By size, with a cap per company"] },
};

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

export function IndexCards() {
  const { en, t, num, date } = useT();
  return <><div className="ix-cards">{data.indices.map((c) => { const f = facts[c.id]; const i = en ? 1 : 0; return <article key={c.id} className="ix-card">
    <p className="lx-kicker">{f.region[i]}</p><h3>{c.name}</h3><p className="ix-what">{f.what[i]}</p>
    <b className="ix-level">{num(c.level, c.level < 10000 ? 2 : 0)}</b><span className="ix-unit">{t("puntos", "points")}</span>
    <svg viewBox="0 0 200 50" className="ix-spark" role="img" aria-label={t(`${c.name}: últimos 5 años`, `${c.name}: last 5 years`)}><path d={path(c.spark, 200, 50)} /></svg>
    <dl><dt>{t("Empresas", "Companies")}</dt><dd>{f.companies}</dd><dt>{t("Desde", "Since")}</dt><dd>{f.since}</dd><dt>{t("Pondera", "Weighting")}</dt><dd>{f.weight[i]}</dd>
      <dt>{t("1 año", "1 year")}</dt><dd className={c.y1 >= 0 ? "bj-up" : "bj-down"}>{c.y1 >= 0 ? "+" : "−"}{num(Math.abs(c.y1), 1)} %</dd>
      <dt>{t("5 años", "5 years")}</dt><dd className={c.y5 >= 0 ? "bj-up" : "bj-down"}>{c.y5 >= 0 ? "+" : "−"}{num(Math.abs(c.y5), 1)} %</dd></dl>
  </article>; })}</div>
  <p className="bj-fine">{t(`Puntos en moneda local al ${date(data.asOf)}; los puntos no se comparan entre índices porque cada uno empezó en un número distinto: se comparan los porcentajes. Variación del COLCAP medida con el ETF iCOLCAP. Fuente: Yahoo Finance. Educativo, no es una recomendación.`, `Points in local currency as of ${date(data.asOf)}; points can't be compared across indices because each started at a different number: compare the percentages. COLCAP change measured with the iCOLCAP ETF. Source: Yahoo Finance. Educational, not a recommendation.`)}</p></>;
}
