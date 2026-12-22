import { BookOpenText, Check, Coins, Landmark, LineChart, MessageCircleQuestion, ScanSearch, ShieldCheck } from "lucide-react";
import { Hero, Notice } from "./learn";
import { learnHref, researchAccountPath } from "./routes";
import heroArt from "./mapa/plataformas.webp";

const explains = [
  { Icon: Coins, title: "Cómo comprar y vender", text: "Tipos de orden, cuándo se ejecuta, qué pasa si el precio se mueve y cómo revisar lo que pagaste." },
  { Icon: LineChart, title: "Todas sus herramientas", text: "Gráficos, alertas, filtros, watchlists y reportes: qué hace cada botón y cuándo te sirve." },
  { Icon: BookOpenText, title: "Sus términos técnicos", text: "Spread, margen, custodia, liquidación T+1, órdenes límite y stop, explicados en lenguaje sencillo." },
  { Icon: ShieldCheck, title: "Ventajas y desventajas", text: "Costos totales, productos disponibles, protección de tu dinero y dificultad para retirarlo." },
  { Icon: ScanSearch, title: "Plataformas para investigar", text: "Dónde encontrar estados financieros, screeners y datos de mercado, y cómo leerlos." },
  { Icon: Landmark, title: "Antes de abrir la cuenta", text: "Lo que conviene estudiar antes: requisitos, impuestos que reporta y cómo se ve su información." },
] as const;

const kinds = ["Brokers de acciones y ETF", "Exchanges y billeteras cripto", "Apps de inversión y bancos digitales", "Plataformas de fondos y CDs", "Crowdfunding e inmobiliarias digitales", "Herramientas de análisis y screeners"] as const;

const checklist = [
  "Está regulada, y sé por quién y en qué país",
  "Sé quién custodia mis activos si la plataforma cierra",
  "Conozco el costo total: comisión, spread, cambio de moneda y retiro",
  "Ofrece los productos que mi estrategia necesita",
  "Sé cuánto tarda y cuánto cuesta retirar mi dinero",
  "Entiendo los reportes que me entrega para impuestos",
  "Sus herramientas cubren lo que voy a usar, sin pagar extras",
] as const;

const glossary = [
  ["Orden de mercado", "Compra o venta inmediata al mejor precio disponible en ese momento."],
  ["Orden límite", "Solo se ejecuta al precio que fijaste o a uno mejor."],
  ["Stop", "Una orden que se activa cuando el precio toca un nivel que tú defines."],
  ["Spread", "La diferencia entre el precio de compra y el de venta: un costo que no aparece como comisión."],
  ["Margen", "Dinero prestado por la plataforma para operar. Multiplica ganancias y pérdidas."],
  ["Custodio", "La entidad que guarda legalmente tus activos."],
] as const;

const research = [
  { q: "¿Qué empresas cumplen mis filtros?", tool: "Finviz Screener", href: "https://finviz.com/screener.ashx", use: "Filtra por tamaño, valoración, crecimiento, márgenes y deuda. Su mapa de calor muestra qué sectores suben o bajan hoy." },
  { q: "¿Qué dicen los números de la empresa?", tool: "TIKR o SEC EDGAR", href: "https://www.sec.gov/edgar/search/", use: "Ingresos, márgenes, deuda y caja de varios años. EDGAR tiene los informes oficiales 10-K y 10-Q gratis." },
  { q: "¿Qué tiene por dentro un fondo o ETF?", tool: "Morningstar", href: "https://www.morningstar.com/", use: "Posiciones principales, costo anual, estilo y volatilidad. Sirve para ver si dos fondos repiten las mismas empresas." },
  { q: "¿Qué está haciendo el precio?", tool: "TradingView", href: "https://www.tradingview.com/", use: "Gráficos, tendencias y temporalidades. Las «ideas» de otros usuarios no están verificadas: léelas como opiniones." },
  { q: "¿Cómo está la economía?", tool: "FRED (Reserva Federal de St. Louis)", href: "https://fred.stlouisfed.org/", use: "Tasas, inflación, empleo y tipos de cambio de EE. UU. y otros países, con su historia completa." },
  { q: "¿Qué tan grande es frente a otras?", tool: "CompaniesMarketCap", href: "https://companiesmarketcap.com/", use: "Compara el valor de mercado de empresas y activos, y cómo ha cambiado en el tiempo." },
  { q: "¿Qué datos salen esta semana?", tool: "Trading Economics", href: "https://tradingeconomics.com/calendar", use: "Calendario de inflación, empleo y decisiones de bancos centrales por país." },
] as const;

