import { ArrowDownToLine, ArrowRight, ArrowUpRight, BadgeDollarSign, ChartColumnIncreasing, Check, CircleAlert, ClipboardList, Coins, FileChartColumn, Globe2, Layers3, Network, Users } from "lucide-react";
import { ArtImage } from "../components/art";
import { base } from "../components/shell";
import { Financials } from "../components/financials";
import { Markets } from "../components/markets";
import { ExportActions } from "../renderers/exports";
import { resourceTypes, type Research, type ResourceId } from "../schemas/research";

const icons = [FileChartColumn, ClipboardList, ChartColumnIncreasing, Globe2, Network, Layers3];
const metricIcons = [Users, Coins, ChartColumnIncreasing, BadgeDollarSign];
const companyPath = (data: Research) => `${base}${data.slug}/`;

function CompanyHero({ data, title }: { data: Research; title?: string }) {
  return <section className="ve-company-hero"><ArtImage art="bank" eager />
    <div className="ve-company-intro"><p className="ve-kicker">Arkez Research / {title ?? "Empresa"}</p>
      <div className="ve-identity"><span aria-hidden="true">{data.ticker}</span><div><h1>{title ?? data.name}</h1><p>{title ? data.name + " · " : ""}{data.legalName} · {data.ticker} / {data.exchange}</p></div></div>
      <p>{data.summary}</p><span className="ve-period">{data.period}</span>
    </div></section>;
}

function Indicators({ data }: { data: Research }) {
  return <dl className="ve-indicators">{data.indicators.map(({ label, value, detail }, index) => {
    const Icon = metricIcons[index % metricIcons.length];
    return <div key={label}><Icon size={24} /><dt>{label}</dt><dd>{value}<small>{detail}</small></dd></div>;
  })}</dl>;
}

function SourceLine({ data }: { data: Research }) {
  return <p className="ve-source"><a href={data.source.href} target="_blank" rel="noopener noreferrer">{data.source.title} <ArrowUpRight size={15} /></a><span>Publicado el {data.source.published} · {data.source.time ?? "hora de publicación sin confirmar"} · {data.period}</span><a href={data.accounts.href} target="_blank" rel="noopener noreferrer">{data.accounts.title} <ArrowUpRight size={15} /></a>{data.quarterSource && <a href={data.quarterSource.href} target="_blank" rel="noopener noreferrer">{data.quarterSource.title} <ArrowUpRight size={15} /></a>}</p>;
}

export function ResearchIndex({ data }: { data: Research }) {
  return <article className="ve-research">
    <CompanyHero data={data} />
    <div className="ve-research-body">
      <div className="ve-section-heading"><div><p className="ve-kicker">Caso de estudio</p><h2>Recursos de la empresa</h2></div><span>6 recursos · Lectura histórica</span></div>
      <ul className="ve-resource-grid" role="list">{resourceTypes.map(({ id, title, detail, art }, index) => {
        const Icon = icons[index];
        return <li key={id}><a href={companyPath(data) + id + "/"}><div className="ve-resource-image"><ArtImage art={art} /><Icon size={43} strokeWidth={1.55} /><span><ArrowUpRight size={19} /></span></div>
          <div className="ve-resource-caption"><Icon size={25} /><span><strong>{title}</strong><small>{detail}</small></span><ArrowRight size={20} /></div></a></li>;
      })}</ul>
      <SourceLine data={data} />
    </div>
  </article>;
}

function Profile({ data }: { data: Research }) {
  return <section className="ve-document-section"><h2>Ficha de la empresa</h2><dl className="ve-profile">
    <div><dt>Emisor</dt><dd>{data.legalName}</dd></div><div><dt>Mercado y ticker</dt><dd>{data.exchange} · {data.ticker}</dd></div>
    <div><dt>Actividad</dt><dd>Banco digital: cuenta, tarjeta, préstamos, inversiones y seguros</dd></div><div><dt>Fundación</dt><dd>2013 · São Paulo</dd></div><div><dt>Cierre fiscal</dt><dd>31 de diciembre</dd></div><div><dt>Mercados del caso</dt><dd>{data.markets.map(({ name }) => name).join(", ")}</dd></div>
  </dl></section>;
}

const pct = (n: number) => `${n.toFixed(1).replace(".", ",")} %`;
const signed = (n: number) => `${n > 0 ? "+" : ""}${pct(n)}`;

function About({ data }: { data: Research }) {
  if (!data.about) return null;
  return <section className="ve-document-section ve-about"><h2>Qué es {data.name}</h2>{data.about.map((p) => <p key={p}>{p}</p>)}</section>;
}

