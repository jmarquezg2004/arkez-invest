import { ArrowUpRight, Building2, Check, Gift, UserRound } from "lucide-react";
import { Hero, Notice } from "./learn";
import { ResearchPlans } from "./research-plans";
import { consultPath, learnHref, researchAccountPath } from "./routes";
import { alwaysFree, creditPrices, creditRules, creditValue, includedPaid } from "./plans-data";
import heroArt from "./mapa/servicios.webp";

const tiers = [
  { title: "Siempre gratis", sub: "Sin cuenta y sin créditos", items: alwaysFree },
  { title: "Incluido en Básico y Plus", sub: "Ya está hecho: no gasta créditos", items: includedPaid },
] as const;

// Minutos: lectura a ~200 palabras por minuto más el ejercicio de cada parte.
const syllabus: [string, number, string][] = [
  ["Tu punto de partida", 20, "Caja, colchón y cuánta caída aguantas sin vender."],
  ["Cinco conceptos que lo explican todo", 20, "Interés compuesto, inflación, riesgo, costos y liquidez."],
  ["El mapa de instrumentos", 15, "25 formas de invertir comparadas en una tabla."],
  ["Cinco grandes inversionistas", 25, "Buffett, Bogle, Dalio, Graham y Lynch: qué regla te sirve."],
  ["Construye tu estrategia", 30, "Siete carteras modelo, núcleo y satélite, tu política escrita."],
  ["Estrategias en práctica", 30, "Aportes, rebalanceo, CDs, ingresos, 401(k), IRA y ETF irlandeses."],
  ["El método Arkez", 35, "Tendencia, momento y gestión del riesgo con reglas."],
  ["Radar del inversionista", 40, "Rotación sectorial, tasas, liquidez y seguimiento de los grandes."],
  ["Verifica antes de invertir", 20, "Due diligence, la prueba del 5 % mensual y la prueba piloto."],
  ["Plan de 90 días y plantillas", 30, "Qué haces cada semana durante tres meses."],
];

