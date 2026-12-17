import { ArrowRight, Check } from "lucide-react";
import { consultPath, researchAccountPath, researchCheckoutPath } from "./routes";
import { consultOffer, freeGuide, researchNotice, researchPlans } from "./research-plan-data";

const [workshop] = researchPlans;

export function ResearchPlans() {
  return <section className="ai-research-pricing" id="planes-research" aria-labelledby="planes-research-title">
    <header><p className="ve-kicker">Arkez Research</p><h2 id="planes-research-title">Empieza gratis y avanza a tu ritmo</h2>
      <p>Recibe la Guía de comparación sin costo, practica con el Taller de pago único o cotiza un proyecto a medida.</p></header>
    <div className="ai-research-plans">
      <article>
        <h3>{freeGuide.name}</h3><p className="ai-plan-price">{freeGuide.price}</p><p>Al verificar tu correo</p>
        <ul>{freeGuide.points.map((point) => <li key={point}><Check size={16} aria-hidden="true" />{point}</li>)}</ul>
        <a className="ve-cta" href={researchAccountPath + "?guia=1"}>Recibir la guía gratis <ArrowRight size={17} aria-hidden="true" /></a>
      </article>
      <article data-featured="true">
        <h3>{workshop.name}</h3><p className="ai-plan-price">{workshop.price}</p><p>Pago único</p>
        <ul>{workshop.points.map((point) => <li key={point}><Check size={16} aria-hidden="true" />{point}</li>)}</ul>
        <a className="ve-cta" href={`${researchCheckoutPath}?plan=${workshop.id}`}>Inscribirme en el taller <ArrowRight size={17} aria-hidden="true" /></a>
      </article>
      <article>
        <h3>{consultOffer.name}</h3><p className="ai-plan-price">{consultOffer.price}</p><p>Sin pago en línea</p>
        <ul>{consultOffer.points.map((point) => <li key={point}><Check size={16} aria-hidden="true" />{point}</li>)}</ul>
        <a className="ve-cta" href={consultPath}>Solicitar una cotización <ArrowRight size={17} aria-hidden="true" /></a>
      </article>
    </div>
    <p className="ai-plan-notice">{researchNotice}</p>
  </section>;
}
