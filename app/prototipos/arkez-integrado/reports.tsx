import { ArrowDownToLine, ArrowUpRight, FileChartColumn, Network } from "lucide-react";
import { Financials } from "@/arkez-visual-engine/components/financials";
import { ArtImage } from "@/arkez-visual-engine/components/art";
import { ExportActions } from "@/arkez-visual-engine/renderers/exports";
import { ResearchWorkshop } from "./research-workshop";
import { MarketLookup } from "./market-lookup";
import { base, foundationsPath, oddityStoryPath, visualStoriesPath } from "./routes";

const oddity = base + "/research/oddity/";
const oddSource = "https://www.sec.gov/Archives/edgar/data/1907085/000110465926125812/tm2629351d1_ex99-1.htm";
const oddReports = [
  { name: "Informe empresarial", detail: "Resultados y margen · 3T 2026", href: oddity + "informe/", art: "report", Icon: FileChartColumn },
  { name: "Modelo de negocio", detail: "Marcas, ingresos y proveedores", href: oddity + "modelo/", art: "chain", Icon: Network },
] as const;

const researchOffer = [
  ["Informes del catálogo", "Incluidos en Básico y Plus"],
  ["Modelos en Excel publicados", "Incluidos en Básico y Plus"],
  ["Due diligence a pedido", "40 créditos"],
  ["Revisión de tu due diligence", "60 créditos"],
  ["Unboxing de una empresa nueva", "5 créditos"],
  ["Ejemplo completo: Nubank", "Gratis"],
] as const;

const thesis = [
  ["Tesis", "¿Por qué crees que esta inversión vale más de lo que hoy cuesta, en una frase?", "La empresa X crece 20 % al año en pagos digitales y su valoración no lo refleja."],
  ["Datos que la sostienen", "¿Qué tres cifras de fuentes oficiales lo respaldan?", "Ingresos del 10-K, margen operativo de los últimos 3 años y clientes activos."],
  ["Riesgo principal", "¿Qué tendría que pasar para que pierdas dinero?", "Un competidor baja precios y el margen cae por debajo del 15 %."],
  ["Tamaño de la posición", "¿Cuánto pones y cuánto aceptas perder si te equivocas?", "4 % de la cartera; acepto perderlo completo sin cambiar mis planes."],
  ["Condición de salida", "¿Qué dato o precio te haría vender, escrito hoy?", "Dos trimestres seguidos con ingresos estancados, o si la tesis deja de cumplirse."],
  ["Qué me haría cambiar de opinión", "¿Qué información nueva te diría que estabas equivocado?", "Que el crecimiento venga de un solo cliente o de un subsidio temporal."],
] as const;

function ThesisTemplate() {
  return <section className="ai-research-offer ai-thesis" id="tesis" aria-labelledby="thesis-title">
    <h2 id="thesis-title">Plantilla de tesis: escríbela antes de invertir</h2>
    <p>Si no puedes llenar las seis casillas, todavía no entiendes la inversión. La columna de ejemplo es ficticia y sirve solo para ver el nivel de detalle.</p>
    <div className="lx-table-wrap"><table className="ai-thesis-table">
      <thead><tr><th scope="col">Casilla</th><th scope="col">Pregunta</th><th scope="col">Ejemplo ficticio</th></tr></thead>
      <tbody>{thesis.map(([name, question, example]) => <tr key={name}><th scope="row">{name}</th><td>{question}</td><td>{example}</td></tr>)}</tbody>
    </table></div>
    <p className="ai-plan-link">Las «ideas» que publican otros usuarios en redes o en TradingView son opiniones sin verificar: pásalas por esta plantilla antes de tomarlas en serio. Esta plantilla es educativa y no es una recomendación.</p>
  </section>;
}

export function ReportLibrary({ companyOnly = false }: { companyOnly?: boolean }) {
  return <div className="ve ai-library">
    <section className="ve-explore-hero ai-library-hero">
      <ArtImage art={companyOnly ? "report" : "study"} eager />
      <div><p className="ve-kicker">Arkez Research</p>
        <h1>{companyOnly ? "ODDITY Tech · ODD" : "Research: análisis a fondo"}</h1>
        <p>{companyOnly ? "Entiende cómo vende ODDITY, quién le paga y qué pasó con sus márgenes." : "Informes completos, modelos en Excel y análisis a pedido. El catálogo viene incluido en los planes Básico y Plus; lo que pides a tu medida usa créditos."}</p>
        <a className="ve-cta" href={companyOnly ? oddityStoryPath : visualStoriesPath}>{companyOnly ? "Leer ODDITY en cuatro viñetas" : "Abrir Arkez Visual Stories"} <ArrowUpRight size={18} aria-hidden="true" /></a>
        {!companyOnly && <p><a className="ai-library-link" href={foundationsPath}>Leer la guía gratuita de bases financieras <ArrowUpRight size={16} aria-hidden="true" /></a></p>}
      </div>
    </section>
    <div className="container-shell ai-library-body">
      {!companyOnly && <MarketLookup />}
      {!companyOnly && <><ResearchWorkshop />
        <section className="ai-research-offer" aria-labelledby="research-offer-title"><h2 id="research-offer-title">Qué incluye Research</h2>
          <ul>{researchOffer.map(([name, detail]) => <li key={name}><strong>{name}</strong><span>{detail}</span></li>)}</ul>
          <p className="ai-plan-link">1 crédito = USD 0,10. <a href={base + "/planes/#creditos"}>Ver todos los precios en créditos <ArrowUpRight size={15} aria-hidden="true" /></a></p>
        </section><ThesisTemplate /></>}
      {!companyOnly && <section className="ve-shelf"><header><h2>Nubank</h2></header><ul className="ve-track" role="list"><li className="ve-cover" data-palette="purple">
        <ArtImage art="bank" /><a className="ve-cover-open" href={base + "/explore/nubank/"}><span>NU</span><strong>Informe de ejemplo: Nubank</strong><small>Así se ve una due diligence Research</small><ArrowUpRight size={19} /></a>
      </li></ul></section>}
      <section className="ve-shelf"><header><h2>{companyOnly ? "Recursos de ODDITY" : "ODDITY Tech"}</h2>{!companyOnly && <a className="ai-library-link" href={oddity}>Ver caso ODDITY <ArrowUpRight size={16} /></a>}</header>
        <ul className="ve-track" role="list">{oddReports.map(({ name, detail, href, art, Icon }) => <li key={href} className="ve-cover" data-palette="gold">
          <ArtImage art={art} /><a className="ve-cover-open" href={href}><span><Icon size={14} /> ODD</span><strong>{name}</strong><small>{detail}</small><ArrowUpRight size={19} /></a>
        </li>)}</ul>
      </section>
    </div>
  </div>;
}

