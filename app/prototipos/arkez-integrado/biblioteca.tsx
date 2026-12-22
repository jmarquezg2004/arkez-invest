import { ArrowUpRight } from "lucide-react";
import { Hero, Notice } from "./learn";
import { learnHref } from "./routes";
import heroArt from "./mapa/biblioteca.webp";

type Item = { kind: "libro" | "fuente"; title: string; author: string; why: string; href?: string };
type Level = { id: string; level: string; title: string; lead: string; step: { label: string; key: string }; items: Item[] };

// Lecturas ordenadas por nivel y conectadas con el paso de la ruta donde se aplican.
// Sin enlaces de afiliado: los libros se citan por título, autor y año.
const levels: Level[] = [
  {
    id: "nivel-1", level: "Nivel 1", title: "Empezar: dinero, metas y hábitos",
    lead: "Para quien todavía está ordenando su ahorro. Primero el comportamiento, después los productos.",
    step: { label: "Ir a Empieza aquí", key: "inicio" },
    items: [
      { kind: "libro", title: "La psicología del dinero", author: "Morgan Housel · 2020", why: "Por qué el comportamiento pesa más que la técnica. Capítulos cortos, sin fórmulas." },
      { kind: "libro", title: "El hombre más rico de Babilonia", author: "George S. Clason · 1926", why: "Ahorrar una parte fija de cada ingreso, contado como parábolas." },
      { kind: "libro", title: "El pequeño libro para invertir con sentido común", author: "John C. Bogle · 2007", why: "Cómo los costos se comen el rendimiento y qué es un fondo indexado." },
      { kind: "fuente", title: "Investor.gov", author: "SEC de Estados Unidos", why: "Glosario, alertas de fraude y calculadoras oficiales, con sección en español.", href: "https://www.investor.gov/" },
      { kind: "fuente", title: "FINRA BrokerCheck", author: "FINRA · EE. UU.", why: "Comprueba si un bróker o asesor está registrado antes de entregarle dinero.", href: "https://brokercheck.finra.org/" },
    ],
  },
  {
    id: "nivel-2", level: "Nivel 2", title: "Construir una cartera: riesgo y plazos",
    lead: "Cuando ya tienes un fondo de emergencia y quieres entender cómo se combinan los activos.",
    step: { label: "Ir al Mapa de inversiones", key: "mapa" },
    items: [
      { kind: "libro", title: "Un paseo aleatorio por Wall Street", author: "Burton G. Malkiel · 1973", why: "Mercados eficientes, diversificación y por qué es difícil ganarle al índice." },
      { kind: "libro", title: "El inversor inteligente", author: "Benjamin Graham · 1949", why: "Margen de seguridad y la diferencia entre invertir y especular. Mejor la edición comentada por Jason Zweig." },
      { kind: "libro", title: "The Four Pillars of Investing", author: "William J. Bernstein · 2002", why: "Teoría, historia, psicología y negocio de la inversión en un solo libro." },
      { kind: "fuente", title: "Bogleheads Wiki", author: "Comunidad de inversionistas", why: "Carteras de ejemplo, asignación de activos y glosario mantenido por voluntarios.", href: "https://www.bogleheads.org/wiki/Main_Page" },
    ],
  },
  {
    id: "nivel-3", level: "Nivel 3", title: "Analizar empresas",
    lead: "Para leer un informe anual, entender el modelo de negocio y aplicar la due diligence.",
    step: { label: "Ir a Due diligence", key: "dd" },
    items: [
      { kind: "libro", title: "Un paso por delante de Wall Street", author: "Peter Lynch · 1989", why: "Cómo convertir lo que ves en tu vida diaria en una hipótesis que luego verificas." },
      { kind: "libro", title: "Acciones ordinarias y beneficios extraordinarios", author: "Philip A. Fisher · 1958", why: "Las 15 preguntas para evaluar la calidad de un negocio y su gerencia." },
      { kind: "libro", title: "The Little Book of Valuation", author: "Aswath Damodaran · 2011", why: "Valoración por flujos y por múltiplos, explicada con casos." },
      { kind: "fuente", title: "SEC EDGAR", author: "Formularios 10-K, 10-Q, 13F y Form 4", why: "Los documentos originales de las empresas y fondos de Estados Unidos.", href: "https://www.sec.gov/edgar/search/" },
      { kind: "fuente", title: "Damodaran Online", author: "NYU Stern", why: "Datos por sector: márgenes, múltiplos y costo de capital.", href: "https://pages.stern.nyu.edu/~adamodar/" },
    ],
  },
  {
    id: "nivel-4", level: "Nivel 4", title: "Mercados, ciclos y tasas",
    lead: "Para seguir la rotación del dinero, las tasas y las fases del mercado sin perder la perspectiva.",
    step: { label: "Ir al Radar Arkez", key: "radar" },
    items: [
      { kind: "libro", title: "Lo más importante", author: "Howard Marks · 2011", why: "Riesgo, ciclos y pensamiento de segundo nivel." },
      { kind: "libro", title: "Mastering the Market Cycle", author: "Howard Marks · 2018", why: "Cómo reconocer en qué parte del ciclo estamos y qué hacer con esa información." },
      { kind: "libro", title: "Secrets for Profiting in Bull and Bear Markets", author: "Stan Weinstein · 1988", why: "El método de cuatro fases que usa la Guía Premium." },
      { kind: "libro", title: "Principios", author: "Ray Dalio · 2017", why: "Cómo toma decisiones un gestor macro y cómo documenta sus errores." },
      { kind: "fuente", title: "FRED", author: "Reserva Federal de St. Louis", why: "Tasas, inflación, dólar y liquidez con series históricas gratuitas.", href: "https://fred.stlouisfed.org/" },
      { kind: "fuente", title: "Memos de Howard Marks", author: "Oaktree Capital", why: "Cartas públicas sobre ciclos y riesgo desde 1990.", href: "https://www.oaktreecapital.com/insights/memos" },
    ],
  },
  {
    id: "nivel-5", level: "Nivel 5", title: "Finanzas para empresas",
    lead: "Para emprendedores y equipos que gestionan caja, márgenes y proyectos.",
    step: { label: "Ver la consultoría para empresas", key: "planes#empresas" },
    items: [
      { kind: "libro", title: "Inteligencia financiera", author: "Karen Berman y Joe Knight · 2006", why: "Leer estados financieros sin ser contador." },
      { kind: "libro", title: "Principios de finanzas corporativas", author: "Brealey, Myers y Allen", why: "El manual de referencia: valor presente, costo de capital y estructura de deuda." },
      { kind: "libro", title: "La meta", author: "Eliyahu M. Goldratt · 1984", why: "Una novela sobre cuellos de botella y flujo de una operación." },
      { kind: "fuente", title: "FRED", author: "Reserva Federal de St. Louis", why: "Tasas, inflación y tipos de cambio de EE. UU. y Latinoamérica para tus supuestos.", href: "https://fred.stlouisfed.org/" },
    ],
  },
];