export function PlansPage() {
  return <main className="lx">
    <Hero kicker="Planes Arkez Invest" title={<>Aprende gratis y <em>usa créditos solo para lo que se hace a tu medida</em></>} image={heroArt}
      lead="Tres planes como los de una app: Gratis, Básico de USD 20 y Plus de USD 49. Cada crédito vale USD 0,10 y sabes de antemano cuánto cuesta cada cosa.">
      <div className="lx-hero-actions"><a className="lx-btn" href="#planes">Comparar planes</a><a className="lx-btn lx-btn-ghost" href="#creditos">Qué cuesta cada cosa</a></div>
    </Hero>

    <section className="lx-band lx-band-paper2"><div className="container-shell"><ResearchPlans /></div></section>

    <section className="lx-band" id="creditos"><div className="container-shell">
      <h2>Qué es gratis, qué está incluido y qué cuesta créditos</h2>
      <p className="lx-lead-inline">La regla: lo que ya está publicado no se cobra. Solo cuesta créditos lo que se produce para ti, porque usa IA o tiempo de una persona. {creditValue}.</p>
      <div className="lx-credit-grid">
        {tiers.map(({ title, sub, items }) => <article key={title} className="lx-card"><div className="lx-card-body">
          <h3>{title}</h3><p className="lx-fine-inline">{sub}</p>
          <ul className="lx-checks">{items.map((item) => <li key={item}><Check size={16} aria-hidden="true" />{item}</li>)}</ul>
        </div></article>)}
        <article className="lx-card lx-credit-table"><div className="lx-card-body">
          <h3>A pedido, con créditos</h3><p className="lx-fine-inline">Se produce para ti</p>
          <div className="lx-table-wrap"><table>
            <thead><tr><th scope="col">Qué pides</th><th scope="col">Créditos</th><th scope="col">USD</th></tr></thead>
            <tbody>{creditPrices.map(({ item, credits, note }) => <tr key={item}>
              <th scope="row">{item}{note && <small>{note}</small>}</th><td>{credits}</td><td>{(credits / 10).toFixed(credits % 10 ? 2 : 0).replace(".", ",")}</td>
            </tr>)}</tbody>
          </table></div>
        </div></article>
      </div>
    </div></section>

    <section className="lx-band lx-band-paper2" id="temario"><div className="container-shell">
      <h2>Temario de la Guía Premium (plan Plus)</h2>
      <p className="lx-lead-inline">Diez partes, 61 páginas. El tiempo incluye leer y completar la ficha de cada parte en el cuaderno de trabajo.</p>
      <ol className="lx-syllabus">{syllabus.map(([title, minutes, what], index) => <li key={title}>
        <span className="lx-num">{index + 1}</span><div><strong>{title}</strong><p>{what}</p></div><span className="lx-time">{minutes} min</span>
      </li>)}</ol>
      <p className="lx-fine-inline">Total aproximado: {(Math.round(syllabus.reduce((sum, [, minutes]) => sum + minutes, 0) / 60 * 2) / 2).toLocaleString("es-CO")} horas. Recomendado: una parte por semana, junto con el Laboratorio Arkez en Excel.</p>
    </div></section>

    <section className="lx-band"><div className="container-shell">
      <h2>Reglas de los créditos</h2>
      <ul className="lx-rules">{creditRules.map(({ title, text }) => <li key={title}><Gift size={20} aria-hidden="true" /><div><strong>{title}</strong><p>{text}</p></div></li>)}</ul>
      <p className="lx-fine-inline">Los 20 créditos del plan Gratis se renuevan cada mes y no se acumulan.</p>
    </div></section>

    <section className="lx-band" id="acompanamiento"><div className="container-shell">
      <h2>Acompañamiento</h2>
      <div className="lx-audiences">
        <article id="personas" className="lx-card"><div className="lx-card-body">
          <h3><UserRound size={22} aria-hidden="true" /> Para personas: sesión en vivo</h3>
          <p>30 minutos para resolver tus dudas con método. Cuesta 120 créditos; el plan Plus trae una incluida cada mes y en el Básico es opcional: máximo una al mes, pagada con créditos.</p>
          <ul className="lx-checks">
            {["Diagnóstico de objetivos, plazos y liquidez", "Cómo comparar productos por costo, riesgo y disponibilidad", "Revisión de tu due diligence con la checklist", "Rutina de estudio y seguimiento con lecturas de la Biblioteca"].map((p) => <li key={p}><Check size={16} aria-hidden="true" />{p}</li>)}
          </ul>
          <p className="lx-fine-inline">Es formación: no te decimos qué comprar ni gestionamos tu dinero.</p>
          <a className="lx-btn" href={researchAccountPath + "?pedido=sesion"}>Reservar desde mi cuenta</a>
        </div></article>
        <article id="empresas" className="lx-card"><div className="lx-card-body">
          <h3><Building2 size={22} aria-hidden="true" /> Para empresas: proyecto por cotización</h3>
          <p>Para emprendedores y equipos que necesitan entender y proyectar su caja. Va por fuera de los créditos porque cada alcance es distinto.</p>
          <ul className="lx-checks">
            {["Flujo de caja y liquidez operativa", "Escenarios: qué pasa si un cobro se retrasa o un costo sube", "Estructuración de proyectos y modelos fintech", "Formación práctica para equipos"].map((p) => <li key={p}><Check size={16} aria-hidden="true" />{p}</li>)}
          </ul>
          <p className="lx-fine-inline">Entregables: modelo en Excel, informe con supuestos y sesión de cierre.</p>
          <a className="lx-btn" href={consultPath + "?tipo=empresas"}>Solicitar una cotización</a>
        </div></article>
      </div>
    </div></section>

    <section className="lx-band lx-band-maroon"><div className="container-shell lx-split">
      <div><h2>¿Cómo se ve un informe Research?</h2><p>El ejemplo de Nubank muestra el formato: modelo de negocio, cifras con su fuente, riesgos y preguntas abiertas. Lo puedes leer completo sin pagar.</p></div>
      <div className="lx-hero-actions"><a className="lx-btn" href={learnHref("research")}>Ir a Research <ArrowUpRight size={16} aria-hidden="true" /></a></div>
    </div></section>
    <Notice />
  </main>;
}
