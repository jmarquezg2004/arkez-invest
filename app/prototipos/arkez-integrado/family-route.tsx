"use client";

import { useEffect, useRef, useState } from "react";
import { useLanguage } from "./language";
import { badges, goals, type Badge, type Text } from "./family-tower-data";
import { audiences, countries, goalPlans, guide, routeFor, routeCredits, routeNotice, stages, type Audience, type Country, type Product, type ProductKind, type Source } from "./family-routes-data";
import { learnHref, researchAccountPath } from "./routes";

const T = (es: string, en: string): Text => ({ es, en });
const ask = T("Verificar con el regulador", "Check with the regulator");
const steps = [
  T("Escoge una sola opción para empezar: la del paso que te falta.", "Pick just one option to start: the one for the step you are missing."),
  T("Busca la entidad en el registro oficial. Si no aparece, no sigas.", "Look the institution up in the official register. If it is not there, stop."),
  T("Pide por escrito costos, riesgos, plazos y cómo se retira el dinero.", "Ask for costs, risks, terms and how to withdraw, in writing."),
  T("Reúne los documentos y confirma que siguen vigentes.", "Gather the documents and confirm they are still current."),
];
const risks = [T("Bajo", "Low"), T("Medio", "Medium"), T("Alto", "High")];
/** Qué responde si la entidad falla. Solo se afirma lo que dice la fuente del país. */
const shelter = (kind: ProductKind) => kind === "bond" ? T("No es un depósito: responde el Gobierno que lo emite.", "It is not a deposit: the government that issues it stands behind it.")
  : ["study", "retire", "insure"].includes(kind) ? T("Depende de dónde se guarde el dinero: pide la respuesta por escrito.", "It depends on where the money is held: ask for the answer in writing.")
  : T("No lo cubre un seguro de depósitos: puede perder valor.", "Deposit insurance does not cover it: it can lose value.");