export function PlatformsPage() {
  return <main className="lx">
    <Hero kicker="Herramientas · Plataformas" title={<>¿No entiendes una plataforma? <em>Te la explicamos</em></>} image={heroArt}
      lead="Dinos qué plataforma necesitas entender y te explicamos cómo funciona, cómo comprar y vender, sus herramientas, ventajas, desventajas y sus términos técnicos, en lenguaje sencillo.">
      <div className="lx-hero-actions"><a className="lx-btn" href={researchAccountPath + "?pedido=plataforma"}>Pedir la explicación · 30 créditos</a><a className="lx-btn lx-btn-ghost" href="#checklist">Usar la checklist gratis</a></div>
    </Hero>

    <section className="lx-band"><div className="container-shell">
      <h2>Qué te explicamos de cada plataforma</h2>
      <ul className="lx-explain">{explains.map(({ Icon, title, text }) => <li key={title}><Icon size={24} aria-hidden="true" /><strong>{title}</strong><p>{text}</p></li>)}</ul>
      <p className="lx-fine-inline">Tipos de plataforma que cubrimos: {kinds.join(" · ")}.</p>
    </div></section>

    <section className="lx-band lx-band-paper2" id="checklist"><div className="container-shell lx-split">
      <div><h2>Checklist: ¿esta plataforma encaja contigo?</h2>
        <p>La completas tú. Si no puedes marcar una casilla, esa es la pregunta que debes resolver antes de abrir la cuenta.</p>
        <p className="lx-fine-inline">Arkez no dictamina si una plataforma es adecuada para tu perfil de riesgo: eso sería asesoría personalizada. Te damos los criterios y te explicamos cada uno.</p></div>
      <ul className="lx-checkbox-list">{checklist.map((item, index) => <li key={item}><label><input type="checkbox" id={`plataforma-check-${index}`} /> <span>{item}</span></label></li>)}</ul>
    </div></section>

    <section className="lx-band"><div className="container-shell">
      <h2>Términos que más confunden</h2>
      <dl className="lx-glossary">{glossary.map(([term, text]) => <div key={term}><dt>{term}</dt><dd>{text}</dd></div>)}</dl>
    </div></section>

    <section className="lx-band lx-band-paper2" id="investigar"><div className="container-shell">
      <h2>Una herramienta por pregunta</h2>
      <p className="lx-sub">No necesitas más pestañas abiertas, sino saber qué pregunta responde cada una. Todas tienen versión gratuita.</p>
      <div className="lx-table-wrap"><table className="lx-table">
        <thead><tr><th scope="col">Tu pregunta</th><th scope="col">Dónde buscar</th><th scope="col">Qué mirar</th></tr></thead>
        <tbody>{research.map(({ q, tool, href, use }) => <tr key={tool}><th scope="row">{q}</th><td><a href={href}>{tool}</a></td><td>{use}</td></tr>)}</tbody>
      </table></div>
      <p className="lx-fine-inline">Copiar la cartera de un gestor famoso no es tener una tesis: sus compras se publican con meses de retraso y no conoces su motivo ni su salida. El criterio vale más que la herramienta.</p>
    </div></section>

    <section className="lx-band lx-band-maroon"><div className="container-shell lx-split">
      <div><h2><MessageCircleQuestion size={26} aria-hidden="true" /> Pide la explicación de tu plataforma</h2>
        <ul className="lx-checks">{["Guía escrita sobre la plataforma que elijas", "Paso a paso para comprar, vender y retirar", "Ventajas, desventajas y costos con su fuente", "Glosario de sus términos técnicos"].map((p) => <li key={p}><Check size={16} aria-hidden="true" />{p}</li>)}</ul>
        <p>30 créditos (USD 3). Si prefieres que te la mostremos en vivo, usa una sesión de 30 minutos.</p></div>
      <div className="lx-hero-actions"><a className="lx-btn" href={researchAccountPath + "?pedido=plataforma"}>Pedir desde mi cuenta</a><a className="lx-btn lx-btn-ghost" href={learnHref("planes#creditos")}>Ver precios en créditos</a></div>
    </div></section>
    <p className="container-shell lx-fine-inline">Arkez no recibe comisiones de las plataformas que explica. Si algún día existe un acuerdo comercial, lo diremos en esta misma página.</p>
    <Notice />
  </main>;
}
