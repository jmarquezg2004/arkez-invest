"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { MotionConfig } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { useHashSelection } from "./interactions";
import { StartQuiz } from "../arkez-integrado/learn-client";
import { DebtCalculator } from "../arkez-integrado/calculators-client";
import { FlowBoard } from "../arkez-integrado/radar-client";
import { learnHref } from "../arkez-integrado/routes";
import { RemittanceMap } from "../arkez-integrado/remittance-map";

const AiRelationGraph = dynamic(() => import("@/arkez-visual-engine/components/ai-relation-graph").then(({ AiRelationGraph }) => AiRelationGraph), {
  ssr: false,
  loading: () => <p role="status">Cargando mapa de relaciones de IA…</p>,
});

// Real Arkez tools, not template demos: each tab is the same component the full page uses, with a link to that page.
const tools = [
  { name: "Por dónde empiezo", title: "Diagnóstico en 5 preguntas", text: "Responde cinco preguntas sobre tu meta, tu plazo y cómo reaccionas a una caída. Te decimos qué paso de la ruta te toca primero.",
    href: learnHref("inicio"), cta: "Ver la ruta completa", Component: StartQuiz },
  { name: "Salir de deudas", title: "Calculadora de deudas", text: "Pon tus saldos y tasas y compara bola de nieve con avalancha: cuántos meses y cuántos intereses te cuesta cada método.",
    href: learnHref("calculadoras"), cta: "Más calculadoras: retiro y comisiones", Component: DebtCalculator },
  { name: "Hacia dónde va el dinero", title: "Liquidez por tipo de activo", text: "Qué ETF de sectores, bonos, oro o dólar ganaron más en el último mes, trimestre o año. Sirve para leer el ánimo del mercado, no para elegir qué comprar.",
    href: learnHref("radar"), cta: "Abrir el Radar Arkez", Component: () => <FlowBoard /> },
  { name: "Cadena de la IA", title: "Mapa de relaciones de IA", text: "Busca una empresa o toca un círculo: verás quién le suministra, quién la financia y con quién compite.",
    href: learnHref("explore") + "ecosistema-ia/", cta: "Ver las 7 etapas de la cadena", Component: () => <div className="nx-ai-graph"><AiRelationGraph /></div> },
  { name: "Envíos de dinero", title: "Arkez Monitor", text: "Compara cuánto llega de verdad a tu familia por cada ruta (cuenta multimoneda, agente en efectivo, banco o cripto) y, para Colombia, la brecha entre USDT y la TRM.",
    href: learnHref("monitor"), cta: "Abrir el Monitor", dark: true, Component: () => <RemittanceMap ctaHref={learnHref("monitor") + "#enviar"} /> },
] as const;

export function FinancialLab() {
  const [active, setActive] = useState(0);
  const [opened, setOpened] = useState<readonly number[]>([0]);
  useEffect(() => setOpened((list) => list.includes(active) ? list : [...list, active]), [active]);
  useHashSelection("nx-lab-", setActive, tools.length);
  return <section className="nx-lab nx-pad" id="nx-herramientas" aria-labelledby="nx-lab-title">
    <div className="nx-wrap">
      <header className="nx-heading"><p className="nx-kicker">Herramientas</p><h2 id="nx-lab-title">Prueba antes de decidir.</h2></header>
      <div className="nx-lab-shell">
        <div className="nx-switch nx-lab-switch" role="group" aria-label="Herramientas de Arkez">
          {tools.map(({ name }, index) => <button key={name} type="button" id={`nx-lab-${index}`} aria-controls={`nx-desk-${index}`} aria-pressed={active === index} onClick={() => setActive(index)}>{name}</button>)}
        </div>
        <MotionConfig reducedMotion="user">
          {tools.map((tool, index) => { const { title, text, href, cta, Component } = tool; const dark = "dark" in tool; return <div key={title} className="nx-lab-desk" id={`nx-desk-${index}`} hidden={active !== index}>
            <header><h3>{title}</h3><p>{text}</p></header>
            {opened.includes(index) && <div className={dark ? "mx-night nx-real-tool nx-real-dark" : "lx nx-real-tool"}><Component /></div>}
            <a className="nx-tool-link" href={href}>{cta}<ArrowUpRight size={17} aria-hidden="true" /></a>
          </div>; })}
        </MotionConfig>
      </div>
    </div>
  </section>;
}
