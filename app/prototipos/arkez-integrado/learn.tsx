import type { StaticImageData } from "next/image";
import { ArrowUpRight, TriangleAlert } from "lucide-react";
import { families, investments, riskWords } from "./learn-map-data";
import { allyKinds, courses, greatInvestors, shortcuts, startSteps, unboxingLog, unboxingSteps } from "./learn-data";
import { DueDiligenceChecklist, StartQuiz } from "./learn-client";
import { base, learnHref } from "./routes";
import { researchNotice } from "./research-plan-data";
import dueArt from "./mapa/due.webp";
import unboxingArt from "./mapa/unboxing.webp";
import alliesArt from "./mapa/aliados.webp";
import startArt from "@/components/arkez-experience/travesia.webp";
import mapArt from "@/components/arkez-experience/prisma.webp";
import nubankArt from "./visual-stories/nu-story.webp";
import methodArt from "./illustrations/metodologia.webp";

function Art({ image, alt = "", eager = false }: { image: StaticImageData; alt?: string; eager?: boolean }) {
  return <img src={image.src} width={image.width} height={image.height} alt={alt} loading={eager ? "eager" : "lazy"} />;
}

export function Hero({ kicker, title, lead, image, children }: { kicker: string; title: React.ReactNode; lead: string; image: StaticImageData; children?: React.ReactNode }) {
  return <header className="lx-hero">
    <div className="container-shell lx-hero-grid">
      <div><p className="lx-kicker">{kicker}</p><h1>{title}</h1><p className="lx-lead">{lead}</p>{children}</div>
      <figure className="lx-frame"><Art image={image} eager /></figure>
    </div>
  </header>;
}

export const Notice = () => <p className="lx-fine container-shell">{researchNotice}</p>;

export function StartHere() {
  return <main className="lx">
    <Hero kicker="Empieza aquí" title={<>Tu ruta para invertir, <em>paso a paso</em></>} image={startArt}
      lead="Arkez reúne guías, mapas y herramientas. Esta página las ordena: haz el diagnóstico, sigue los siete pasos y vuelve cuando avances.">
      <div className="lx-hero-actions"><a className="lx-btn" href="#cuestionario">Hacer el diagnóstico</a><a className="lx-btn lx-btn-ghost" href={learnHref("mapa")}>Ver las formas de invertir</a></div>
    </Hero>
    <section className="lx-band" aria-labelledby="lx-steps"><div className="container-shell">
      <h2 id="lx-steps">Siete pasos, en orden</h2>
      <ol className="lx-steps">{startSteps.map((s) => <li key={s.n}><a href={learnHref(s.href)}>
        <span className="lx-num">{s.n}</span><strong>{s.title}</strong><span>{s.text}</span><ArrowUpRight size={18} aria-hidden="true" /></a></li>)}</ol>
    </div></section>
    <section className="lx-band lx-band-teal" id="cuestionario" aria-labelledby="lx-quiz-title"><div className="container-shell lx-split">
      <div><p className="lx-kicker">Paso 1 · Diagnóstico</p><h2 id="lx-quiz-title">Cinco preguntas, una ruta</h2>
        <p>Tus respuestas no se guardan ni se envían. El resultado te lleva a las fichas y herramientas que tocan primero.</p></div>
      <StartQuiz />
    </div></section>
    <section className="lx-band" id="base" aria-labelledby="lx-base"><div className="container-shell">
      <p className="lx-kicker">Paso 2 · La base</p><h2 id="lx-base">Antes de invertir: gastos, colchón y deudas</h2>
      <p className="lx-sub">Invertir sin esta base obliga a vender en el peor momento. Son tres tareas y se pueden hacer este mes.</p>
      <ul className="lx-base">
        <li><strong>1. Encuentra tu gasto hormiga</strong><span className="lx-big">USD 5 al día</span>
          <p>Café, domicilios, suscripciones que no usas. Son unos USD 150 al mes. Invertidos 20 años a un 7 % anual supuesto, sumarían cerca de USD 78.000.</p>
          <p className="lx-fine-inline">Revisa tus últimos tres extractos y marca todo lo que no recuerdas haber decidido.</p></li>
        <li><strong>2. Arma tu fondo de emergencia</strong><span className="lx-big">3 a 6 meses</span>
          <p>De gastos esenciales, en una cuenta de ahorro de alto rendimiento o un fondo del mercado monetario: disponible en días y sin caídas fuertes.</p>
          <p className="lx-fine-inline">Si tus ingresos son variables o eres independiente, apunta a 6 meses o más.</p></li>
        <li><strong>3. Ordena tus deudas caras</strong><span className="lx-big">Más de 8 %</span>
          <p>Una deuda que cobra más de lo que esperas ganar invirtiendo va primero. Compara la bola de nieve y la avalancha con tus propios saldos.</p>
          <p><a href={learnHref("calculadoras#deudas")}>Abrir la calculadora de deudas <ArrowUpRight size={15} aria-hidden="true" /></a></p></li>
      </ul>
    </div></section>
    <section className="lx-band lx-band-paper2" id="atajos" aria-labelledby="lx-shortcuts"><div className="container-shell">
      <p className="lx-kicker">Atajos</p><h2 id="lx-shortcuts">Ocho reglas que ahorran años</h2>
      <ol className="lx-shortcuts">{shortcuts.map((s, i) => <li key={s}><span className="lx-num">{i + 1}</span>{s}</li>)}</ol>
    </div></section>
    <section className="lx-band" id="estrategias" aria-labelledby="lx-investors"><div className="container-shell">
      <p className="lx-kicker">Paso 5 · Estrategias</p><h2 id="lx-investors">Cinco formas probadas de invertir</h2>
      <p className="lx-sub">Ninguna es mejor para todos. Elige la que puedes sostener en una caída, o combina dos y escribe tus reglas.</p>
      <div className="lx-table-wrap"><table className="lx-table">
        <thead><tr><th scope="col">Inversionista</th><th scope="col">Estilo</th><th scope="col">Regla central</th><th scope="col">Encaja si tienes</th><th scope="col">No encaja</th></tr></thead>
        <tbody>{greatInvestors.map((g) => <tr key={g.name}><th scope="row">{g.name}</th><td>{g.style}</td><td>{g.rule}</td><td>{g.fits}</td><td>{g.avoid}</td></tr>)}</tbody>
      </table></div>
      <p className="lx-more"><a href={learnHref("guia")}>La Guía Arkez desarrolla cada estrategia con reglas, ejemplos y un plan de 90 días <ArrowUpRight size={15} aria-hidden="true" /></a></p>
    </div></section>
    <Notice />
  </main>;
}

