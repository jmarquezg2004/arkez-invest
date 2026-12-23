import { ArrowRight } from "lucide-react";
import { FloatingNav, PathExplorer } from "./interactions";
import { ServiceDeck } from "./product-scenes";
import { Comparison, LearningStages } from "./narratives";
import { FinancialLab } from "./lab";
import { HeroTour } from "./hero-tour";

export function NexaExperience({ standalone = true, closing = true, learningHref, children }: { standalone?: boolean; closing?: boolean; learningHref?: string; children?: React.ReactNode }) {
  return <div className="nx">
    {standalone && <FloatingNav />}
    <HeroTour learningHref={learningHref} />
    <ServiceDeck />
    <Comparison />
    <LearningStages />
    <PathExplorer />
    <FinancialLab />
    {children}
    {closing && <section className="nx-end nx-wrap" aria-labelledby="nx-end-title">
      <div><h2 id="nx-end-title">¿Qué decisión quieres entender mejor?</h2><p>Conversemos sobre formación o consultoría para ti o tu equipo.</p></div>
      <a className="nx-button" href="/contacto/">Hablar con Arkez <ArrowRight size={18} /></a>
    </section>}
    {standalone && <footer className="nx-footer"><div className="nx-wrap"><a href="/">Arkez Invest</a><a href="/legal/privacidad/">Privacidad</a></div></footer>}
  </div>;
}
