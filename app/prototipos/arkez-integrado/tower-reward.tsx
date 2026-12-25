"use client";

import { useEffect, useState } from "react";
import { learnHref } from "./routes";
import { rewardKeys, readReward } from "./tower-reward-data";

export type TowerStatus = { credits: number; stars: number; top: number; pool: number; state: "open" | "done" | "paused"; renews: number };

const copy = {
  es: {
    kicker: "La Torre del Ahorro", title: (n: number) => `Gana ${n} créditos jugando`,
    lead: (s: number, top: number) => `Completa la torre en nivel Adultos con ${s} de ${top} estrellas o más.`,
    rules: (pool: string) => [
      "Solo para mayores de 18 años, una vez por cuenta al mes.",
      "Un piso subido con el comodín no suma estrellas.",
      "Tienes 7 días para terminar desde que empiezas.",
      `Entre todas las cuentas se reparten hasta ${pool} créditos al mes. Al llegar ahí, se pausa hasta el mes siguiente.`,
      "No hay que comprar nada. Los créditos solo se usan en Arkez; no se cambian por dinero.",
    ],
    adult: "Soy mayor de 18 años y voy a jugar yo.", play: (n: number) => `Jugar por ${n} créditos`, resume: "Seguir jugando", claim: (n: number) => `Reclamar ${n} créditos`,
    waiting: "Tienes una partida en curso. Al terminarla, vuelve aquí para reclamar.", won: (s: number) => `Terminaste la torre con ${s} estrellas.`,
    short: (s: number, need: number) => `Terminaste con ${s} estrellas y necesitas ${need}. Juega otra vez y mejora tu marca.`,
    done: "Ya ganaste los créditos de este mes.", paused: "Los créditos de este mes ya se repartieron.", again: "Vuelve a jugar por ellos desde el",
    ok: (n: number) => `Listo: sumamos ${n} créditos a tu cuenta.`,
    errors: { adult: "Marca la casilla para confirmar tu edad.", early: "Todavía es muy pronto: completa la torre y vuelve a intentarlo en unos minutos.", pass: "Este pase ya no sirve. Empieza una partida nueva.", stars: "Esta partida no alcanza las estrellas necesarias.", other: "No pudimos completar la operación. Intenta de nuevo." },
  },
  en: {
    kicker: "Savings Tower", title: (n: number) => `Earn ${n} credits by playing`,
    lead: (s: number, top: number) => `Complete the tower at the Adults level with ${s} of ${top} stars or more.`,
    rules: (pool: string) => [
      "For people over 18 only, once per account each month.",
      "A floor skipped with the joker adds no stars.",
      "You have 7 days to finish from the moment you start.",
      `Up to ${pool} credits a month are shared among all accounts. Once they run out, this pauses until next month.`,
      "No purchase needed. Credits can only be used in Arkez; they can't be exchanged for money.",
    ],
    adult: "I am over 18 and I will be the one playing.", play: (n: number) => `Play for ${n} credits`, resume: "Keep playing", claim: (n: number) => `Claim ${n} credits`,
    waiting: "You have a game in progress. When you finish it, come back here to claim.", won: (s: number) => `You finished the tower with ${s} stars.`,
    short: (s: number, need: number) => `You finished with ${s} stars and you need ${need}. Play again and beat your mark.`,
    done: "You already earned this month's credits.", paused: "This month's credits have all been given out.", again: "You can play for them again from",
    ok: (n: number) => `Done: we added ${n} credits to your account.`,
    errors: { adult: "Tick the box to confirm your age.", early: "It's too soon: complete the tower and try again in a few minutes.", pass: "This pass is no longer valid. Start a new game.", stars: "This game doesn't reach the stars needed.", other: "We couldn't complete the request. Please try again." },
  },
};

/** Premio para adultos con cuenta. El pase y el resultado viven en este navegador; los créditos los suma el servidor. */
export function TowerReward({ tower, locale, onChange }: { tower: TowerStatus; locale: "es" | "en"; onChange: () => Promise<void> }) {
  const text = copy[locale];
  const [adult, setAdult] = useState(false), [busy, setBusy] = useState(false), [pass, setPass] = useState(""), [stars, setStars] = useState<number | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => { const saved = readReward(); setPass(saved.pass); setStars(saved.stars); }, []);
  const clear = () => { try { for (const key of Object.values(rewardKeys)) localStorage.removeItem(key); } catch {} setPass(""); setStars(null); };
  async function send(body: object) {
    setBusy(true); setMessage(null);
    try {
      const response = await fetch("/api/research/cuenta", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const reply = await response.json().catch(() => ({}));
      if (response.ok) return reply;
      if (reply.error === "pass") clear();
      if (reply.error === "done" || reply.error === "paused") { clear(); await onChange(); }
      setMessage({ ok: false, text: reply.error === "done" ? text.done : reply.error === "paused" ? text.paused : text.errors[reply.error as keyof typeof text.errors] ?? text.errors.other });
    } catch { setMessage({ ok: false, text: text.errors.other }); } finally { setBusy(false); }
    return null;
  }
  const game = learnHref("familia") + "?pase=1&nivel=adultos";
  async function start() {
    if (!adult) { setMessage({ ok: false, text: text.errors.adult }); return; }
    const reply = await send({ action: "tower-start", adult: true }); if (typeof reply?.pass !== "string") return;
    try { localStorage.removeItem(rewardKeys.result); localStorage.setItem(rewardKeys.pass, reply.pass); } catch { setMessage({ ok: false, text: text.errors.other }); return; }
    window.location.assign(game);
  }
  async function claim() {
    const reply = await send({ action: "tower-claim", pass, stars }); if (!reply) return;
    clear(); setMessage({ ok: true, text: text.ok(reply.earned) }); await onChange();
  }
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" }).format(tower.renews), won = stars !== null && stars >= tower.stars;
  return <section className="acd-menu acd-tower" id="torre" aria-labelledby="acd-tower-title">
    <header><p className="acd-kicker">{text.kicker}</p><h2 id="acd-tower-title">{text.title(tower.credits)}</h2><p>{text.lead(tower.stars, tower.top)}</p></header>
    {message && <p className={message.ok ? "acd-ok" : "acd-alert"} role="status">{message.text}</p>}
    {tower.state !== "open" ? (!message || message.ok) && <p className="acd-small">{tower.state === "done" ? text.done : text.paused} {text.again} {date}.</p>
      : pass ? <>
        <p>{stars === null ? text.waiting : won ? text.won(stars) : text.short(stars, tower.stars)}</p>
        <div className="acd-actions">{won ? <button type="button" className="acd-primary" disabled={busy} onClick={() => void claim()}>{text.claim(tower.credits)}</button> : <a className="acd-primary" href={game}>{text.resume}</a>}</div>
      </> : <>
        <label className="acd-check"><input type="checkbox" checked={adult} onChange={(event) => { setAdult(event.target.checked); setMessage(null); }} /> <span>{text.adult}</span></label>
        <div className="acd-actions"><button type="button" className="acd-primary" disabled={busy} onClick={() => void start()}>{text.play(tower.credits)}</button></div>
      </>}
    <ul className="acd-rules">{text.rules(tower.pool.toLocaleString(locale === "es" ? "es-CO" : "en-US")).map((rule) => <li key={rule}>{rule}</li>)}</ul>
  </section>;
}
