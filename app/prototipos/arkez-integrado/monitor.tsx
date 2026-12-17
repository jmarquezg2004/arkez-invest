"use client";

import { useMemo, useState } from "react";
import type { StaticImageData } from "next/image";
import cripto from "./visual-stories/escenas/cripto.webp";
import banca from "./visual-stories/escenas/banca.webp";
import liquidez from "./visual-stories/escenas/liquidez.webp";
import registro from "./visual-stories/escenas/registro.webp";
import privado from "./visual-stories/escenas/privado.webp";
import { demoMarket, dianSteps, gateways, llcTips, routes } from "./monitor-data";

const cop = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });
const usd = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const pct = (n: number) => `${n >= 0 ? "+" : ""}${n.toFixed(2)} %`;

function Panel({ image, say, alt = "" }: { image: StaticImageData; say: string; alt?: string }) {
  return <figure className="mx-panel">
    <img src={image.src} width={image.width} height={image.height} alt={alt} loading="lazy" />
    <figcaption className="mx-bubble">{say}</figcaption>
  </figure>;
}

function Field({ id, label, value, onChange, step = 1, suffix }: { id: string; label: string; value: number; onChange: (n: number) => void; step?: number; suffix?: string }) {
  return <label className="mx-field" htmlFor={id}>
    <span>{label}</span>
    <span className="mx-input"><input id={id} type="number" inputMode="decimal" step={step} value={value}
      onChange={(e) => onChange(Number(e.target.value) || 0)} />{suffix && <em>{suffix}</em>}</span>
  </label>;
}

