"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import poster from "./arquitectura.webp";
import posterHd from "./arquitectura-2x.webp";
import { learnHref } from "../arkez-integrado/routes";

// Recorrido de la portada: la cámara sube por el edificio de Arkez a medida que se baja.
// Cuadros clave: centro x, centro y (en píxeles de la imagen de 1600×900) y zoom.
const frames = [[800, 450, 1], [790, 730, 1.8], [720, 560, 1.8], [730, 380, 1.75], [790, 190, 1.7]] as const;
const stops = [
  { kicker: "Sótano · Protege", title: "Primero, la bóveda", text: "Antes de buscar rendimiento, guarda de 3 a 6 meses de gastos donde puedas sacarlos mañana. Es lo que evita vender en el peor momento.", fact: "Gastos de USD 2.000 → colchón de USD 6.000 a 12.000", cta: "Calcula tu colchón y tus deudas", href: "calculadoras#deudas" },
  { kicker: "Piso 1 · Respalda", title: "Renta conocida, plazo definido", text: "Cuentas remuneradas, CDT y bonos cortos: sabes cuánto pagan y cuándo vencen. Menos emoción, más previsibilidad.", fact: "Regla: el plazo del instrumento no supera el de tu meta", cta: "Ver el mapa de inversiones", href: "mapa" },
  { kicker: "Piso 2 · Invierte", title: "Donde el precio se mueve", text: "Acciones y fondos crecen más a largo plazo, pero pueden caer 30 % en un año. Este piso es para dinero que no necesitas en 5 años o más.", fact: "Antes de entrar: las verificaciones de la Due diligence", cta: "Abrir el Radar", href: "radar" },
  { kicker: "Azotea · Crece", title: "Lo que siembras hoy", text: "El interés compuesto es la huerta: los primeros años casi no se ve y después crece sola. Pesa más el tiempo que el monto inicial.", fact: "USD 200 al mes por 25 años: aportas USD 60.000; a un 7 % anual ilustrativo serían unos USD 162.000", cta: "Simular mi retiro", href: "calculadoras#retiro" },
] as const;

const ease = (t: number) => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

export function HeroTour({ learningHref }: { learningHref?: string }) {
  const section = useRef<HTMLElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const el = section.current, img = art.current;
    if (!el || !img) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let target = 0, shown = 0, raf = 0;
    const place = (p: number) => {
      const span = frames.length - 1, at = Math.min(span - 1e-6, p * span), i = Math.floor(at), t = ease(at - i);
      const [x0, y0, z0] = frames[i], [x1, y1, z1] = frames[i + 1];
      const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, z = z0 + (z1 - z0) * t;
      const vw = innerWidth, vh = innerHeight, cover = Math.max(vw / 1600, vh / 900) * z;
      const tx = Math.min(0, Math.max(vw - 1600 * cover, vw / 2 - x * cover)), ty = Math.min(0, Math.max(vh - 900 * cover, vh / 2 - y * cover));
      img.style.transform = `translate3d(${tx}px,${ty}px,0) scale(${cover})`;
    };
    const read = () => { const r = el.getBoundingClientRect(); return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))); };
    const tick = () => {
      shown += (target - shown) * (still ? 1 : .12);
      place(shown);
      if (Math.abs(target - shown) > .0005) raf = requestAnimationFrame(tick); else raf = 0;
    };
    const onScroll = () => {
      target = read();
      setActive(Math.round(target * (frames.length - 1)));
      if (!raf) raf = requestAnimationFrame(tick);
    };
    onScroll(); shown = target; place(shown);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => { removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); cancelAnimationFrame(raf); };
  }, []);
  const go = (i: number) => {
    const el = section.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top + (el.offsetHeight - innerHeight) * i / (frames.length - 1) + 2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const skip = () => {
    const el = section.current;
    if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY + el.offsetHeight, behavior: "smooth" });
  };
  return <section ref={section} className="nx-tour" aria-labelledby="nx-title">
    <div className="nx-tour-stage">
      <div ref={art} className="nx-tour-art"><picture><source media="(min-width: 900px)" srcSet={posterHd.src} /><img src={poster.src} width={1600} height={900} alt="" fetchPriority="high" /></picture></div>
      <div className="nx-tour-shade" data-step={active} />
      <article className="nx-tour-card nx-tour-intro" data-on={active === 0 || undefined}>
        <p className="nx-kicker">Educación financiera aplicada</p>
        <h1 id="nx-title">Entiende tu dinero.<em>Decide con criterio.</em></h1>
        <p>Tu dinero se construye como un edificio: de los cimientos hacia arriba. Baja y recórrelo piso por piso.</p>
        <div className="nx-hero-actions">
          <a className="nx-button nx-button-light" href="#nx-herramientas">Probar herramientas <ArrowRight size={18} /></a>
          {learningHref && <a className="nx-button nx-button-learning" href={learningHref}>Encuentra tu ruta de aprendizaje <ArrowRight size={17} /></a>}
        </div>
      </article>
      {stops.map((s, i) => <article key={s.kicker} className="nx-tour-card" data-on={active === i + 1 || undefined} aria-hidden={active !== i + 1}>
        <p className="nx-kicker">{s.kicker}</p>
        <h2>{s.title}</h2>
        <p>{s.text}</p>
        <span className="nx-tour-fact">{s.fact}</span>
        <a className="nx-button nx-button-light" href={learnHref(s.href)} tabIndex={active === i + 1 ? 0 : -1}>{s.cta} <ArrowRight size={17} /></a>
      </article>)}
      <nav className="nx-tour-lift" aria-label="Pisos del edificio">
        {["Inicio", "Sótano", "Piso 1", "Piso 2", "Azotea"].map((label, i) => <button key={label} type="button" aria-current={active === i || undefined} onClick={() => go(i)}><span>{label}</span></button>).reverse()}
      </nav>
      <button type="button" className="nx-tour-skip" onClick={skip}>Saltar recorrido <ArrowDown size={15} /></button>
      <div className="nx-tour-progress" style={{ transform: `scaleX(${active / (frames.length - 1)})` }} />
    </div>
  </section>;
}