export function InvestmentMap() {
  return <main className="lx">
    <Hero kicker="Formas de invertir · 24 opciones" title={<>Todas las formas de invertir, <em>en una página</em></>} image={mapArt}
      lead="Del CD a los futuros. Cada ficha dice cómo ganas, qué puede salir mal, qué verificar y el primer paso. El riesgo va de 1 (muy bajo) a 5 (muy alto).">
      <nav className="lx-chips" aria-label="Familias de inversión">{families.map((f) => <a key={f.id} href={`#familia-${f.id}`}>{f.name}</a>)}</nav>
    </Hero>
    {families.map((f) => <section key={f.id} id={`familia-${f.id}`} className="lx-band lx-family" data-family={f.id} aria-labelledby={`t-${f.id}`}>
      <div className="container-shell">
        <header className="lx-family-head"><h2 id={`t-${f.id}`}>{f.name}</h2><p>{f.line}</p></header>
        {f.id === "derivados" && <p className="lx-warning"><TriangleAlert size={18} aria-hidden="true" />Riesgo muy alto. Requieren formación específica, práctica en simulador y un plan de pérdidas máximas antes de usar dinero real.</p>}
        <div className="lx-cards">{investments.filter((i) => i.family === f.id).map((i) => <article key={i.id} id={i.id} className="lx-card">
          <figure className="lx-card-art"><Art image={i.image} />{i.advanced && <figcaption>Solo con formación</figcaption>}</figure>
          <div className="lx-card-body">
            <h3>{i.name}</h3>
            <dl className="lx-facts">
              <div><dt>Riesgo</dt><dd><span className="lx-meter" data-level={i.risk} aria-hidden="true"><i /><i /><i /><i /><i /></span>{i.risk} · {riskWords[i.risk]}</dd></div>
              <div><dt>Liquidez</dt><dd>{i.liquidity}</dd></div>
              <div><dt>Horizonte</dt><dd>{i.horizon}</dd></div>
            </dl>
            <p>{i.what}</p>
            <details><summary>Cómo ganas, riesgos y qué verificar</summary>
              <p><strong>Cómo ganas.</strong> {i.earn}</p>
              <p><strong>Qué puede salir mal.</strong></p><ul>{i.risks.map((r) => <li key={r}>{r}</li>)}</ul>
              <p><strong>Qué verificar.</strong> {i.check}</p>
            </details>
            <p className="lx-first"><strong>Primer paso:</strong> {i.first}</p>
          </div>
        </article>)}</div>
        {f.id === "online" && <OnlineCompare />}
      </div>
    </section>)}
    <section className="lx-band lx-band-teal"><div className="container-shell lx-split">
      <div><h2>¿Ya elegiste un tipo?</h2><p>Antes de poner dinero, pasa por la due diligence de seis pasos y prueba con un monto pequeño.</p></div>
      <div className="lx-hero-actions"><a className="lx-btn" href={learnHref("dd")}>Hacer la due diligence</a><a className="lx-btn lx-btn-ghost" href={learnHref("unboxing")}>Ver el formato unboxing</a></div>
    </div></section>
    <Notice />
  </main>;
}

