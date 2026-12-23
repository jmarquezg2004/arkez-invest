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
        <OddityModelDetail />
      </> : <>
        <section className="ve-document-section ve-about"><h2>Qué es ODDITY</h2><p>ODDITY Tech es una empresa israelí de belleza y bienestar que vende solo por internet, directo al consumidor: no vende a distribuidores ni tiendas. Usa datos y algoritmos para recomendar productos a más de 70 millones de usuarios. Cotiza en el Nasdaq con el símbolo ODD.</p><p>Tiene tres marcas: IL MAKIAGE (maquillaje), SpoiledChild (cuidado de piel y cabello) y METHODIQ (dermatología digital con médicos, lanzada recientemente).</p></section>
        <section className="ve-document-section"><h2>Las ganancias cayeron más que las ventas</h2><p>El costo de los ingresos subió un 12,6 % mientras los ingresos netos bajaron un 2,0 %. El ahorro en gastos de venta y administración compensó parte de la caída del beneficio bruto.</p></section>
        <section className="ve-stats"><h2>Comparación del trimestre</h2><table aria-label="Resultados de ODDITY en 2025 y 2026"><thead><tr><th scope="col">Indicador</th><th scope="col">3T 2025</th><th scope="col">3T 2026</th></tr></thead><tbody>
          {[["Ingresos netos","US$147,9 M","US$145,0 M"],["Margen bruto","71,6 %","67,4 %"],["Beneficio neto","US$17,7 M","US$11,2 M"]].map(([label, before, after]) => <tr key={label}><th scope="row">{label}</th><td>{before}</td><td>{after}</td></tr>)}
        </tbody></table></section>
        <Financials company="oddity" period="Tercer trimestre de 2025 y 2026" epsKind="diluido" data={[
          { year: "3T 2025", revenue: 147.902, gross: 105.886, net: 17.745, eps: .28 },
          { year: "3T 2026", revenue: 144.981, gross: 97.680, net: 11.195, eps: .23 },
        ]} />
        <OddityDeepDive />
        <section className="ve-document-section"><h2>Continúa con el modelo de negocio</h2><p>Revisa quién paga a ODDITY, qué vende cada marca y qué servicios contrata.</p><a className="ai-library-link" href={oddity + "modelo/"}>Ver modelo de negocio <ArrowUpRight size={16} /></a></section>
      </>}
      <p className="ve-source"><a href={oddSource}>Resultados de ODDITY · SEC <ArrowUpRight size={16} /></a><span>Trimestre cerrado el 30 de septiembre de 2026.</span></p>
    </div>
  </article>;
}


const oddRatios = [
  ["Ingresos netos", "−2,0 %", "US$ 144,98 M ÷ US$ 147,90 M − 1"],
  ["Margen bruto", "71,6 % → 67,4 %", "Beneficio bruto ÷ ingresos"],
  ["Margen operativo", "11,7 % → 7,0 %", "Beneficio operativo ÷ ingresos"],
  ["Margen neto", "12,0 % → 7,7 %", "Beneficio neto ÷ ingresos"],
  ["Margen EBITDA ajustado", "19,5 % → 15,2 %", "EBITDA ajustado ÷ ingresos (cálculo de Arkez)"],
  ["Beneficio neto", "−36,9 %", "US$ 11,2 M ÷ US$ 17,7 M − 1"],
  ["Beneficio por acción diluido", "−17,9 %", "US$ 0,28 → US$ 0,23"],
  ["Acciones diluidas", "−23,0 %", "62,7 M → 48,2 M: efecto de las recompras"],
] as const;

const oddFigures = [
  ["Caja e inversiones", "US$ 560,7 M", "30 sep 2026 · eran US$ 776,0 M en dic 2025"],
  ["Nota canjeable (deuda)", "US$ 538,0 M", "Largo plazo · 30 sep 2026"],
  ["Inventario", "US$ 157,5 M", "+16,5 % frente a dic 2025"],
  ["Flujo de caja operativo", "US$ 4,9 M", "Nueve meses 2026 · fue US$ 92,5 M en 2025"],
  ["Flujo de caja libre", "US$ 2,5 M", "Nueve meses 2026 · fue US$ 89,6 M en 2025"],
  ["Recompra de acciones", "US$ 162,8 M", "Nueve meses 2026 · quedan ~US$ 86 M del plan de US$ 200 M"],
  ["Ventas online propias", "96 %", "US$ 138,7 M del 3T 2026"],
  ["Líneas de crédito", "US$ 350 M", "Sin usar"],
] as const;