/** Pantalla para el adulto. No guarda nada, no detecta el país y nunca cobra. */
export function FamilyRoute({ goal: first, who: whose = "kid", won, quiet }: { goal: string; who?: Audience; won: readonly Badge[]; quiet?: boolean }) {
  const { locale } = useLanguage(), t = (x: Text) => x[locale];
  const [country, setCountry] = useState(""), [goal, setGoal] = useState(first), [who, setWho] = useState<Audience>(whose);
  /** Solo en la vista previa la ruta ya se puede pedir en «Mi cuenta». */
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(/(?:^|\.)arkez-invest-staging\.pages\.dev$|^(?:127\.0\.0\.1|localhost)$/.test(location.hostname)), []);
  const root = useRef<HTMLElement>(null), place = countries.find((c) => c.id === country), plan = goalPlans[goal], aim = audiences.find((a) => a.id === who)!, wish = goals.find((g) => g.id === goal)!;
  useEffect(() => { if (quiet) return; root.current?.scrollIntoView({ block: "start", behavior: "instant" }); root.current?.querySelector<HTMLElement>("h3")?.focus({ preventScroll: true }); }, [quiet]);
  const { steps: path, others, missing } = routeFor(country, goal, who, won);
  return <section className="tw-route" id="ruta" ref={root} aria-labelledby="tw-route-title">
    <p className="tw-kicker">{t(T("Para mamá, papá, tutor o jugador adulto", "For parents, guardians and adult players"))}</p>
    <h3 id="tw-route-title" tabIndex={-1}>{t(T("De la torre a la vida real", "From the tower to real life"))}</h3>
    <p>{t(T("Cambia la meta, la persona o el país: la ruta cambia. Cada opción dice qué es, su riesgo, quién la vigila y qué la protege.", "Change the goal, the person or the country and the route changes. Each option tells you what it is, its risk, who oversees it and what protects it."))}</p>
    <div className="tw-route-ask">
      <label><b>{t(T("País", "Country"))}</b><select value={country} onChange={(e) => setCountry(e.target.value)}><option value="">{t(T("Elige tu país", "Choose your country"))}</option>{countries.map((c) => <option key={c.id} value={c.id}>{t(c.name)}</option>)}</select></label>
      <label><b>{t(T("Meta", "Goal"))}</b><select value={goal} onChange={(e) => setGoal(e.target.value)}>{goals.map((g) => <option key={g.id} value={g.id}>{g.icon} {t(g.name)}</option>)}</select></label>
      <label><b>{t(T("¿Para quién?", "Who is it for?"))}</b><select value={who} onChange={(e) => setWho(e.target.value as Audience)}>{audiences.map((a) => <option key={a.id} value={a.id}>{t(a.name)}</option>)}</select></label>
    </div>
    <p className="tw-route-note"><b>{t(routeNotice)}</b></p>
    <div className="tw-route-plan" aria-live="polite">
      <h4>{wish.icon} {t(wish.name)} · {t(plan.when)}</h4>
      <p>{t(plan.say)}</p><p>{t(aim.tip)}</p>
    </div>
    {place && <div className="tw-route-law">
      <h4>🏛️ {t(T("La regulación en", "Regulation in"))} {t(place.name)}</h4>
      <p>{t(place.cover.text)} <Origin sources={[place.cover.source]} t={t} locale={locale} /></p>
      <p><b>{t(T("Quién vigila y dónde verificar una entidad", "Who oversees, and where to verify an institution"))}</b></p>
      <ul>{place.regulators.map((r) => <li key={r.name}><a href={r.url} target="_blank" rel="noopener noreferrer">{r.name}</a>: {t(r.does)}</li>)}</ul>
    </div>}
    <h4 className="tw-route-sub">{t(place ? T("Tu ruta, paso a paso", "Your route, step by step") : T("Tu ruta general. Elige el país para ver su regulación", "Your general route. Choose a country to see its regulation"))}</h4>
    <ol className="tw-route-cards">{place ? path.map((p) => <li key={p.kind + p.stage}><Option kind={p.kind} product={p} place={place} stage={p.stage} badge={p.badge} t={t} locale={locale} /></li>)
      : plan.by[who].map((wishes, i) => <li key={i}><Option kind={wishes[0]} stage={i} t={t} locale={locale} /></li>)}</ol>
    <h4 className="tw-route-sub">{t(T("Otras opciones del mercado", "Other options on the market"))}</h4>
    <div className="tw-route-more">{place ? others.map((p) => <details key={p.kind + p.name.es}><summary>{guide[p.kind].icon} {t(p.name)} <span>{t(T("Riesgo", "Risk"))}: {t(risks[guide[p.kind].risk - 1])}</span></summary><Option kind={p.kind} product={p} place={place} t={t} locale={locale} /></details>)
      : (Object.keys(guide) as ProductKind[]).filter((k) => !plan.by[who].some((w) => w[0] === k)).map((k) => <details key={k}><summary>{guide[k].icon} {t(guide[k].name)} <span>{t(T("Riesgo", "Risk"))}: {t(risks[guide[k].risk - 1])}</span></summary><Option kind={k} t={t} locale={locale} /></details>)}</div>
    {missing.length > 0 && place && <p className="tw-route-gap">{t(T("Sin fuente oficial confirmada en este país, por eso no las mostramos", "No confirmed official source for this country, so we leave these out"))}: {missing.map((k) => t(guide[k].name).toLowerCase()).join(", ")}. {t(T("Verificar con el regulador.", "Check with the regulator."))}</p>}
    <p className="tw-route-gap">{t(T("Las criptomonedas no hacen parte de esta ruta: su precio puede caer muchísimo y las reglas cambian en cada país. Pregúntale primero al regulador.", "Cryptocurrencies are not part of this route: their price can fall sharply and the rules differ in every country. Ask the regulator first."))}</p>
    <div className="tw-route-ways">
      <div><h4>{t(T("Hazlo por tu cuenta", "Do it yourself"))}</h4><ol>{steps.map((s, i) => <li key={i}>{t(s)}</li>)}</ol></div>
      <div><h4>{t(T("Pídeselo a Arkez Invest", "Ask Arkez Invest"))}</h4>
        <p>{t(T("Una ruta educativa escrita para tu familia: tu país, tu meta y los pasos en orden, con fuentes y fechas.", "An educational route written for your family: your country, your goal and the steps in order, with sources and dates."))}</p>
        <p>{t(T(`Trae un calendario por meses según tu plazo. Cuesta ${routeCredits} créditos (USD ${routeCredits / 10}). Aquí no se cobra nada.`, `It comes with a month-by-month calendar for your time frame. It costs ${routeCredits} credits (USD ${routeCredits / 10}). Nothing is charged here.`))}</p>
        {open && <a className="tw-route-go" href={`${researchAccountPath}?ruta=${country}.${goal}.${who}#ruta`}>{t(T("Pedirla en mi cuenta", "Order it in my account"))}</a>}
        <a className={open ? undefined : "tw-route-go"} href={learnHref("planes")}>{t(T("Ver planes y créditos", "See plans and credits"))}</a></div>
    </div>
  </section>;
}