function OnlineCompare() {
  const rows = [
    ["Quién trae al cliente", "Tú, con publicidad, redes o contenido", "El marketplace: millones de compradores ya están ahí"],
    ["Costo principal", "Suscripción mensual, pasarela de pagos y publicidad", "Comisión por venta según categoría y logística"],
    ["Logística", "La organizas tú o un operador", "Puede hacerla la plataforma (FBA, Mercado Envíos Full)"],
    ["Control y datos", "Tuyos: marca, precios y lista de clientes", "De la plataforma: reglas y cuenta pueden cambiar"],
    ["Mejor para", "Marca propia con margen alto", "Validar productos rápido y volumen"],
  ];
  return <div className="lx-online">
    <h3>Tienda propia (Shopify) frente a Amazon y Mercado Libre</h3>
    <div className="lx-table-wrap"><table className="lx-table">
      <thead><tr><th scope="col"></th><th scope="col">Tienda propia</th><th scope="col">Amazon · Mercado Libre</th></tr></thead>
      <tbody>{rows.map(([k, a, b]) => <tr key={k}><th scope="row">{k}</th><td>{a}</td><td>{b}</td></tr>)}</tbody>
    </table></div>
    <p className="lx-fine">Las tarifas cambian por país y categoría: consulta siempre la página oficial de cada plataforma antes de hacer tus cuentas.</p>
  </div>;
}

export function DueDiligencePage() {
  return <main className="lx">
    <Hero kicker="Due diligence" title={<>Verifica antes de invertir, <em>en seis pasos</em></>} image={dueArt}
      lead="La due diligence es la investigación que haces para saber si una inversión es legal, real y razonable: quién la regula, de dónde sale el dinero, quién está detrás y qué dicen los registros oficiales.">
      <p className="lx-hero-note">Marca cada verificación que completes. Nada se guarda ni se envía.</p>
    </Hero>
    <section className="lx-band"><div className="container-shell"><DueDiligenceChecklist /></div></section>
    <section className="lx-band lx-band-paper2" id="ejemplo-nubank"><div className="container-shell lx-split">
      <div><p className="lx-kicker">Ejemplo de entregable</p><h2>Así se ve una due diligence terminada: Nubank</h2>
        <p>Este es el formato del informe Research que recibe quien tiene el plan Plus o pide una consultoría: modelo de negocio, cifras publicadas con su fuente, riesgos y preguntas abiertas. Úsalo como plantilla para tus seis pasos.</p>
        <div className="lx-hero-actions"><a className="lx-btn" href={learnHref("nubank")}>Abrir el informe de Nubank</a><a className="lx-btn lx-btn-ghost" href={learnHref("planes")}>Ver los planes</a></div></div>
      <figure className="lx-frame"><Art image={nubankArt} alt="Isa revisa el modelo de negocio de un banco digital en una historieta de Arkez Visual Stories." /></figure>
    </div></section>
    <section className="lx-band lx-band-maroon"><div className="container-shell lx-split">
      <div><h2>La regla del 5 % mensual</h2><p>Un 5 % mensual compuesto es cerca de 80 % al año. Muy pocos gestores sostienen 20 % anual por una década. Si alguien promete 5 % fijo al mes sin riesgo, el paso 2 ya falló.</p></div>
      <div className="lx-hero-actions"><a className="lx-btn" href={learnHref("unboxing")}>Siguiente: unboxing con monto pequeño</a></div>
    </div></section>
    <Notice />
  </main>;
}