/** Ratios calculados con los estados auditados: cada fila muestra la fórmula. */
function Ratios({ data }: { data: Research }) {
  const [a, b] = data.financials;
  if (!a || !b) return null;
  const rows = [
    ["Crecimiento de ingresos", signed((b.revenue / a.revenue - 1) * 100), `${b.year} ÷ ${a.year} − 1`],
    ["Margen bruto", `${pct(a.gross / a.revenue * 100)} → ${pct(b.gross / b.revenue * 100)}`, "Beneficio bruto ÷ ingresos"],
    ["Margen neto", `${pct(a.net / a.revenue * 100)} → ${pct(b.net / b.revenue * 100)}`, "Beneficio neto ÷ ingresos"],
    ["Crecimiento del beneficio neto", signed((b.net / a.net - 1) * 100), `${b.year} ÷ ${a.year} − 1`],
    ["Crecimiento del beneficio por acción", signed((b.eps / a.eps - 1) * 100), `US$ ${a.eps.toFixed(2)} → US$ ${b.eps.toFixed(2)}`],
  ];
  return <section className="ve-document-section"><h2>Ratios clave, calculados por Arkez</h2>
    <p className="ve-note">Salen de los estados auditados de {a.year} y {b.year}. La última columna dice cómo se calcula cada uno, para que lo puedas repetir.</p>
    <div className="ve-table-wrap"><table className="ve-ratios"><thead><tr><th scope="col">Ratio</th><th scope="col">Resultado</th><th scope="col">Cómo se calcula</th></tr></thead>
      <tbody>{rows.map(([label, value, how]) => <tr key={label}><th scope="row">{label}</th><td>{value}</td><td>{how}</td></tr>)}</tbody></table></div>
  </section>;
}

function Operating({ data }: { data: Research }) {
  if (!data.operating) return null;
  return <section className="ve-document-section"><h2>{data.operatingTitle ?? "Cifras operativas"}</h2>
    <dl className="ve-operating">{data.operating.map(({ label, value, detail }) => <div key={label}><dt>{label}</dt><dd>{value}</dd><small>{detail}</small></div>)}</dl>
    {data.operatingSource && <p className="ve-note">{data.operatingSource}</p>}
  </section>;
}

function RevenueMix({ data }: { data: Research }) {
  if (!data.revenueMix) return null;
  const total = data.revenueMix.reduce((sum, { value }) => sum + value, 0);
  const money = (n: number) => `US$ ${n.toLocaleString("es-CO", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} M`;
  return <section className="ve-document-section"><h2>De dónde salen sus ingresos</h2>
    <p className="ve-note">Ingresos del 3T 2026: {money(total)}. Cada barra muestra qué parte aporta cada fuente.</p>
    <ul className="ve-mix" role="list">{data.revenueMix.map(({ label, value, detail }) => {
      const share = value / total * 100;
      return <li key={label}><div className="ve-mix-head"><strong>{label}</strong><span>{share.toFixed(0)} % · {money(value)}</span></div>
        <div className="ve-mix-bar" aria-hidden="true"><i style={{ width: `${share}%` }} /></div><small>{detail}</small></li>;
    })}</ul>
  </section>;
}

function Timeline({ data }: { data: Research }) {
  if (!data.timeline) return null;
  return <section className="ve-document-section"><h2>Hitos</h2><ol className="ve-timeline">{data.timeline.map(({ year, event }) => <li key={year + event}><strong>{year}</strong><span>{event}</span></li>)}</ol></section>;
}

function Model({ data }: { data: Research }) {
  const symbols = [Users, Coins, BadgeDollarSign, Layers3];
  return <section className="ve-document-section"><h2>Cómo gana dinero, paso a paso</h2><div className="ve-model">
    <div className="ve-model-core"><Layers3 size={26} /><strong>Plataforma digital</strong></div>
    <ol>{data.model.map(({ title, detail }, i) => {
      const Icon = symbols[i % symbols.length];
      return <li key={title}><Icon size={25} /><div><h3>{title}</h3><p>{detail}</p></div></li>;
    })}</ol>
  </div></section>;
}

function Reading({ data }: { data: Research }) {
  return <section className="ve-document-section"><h2>Fortalezas y riesgos</h2><div className="ve-read">
    <div><h3>Fortalezas observadas</h3><ul>{data.strengths.map((label) => <li key={label}><Check size={18} />{label}</li>)}</ul></div>
    <div><h3>Riesgos para estudiar</h3><ul>{data.risks.map((label) => <li key={label}><CircleAlert size={18} />{label}</li>)}</ul></div>
  </div><div className="ve-conclusion"><h3>Conclusión educativa</h3><p>{data.conclusion}</p></div></section>;
}

