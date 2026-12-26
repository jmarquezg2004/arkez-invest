"use client";

import { useEffect, useState } from "react";
import { Printer, Trash2 } from "lucide-react";

type Policy = { goal: string; goalNote: string; years: number; cushionMonths: number; contributionPct: number; corePct: number;
  maxStockPct: number; rebalance: string; thresholdPct: number; drawdown: string; drawdownNote: string };
type Version = { id: string; created_at: number; policy: Policy };
type State = { versions: Version[]; history: boolean; canEdit: boolean };

const blank: Policy = { goal: "retiro", goalNote: "", years: 15, cushionMonths: 6, contributionPct: 10, corePct: 80, maxStockPct: 5,
  rebalance: "anual", thresholdPct: 5, drawdown: "mantener", drawdownNote: "" };

type Labels = { goals: Record<string, string>; rebalances: Record<string, string>; drawdowns: Record<string, string> };

const copy = {
  es: {
    title: "Mi política de inversión", lead: "Tus reglas por escrito, en una página. Cuando el mercado se mueva, decides con esto y no con el titular.",
    notice: "Estas son tus reglas. Arkez no las evalúa ni te dice qué comprar.",
    empty: "Aún no escribes tu política. Son 8 preguntas y toma unos 5 minutos.", start: "Escribir mi política", edit: "Actualizar mi política",
    save: "Guardar esta versión", saving: "Guardando…", cancel: "Cancelar", print: "Imprimir o guardar en PDF",
    signed: "Versión del", history: "Versiones anteriores", view: "Ver", current: "Vigente", changed: "Qué cambió frente a la vigente", same: "Sin cambios.",
    freeNote: "Con el plan gratis guardas 1 versión: la nueva reemplaza a la anterior. Con Básico o Plus guardas el historial para comparar cómo cambian tus reglas.",
    lockedNote: "Tu plan terminó: puedes leer, imprimir y borrar tus versiones, pero editar requiere Básico o Plus.",
    consent: "Acepto que Arkez guarde estas respuestas en mi cuenta para mostrármelas. Puedo borrarlas cuando quiera.",
    remove: "Borrar mi política", confirmRemove: "¿Borrar todas tus versiones? No se puede deshacer.", yes: "Sí, borrar todo", no: "No",
    error: "No pudimos guardar. Revisa las respuestas e intenta de nuevo.",
    q: ["1. ¿Para qué inviertes?", "2. ¿En cuántos años necesitas el dinero?", "3. ¿Cuántos meses de gastos tendrás de colchón antes de invertir?",
      "4. ¿Qué porcentaje de tus ingresos aportas cada mes?", "5. ¿Qué parte va al núcleo (ETF amplios, bonos)? El resto es satélite.",
      "6. ¿Máximo que puede pesar una sola acción?", "7. ¿Cuándo rebalanceas?", "8. Si tu cartera cae 20 %, ¿qué haces?"],
    goalNote: "Detalle (opcional)", drawdownNote: "Tu regla en una frase (opcional)", threshold: "Desviación máxima (puntos)",
    goals: { retiro: "Retiro", vivienda: "Vivienda", educacion: "Educación", libertad: "Libertad financiera", patrimonio: "Hacer crecer mi patrimonio", otro: "Otro" },
    rebalances: { anual: "Una vez al año", semestral: "Cada 6 meses", trimestral: "Cada 3 meses", umbral: "Cuando un bloque se desvía" },
    drawdowns: { mantener: "Mantengo el plan y no vendo", aportar: "Aporto más, según mi plan", revisar: "Reviso mi política antes de actuar", reducir: "Reduzco riesgo con reglas escritas" },
    lines: (p: Policy, t: Labels): [string, string][] => [
      ["Objetivo", `${t.goals[p.goal]}${p.goalNote ? ` (${p.goalNote})` : ""}, en ${p.years} años`],
      ["Colchón", `${p.cushionMonths} meses de gastos antes de invertir`],
      ["Aporte", `${p.contributionPct} % de mis ingresos cada mes`],
      ["Reparto", `Núcleo ${p.corePct} % · satélite ${100 - p.corePct} %`],
      ["Límite", `Ninguna acción individual supera el ${p.maxStockPct} % de la cartera`],
      ["Rebalanceo", p.rebalance === "umbral" ? `Cuando un bloque se desvía más de ${p.thresholdPct} puntos` : t.rebalances[p.rebalance]],
      ["Si cae 20 %", `${t.drawdowns[p.drawdown]}${p.drawdownNote ? `. ${p.drawdownNote}` : ""}`],
    ],
  },
  en: {
    title: "My investment policy", lead: "Your rules in writing, on one page. When the market moves, you decide with this, not with the headline.",
    notice: "These are your rules. Arkez does not judge them or tell you what to buy.",
    empty: "You haven’t written your policy yet. It’s 8 questions and takes about 5 minutes.", start: "Write my policy", edit: "Update my policy",
    save: "Save this version", saving: "Saving…", cancel: "Cancel", print: "Print or save as PDF",
    signed: "Version of", history: "Previous versions", view: "View", current: "Current", changed: "What changed versus the current one", same: "No changes.",
    freeNote: "On the free plan you keep 1 version: a new one replaces the old one. With Basic or Plus you keep the history to compare how your rules change.",
    lockedNote: "Your plan ended: you can read, print and delete your versions, but editing requires Basic or Plus.",
    consent: "I agree that Arkez stores these answers in my account to show them to me. I can delete them anytime.",
    remove: "Delete my policy", confirmRemove: "Delete all your versions? This can’t be undone.", yes: "Yes, delete all", no: "No",
    error: "We couldn’t save. Check your answers and try again.",
    q: ["1. What are you investing for?", "2. In how many years do you need the money?", "3. How many months of expenses will you keep as a cushion before investing?",
      "4. What percentage of your income do you contribute each month?", "5. How much goes to the core (broad ETFs, bonds)? The rest is satellite.",
      "6. Maximum weight for a single stock?", "7. When do you rebalance?", "8. If your portfolio falls 20%, what do you do?"],
    goalNote: "Detail (optional)", drawdownNote: "Your rule in one sentence (optional)", threshold: "Maximum drift (points)",
    goals: { retiro: "Retirement", vivienda: "Home", educacion: "Education", libertad: "Financial freedom", patrimonio: "Grow my wealth", otro: "Other" },
    rebalances: { anual: "Once a year", semestral: "Every 6 months", trimestral: "Every 3 months", umbral: "When a block drifts" },
    drawdowns: { mantener: "Keep the plan and don’t sell", aportar: "Add more, per my plan", revisar: "Review my policy before acting", reducir: "Reduce risk with written rules" },
    lines: (p: Policy, t: Labels): [string, string][] => [
      ["Goal", `${t.goals[p.goal]}${p.goalNote ? ` (${p.goalNote})` : ""}, in ${p.years} years`],
      ["Cushion", `${p.cushionMonths} months of expenses before investing`],
      ["Contribution", `${p.contributionPct}% of my income every month`],
      ["Split", `Core ${p.corePct}% · satellite ${100 - p.corePct}%`],
      ["Limit", `No single stock above ${p.maxStockPct}% of the portfolio`],
      ["Rebalancing", p.rebalance === "umbral" ? `When a block drifts more than ${p.thresholdPct} points` : t.rebalances[p.rebalance]],
      ["If it falls 20%", `${t.drawdowns[p.drawdown]}${p.drawdownNote ? `. ${p.drawdownNote}` : ""}`],
    ],
  },
};