export function UnboxingPage() {
  return <main className="lx">
    <Hero kicker="Unboxing de plataformas · Gratis" title={<>Abre la caja <em>antes de comprometerte</em></>} image={unboxingArt}
      lead="Probamos o documentamos una plataforma de inversión con dinero real y un monto pequeño: cómo se abre la cuenta, cuánto cuesta, cómo rinde y, sobre todo, si se puede retirar.">
      <div className="lx-hero-actions"><a className="lx-btn" href={learnHref("dd")}>Primero, la due diligence</a></div>
    </Hero>
    <section className="lx-band lx-band-paper2"><div className="container-shell">
      <h2>Dos unboxing distintos: qué es gratis y qué cuesta</h2>
      <div className="lx-table-wrap"><table className="lx-table lx-unbox-compare">
        <thead><tr><th scope="col"></th><th scope="col">Unboxing de plataformas (esta página)</th><th scope="col">Unboxing de empresas</th></tr></thead>
        <tbody>
          <tr><th scope="row">Qué es</th><td>Probar un bróker, exchange o app con poco dinero antes de confiarle más.</td><td>Una empresa que cotiza explicada como historia ilustrada (Visual Story): qué vende, cómo gana dinero y qué mirar.</td></tr>
          <tr><th scope="row">Dónde está</th><td>Aprende · después de la due diligence</td><td>Explora · buscador de tickers</td></tr>
          <tr><th scope="row">Precio</th><td><strong>Gratis.</strong> El formato, la bitácora y los unboxing publicados por Arkez.</td><td><strong>La primera es gratis.</strong> Después, 5 créditos (USD 0,50) por empresa, con cualquier plan.</td></tr>
        </tbody>
      </table></div>
      <div className="lx-hero-actions"><a className="lx-btn lx-btn-ghost" href={base + "/explore/#consultar-ticker"}>Ir al unboxing de empresas</a><a className="lx-btn lx-btn-ghost" href={learnHref("planes")}>Ver planes y créditos</a></div>
    </div></section>
    <section className="lx-band"><div className="container-shell">
      <h2>El formato, en cinco partes</h2>
      <ol className="lx-steps lx-steps-5">{unboxingSteps.map((s, i) => <li key={s.title}><div><span className="lx-num">{String(i + 1).padStart(2, "0")}</span><strong>{s.title}</strong><span>{s.text}</span></div></li>)}</ol>
    </div></section>
    <section className="lx-band lx-band-paper2"><div className="container-shell">
      <h2>Bitácora de 30 días</h2>
      <p className="lx-sub">Copia esta tabla y llénala con tus datos. Los unboxing publicados en Arkez seguirán este formato, con capturas y fechas.</p>
      <div className="lx-table-wrap"><table className="lx-table">
        <thead><tr><th scope="col">Momento</th><th scope="col">Qué haces</th><th scope="col">Qué anotas</th></tr></thead>
        <tbody>{unboxingLog.map(([d, a, b]) => <tr key={d}><th scope="row">{d}</th><td>{a}</td><td>{b}</td></tr>)}</tbody>
      </table></div>
      <p className="lx-warning"><TriangleAlert size={18} aria-hidden="true" />Un unboxing muestra una experiencia, no garantiza resultados futuros. Nunca uses más de lo que puedes perder, y no aportes más hasta completar el retiro de prueba.</p>
    </div></section>
    <section className="lx-band lx-band-teal"><div className="container-shell lx-split">
      <div><h2>¿Quieres que hagamos el unboxing de una plataforma?</h2><p>Propón una plataforma o producto. Publicamos solo si pasa los pasos de regulación de la due diligence.</p></div>
      <div className="lx-hero-actions"><a className="lx-btn" href={learnHref("consultoria") + "?tipo=aliado"}>Proponer una plataforma</a></div>
    </div></section>
    <Notice />
  </main>;
}