export function LibraryPage() {
  return <main className="lx">
    <Hero kicker="Biblioteca Arkez" title={<>Libros y fuentes <em>según tu nivel</em></>} image={heroArt}
      lead="Cinco niveles, del ahorro a las finanzas de empresa. Cada nivel se conecta con el paso de la ruta donde lo aplicas, para que leas lo que necesitas ahora y no todo a la vez.">
      <p className="lx-hero-note">¿No sabes tu nivel? Haz el <a href={learnHref("inicio")}>diagnóstico de 5 preguntas</a>.</p>
    </Hero>
    <section className="lx-band"><div className="container-shell">
      <nav aria-label="Niveles de la biblioteca"><ul className="lx-levels">{levels.map(({ id, level, title }) => <li key={id}><a href={"#" + id}>{level} · {title.split(":")[0]}</a></li>)}</ul></nav>
      {levels.map(({ id, level, title, lead, step, items }) => <section key={id} id={id} className="lx-level" aria-labelledby={id + "-t"}>
        <div className="lx-level-head"><span className="lx-num">{level.slice(-1)}</span><h2 id={id + "-t"}>{title}</h2>
          <a className="lx-btn lx-btn-ghost" href={learnHref(step.key)}>{step.label}</a><p>{lead}</p></div>
        <ul className="lx-books">{items.map(({ kind, title: name, author, why, href }) => <li key={name} className="lx-book" data-kind={kind}>
          <small>{kind === "libro" ? "Libro" : "Fuente gratuita"}</small><strong>{name}</strong>
          <span>{author}<br />{why}</span>
          {href && <a href={href} rel="noopener">Abrir la fuente <ArrowUpRight size={14} aria-hidden="true" /></a>}
        </li>)}</ul>
      </section>)}
      <p className="lx-fine">Arkez no recibe comisión por estas recomendaciones. Lee la edición disponible en tu idioma; los títulos en inglés no tienen traducción reconocida al español o la traducción es difícil de conseguir.</p>
    </div></section>
    <Notice />
  </main>;
}