export function OddityReport({ model = false }: { model?: boolean }) {
  const title = model ? "Modelo de negocio de ODDITY" : "Informe empresarial de ODDITY";
  return <article className="ve ve-research ve-document">
    <div className="ve-company-hero"><ArtImage art="report" eager /><div className="ve-company-intro"><p className="ve-kicker">Arkez Research · NASDAQ: ODD</p><h1>{title}</h1><p>Resultados históricos del tercer trimestre de 2026.</p></div></div>
    <div className="ve-research-body" id="ve-resource-body">
      <nav className="ve-breadcrumb" aria-label="Recursos de ODDITY"><a href={oddity}>← Recursos de ODDITY</a></nav>
      {model ? <p className="ve-export"><a className="ve-download" href="/recursos/archivos/oddity-cuaderno-modelo.pdf" download>Descargar cuaderno de análisis (PDF) <ArrowDownToLine size={17} /></a></p>
        : <ExportActions slug="oddity-informe" />}
      {model ? <>
        <section className="ve-document-section"><h2>Quién paga y por qué</h2><p>ODDITY vende maquillaje, cuidado personal y servicios de dermatología digital al consumidor. En el 3T de 2026, sus propias webs aportaron US$138,7 M, el 95,7 % de sus ingresos netos.</p>
          <div className="ve-model"><ol>{[["Atracción","Publicidad y redes"],["Elección","Recomendaciones en la web"],["Compra","El cliente paga a ODDITY"],["Entrega","Transporte y recompra"]].map(([label, text]) => <li key={label}><h3>{label}</h3><p>{text}</p></li>)}</ol></div>
        </section>
        <section className="ve-document-section"><h2>Marcas y proveedores</h2><ul><li><strong>IL MAKIAGE:</strong> maquillaje.</li><li><strong>SpoiledChild:</strong> cuidado de la piel y del cabello.</li><li><strong>METHODIQ:</strong> dermatología digital.</li></ul><p>Las marcas mencionan UPS, FedEx y DHL para ciertos envíos o devoluciones. ODDITY también contrata fabricación y compra ingredientes y envases a terceros.</p>
          <p className="ve-source"><a href="https://www.ilmakiage.com/us-es/faq/">Envíos de IL MAKIAGE</a><a href="https://www.spoiledchild.com/faq">Envíos de SpoiledChild</a></p>
        </section>
      </> : <>
        <section className="ve-document-section"><h2>Las ganancias cayeron más que las ventas</h2><p>El costo de los ingresos subió un 12,6 % mientras los ingresos netos bajaron un 2,0 %. El ahorro en gastos de venta y administración compensó parte de la caída del beneficio bruto.</p></section>
        <section className="ve-stats"><h2>Comparación del trimestre</h2><table aria-label="Resultados de ODDITY en 2025 y 2026"><thead><tr><th scope="col">Indicador</th><th scope="col">3T 2025</th><th scope="col">3T 2026</th></tr></thead><tbody>
          {[["Ingresos netos","US$147,9 M","US$145,0 M"],["Margen bruto","71,6 %","67,4 %"],["Beneficio neto","US$17,7 M","US$11,2 M"]].map(([label, before, after]) => <tr key={label}><th scope="row">{label}</th><td>{before}</td><td>{after}</td></tr>)}
        </tbody></table></section>
        <Financials company="oddity" period="Tercer trimestre de 2025 y 2026" epsKind="diluido" data={[
          { year: "3T 2025", revenue: 147.902, gross: 105.886, net: 17.745, eps: .28 },
          { year: "3T 2026", revenue: 144.981, gross: 97.680, net: 11.195, eps: .23 },
        ]} />
        <section className="ve-document-section"><h2>Continúa con el modelo de negocio</h2><p>Revisa quién paga a ODDITY, qué vende cada marca y qué servicios contrata.</p><a className="ai-library-link" href={oddity + "modelo/"}>Ver modelo de negocio <ArrowUpRight size={16} /></a></section>
      </>}
      <p className="ve-source"><a href={oddSource}>Resultados de ODDITY · SEC <ArrowUpRight size={16} /></a><span>Trimestre cerrado el 30 de septiembre de 2026.</span></p>
    </div>
  </article>;
}
