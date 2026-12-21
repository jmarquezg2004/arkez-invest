import { ArrowRight, Check } from "lucide-react";
import { researchAccountPath } from "./routes";
import { creditValue, plans, plansNotice, plansStatus } from "./plans-data";

/** Tres planes con créditos. Mientras se activa el cobro, cada botón lleva a crear la cuenta con el plan elegido. */
export function ResearchPlans() {
  return <section className="ai-research-pricing" id="planes" aria-labelledby="planes-title">
    <header><p className="ve-kicker">Planes Arkez Invest · {creditValue}</p><h2 id="planes-title">Empieza gratis y paga solo por lo que se hace para ti</h2>
      <p>Todo lo publicado se usa sin pagar. Los créditos cubren lo que producimos a pedido: preguntas a Isa, informes nuevos y sesiones en vivo.</p></header>
    <div className="ai-research-plans">
      {plans.map(({ id, name, price, period, credits, rollover, points, cta, featured }) => <article key={id} data-featured={featured || undefined}>
        <h3>{name}</h3><p className="ai-plan-price">{price}</p><p>{period}</p>
        <p className="ai-plan-credits"><strong>{credits} créditos</strong> al mes<small>{rollover}</small></p>
        <ul>{points.map((point) => <li key={point}><Check size={16} aria-hidden="true" />{point}</li>)}</ul>
        <a className="ve-cta" href={`${researchAccountPath}?plan=${id}${id === "gratis" ? "&guia=1" : ""}`}>{cta} <ArrowRight size={17} aria-hidden="true" /></a>
      </article>)}
    </div>
    <p className="ai-plan-notice">{plansStatus}</p>
    <p className="ai-plan-notice">{plansNotice}</p>
  </section>;
}
