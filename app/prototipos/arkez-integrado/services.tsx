import { ArrowUpRight, Building2, Check, UserRound } from "lucide-react";
import { Hero, Notice } from "./learn";
import { ResearchPlans } from "./research-plans";
import { consultPath, learnHref } from "./routes";
import heroArt from "./mapa/servicios.webp";

// Una sola página de servicios: escalera de valor, a quién sirve y cómo se ve un entregable.
const ladder = [
  { step: "01", title: "Aprende gratis", text: "Diagnóstico de 5 preguntas, bases financieras, mapa de inversiones, Visual Stories y Radar. Sin registro.", href: learnHref("inicio"), cta: "Empezar la ruta" },
  { step: "02", title: "Practica con método", text: "Taller Arkez + Guía Premium de 57 páginas: casos, laboratorio en Excel y 10 años de pruebas históricas.", href: "#planes", cta: "Ver el plan de USD 49" },
  { step: "03", title: "Pide acompañamiento", text: "Consultoría educativa para personas o proyectos de finanzas para empresas, con alcance y precio definidos antes de empezar.", href: "#para-quien", cta: "Ver la consultoría" },
] as const;

const audiences = [
  {
    id: "personas", Icon: UserRound, title: "Para personas",
    lead: "Para quien quiere ordenar sus decisiones financieras con criterio propio.",
    points: [
      "Sesión de diagnóstico: objetivos, plazos, liquidez y tolerancia a pérdidas",
      "Método para comparar productos por costo, riesgo y disponibilidad del dinero",
      "Revisión de una inversión con la checklist de due diligence",
      "Plan de estudio con lecturas de la Biblioteca según tu nivel",
    ],
    note: "Es formación: no te decimos qué comprar ni gestionamos tu dinero.",
    cta: "Pedir consultoría para personas", href: consultPath + "?tipo=personas",
  },
  {
    id: "empresas", Icon: Building2, title: "Para empresas",
    lead: "Para emprendedores y equipos que necesitan entender y proyectar su caja.",
    points: [
      "Flujo de caja y liquidez operativa: cuándo entra y cuándo sale el dinero",
      "Escenarios: qué pasa si un cobro se retrasa o un costo sube",
      "Estructuración de proyectos y modelos de negocio fintech",
      "Formación práctica para equipos con casos de su sector",
    ],
    note: "Entregables: modelo en Excel, informe con supuestos y sesión de cierre.",
    cta: "Pedir consultoría para empresas", href: consultPath + "?tipo=empresas",
  },
] as const;

export function ServicesPage() {
  return <main className="lx">
    <Hero kicker="Servicios Arkez Invest" title={<>Aprende gratis, practica con método <em>y pide ayuda cuando la necesites</em></>} image={heroArt}
      lead="Arkez Invest es educación y consultoría financiera. Todo lo que publicamos se puede usar sin pagar; los planes suman práctica guiada, material premium y acompañamiento.">
      <div className="lx-hero-actions"><a className="lx-btn" href="#planes">Ver planes y precios</a><a className="lx-btn lx-btn-ghost" href={learnHref("inicio")}>Empezar gratis</a></div>
    </Hero>

    <section className="lx-band"><div className="container-shell">
      <h2>Tres escalones, sin saltos</h2>
      <ol className="lx-steps">{ladder.map(({ step, title, text, href, cta }) => <li key={step}><a href={href}>
        <span className="lx-num">{step}</span><strong>{title}</strong><span>{text}</span><span className="lx-link">{cta} <ArrowUpRight size={15} aria-hidden="true" /></span>
      </a></li>)}</ol>
    </div></section>

    <section className="lx-band lx-band-paper2"><div className="container-shell"><ResearchPlans /></div></section>

    <section className="lx-band" id="para-quien"><div className="container-shell">
      <h2>Consultoría: qué recibes según tu caso</h2>
      <div className="lx-audiences">{audiences.map(({ id, Icon, title, lead, points, note, cta, href }) => <article key={id} id={id} className="lx-card">
        <div className="lx-card-body">
          <h3><Icon size={22} aria-hidden="true" /> {title}</h3><p>{lead}</p>
          <ul className="lx-checks">{points.map((point) => <li key={point}><Check size={16} aria-hidden="true" />{point}</li>)}</ul>
          <p className="lx-fine-inline">{note}</p>
          <a className="lx-btn" href={href}>{cta}</a>
        </div>
      </article>)}</div>
    </div></section>

    <section className="lx-band lx-band-maroon"><div className="container-shell lx-split">
      <div><h2>¿Cómo se ve un entregable?</h2><p>El informe de Nubank muestra el formato Research: modelo de negocio, cifras con su fuente, riesgos y preguntas abiertas. Está dentro de la página de Due diligence, junto a la checklist que lo produce.</p></div>
      <div className="lx-hero-actions"><a className="lx-btn" href={learnHref("dd#ejemplo-nubank")}>Ver el ejemplo de Nubank</a></div>
    </div></section>
    <Notice />
  </main>;
}