function Sheet({ policy, locale, date }: { policy: Policy; locale: "es" | "en"; date: string }) {
  const t = copy[locale] as typeof copy.es;
  return <article className="pol-sheet">
    <p className="acd-kicker">{t.title} · {t.signed} {date}</p>
    <dl>{t.lines(policy, t).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    <p className="acd-small">{t.notice}</p>
  </article>;
}

export function ResearchPolicy({ locale }: { locale: "es" | "en" }) {
  const t = copy[locale] as typeof copy.es;
  const [state, setState] = useState<State | null>(null);
  const [draft, setDraft] = useState<Policy | null>(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/research/politica", { signal: controller.signal }).then((r) => r.ok ? r.json() : null).then(setState).catch(() => null);
    return () => controller.abort();
  }, []);
  if (!state) return null;

  const date = (ms: number) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(ms);
  const current = state.versions[0];
  const shown = state.versions.find(({ id }) => id === viewing) ?? current;
  const set = <K extends keyof Policy>(key: K, value: Policy[K]) => setDraft((d) => d && { ...d, [key]: value });
  const num = (key: keyof Policy, min: number, max: number) => <input type="number" inputMode="numeric" min={min} max={max} step={1} required
    value={draft?.[key] as number} onChange={(e) => set(key, Math.round(Number(e.target.value)) as never)} />;

  async function send(method: "POST" | "DELETE") {
    setBusy(true); setError(false);
    try {
      const response = await fetch("/api/research/politica", { method, headers: { "Content-Type": "application/json" },
        ...(method === "POST" && { body: JSON.stringify({ consent, policy: draft }) }) });
      if (!response.ok) throw new Error();
      setState(await response.json()); setDraft(null); setViewing(null); setConfirm(false);
    } catch { setError(true); } finally { setBusy(false); }
  }
  function printSheet() {
    document.body.classList.add("pol-printing");
    window.addEventListener("afterprint", () => document.body.classList.remove("pol-printing"), { once: true });
    window.print();
  }
  const diff = shown && current && shown.id !== current.id
    ? t.lines(shown.policy, t).map(([k, v], i) => [k, v, t.lines(current.policy, t)[i][1]]).filter(([, a, b]) => a !== b) : null;

  return <section className="acd-menu acd-policy" aria-labelledby="pol-title">
    <header><h2 id="pol-title">{t.title}</h2><p>{t.lead}</p></header>
    {draft ? <form className="pol-form" onSubmit={(e) => { e.preventDefault(); void send("POST"); }}>
      <fieldset><legend>{t.q[0]}</legend>
        <select value={draft.goal} onChange={(e) => set("goal", e.target.value)}>{Object.entries(t.goals).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <label>{t.goalNote}<input maxLength={120} value={draft.goalNote} onChange={(e) => set("goalNote", e.target.value)} /></label></fieldset>
      <label>{t.q[1]}{num("years", 1, 50)}</label>
      <label>{t.q[2]}{num("cushionMonths", 0, 24)}</label>
      <label>{t.q[3]}<span className="pol-unit">{num("contributionPct", 0, 80)} %</span></label>
      <label>{t.q[4]}<input type="range" min={0} max={100} step={5} value={draft.corePct} onChange={(e) => set("corePct", Number(e.target.value))} />
        <output>{locale === "es" ? "Núcleo" : "Core"} {draft.corePct} % · {locale === "es" ? "satélite" : "satellite"} {100 - draft.corePct} %</output></label>
      <label>{t.q[5]}<span className="pol-unit">{num("maxStockPct", 1, 25)} %</span></label>
      <fieldset><legend>{t.q[6]}</legend>
        <select value={draft.rebalance} onChange={(e) => set("rebalance", e.target.value)}>{Object.entries(t.rebalances).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        {draft.rebalance === "umbral" && <label>{t.threshold}{num("thresholdPct", 1, 20)}</label>}</fieldset>
      <fieldset><legend>{t.q[7]}</legend>
        <select value={draft.drawdown} onChange={(e) => set("drawdown", e.target.value)}>{Object.entries(t.drawdowns).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <label>{t.drawdownNote}<input maxLength={200} value={draft.drawdownNote} onChange={(e) => set("drawdownNote", e.target.value)} /></label></fieldset>
      <label className="research-consent"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required /> {t.consent}</label>
      {!state.history && <p className="acd-small">{t.freeNote}</p>}
      <div className="pol-actions"><button className="acd-download" type="submit" disabled={busy || !consent}>{busy ? t.saving : t.save}</button>
        <button className="pol-secondary" type="button" onClick={() => setDraft(null)}>{t.cancel}</button></div>
      {error && <p role="alert">{t.error}</p>}
    </form> : !current ? <div className="pol-empty"><p>{t.empty}</p>
      <button className="acd-download" type="button" onClick={() => setDraft({ ...blank })}>{t.start}</button></div>
    : <>
      <Sheet policy={shown.policy} locale={locale} date={date(shown.created_at)} />
      {diff && <div className="pol-diff"><p className="acd-small"><b>{t.changed}</b></p>
        {diff.length ? <ul>{diff.map(([k, a, b]) => <li key={k}><b>{k}:</b> {a} → {b}</li>)}</ul> : <p className="acd-small">{t.same}</p>}</div>}
      <div className="pol-actions">
        {state.canEdit && <button className="acd-download" type="button" onClick={() => { setDraft({ ...current.policy }); setViewing(null); }}>{t.edit}</button>}
        <button className="pol-secondary" type="button" onClick={printSheet}><Printer size={16} aria-hidden="true" /> {t.print}</button>
      </div>
      {!state.canEdit && <p className="acd-note">{t.lockedNote}</p>}
      {state.versions.length > 1 && <><h3>{t.history}</h3><ul className="pol-versions">{state.versions.map((v) => <li key={v.id}>
        <span>{date(v.created_at)}{v.id === current.id ? ` · ${t.current}` : ""}</span>
        <button type="button" className="pol-link" aria-pressed={shown.id === v.id} onClick={() => setViewing(v.id)}>{t.view}</button></li>)}</ul></>}
      {!state.history && state.canEdit && <p className="acd-small">{t.freeNote}</p>}
      {confirm ? <p className="pol-confirm" role="alert">{t.confirmRemove} <button type="button" disabled={busy} onClick={() => void send("DELETE")}>{t.yes}</button>
        <button type="button" onClick={() => setConfirm(false)}>{t.no}</button></p>
        : <button type="button" className="pol-link pol-remove" onClick={() => setConfirm(true)}><Trash2 size={14} aria-hidden="true" /> {t.remove}</button>}
      {error && <p role="alert">{t.error}</p>}
    </>}
  </section>;
}