type Tell = { t: (x: Text) => string; locale: "es" | "en" };
/** Una opción: qué es, para qué sirve, riesgo, cómo sale el dinero, regulación, protección y qué preguntar. */
function Option({ kind, product: p, place, stage, badge, t, locale }: Tell & { kind: ProductKind; product?: Product; place?: Country; stage?: number; badge?: Badge | null }) {
  const g = guide[kind], safe = place?.cover.kinds.includes(kind), step = stage === undefined ? null : stages[stage];
  const law = p && (p.rule?.text ?? (safe ? T("Es un depósito en una entidad vigilada; aplica el seguro o la garantía del país.", "It is a deposit at a supervised institution; the country's insurance or guarantee applies.") : ask));
  return <div className="tw-route-option">
    {step && <p className="tw-route-first">{step.icon} {stage! + 1}. {t(step.name)}</p>}
    <h4>{g.icon} {t(p?.name ?? g.name)}</h4>
    {step && <p className="tw-route-why">{t(step.why)}</p>}
    {badge && <p className="tw-route-why">{badges[badge].icon} {t(T("Lo practicó en la torre", "Practiced in the tower"))}: {t(badges[badge].name)}</p>}
    <p>{t(g.what)}</p>
    <dl>
      <dt>{t(T("Sirve para", "Good for"))}</dt><dd>{t(g.fits)}</dd>
      <dt>{t(T("Riesgo", "Risk"))}</dt><dd><span className="tw-risk" data-risk={g.risk} aria-hidden="true"><i /><i /><i /></span> {t(risks[g.risk - 1])}</dd>
      <dt>{t(T("Cómo sale el dinero", "Getting the money out"))}</dt><dd>{t(g.out)}</dd>
      {p && <><dt>{t(T("Regulación", "Regulation"))}</dt><dd data-ask={law === ask || undefined}>{t(law!)}</dd>
        <dt>{t(T("Protección", "Protection"))}</dt><dd>{safe ? t(T("Sí, hasta un límite: pregunta cuánto cubre hoy.", "Yes, up to a limit: ask how much it covers today.")) : t(shelter(kind))}</dd></>}
      {p?.who && <><dt>{t(T("Quién lo abre", "Who opens it"))}</dt><dd>{t(p.who)}</dd></>}
      {p?.age && <><dt>{t(T("Edad", "Age"))}</dt><dd>{t(p.age)}</dd></>}
      {p?.docs && <><dt>{t(T("Documentos", "Documents"))}</dt><dd>{t(p.docs)}</dd></>}
      <dt>{t(T("Pregunta antes de firmar", "Ask before you sign"))}</dt><dd>{t(g.ask)}</dd>
    </dl>
    {p && !(p.who && p.age && p.docs) && <p className="tw-route-gap">{t(T("Sin dato oficial de", "No official data on"))} {[!p.who && T("quién lo abre", "who opens it"), !p.age && T("edad", "age"), !p.docs && T("documentos", "documents")].filter((x): x is Text => !!x).map(t).join(", ")}: {t(ask).toLowerCase()}.</p>}
    {p?.note && <p>{t(p.note)}</p>}
    {p && <Origin sources={[p.source, p.rule?.source]} t={t} locale={locale} />}
  </div>;
}

export function Origin({ sources, t, locale }: Tell & { sources: (Source | undefined)[] }) {
  const list = sources.filter((s, i): s is Source => !!s && sources.findIndex((o) => o?.url === s.url) === i);
  const day = new Date(`${list[0].date}T12:00:00Z`).toLocaleDateString(locale === "es" ? "es-CO" : "en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return <span className="tw-route-source">{t(T("Fuente oficial", "Official source"))}: {list.map((s, i) => <span key={s.url}>{i > 0 && " · "}<a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a></span>)}. {t(T("Consultada el", "Checked on"))} {day}.{list.some((s) => s.check === "search") && <b> {t(T("Confírmalo en la fuente.", "Confirm it at the source."))}</b>}</span>;
}
