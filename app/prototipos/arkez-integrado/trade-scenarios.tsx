"use client";

import { useMemo, useState } from "react";
import { Sparkles } from "lucide-react";
import world from "./world-map.json";
import data from "./trade-radar-data.json";
import countryData from "./trade-radar-countries.json";
import { useLanguage } from "./language";

// Escenarios del Radar de comercio (fase 4). El código hace las cuentas con los datos oficiales del radar;
// Isa solo explica en palabras el resultado que ya está calculado. No estima cuánto caería la demanda:
// no hay datos públicos confiables de sensibilidad al precio por producto y país.
type Tariff = { rate: number; year: number; eu: boolean } | null | "pendiente";
type Row = { iso: string; value: number; share: number; growth: number | null; tariff?: Tariff; estimated?: boolean };
type Product = { id: string; hs: string; es: string; en: string; buyers: Row[]; sellers: Row[] };
type Info = { population: { value: number } | null; tax: { rate: number | null; name: string; note?: string } | null };
const products = data.products as unknown as Product[];
const info = countryData.countries as Record<string, Info>;
const names = world as Record<string, { es: string; en: string }>;
const euMembers = new Set(["AUT", "BEL", "CZE", "DEU", "ESP", "FRA", "IRL", "ITA", "NLD", "POL", "SVK", "SWE"]);
const latam = new Set(["MEX", "GTM", "SLV", "HND", "NIC", "CRI", "PAN", "COL", "VEN", "ECU", "PER", "BOL", "CHL", "ARG", "URY", "PRY", "BRA", "DOM", "CUB", "HTI", "JAM", "TTO", "GUY", "SUR", "BLZ"]);
type Kind = "arancel" | "moneda" | "flete";

const tariffOf = (p: Product, iso: string) => {
  const own = p.buyers.find((r) => r.iso === iso)?.tariff;
  if (own && typeof own === "object") return own.rate;
  if (euMembers.has(iso)) { const eu = p.buyers.map((r) => r.tariff).find((t) => typeof t === "object" && t?.eu); if (eu && typeof eu === "object") return eu.rate; }
  return null;
};

