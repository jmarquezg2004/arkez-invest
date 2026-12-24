"use client";

import { useEffect, useRef, useState } from "react";
import { useLanguage } from "./language";
import { badges, goals, type Badge, type Text } from "./family-tower-data";
import { countries, routeFor, routeNotice } from "./family-routes-data";
import { learnHref } from "./routes";

const T = (es: string, en: string): Text => ({ es, en });
const ask = T("Verificar con el regulador", "Check with the regulator");
const steps = [
  T("Elige el tipo de producto que va con la meta.", "Choose the type of product that fits the goal."),
  T("Busca la entidad en el registro oficial. Si no aparece, no sigas.", "Look the institution up in the official register. If it is not there, stop."),
  T("Pide por escrito costos, riesgos, plazos y cómo se retira el dinero.", "Ask for costs, risks, terms and how to withdraw, in writing."),
  T("Reúne los documentos y confirma que siguen vigentes.", "Gather the documents and confirm they are still current."),
];

/** Pantalla final para el adulto. No guarda nada, no detecta el país y nunca cobra. */
export function FamilyRoute({ goal: first, won }: { goal: string; won: readonly Badge[] }) {
  const { locale } = useLanguage(), t = (x: Text) => x[locale];
  const [country, setCountry] = useState(""), [goal, setGoal] = useState(first);
  const root = useRef<HTMLElement>(null), place = countries.find((c) => c.id === country);
  useEffect(() => { root.current?.scrollIntoView({ block: "start", behavior: "instant" }); root.current?.querySelector<HTMLElement>("h3")?.focus({ preventScroll: true }); }, []);
  const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale === "es" ? "es-CO" : "en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return <section className="tw-route" id="ruta" ref={root} aria-labelledby="tw-route-title">
    <p className="tw-kicker">{t(T("Para mamá, papá o tutor", "For parents and guardians"))}</p>
    <h3 id="tw-route-title" tabIndex={-1}>{t(T("De la torre a la vida real", "From the tower to real life"))}</h3>
    <p>{t(T("El juego termina aquí para los niños. Esta parte es para ti: qué tipo de producto existe para su meta y qué piden en tu país.", "The game ends here for the kids. This part is for you: what type of product exists for their goal and what your country asks for."))}</p>
    <div className="tw-route-ask">
      <label><b>{t(T("País", "Country"))}</b><select value={country} onChange={(e) => setCountry(e.target.value)}><option value="">{t(T("Elige tu país", "Choose your country"))}</option>{countries.map((c) => <option key={c.id} value={c.id}>{t(c.name)}</option>)}</select></label>
      <label><b>{t(T("Meta", "Goal"))}</b><select value={goal} onChange={(e) => setGoal(e.target.value)}>{goals.map((g) => <option key={g.id} value={g.id}>{g.icon} {t(g.name)}</option>)}</select></label>
    </div>
    <p className="tw-route-note"><b>{t(routeNotice)}</b></p>
    {place && <>
      <ol className="tw-route-cards" aria-live="polite">{routeFor(country, goal, won).map((p, i) => <li key={p.kind}>
        {i === 0 && <p className="tw-route-first">{t(T("El más cercano a la meta", "Closest to the goal"))}</p>}
        <h4>{t(p.name)}</h4>
        {p.badge && <p className="tw-route-why">{badges[p.badge].icon} {t(T("Lo practicó en la torre", "Practiced in the tower"))}: {t(badges[p.badge].name)}</p>}
        {p.who || p.age || p.docs ? <dl>
          <dt>{t(T("Quién lo abre", "Who opens it"))}</dt><dd data-ask={!p.who || undefined}>{t(p.who ?? ask)}</dd>
          <dt>{t(T("Edad", "Age"))}</dt><dd data-ask={!p.age || undefined}>{t(p.age ?? ask)}</dd>
          <dt>{t(T("Documentos", "Documents"))}</dt><dd data-ask={!p.docs || undefined}>{t(p.docs ?? ask)}</dd>
        </dl> : <p>{t(T("No encontramos una regla oficial para menores. Edad, documentos y quién lo abre: verificar con el regulador.", "We found no official rule for minors. Age, documents and who opens it: check with the regulator."))}</p>}
        {p.note && <p>{t(p.note)}</p>}
        <p className="tw-route-source">{t(T("Fuente oficial", "Official source"))}: <a href={p.source.url} target="_blank" rel="noopener noreferrer">{p.source.title}</a>. {t(T("Consultada el", "Checked on"))} {day(p.source.date)}.{p.source.check === "search" && <b> {t(T("Confírmalo en la fuente.", "Confirm it at the source."))}</b>}</p>
      </li>)}</ol>
      <div className="tw-route-ways">
        <div><h4>{t(T("Hazlo por tu cuenta", "Do it yourself"))}</h4>
          <ol>{steps.map((s, i) => <li key={i}>{t(s)}</li>)}</ol>
          <p><b>{t(T("Dónde verificar entidades", "Where to verify institutions"))}</b></p>
          <ul>{place.regulators.map((r) => <li key={r.name}><a href={r.url} target="_blank" rel="noopener noreferrer">{r.name}</a>: {t(r.does)}</li>)}</ul></div>
        <div><h4>{t(T("Pídeselo a Arkez Invest", "Ask Arkez Invest"))}</h4>
          <p>{t(T("Una ruta educativa escrita para tu familia: tu país, tu meta y los pasos en orden, con fuentes y fechas.", "An educational route written for your family: your country, your goal and the steps in order, with sources and dates."))}</p>
          <p>{t(T("Se pide con créditos desde la página de planes. Aquí no se cobra nada.", "You request it with credits from the plans page. Nothing is charged here."))}</p>
          <a className="tw-route-go" href={learnHref("planes")}>{t(T("Ver planes y créditos", "See plans and credits"))}</a></div>
      </div>
    </>}
  </section>;
}