function OddityDeepDive() {
  return <>
    <section className="ve-document-section"><h2>Ratios del trimestre, calculados por Arkez</h2>
      <p className="ve-note">Tercer trimestre de 2025 frente al de 2026, con las cifras del comunicado presentado a la SEC. La última columna dice cómo se calcula.</p>
      <div className="ve-table-wrap"><table className="ve-ratios"><thead><tr><th scope="col">Ratio</th><th scope="col">Resultado</th><th scope="col">Cómo se calcula</th></tr></thead>
        <tbody>{oddRatios.map(([a, b, c]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td><td>{c}</td></tr>)}</tbody></table></div>
    </section>
    <section className="ve-document-section"><h2>Nueve meses: el año completo se ve peor que el trimestre</h2>
      <div className="ve-table-wrap"><table className="ve-ratios ve-compare"><thead><tr><th scope="col">Enero a septiembre</th><th scope="col">2025</th><th scope="col">2026</th></tr></thead><tbody>
        {[["Ingresos netos", "US$ 657,1 M", "US$ 523,4 M (−20,3 %)"], ["Beneficio operativo", "US$ 117,1 M", "−US$ 16,7 M (pérdida)"], ["Beneficio neto", "US$ 104,9 M", "US$ 2,7 M"], ["Beneficio por acción diluido", "US$ 1,70", "US$ 0,05"], ["EBITDA ajustado", "US$ 150,8 M", "US$ 27,9 M"]].map(([a, b, c]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td><td>{c}</td></tr>)}
      </tbody></table></div>
      <p>El tercer trimestre fue «una mejora sustancial frente al segundo», según la empresa, pero en el acumulado del año casi todo el beneficio desapareció. Parte del beneficio neto viene de ingresos financieros (US$ 28,7 M en nueve meses), no de vender productos.</p>
    </section>
    <section className="ve-document-section"><h2>Caja, deuda y recompras</h2>
      <dl className="ve-operating">{oddFigures.map(([a, b, c]) => <div key={a}><dt>{a}</dt><dd>{b}</dd><small>{c}</small></div>)}</dl>
    </section>
    <section className="ve-document-section"><h2>Qué espera la empresa</h2>
      <ul>
        <li><strong>Año 2026:</strong> ingresos un 18,5 % menores que en 2025 y EBITDA ajustado de US$ 32 M a US$ 34 M (subió la previsión desde −19,0 % y US$ 30-32 M).</li>
        <li><strong>4T 2026:</strong> ingresos entre 10 % y 11 % menores y EBITDA ajustado de US$ 4 M a US$ 6 M.</li>
        <li><strong>Causa que menciona:</strong> la «dislocación» de la cuenta de IL MAKIAGE con su mayor socio de publicidad y cambios en los algoritmos de puja de las plataformas, que encarecieron conseguir clientes.</li>
      </ul>
      <p className="ve-note">Son previsiones de la propia empresa, no de Arkez, y pueden no cumplirse.</p>
    </section>
    <section className="ve-document-section"><h2>Fortalezas y riesgos</h2><div className="ve-read">
      <div><h3>Fortalezas observadas</h3><ul>
        <li>Margen bruto todavía alto: 67,4 % (cada US$ 100 vendidos dejan US$ 67 antes de gastos)</li>
        <li>SpoiledChild crece: la empresa espera +35 % y cerca de US$ 350 M en 2026</li>
        <li>US$ 560,7 M en caja e inversiones y US$ 350 M en líneas de crédito sin usar</li>
        <li>Superó su propia previsión del trimestre: EBITDA ajustado de US$ 22 M frente a US$ 18-20 M</li>
      </ul></div>
      <div><h3>Riesgos para estudiar</h3><ul>
        <li>Dependencia de la publicidad digital: un problema con un solo socio publicitario hundió las ventas de IL MAKIAGE</li>
        <li>Caja que se usa rápido: bajó US$ 215 M en nueve meses por recompras y menor flujo operativo</li>
        <li>Deuda de US$ 538 M en notas canjeables frente a un patrimonio de US$ 258 M</li>
        <li>METHODIQ planea terapias inyectables con receta en 2027: terreno regulado y sujeto a cambios de la FDA y el HHS</li>
      </ul></div>
    </div><div className="ve-conclusion"><h3>Conclusión educativa</h3><p>ODDITY demuestra un riesgo que no aparece en el margen bruto: cuando una empresa consigue casi todos sus clientes por anuncios en pocas plataformas, un cambio en esas plataformas puede borrar el beneficio de un año. Antes de mirar el precio, la pregunta es si SpoiledChild y METHODIQ pueden compensar a IL MAKIAGE sin depender del mismo canal.</p></div></section>
  </>;
}

function OddityModelDetail() {
  return <>
    <section className="ve-document-section"><h2>De dónde sale cada dólar</h2>
      <div className="ve-table-wrap"><table className="ve-ratios ve-compare"><thead><tr><th scope="col">Canal · 3T</th><th scope="col">2025</th><th scope="col">2026</th></tr></thead><tbody>
        <tr><th scope="row">Webs propias (directo al consumidor)</th><td>US$ 140,5 M · 95 %</td><td>US$ 138,7 M · 96 %</td></tr>
        <tr><th scope="row">Otros (tiendas en Israel y afiliados)</th><td>US$ 7,4 M · 5 %</td><td>US$ 6,3 M · 4 %</td></tr>
      </tbody></table></div>
      <p className="ve-note">La empresa no publica ventas por marca. Lo que dice de cada una:</p>
      <dl className="ve-operating">
        <div><dt>IL MAKIAGE</dt><dd>En ajuste</dd><small>Problema con su mayor socio publicitario; la empresa espera «un camino a la normalización»</small></div>
        <div><dt>SpoiledChild</dt><dd>≈ US$ 350 M</dd><small>Ventas esperadas en 2026, +35 % frente a 2025</small></div>
        <div><dt>METHODIQ</dt><dd>Creciendo</dd><small>Primer año por encima del de SpoiledChild; en 2027 planea terapias con receta</small></div>
      </dl>
    </section>
    <section className="ve-document-section"><h2>Por qué este modelo gana y por qué es frágil</h2>
      <ul>
        <li><strong>Gana:</strong> al vender sin intermediarios se queda con todo el margen: 67,4 % bruto, muy por encima de una marca que vende en tiendas.</li>
        <li><strong>Frágil:</strong> conseguir cada cliente cuesta publicidad. Si el anuncio se encarece o deja de mostrarse, las ventas caen enseguida: eso pasó en 2026.</li>
        <li><strong>Pregunta para seguir:</strong> ¿qué parte de los ingresos viene de clientes que repiten sin necesitar un anuncio nuevo? La empresa no publica esa cifra.</li>
      </ul>
    </section>
  </>;
}