export function AlliesPage() {
  return <main className="lx">
    <Hero kicker="Aliados y recursos" title={<>Plataformas, cursos y <em>aliados verificados</em></>} image={alliesArt}
      lead="Aquí reunimos los brókers, exchanges, bancos y plataformas de formación que pasan nuestra due diligence, y los cursos que recomendamos para seguir aprendiendo.">
      <div className="lx-hero-actions"><a className="lx-btn" href="#cursos">Ver cursos recomendados</a><a className="lx-btn lx-btn-ghost" href={learnHref("consultoria") + "?tipo=aliado"}>Quiero ser aliado</a></div>
    </Hero>
    <section className="lx-band"><div className="container-shell">
      <h2>Espacios para aliados</h2>
      <p className="lx-sub">Los espacios se publican solo con autorización de Arkez, después de verificar la regulación de cada entidad.</p>
      <div className="lx-slots">{allyKinds.map((k) => <article key={k.title} className="lx-slot"><p className="lx-kicker">Espacio disponible</p><h3>{k.title}</h3><p>{k.text}</p>
        <a href={learnHref("consultoria") + "?tipo=aliado"}>Postular <ArrowUpRight size={15} aria-hidden="true" /></a></article>)}</div>
    </div></section>
    <section className="lx-band lx-band-paper2" id="referidos"><div className="container-shell lx-split">
      <div><p className="lx-kicker">Códigos de referido</p><h2>Abre tu cuenta con un código de Arkez</h2>
        <p>Algunas plataformas dan un beneficio a quien se registra con un código. Arkez puede recibir una comisión por esos registros. Eso no cambia lo que publicamos ni el análisis de cada plataforma.</p></div>
      <div className="lx-referral">
        <div className="lx-qr" role="img" aria-label="Código QR pendiente"><span>QR</span></div>
        <dl><div><dt>Plataforma</dt><dd>Pendiente de publicar</dd></div><div><dt>Código o usuario</dt><dd>Pendiente de publicar</dd></div></dl>
        <p className="lx-fine">Los códigos se publicarán cuando cada plataforma complete la verificación.</p>
      </div>
    </div></section>
    <section className="lx-band" id="cursos"><div className="container-shell">
      <h2>Cursos y plataformas recomendadas</h2>
      <p className="lx-sub">Arkez no da clases: te dirigimos a fuentes serias para profundizar. Ninguno de estos enlaces es patrocinado.</p>
      <div className="lx-courses">{courses.map((c) => <a key={c.href} className="lx-course" href={c.href} target="_blank" rel="noopener noreferrer">
        <span className="lx-kicker">{c.level} · {c.cost}</span><strong>{c.name}</strong><span>{c.by}</span><ArrowUpRight size={18} aria-hidden="true" /></a>)}</div>
    </div></section>
    <p className="lx-fine container-shell">Transparencia: cuando un enlace sea patrocinado o de referido, lo indicaremos junto al enlace. {researchNotice}</p>
  </main>;
}

const methodSteps = [
  { n: "01", title: "Diagnostica", text: "Antes de mirar inversiones, anota tu meta, tu plazo y cuánto aguantarías ver caer tu dinero sin vender.", tool: "Cuestionario de 5 preguntas", href: "inicio#cuestionario",
    isa: "Isa quiere USD 30.000 para la cuota inicial de una casa en 5 años. Si viera su ahorro caer 20 %, se pondría nerviosa." },
  { n: "02", title: "Ordena la base", text: "Gastos claros, un colchón de 3 a 6 meses y fuera las deudas caras. Invertir con deudas al 25 % es correr con el freno puesto.", tool: "Calculadoras de deudas y retiro", href: "calculadoras",
    isa: "Tiene una tarjeta al 24 %. Con el método avalancha la paga en 11 meses y libera USD 380 al mes para su meta." },
  { n: "03", title: "Compara opciones", text: "Cada opción se mira con los mismos cinco lentes: riesgo, liquidez, plazo, costo y quién te protege si algo sale mal.", tool: "Formas de invertir", href: "mapa",
    isa: "Para 5 años descarta cripto y startups: no puede esperar a que se recuperen. Compara cuentas remuneradas, bonos cortos y un fondo indexado." },
  { n: "04", title: "Verifica antes de entrar", text: "Revisa quién regula la plataforma, dónde queda tu dinero y cómo sales. Si una respuesta no aparece por escrito, es una señal.", tool: "Due diligence de 18 pasos", href: "dd",
    isa: "Una app le promete 3 % mensual. En el paso 2 no encuentra regulador ni dirección: la descarta en diez minutos." },
  { n: "05", title: "Prueba en pequeño", text: "Abre la caja con un monto que puedas perder, haz un retiro de prueba y anota todo durante 30 días.", tool: "Unboxing y bitácora", href: "unboxing",
    isa: "Pone USD 100 en el bróker elegido, retira USD 50 y anota cuánto tardó y cuánto le cobraron." },
  { n: "06", title: "Revisa cada trimestre", text: "Compara lo que pasó con lo que esperabas. Ajusta el plan, no por titulares, sino porque cambió tu meta o tu plazo.", tool: "Radar y Monitor", href: "radar",
    isa: "En marzo revisa: aportó lo planeado, los costos fueron los anotados y su meta sigue igual. No toca nada." },
] as const;