export function ArkezMonitor() {
  const [m, setM] = useState(demoMarket);
  const [amount, setAmount] = useState(4000000);
  const set = (k: keyof typeof demoMarket) => (n: number) => setM((s) => ({ ...s, [k]: n }));

  const gap = (m.p2pBuy / m.trm - 1) * 100;
  const spread = ((m.p2pBuy - m.p2pSell) / m.p2pBuy) * 100;
  const arb = ((m.p2pSell * (1 - m.exchangeFee / 100)) / (m.trm * (1 + m.bankSpread / 100)) - 1) * 100;
  const verdict = arb <= 0 ? "No hay margen: los costos se comen la brecha."
    : arb < 0.8 ? "Margen mínimo: no paga el riesgo de contraparte ni el de bloqueo bancario."
    : "Hay margen en el papel. Antes de actuar, revisa límites, tiempos y el origen de los fondos.";

  const ranked = useMemo(() => routes.map((r) => {
    const rate = r.spread === "p2pBuy" ? m.p2pBuy
      : r.spread === "exchange" ? m.p2pBuy * (1 + m.exchangeFee / 100)
      : m.trm * (1 + r.spread / 100);
    const received = Math.max(0, (amount - r.fixed) / rate);
    return { ...r, rate, received, cost: (1 - received / (amount / m.trm)) * 100 };
  }).sort((a, b) => b.received - a.received), [m, amount]);
  const best = ranked[0]?.received || 1;

  const [buy, setBuy] = useState(12000000);
  const [sell, setSell] = useState(15500000);
  const [months, setMonths] = useState(30);
  const gain = sell - buy;
  const kind = gain <= 0 ? "Pérdida: no genera impuesto y guarda el soporte."
    : months >= 24 ? "Probable ganancia ocasional (activo poseído dos años o más)."
    : "Probable renta ordinaria (activo poseído menos de dos años).";

  return <main className="mx">
    <header className="mx-hero">
      <div className="container-shell mx-hero-grid">
        <div className="mx-hero-copy">
          <p className="mx-kicker">Arkez Monitor y FX · Maqueta</p>
          <h1>Pesos, dólares y cripto sin letra pequeña</h1>
          <p>Compara cuánto cuesta de verdad cada ruta para cambiar dinero, entiende la brecha del USDT frente a la TRM y prepara tu información para la DIAN.</p>
          <p className="mx-demo">Cifras de ejemplo, no cotizaciones en vivo. Edítalas con los precios que veas hoy.</p>
        </div>
        <Panel image={cripto} say="Antes de cambiar, mira el costo total, no solo la tasa." alt="Isa con una moneda cripto" />
      </div>
    </header>

    <section className="mx-band" aria-labelledby="mx-brecha">
      <div className="container-shell">
        <p className="mx-num">1 · Monitor</p>
        <h2 id="mx-brecha">La brecha USDT/COP</h2>
        <div className="mx-grid">
          <div className="mx-card mx-controls">
            <Field id="mx-trm" label="TRM del día" value={m.trm} onChange={set("trm")} suffix="COP" />
            <Field id="mx-buy" label="Precio de compra de USDT" value={m.p2pBuy} onChange={set("p2pBuy")} suffix="COP" />
            <Field id="mx-sell" label="Precio de venta de USDT" value={m.p2pSell} onChange={set("p2pSell")} suffix="COP" />
            <Field id="mx-fee" label="Comisión del exchange" value={m.exchangeFee} onChange={set("exchangeFee")} step={0.05} suffix="%" />
            <Field id="mx-bank" label="Spread de tu banco sobre la TRM" value={m.bankSpread} onChange={set("bankSpread")} step={0.1} suffix="%" />
            <button type="button" className="mx-reset" onClick={() => setM(demoMarket)}>Volver a las cifras de ejemplo</button>
          </div>
          <div className="mx-card mx-result">
            <dl className="mx-kpis">
              <div><dt>Prima del USDT sobre la TRM</dt><dd>{pct(gap)}</dd></div>
              <div><dt>Spread compra/venta</dt><dd>{pct(spread)}</dd></div>
              <div className={arb > 0.8 ? "is-good" : "is-bad"}><dt>Margen neto del ciclo</dt><dd>{pct(arb)}</dd></div>
            </dl>
            <ol className="mx-cycle">
              <li><b>Compras dólares</b><span>En tu banco o cuenta digital, a la TRM más el spread.</span></li>
              <li><b>Los pasas a USDT</b><span>En el exchange, pagando la comisión.</span></li>
              <li><b>Vendes USDT en pesos</b><span>Al precio de venta P2P.</span></li>
            </ol>
            <p className="mx-verdict" aria-live="polite">{verdict}</p>
          </div>
          <Panel image={liquidez} say="Si el margen no paga el riesgo, no es arbitraje: es apuesta." />
        </div>
      </div>
    </section>

    <section className="mx-band mx-teal" aria-labelledby="mx-rutas">
      <div className="container-shell">
        <p className="mx-num">2 · Rutas</p>
        <h2 id="mx-rutas">La mejor ruta de pesos a dólares</h2>
        <div className="mx-amount">
          <Field id="mx-amount" label="Monto a cambiar" value={amount} onChange={setAmount} step={100000} suffix="COP" />
          <p>A la TRM recibirías {`USD ${usd.format(amount / m.trm)}`}. Esto es lo que llega por cada ruta:</p>
        </div>
        <ol className="mx-routes">
          {ranked.map((r, i) => <li key={r.id} className="mx-route">
            <div className="mx-route-head">
              <span className="mx-rank">{i + 1}</span>
              <div><h3>{r.name}</h3><p>{r.how}</p></div>
              <strong>{`USD ${usd.format(r.received)}`}</strong>
            </div>
            <progress className="mx-bar" max={best} value={r.received} aria-label={`${r.name}: ${Math.round((r.received / best) * 100)} %`} />
            <dl>
              <div><dt>Tasa efectiva</dt><dd>{`${cop.format(r.rate)} COP`}</dd></div>
              <div><dt>Costo frente a la TRM</dt><dd>{pct(r.cost)}</dd></div>
              <div><dt>Tiempo</dt><dd>{r.time}</dd></div>
              <div><dt>Riesgo</dt><dd data-risk={r.risk}>{r.risk}</dd></div>
            </dl>
            <p className="mx-watch">{r.watch}</p>
          </li>)}
        </ol>
        <p className="mx-demo">De cripto a pesos el orden se invierte: gana la ruta con mejor precio de venta y menos pasos. Las tarifas de cada categoría son de ejemplo.</p>
      </div>
    </section>

    <section className="mx-band" aria-labelledby="mx-pasarelas">
      <div className="container-shell">
        <p className="mx-num">3 · Comercio exterior</p>
        <h2 id="mx-pasarelas">Pasarelas para importar y exportar</h2>
        <div className="mx-split">
          <div className="mx-table-wrap">
            <table className="mx-table">
              <thead><tr><th>Tipo de pasarela</th><th>Para quién</th><th>Costo típico</th><th>Ojo con</th></tr></thead>
              <tbody>{gateways.map((g) => <tr key={g.name}><th scope="row">{g.name}</th><td>{g.who}</td><td>{g.cost}</td><td>{g.watch}</td></tr>)}</tbody>
            </table>
          </div>
          <aside className="mx-card mx-note">
            <Panel image={banca} say="El pago se canaliza; el papeleo no se salta." />
            <h3>Lo que pide el Banco de la República</h3>
            <ul>
              <li>Las importaciones y exportaciones de bienes se canalizan por un intermediario del mercado cambiario o una cuenta de compensación.</li>
              <li>Cada operación lleva su declaración de cambio: formulario 1 para importaciones, formulario 2 para exportaciones.</li>
              <li>Guarda factura, documento de transporte y soporte del giro.</li>
            </ul>
          </aside>
        </div>
      </div>
    </section>

    <section className="mx-band mx-paper" aria-labelledby="mx-dian">
      <div className="container-shell">
        <p className="mx-num">4 · Impuestos</p>
        <h2 id="mx-dian">Tu reporte cripto para la DIAN</h2>
        <div className="mx-grid">
          <ol className="mx-steps">{dianSteps.map((s, i) => <li key={s.title}><span>{i + 1}</span><div><h3>{s.title}</h3><p>{s.text}</p></div></li>)}</ol>
          <div className="mx-card">
            <h3>Clasifica una venta</h3>
            <Field id="mx-cost" label="Costo de compra" value={buy} onChange={setBuy} step={100000} suffix="COP" />
            <Field id="mx-sale" label="Valor de venta" value={sell} onChange={setSell} step={100000} suffix="COP" />
            <Field id="mx-months" label="Meses que lo tuviste" value={months} onChange={setMonths} suffix="meses" />
            <p className="mx-gain"><span>Resultado</span><strong>{`${cop.format(gain)} COP`}</strong></p>
            <p className="mx-verdict" aria-live="polite">{kind}</p>
          </div>
          <Panel image={registro} say="Sin soporte, la DIAN supone que todo fue ganancia." />
        </div>
        <p className="mx-demo">Guía educativa. Las reglas cambian cada año: valida tu caso con un contador público.</p>
      </div>
    </section>

    <section className="mx-band" aria-labelledby="mx-llc">
      <div className="container-shell">
        <p className="mx-num">5 · Estructura</p>
        <h2 id="mx-llc">¿Una LLC para invertir?</h2>
        <div className="mx-llc">
          <Panel image={privado} say="Una LLC es una herramienta, no un atajo." />
          <div className="mx-tips">{llcTips.map((t) => <article key={t.title} className="mx-card"><h3>{t.title}</h3><p>{t.text}</p></article>)}</div>
        </div>
        <p className="mx-demo">Contenido educativo, no asesoría legal, tributaria ni recomendación de inversión.</p>
      </div>
    </section>
  </main>;
}
