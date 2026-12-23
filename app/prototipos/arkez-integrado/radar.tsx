import { ArrowUpRight, TriangleAlert } from "lucide-react";
import { Hero, Notice } from "./learn";
import { SectorFlow } from "./sector-flow";
import { BacktestLab, FlowBoard, RotationChart, radarAsOf } from "./radar-client";
import { StrategySimulator } from "./simulator-client";
import { cycleMap, trackers } from "./radar-content";
import { learnHref } from "./routes";
import radarArt from "./mapa/radar.webp";

export function RadarPage() {
  return <main className="lx rx">
    <Hero kicker="Radar Arkez" title={<>Sigue el dinero, <em>no el ruido</em></>} image={radarArt}
      lead="Hacia dónde rota el capital, qué compran los grandes fondos, los congresistas y los directivos, y qué hubiera pasado con una estrategia si la hubieras seguido. Con datos reales y sin recomendaciones.">
      <div className="lx-hero-actions"><a className="lx-btn" href="#laboratorio">Probar una estrategia</a><a className="lx-btn lx-btn-ghost" href="#rastreadores">Rastrear a los grandes</a></div>
    </Hero>
    <nav className="rx-jump container-shell" aria-label="En esta página">
      <a href="#rotacion">Rotación sectorial</a><a href="#liquidez">Flujos y tasas</a><a href="#laboratorio">Laboratorio</a><a href="#simulador">Simulador Plus</a><a href="#rastreadores">Rastreadores</a><a href="#ciclo">Ciclo de tasas</a>
    </nav>
    <section className="lx-band" id="rotacion"><div className="container-shell">
      <p className="lx-kicker">01 · Rotación sectorial</p>
      <h2>¿Hacia qué sectores está rotando el dinero?</h2>
      <p className="lx-sub">Cada punto es un sector del S&amp;P 500 comparado con el índice; toca uno para abrir sus industrias (20 ETF de industria en total). A la derecha, el sector lo hace mejor que el mercado; arriba, esa ventaja está acelerando. Reproduce las últimas 52 semanas y mira cómo giran. Datos semanales al {radarAsOf}.</p>
      <RotationChart />
      <h3 className="sf-title">El mismo movimiento, visto como flujo</h3>
      <SectorFlow />
    </div></section>
    <section className="lx-band lx-band-paper2" id="liquidez"><div className="container-shell">
      <p className="lx-kicker">02 · Liquidez</p>
      <h2>Hacia dónde fluye el dinero: acciones, bonos, oro, bitcoin y sectores</h2>
      <p className="lx-sub">Rendimiento de cada activo en el periodo elegido, junto con las tasas del Tesoro y el dólar. Cuando suben las tasas y el dólar, la liquidez se encarece y los activos de más riesgo suelen sufrir primero.</p>
      <FlowBoard />
    </div></section>
    <section className="lx-band" id="subsectores"><div className="container-shell">
      <p className="lx-kicker">02 · Liquidez por industria</p>
      <h2>Dentro de cada sector: qué industrias reciben más dinero</h2>
      <p className="lx-sub">El mismo cálculo, pero con 20 ETF de industria. Sirve para ver si la subida de un sector la empujan todas sus industrias o solo una: por ejemplo, Tecnología puede subir solo por semiconductores mientras el software se queda atrás.</p>
      <FlowBoard scope="industries" />
    </div></section>
    <section className="lx-band" id="laboratorio"><div className="container-shell">
      <p className="lx-kicker">03 · Laboratorio</p>
      <h2>¿Qué hubiera pasado si…?</h2>
      <p className="lx-sub">Elige un activo, una estrategia y un periodo. La simulación usa cierres semanales reales, cobra 0,1 % por operación y paga a la liquidez la tasa de las letras del Tesoro. Sin trampas: cada decisión usa solo datos que ya existían esa semana.</p>
      <BacktestLab />
      <p className="lx-warning"><TriangleAlert size={18} aria-hidden="true" />Rentabilidades pasadas no garantizan resultados futuros. El laboratorio sirve para entender riesgo y comportamiento, no para elegir qué comprar.</p>
    </div></section>
    <section className="lx-band lx-band-teal sx-band" id="simulador"><div className="container-shell">
      <p className="lx-kicker">Plan Plus · Simulador de estrategias</p>
      <h2>La misma regla, antes y después de costos</h2>
      <p className="lx-sub">Operar más seguido multiplica las comisiones y el deslizamiento. El simulador separa lo que la regla gana en el papel, lo que se va en costos y lo que queda, y te dice cuánta adivinación haría falta para superar a comprar y mantener.</p>
      <p className="sx-badge">Incluido en el plan Plus · abierto mientras la página está en vista previa</p>
      <StrategySimulator />
    </div></section>
    <section className="lx-band lx-band-paper2" id="rastreadores"><div className="container-shell">
      <p className="lx-kicker">04 · Rastreadores</p>
      <h2>Ocho fuentes públicas para seguir a los grandes</h2>
      <p className="lx-sub">Todas son gratuitas o tienen versión gratuita. Lo importante no es el enlace: es saber cuánto retraso tiene cada dato y en qué trampa cae la mayoría.</p>
      <div className="rx-trackers">{trackers.map((t) => <article key={t.id} id={t.id} className="lx-card">
        <div className="lx-card-body">
          <p className="rx-tag">{t.tag}</p>
          <h3>{t.title}</h3>
          <p>{t.what}</p>
          <dl className="rx-facts"><div><dt>Retraso</dt><dd>{t.lag}</dd></div><div><dt>La trampa</dt><dd>{t.trap}</dd></div><div><dt>Cómo usarlo</dt><dd>{t.use}</dd></div></dl>
          <ul className="rx-links" role="list">{t.links.map(([name, href]) => <li key={href}><a href={href} target="_blank" rel="noopener noreferrer">{name} <ArrowUpRight size={14} aria-hidden="true" /></a></li>)}</ul>
        </div>
      </article>)}</div>
    </div></section>
    <section className="lx-band" id="ciclo"><div className="container-shell">
      <p className="lx-kicker">05 · Ciclo de tasas</p>
      <h2>Qué suele favorecer cada fase del ciclo</h2>
      <p className="lx-sub">Es un mapa de tendencias históricas, no una regla. La pregunta clave siempre es por qué se mueven las tasas.</p>
      <div className="lx-table-wrap"><table className="lx-table">
        <thead><tr><th scope="col">Fase</th><th scope="col">Suele favorecer</th><th scope="col">Suele presionar</th></tr></thead>
        <tbody>{cycleMap.map(([phase, up, down]) => <tr key={phase}><th scope="row">{phase}</th><td>{up}</td><td>{down}</td></tr>)}</tbody>
      </table></div>
    </div></section>
    <section className="lx-band lx-band-teal"><div className="container-shell lx-split">
      <div><h2>La versión completa está en la Guía Premium</h2><p>La Parte 8, «Radar del inversionista», desarrolla cada fuente paso a paso: cómo leer un 13F, cómo encontrar la fecha de lock-up en un prospecto, qué hacer antes del vencimiento de una opción, cómo ahorrar en dólares sin pagar de más y los resultados de las estrategias del laboratorio en 10 años.</p></div>
      <div className="lx-hero-actions"><a className="lx-btn" href={learnHref("guia")}>Ver la Guía Premium</a></div>
    </div></section>
    <Notice />
  </main>;
}