export function ResearchResource({ data, id }: { data: Research; id: ResourceId }) {
  const resource = resourceTypes.find((item) => item.id === id)!;
  const full = id === "estudio";
  return <article className="ve-research ve-document">
    <CompanyHero data={data} title={resource.title} />
    <div className="ve-research-body" id="ve-resource-body">
      <nav className="ve-breadcrumb" aria-label={`Recursos de ${data.name}`}><a href={companyPath(data)}>← Recursos de {data.name}</a><span>{resource.title}</span></nav>
      {id === "modelo" ? <p className="ve-export"><a className="ve-download" href="/recursos/archivos/nubank-cuaderno-modelo.pdf" download>Descargar cuaderno de análisis (PDF) <ArrowDownToLine size={17} /></a></p>
        : <ExportActions slug={`${data.slug}-${id}`} />}
      <h2 className="ve-document-title">{resource.title} · {data.name}</h2>
      {id === "ficha" && <Indicators data={data} />}
      {id === "ficha" && <About data={data} />}
      {id === "ficha" && <Profile data={data} />}
      {id === "ficha" && <Timeline data={data} />}
      {id === "informe" && <Operating data={data} />}
      {id === "informe" && <Reading data={data} />}
      {id === "graficos" && <Financials data={data.financials} period="Ejercicios 2024 y 2025" company={data.slug} />}
      {id === "graficos" && <Ratios data={data} />}
      {id === "mapa" && <Markets markets={data.markets} />}
      {id === "modelo" && <Model data={data} />}
      {id === "modelo" && <RevenueMix data={data} />}
      {full && <section className="ve-document-section ve-study">
        <h2>Investiga el caso en tres pasos</h2>
        <p>Hazlo en orden. Cada paso abre la página con los datos que necesitas; anota tu respuesta antes de seguir.</p>
        <ol className="ve-steps">
          <li><h3>Identifica quién paga</h3><p>Separa los ingresos del crédito (intereses) de los de servicios (comisiones). ¿Cuál pesa más?</p><a className="ve-step-link" href={companyPath(data) + "modelo/"}>Abrir el modelo de negocio <ArrowRight size={17} /></a></li>
          <li><h3>Calcula el margen bruto</h3><p>Divide beneficio bruto entre ingresos para 2024 y 2025. Pista: 5.252,9 ÷ 11.517,1 y 6.625,0 ÷ 15.774,7.</p><a className="ve-step-link" href={companyPath(data) + "graficos/"}>Abrir los gráficos financieros <ArrowRight size={17} /></a></li>
          <li><h3>Contrasta los mercados</h3><p>Brasil tiene casi 120 de 143 millones de clientes. Escribe una pregunta sobre qué pasaría si México o Colombia crecen más rápido.</p><a className="ve-step-link" href={companyPath(data) + "mapa/"}>Abrir la presencia regional <ArrowRight size={17} /></a></li>
        </ol>
        <div className="ve-question"><h3>Pregunta de cierre</h3><p>En 2025 el beneficio bruto subió 26 % en dólares, pero el margen bruto bajó. ¿Qué lo explica?</p></div>
        <details className="ve-answer"><summary>Ver la respuesta y compararla con la tuya</summary>
          <p>Los costos directos (intereses pagados por depósitos y pérdidas por créditos impagos) crecieron más rápido que los ingresos. El margen bruto pasó de 45,6 % a 42,0 %. Con una cartera que crece 40 % al año, el banco reserva más dinero para posibles impagos antes de que esos préstamos maduren.</p>
          <div className="ve-table-wrap"><table className="ve-ratios ve-compare"><thead><tr><th scope="col">Año</th><th scope="col">Ingresos</th><th scope="col">Beneficio bruto</th><th scope="col">Margen</th></tr></thead>
            <tbody><tr><th scope="row">2024</th><td>US$ 11.517,1 M</td><td>US$ 5.252,9 M</td><td>45,6 %</td></tr><tr><th scope="row">2025</th><td>US$ 15.774,7 M</td><td>US$ 6.625,0 M</td><td>42,0 %</td></tr></tbody></table></div>
          <p>Siguiente paso: revisa los gastos financieros y las provisiones para pérdidas crediticias en el 20-F (enlace abajo).</p>
        </details>
      </section>}
      <SourceLine data={data} />
    </div>
  </article>;
}