export function TradeScenarios() {
  const es = useLanguage().locale !== "en";
  const fmt = (n: number, d = 1) => new Intl.NumberFormat(es ? "es-CO" : "en-US", { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
  const money = (v: number) => v >= 1e9 ? `US$ ${fmt(v / 1e9, 1)} ${es ? "mil M" : "B"}` : `US$ ${fmt(v / 1e6, 0)} M`;
  const name = (iso: string) => names[iso]?.[es ? "es" : "en"] ?? iso;

  const [productId, setProductId] = useState("cafe");
  const product = products.find((p) => p.id === productId) ?? products[0];
  // Solo compradores con arancel conocido y tasa de impuesto numérica: así todas las cuentas tienen base.
  const buyers = product.buyers.filter((r) => tariffOf(product, r.iso) !== null && typeof info[r.iso]?.tax?.rate === "number");
  const [buyerPick, setBuyer] = useState("USA");
  const buyer = buyers.find((r) => r.iso === buyerPick) ?? buyers[0];
  const [kind, setKind] = useState<Kind>("arancel");
  const [amount, setAmount] = useState(25);
  const [freight, setFreight] = useState(8);
  const [isa, setIsa] = useState<{ state: "idle" | "busy" | "done" | "error"; text?: string }>({ state: "idle" });

  const calc = useMemo(() => {
    if (!buyer) return null;
    const t = tariffOf(product, buyer.iso)! / 100, v = (info[buyer.iso]?.tax?.rate ?? 0) / 100, f = freight / 100;
    // Valor en aduana = producto + flete; el arancel se cobra sobre ese valor y el impuesto al consumo sobre todo lo anterior.
    const cost = (tariff: number, fr: number) => 100 * (1 + fr) * (1 + tariff) * (1 + v);
    const before = cost(t, f);
    const after = kind === "arancel" ? cost(t + amount / 100, f)
      : kind === "flete" ? cost(t, f * (1 + amount / 100))
      : before / (1 - Math.min(amount, 90) / 100); // la moneda local pierde valor: el mismo precio en dólares cuesta más en moneda local
    const change = (after / before - 1) * 100;
    const rivals = product.sellers.slice(0, 3);
    const latamSellers = product.sellers.filter((r) => latam.has(r.iso)).slice(0, 2);
    return { t: t * 100, v: v * 100, before, after, change, rivals, latamSellers, market: buyer.value };
  }, [product, buyer, kind, amount, freight]);

  if (!buyer || !calc) return null;
  const label = { arancel: es ? "arancel adicional" : "extra tariff", moneda: es ? "devaluación de la moneda local" : "local currency depreciation", flete: es ? "alza del flete" : "freight increase" }[kind];
  const scenario = kind === "arancel" ? (es ? `${name(buyer.iso)} sube ${amount} puntos el arancel a ${product.es.toLowerCase()}` : `${name(buyer.iso)} raises the tariff on ${product.en.toLowerCase()} by ${amount} points`)
    : kind === "moneda" ? (es ? `La moneda de ${name(buyer.iso)} pierde ${amount} % frente al dólar` : `${name(buyer.iso)}'s currency loses ${amount}% against the dollar`)
    : (es ? `El flete hacia ${name(buyer.iso)} sube ${amount} %` : `Freight to ${name(buyer.iso)} rises ${amount}%`);

  async function askIsa() {
    if (!calc) return;
    setIsa({ state: "busy" });
    const facts = es
      ? `Escenario hipotético calculado por Arkez con datos oficiales: ${scenario}. ${name(buyer.iso)} importó ${money(calc.market)} de ${product.es.toLowerCase()} en ${data.year}. Arancel general ${fmt(calc.t)} %, impuesto al consumo ${fmt(calc.v)} %, flete supuesto ${freight} % del valor. US$ 100 de producto pasan de costar US$ ${fmt(calc.before, 0)} a US$ ${fmt(calc.after, 0)} al llegar (${calc.change >= 0 ? "+" : ""}${fmt(calc.change)} %). Mayores vendedores del mundo: ${calc.rivals.map((r) => `${name(r.iso)} ${fmt(r.share)} %`).join(", ")}.`
      : `Hypothetical scenario calculated by Arkez with official data: ${scenario}. ${name(buyer.iso)} imported ${money(calc.market)} of ${product.en.toLowerCase()} in ${data.year}. General tariff ${fmt(calc.t)}%, consumption tax ${fmt(calc.v)}%, assumed freight ${freight}% of value. US$ 100 of product goes from US$ ${fmt(calc.before, 0)} to US$ ${fmt(calc.after, 0)} landed (${calc.change >= 0 ? "+" : ""}${fmt(calc.change)}%). Largest sellers worldwide: ${calc.rivals.map((r) => `${name(r.iso)} ${fmt(r.share)}%`).join(", ")}.`;
    const question = es
      ? "Explica en palabras sencillas qué significa este escenario para quien exporta este producto a ese país y para quien lo compra allá: qué se encarece, quién podría ganar o perder competitividad y qué preguntas debería investigar. Usa solo las cifras del contexto."
      : "Explain in plain words what this scenario means for someone exporting this product to that country and for buyers there: what gets more expensive, who could gain or lose competitiveness and what questions they should research. Use only the figures in the context.";
    try {
      const response = await fetch("/api/isa", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, locale: es ? "es" : "en", heading: es ? "Escenarios del Radar de comercio" : "Trade radar scenarios", excerpt: facts.slice(0, 1150) }),
        signal: AbortSignal.timeout(20_000) });
      const body = await response.json().catch(() => ({}));
      if (response.ok && body.answer) return setIsa({ state: "done", text: body.answer });
      const why = response.status === 429 ? (es ? "Isa llegó a su límite de preguntas por hoy. Inténtalo mañana o entra con tu cuenta." : "Isa reached today's question limit. Try tomorrow or sign in.")
        : (es ? "Isa no está disponible en este momento. Las cifras de arriba siguen siendo válidas." : "Isa is not available right now. The figures above are still valid.");
      setIsa({ state: "error", text: why });
    } catch { setIsa({ state: "error", text: es ? "Isa no respondió a tiempo. Inténtalo de nuevo." : "Isa did not answer in time. Try again." }); }
  }

  const max = kind === "moneda" ? 50 : kind === "flete" ? 200 : 60;
  const reset = (k: Kind) => { setKind(k); setAmount(k === "moneda" ? 20 : k === "flete" ? 50 : 25); setIsa({ state: "idle" }); };
  const barMax = Math.max(calc.before, calc.after);

  return <div className="ts">
    <form className="ts-form" onSubmit={(e) => e.preventDefault()}>
      <label htmlFor="ts-product">{es ? "Producto" : "Product"}
        <select id="ts-product" value={product.id} onChange={(e) => { setProductId(e.target.value); setIsa({ state: "idle" }); }}>
          {products.map((p) => <option key={p.id} value={p.id}>{es ? p.es : p.en}</option>)}
        </select></label>
      <label htmlFor="ts-buyer">{es ? "País que compra" : "Buying country"}
        <select id="ts-buyer" value={buyer.iso} onChange={(e) => { setBuyer(e.target.value); setIsa({ state: "idle" }); }}>
          {buyers.map((r) => <option key={r.iso} value={r.iso}>{name(r.iso)}</option>)}
        </select></label>
      <label htmlFor="ts-freight">{es ? "Flete supuesto (% del valor)" : "Assumed freight (% of value)"}
        <input id="ts-freight" type="number" min={0} max={60} value={freight} onChange={(e) => { setFreight(Math.max(0, Math.min(60, Number(e.target.value) || 0))); setIsa({ state: "idle" }); }} /></label>
    </form>
    <div className="ts-kinds" role="group" aria-label={es ? "Escenario" : "Scenario"}>
      {(["arancel", "moneda", "flete"] as Kind[]).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => reset(k)}>
        {{ arancel: es ? "Sube el arancel" : "Tariff goes up", moneda: es ? "Se devalúa su moneda" : "Currency weakens", flete: es ? "Sube el flete" : "Freight goes up" }[k]}</button>)}
    </div>
    <label className="ts-slider" htmlFor="ts-amount"><span>{label}: <b>{kind === "arancel" ? `+${amount} pp` : `${amount} %`}</b></span>
      <input id="ts-amount" type="range" min={0} max={max} step={kind === "flete" ? 10 : 1} value={amount} onChange={(e) => { setAmount(Number(e.target.value)); setIsa({ state: "idle" }); }} /></label>

    <div className="ts-result">
      <div className="ts-headline">
        <p className="ts-scenario">{scenario}</p>
        <p className="ts-big"><span>US$ {fmt(calc.before, 0)}</span><i aria-hidden="true">→</i><strong>US$ {fmt(calc.after, 0)}</strong></p>
        <p className="ts-sub">{es ? `Lo que cuestan US$ 100 de producto al llegar a ${name(buyer.iso)}` : `What US$ 100 of product costs on arrival in ${name(buyer.iso)}`} · <b className={calc.change > 0 ? "ts-up" : ""}>{calc.change >= 0 ? "+" : ""}{fmt(calc.change)} %</b></p>
        <div className="ts-bars" aria-hidden="true">
          <div><span>{es ? "Hoy" : "Today"}</span><i style={{ width: `${calc.before / barMax * 100}%` }} /></div>
          <div><span>{es ? "Escenario" : "Scenario"}</span><i className="ts-bar-after" style={{ width: `${calc.after / barMax * 100}%` }} /></div>
        </div>
      </div>
      <dl className="ts-facts">
        <div><dt>{es ? `Mercado en juego (${data.year})` : `Market at stake (${data.year})`}</dt><dd>{money(calc.market)}</dd></div>
        <div><dt>{es ? "Arancel general hoy" : "General tariff today"}</dt><dd>{fmt(calc.t)} %</dd></div>
        <div><dt>{es ? "Impuesto al consumo" : "Consumption tax"}</dt><dd>{fmt(calc.v)} %</dd></div>
        <div><dt>{es ? "Quién más vende en el mundo" : "Who else sells worldwide"}</dt><dd>{calc.rivals.map((r) => `${name(r.iso)}\u00a0${fmt(r.share, 0)}\u00a0%`).join(" · ")}</dd></div>
        {calc.latamSellers.length > 0 && <div><dt>{es ? "Latinoamérica entre los vendedores" : "Latin America among sellers"}</dt><dd>{calc.latamSellers.map((r) => `${name(r.iso)}\u00a0${fmt(r.share, 1)}\u00a0%`).join(" · ")}</dd></div>}
      </dl>
    </div>

    <div className="ts-isa">
      <button type="button" onClick={() => void askIsa()} disabled={isa.state === "busy"}><Sparkles size={18} aria-hidden="true" />{isa.state === "busy" ? (es ? "Isa está pensando…" : "Isa is thinking…") : (es ? "Que Isa me lo explique" : "Have Isa explain it")}</button>
      {isa.text && <div className={`ts-isa-answer${isa.state === "error" ? " ts-isa-error" : ""}`} role="status"><b>Isa</b><p>{isa.text}</p></div>}
    </div>
    <p className="ts-note">{es
      ? "Cuentas de Arkez con los datos del radar: el arancel se cobra sobre el producto más el flete y el impuesto al consumo sobre todo lo anterior. No estima cuánto bajarían las compras, porque no hay datos públicos confiables de esa sensibilidad para cada producto y país. Isa explica el resultado con un modelo de lenguaje y puede equivocarse en matices; las cifras válidas son las de esta tarjeta. Es un ejercicio educativo, no una recomendación de inversión ni de negocio."
      : "Arkez calculations with the radar data: the tariff applies to product plus freight and the consumption tax to all of the above. It does not estimate how much purchases would drop, as there is no reliable public data on that sensitivity per product and country. Isa explains the result with a language model and may get nuances wrong; the valid figures are the ones on this card. An educational exercise, not investment or business advice."}</p>
  </div>;
}
