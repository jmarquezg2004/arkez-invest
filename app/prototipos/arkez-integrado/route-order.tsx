"use client";

import { lazy, Suspense, useEffect, useState } from "react";
import { goals, type Text } from "./family-tower-data";
import { audiences, countries, routeNotice, type Audience } from "./family-routes-data";
import { monthsText, readRouteCode, routeCode, routeMonths, type RouteChoice } from "./family-route-plan";

const RouteSheet = lazy(() => import("./route-sheet"));
export type RouteStatus = { credits: number; orders: { code: string; at: number }[] };
const T = (es: string, en: string): Text => ({ es, en });
const errors: Record<string, Text> = {
  adult: T("Marca la casilla para confirmar tu edad.", "Tick the box to confirm your age."),
  credits: T("No te alcanzan los créditos. No se descontó nada.", "You don't have enough credits. Nothing was deducted."),
  other: T("No pudimos completar el pedido y no se descontó nada. Intenta de nuevo.", "We couldn't complete the order and nothing was deducted. Please try again."),
};

/** Pedido de la ruta educativa: elegir, confirmar el costo y leerla aquí mismo. Los créditos los descuenta el servidor. */
export function RouteOrder({ route, available, locale, onChange }: { route: RouteStatus; available: number; locale: "es" | "en"; onChange: () => Promise<void> }) {
  const t = (x: Text) => x[locale];
  const [country, setCountry] = useState(""), [goal, setGoal] = useState("cercano"), [who, setWho] = useState<Audience>("kid"), [months, setMonths] = useState(12);
  const [adult, setAdult] = useState(false), [asking, setAsking] = useState(false), [busy, setBusy] = useState(false), [open, setOpen] = useState(""), [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => {
    // Llega desde el juego con lo que ya se eligió allá.
    const [c, g, w] = (new URLSearchParams(location.search).get("ruta") ?? "").split(".");
    if (countries.some((x) => x.id === c)) setCountry(c); if (goals.some((x) => x.id === g)) setGoal(g); if (audiences.some((x) => x.id === w)) setWho(w as Audience);
    if (location.hash === "#ruta") document.getElementById("ruta")?.scrollIntoView({ block: "start" });
  }, []);
  const choice: RouteChoice = { country, goal, who, months }, code = routeCode(choice), owned = route.orders.some((o) => o.code === code);
  const change = <V,>(set: (v: V) => void) => (value: V) => { set(value); setAsking(false); setMessage(null); };
  const name = (c: RouteChoice) => `${t(countries.find((x) => x.id === c.country)!.name)} · ${t(goals.find((x) => x.id === c.goal)!.name)} · ${t(audiences.find((x) => x.id === c.who)!.name)} · ${t(monthsText(c.months))}`;
  function show(next: string) { setOpen(next); requestAnimationFrame(() => document.getElementById("ruta-lista")?.scrollIntoView({ block: "start" })); }
  async function buy() {
    if (busy) return; setBusy(true); setMessage(null);
    try {
      const response = await fetch("/api/research/cuenta", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "route-buy", adult, ...choice }) });
      const reply = await response.json().catch(() => ({}));
      if (!response.ok) { setMessage({ ok: false, text: t(errors[reply.error] ?? errors.other) }); return; }
      setMessage({ ok: true, text: t(reply.charged ? T(`Tu ruta está lista. Descontamos ${reply.charged} créditos.`, `Your route is ready. We deducted ${reply.charged} credits.`) : T("Ya tenías esta ruta: no se cobró de nuevo.", "You already had this route: you weren't charged again.")) });
      setAsking(false); await onChange(); show(reply.code);
    } catch { setMessage({ ok: false, text: t(errors.other) }); } finally { setBusy(false); }
  }
  const mine = route.orders.map((o) => ({ ...o, choice: readRouteCode(o.code) })).filter((o): o is typeof o & { choice: RouteChoice } => !!o.choice), seen = readRouteCode(open);
  return <section className="acd-menu acd-tower acd-route" id="ruta" aria-labelledby="acd-route-title">
    <header><p className="acd-kicker">{t(T("De la torre a la vida real", "From the tower to real life"))}</p><h2 id="acd-route-title">{t(T("Tu ruta educativa, mes a mes", "Your educational route, month by month"))}</h2>
      <p>{t(T("Un calendario con los pasos en orden, los documentos, qué preguntar y las fuentes oficiales de tu país. Se entrega al momento.", "A calendar with the steps in order, the documents, what to ask and your country's official sources. Delivered right away."))}</p></header>
    <div className="acd-route-ask">
      <label><b>{t(T("País", "Country"))}</b><select value={country} onChange={(e) => change(setCountry)(e.target.value)}><option value="">{t(T("Elige tu país", "Choose your country"))}</option>{countries.map((c) => <option key={c.id} value={c.id}>{t(c.name)}</option>)}</select></label>
      <label><b>{t(T("Meta", "Goal"))}</b><select value={goal} onChange={(e) => change(setGoal)(e.target.value)}>{goals.map((g) => <option key={g.id} value={g.id}>{g.icon} {t(g.name)}</option>)}</select></label>
      <label><b>{t(T("¿Para quién?", "Who is it for?"))}</b><select value={who} onChange={(e) => change(setWho)(e.target.value as Audience)}>{audiences.map((a) => <option key={a.id} value={a.id}>{t(a.name)}</option>)}</select></label>
      <label><b>{t(T("Plazo", "Time frame"))}</b><select value={months} onChange={(e) => change(setMonths)(Number(e.target.value))}>{routeMonths.map((m) => <option key={m} value={m}>{t(monthsText(m))}</option>)}</select></label>
    </div>
    {message && <p className={message.ok ? "acd-ok" : "acd-alert"} role="status">{message.text}</p>}
    {owned ? <div className="acd-actions"><button type="button" className="acd-primary" onClick={() => show(code)}>{t(T("Ya tienes esta ruta: abrirla", "You already have this route: open it"))}</button></div>
      : asking ? <div className="acd-route-sure" role="group" aria-label={t(T("Confirmar pedido", "Confirm order"))}>
        <p><b>{name(choice)}</b></p>
        <p>{t(T(`Cuesta ${route.credits} créditos. Tienes ${available} y te quedarían ${available - route.credits}.`, `It costs ${route.credits} credits. You have ${available} and would have ${available - route.credits} left.`))}</p>
        <div className="acd-actions"><button type="button" className="acd-primary" disabled={busy} onClick={() => void buy()}>{t(T(`Confirmar: ${route.credits} créditos`, `Confirm: ${route.credits} credits`))}</button><button type="button" className="acd-secondary" disabled={busy} onClick={() => setAsking(false)}>{t(T("Cancelar", "Cancel"))}</button></div>
      </div> : <>
        <label className="acd-check"><input type="checkbox" checked={adult} onChange={(e) => change(setAdult)(e.target.checked)} /> <span>{t(T("Soy mayor de 18 años.", "I am over 18."))}</span></label>
        {available < route.credits && <p className="acd-small">{t(T(`Te faltan ${route.credits - available} créditos: cuesta ${route.credits} y tienes ${available}.`, `You need ${route.credits - available} more credits: it costs ${route.credits} and you have ${available}.`))}</p>}
        <div className="acd-actions"><button type="button" className="acd-primary" disabled={!country || !adult || available < route.credits} onClick={() => setAsking(true)}>{t(T(`Pedir mi ruta · ${route.credits} créditos`, `Order my route · ${route.credits} credits`))}</button></div>
      </>}
    <p className="acd-small acd-route-notice"><b>{t(routeNotice)}</b> {t(T("Solo guardamos país, meta, para quién es y plazo.", "We only store the country, goal, who it is for and time frame."))}</p>
    {mine.length > 0 && <div className="acd-route-mine" id="ruta-lista"><h3>{t(T("Tus rutas", "Your routes"))}</h3>
      <ul>{mine.map((o) => <li key={o.code}><span>{name(o.choice)}</span><button type="button" className="acd-ask" aria-expanded={open === o.code} onClick={() => setOpen(open === o.code ? "" : o.code)}>{t(open === o.code ? T("Cerrar", "Close") : T("Abrir", "Open"))}</button></li>)}</ul>
      {seen && route.orders.some((o) => o.code === open) && <Suspense fallback={<p role="status">{t(T("Abriendo tu ruta…", "Opening your route…"))}</p>}><RouteSheet key={open} choice={seen} locale={locale} /></Suspense>}</div>}
  </section>;
}
