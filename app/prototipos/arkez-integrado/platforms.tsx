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