const methodRules = [
  ["Primero la salida, después la entrada", "Antes de poner dinero, sabe cómo y cuándo lo puedes sacar."],
  ["Un dato sin fecha ni fuente no es un dato", "Toda cifra en Arkez dice de dónde viene y cuándo se publicó."],
  ["El costo es la única rentabilidad segura", "Lo que no pagas en comisiones se queda contigo todos los años."],
  ["Si no lo puedes explicar, no lo entiendes", "Si no puedes contarle a alguien en dos frases cómo gana dinero, todavía no estás listo."],
  ["Promesa alta, pregunta más alta", "Cuanto más alto el rendimiento prometido, más verificaciones necesita."],
] as const;

export function MethodologyPage() {
  return <main className="lx lx-method">
    <Hero kicker="Metodología Arkez" title={<>Seis pasos para decidir <em>con criterio propio</em></>} image={methodArt}
      lead="Arkez no te dice qué comprar. Te enseña un orden: diagnosticar, ordenar, comparar, verificar, probar y revisar. Cada paso tiene una herramienta del sitio y un ejemplo con el caso de Isa.">
      <div className="lx-hero-actions"><a className="lx-btn" href="#pasos">Ver los seis pasos</a><a className="lx-btn lx-btn-ghost" href={learnHref("inicio#cuestionario")}>Empezar por el diagnóstico</a></div>
    </Hero>
    <section className="lx-band" id="pasos" aria-labelledby="lx-method-steps"><div className="container-shell">
      <h2 id="lx-method-steps">El método, paso a paso</h2>
      <p className="lx-sub">Funciona igual para USD 100 que para USD 100.000. Lo que cambia es cuánto tiempo dedicas a cada paso.</p>
      <ol className="lx-method-steps">{methodSteps.map((s) => <li key={s.n}>
        <span className="lx-num">{s.n}</span>
        <div><h3>{s.title}</h3><p>{s.text}</p>
          <p className="lx-method-isa"><strong>Caso de Isa</strong>{s.isa}</p>
          <a className="lx-method-tool" href={learnHref(s.href)}>{s.tool}<ArrowUpRight size={16} aria-hidden="true" /></a></div>
      </li>)}</ol>
    </div></section>
    <section className="lx-band lx-band-teal" aria-labelledby="lx-method-rules"><div className="container-shell">
      <h2 id="lx-method-rules">Cinco reglas que usamos en todo el sitio</h2>
      <ul className="lx-method-rules">{methodRules.map(([t, b]) => <li key={t}><strong>{t}</strong><span>{b}</span></li>)}</ul>
    </div></section>
    <section className="lx-band lx-band-paper2"><div className="container-shell lx-split">
      <div><h2>Lo que Arkez no hace</h2>
        <p>No recomienda comprar, vender ni mantener ninguna inversión, no da precios objetivo y no administra dinero. Enseñamos a hacer las preguntas; la decisión, y la responsabilidad, son tuyas. Para una decisión personal, consulta a un asesor registrado en tu país.</p></div>
      <div className="lx-hero-actions"><a className="lx-btn" href={learnHref("consultoria")}>Formación para tu equipo</a><a className="lx-btn lx-btn-ghost" href={learnHref("planes")}>Ver planes</a></div>
    </div></section>
    <Notice />
  </main>;
}
