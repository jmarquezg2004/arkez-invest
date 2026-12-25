"use client";

import { useRef, useState } from "react";
import "./family-tower.css";
import { goals, type Text } from "./family-tower-data";
import { audiences, goalPlans, guide, routeNotice } from "./family-routes-data";
import { Origin } from "./family-route";
import { monthsText, perMonth, routePlan, type RouteChoice } from "./family-route-plan";

const T = (es: string, en: string): Text => ({ es, en });
const risks = [T("Bajo", "Low"), T("Medio", "Medium"), T("Alto", "High")];

/** La ruta ya entregada: calendario, cuenta rápida, regulador y fuentes. Se puede imprimir o guardar en PDF. */
export default function RouteSheet({ choice, locale }: { choice: RouteChoice; locale: "es" | "en" }) {
  const t = (x: Text) => x[locale], plan = routePlan(choice);
  const sheet = useRef<HTMLElement>(null);
  const [total, setTotal] = useState(""), [saved, setSaved] = useState("");
  if (!plan) return null;
  const { place, months, stops, left } = plan, goal = goals.find((g) => g.id === choice.goal)!, who = audiences.find((a) => a.id === choice.who)!, money = Number(total), have = Number(saved), n = (x: number) => x.toLocaleString(locale === "es" ? "es-CO" : "en-US");
  /** Imprime solo la ruta: mientras dura, se oculta todo lo que la rodea. */
  function print() {
    const around: Element[] = [];
    for (let node: Element | null = sheet.current; node?.parentElement && node !== document.body; node = node.parentElement) for (const other of node.parentElement.children) if (other !== node) around.push(other);
    around.forEach((e) => e.classList.add("rs-off")); addEventListener("afterprint", () => around.forEach((e) => e.classList.remove("rs-off")), { once: true }); window.print();
  }
  return <article className="tw rs" ref={sheet}>
    <header><p className="rs-kicker">Arkez Invest · {t(place.name)}</p><h3>{goal.icon} {t(goal.name)}: {t(monthsText(months))}</h3><p>{t(who.name)}. {t(goalPlans[choice.goal].say)} {t(who.tip)}</p>
      <button type="button" className="rs-print" onClick={print}>{t(T("Imprimir o guardar en PDF", "Print or save as PDF"))}</button></header>
    <p className="rs-notice"><b>{t(routeNotice)}</b></p>
    <section><h4>{t(T("Cuánto apartar cada mes", "How much to set aside each month"))}</h4>
      <div className="rs-sum"><label>{t(T("Cuánto cuesta la meta", "What the goal costs"))}<input type="number" inputMode="decimal" min="0" value={total} onChange={(e) => setTotal(e.target.value)} /></label>
        <label>{t(T("Cuánto tienen ya", "What you already have"))}<input type="number" inputMode="decimal" min="0" value={saved} onChange={(e) => setSaved(e.target.value)} /></label>
        <p aria-live="polite">{money > 0 && have >= 0 ? <><b>{n(perMonth(money, have, months))}</b> {t(T(`al mes durante ${monthsText(months).es}`, `a month for ${monthsText(months).en}`))}</> : t(T("Escribe los dos números en tu moneda.", "Enter both numbers in your currency."))}</p></div>
      <p className="rs-fine">{t(T("Es una división simple, sin contar intereses. Estos números no se guardan ni se envían.", "It is a simple division that ignores interest. These numbers are not saved or sent."))}</p></section>
    <section><h4>{t(T("Tu calendario", "Your calendar"))}</h4>
      <ol className="rs-stops">{stops.map((s, i) => <li key={i}><p className="rs-when">{t(s.step ? T(`Mes ${s.from}`, `Month ${s.from}`) : T(`Al terminar el mes ${s.from}`, `At the end of month ${s.from}`))}</p>
        <div><h5>{s.step ? guide[s.step.kind].icon : "🏁"} {t(s.title)}</h5>
          {s.step && <p>{t(guide[s.step.kind].what)}</p>}
          <ul>{s.tasks.map((x) => <li key={x.es}>{t(x)}</li>)}</ul>
          {s.step && <p className="rs-fine"><b>{t(T("Riesgo", "Risk"))}:</b> {t(risks[guide[s.step.kind].risk - 1])}. <b>{t(T("Cómo sale el dinero", "Getting the money out"))}:</b> {t(guide[s.step.kind].out)}{s.step.age && <> <b>{t(T("Edad", "Age"))}:</b> {t(s.step.age)}</>}</p>}
          {s.step && <p className="rs-fine"><Origin sources={[s.step.source, s.step.rule?.source]} t={t} locale={locale} /></p>}</div></li>)}</ol>
      {left.length > 0 && <p className="rs-fine">{t(T(`Con un plazo de ${monthsText(months).es} dejamos por fuera, por su riesgo`, `With a time frame of ${monthsText(months).en} we left out, because of their risk`))}: {left.map((k) => t(guide[k].name).toLowerCase()).join(", ")}.</p>}</section>
    <section><h4>{t(T("Dónde verificar una entidad", "Where to verify an institution"))}</h4>
      <ul className="rs-list">{place.regulators.map((r) => <li key={r.name}><a href={r.url} target="_blank" rel="noopener noreferrer">{r.name}</a>: {t(r.does)}</li>)}</ul><p>{t(place.cover.text)} <Origin sources={[place.cover.source]} t={t} locale={locale} /></p></section>
  </article>;
}
