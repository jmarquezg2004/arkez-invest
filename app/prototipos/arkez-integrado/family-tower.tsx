"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLanguage } from "./language";
import {
  avatars, badges, coinValue, floors, goals, income, quizzes, surprises, vaultTarget, weeklyCost,
  type Mode, type Station, type Text,
} from "./family-tower-data";
import {
  answerQuiz, badgesOf, calmness, closeQuiz, closeSurprise, endWeek, finishRide, newTower, openQuiz, quizRight, restore, spendCoin, startRide,
  type Tower,
} from "./family-tower-logic";
import type { RideInfo, TowerScene } from "./family-tower-scene";
import poster from "./illustrations/torre-ahorro.webp";

const storageKey = "arkez-torre-ahorro";
const T = (es: string, en: string): Text => ({ es, en });
const nameOf = (id: string) => avatars.find((a) => a.id === id)!.name;
type Pick = { avatar: string; goal: string };

export function FamilyTower() {
  const { locale } = useLanguage();
  const t = (x: Text) => x[locale];
  const [opened, setOpened] = useState(false);
  const [loading, setLoading] = useState(false);
  const [flat, setFlat] = useState(false);
  const [saved, setSaved] = useState<Tower | null>(null);
  const [game, setGame] = useState<Tower | null>(null);
  const [mode, setMode] = useState<Mode>("kids");
  const [picks, setPicks] = useState<Pick[]>([{ avatar: "cometa", goal: "cercano" }, { avatar: "nube", goal: "viaje" }]);
  const [busy, setBusy] = useState(false);
  const [near, setNear] = useState<Station | null>(null);
  const [ride, setRide] = useState<RideInfo | null>(null);
  const [calmRide, setCalmRide] = useState(false);
  const [sound, setSound] = useState(true);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<TowerScene | null>(null);
  const tags = useRef<Partial<Record<Station, HTMLElement | null>>>({});
  const panel = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const frame = () => requestAnimationFrame(() => stage.current?.scrollIntoView({ block: "start", behavior: "auto" }));
  const live = useRef({ game, busy, act: (_: Station) => {} });

  useEffect(() => {
    try { setSaved(restore(localStorage.getItem(storageKey))); } catch {}
    setCalmRide(matchMedia("(prefers-reduced-motion: reduce)").matches);
    return () => { scene.current?.dispose(); scene.current = null; };
  }, []);
  useEffect(() => {
    if (!opened) return;
    try { if (game) localStorage.setItem(storageKey, JSON.stringify(game)); else localStorage.removeItem(storageKey); } catch {}
  }, [game, opened]);

  // Lo que se ve en 3D siempre sale del estado del juego.
  const player = game?.players[game.turn];
  const turn = game?.turn, party = (game?.players ?? picks).map((p) => p.avatar).join(",");
  const view = !game ? "setup" : game.phase === "arrived" ? "arrived" : "room";
  useEffect(() => {
    const s = scene.current; if (!s || loading) return;
    s.setParty(party.split(","), live.current.game?.turn ?? 0);
    s.setView(view);
    s.setVault(live.current.game ? live.current.game.players[live.current.game.turn].vault : 0);
  }, [party, loading]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const s = scene.current; if (!s || loading || turn === undefined || view !== "room") return;
    s.setActive(turn); s.setVault(live.current.game!.players[turn].vault);
  }, [turn, loading, view]);
  // Al cambiar de pantalla, el lector de pantalla y el teclado siguen el título nuevo.
  const step = game ? `${game.phase}-${game.turn}-${game.week}` : "setup";
  const first = useRef(true);
  useEffect(() => {
    if (!opened || loading) return;
    if (first.current) { first.current = false; return; }
    panel.current?.querySelector<HTMLElement>("[data-focus]")?.focus({ preventScroll: true });
  }, [step, opened, loading]);

  async function open(resume: Tower | null) {
    setOpened(true); setLoading(true); setGame(resume);
    live.current.game = resume;
    try {
      const { TowerScene } = await import("./family-tower-scene");
      if (!canvas.current) return;
      scene.current = new TowerScene(canvas.current, {
        reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
        tags: () => tags.current,
        onStation: (station) => live.current.act(station),
        onNear: setNear, onRide: setRide,
      });
      scene.current.sound.wake();
      if (resume && resume.phase !== "arrived") scene.current.setView("room");
    } catch { setFlat(true); }
    setLoading(false); frame();
  }

  function begin() {
    const next = newTower(mode, picks);
    live.current.game = next;
    setGame(next);
    scene.current?.setView("room"); scene.current?.setVault(0); scene.current?.payday(next.players[0].coins);
    frame();
  }

  async function act(station: Station) {
    const before = live.current.game;
    if (!before || live.current.busy || before.phase !== "week") return;
    const p = before.players[before.turn];
    if (station === "work" ? p.worked : p.coins < 1) return;
    live.current.busy = true; setBusy(true);
    await scene.current?.go(station);
    const next = station === "work" ? openQuiz(before) : spendCoin(before, station);
    setGame(next);
    if (station === "vault") scene.current?.saved(p.vault, p.vault + coinValue);
    if (station === "treat") scene.current?.treat();
    live.current.busy = false; setBusy(false);
  }
  live.current.game = game; live.current.act = act;

  /** Aplica un cambio de turno y, si toca, muestra la paga nueva o abre el piso. */
  function advance(next: Tower) {
    if (!game) return;
    setGame(next);
    const s = scene.current; if (!s) return;
    if (next.phase === "surprise") s.surprise(game.players[game.turn].vault, next.players[next.turn].vault);
    else if (next.phase === "ready") s.celebrate();
    else if (next.phase === "week") setTimeout(() => s.payday(next.players[next.turn].coins), 350);
  }
  function answer(emergency: boolean) {
    const next = answerQuiz(game!, emergency);
    setGame(next); scene.current?.react(quizRight(next));
  }
  async function board() {
    const riding = startRide(game!);
    setGame(riding); setRide(null);
    frame();
    const rail = await scene.current?.startRide(calmness(riding), calmRide) ?? [];
    setGame(finishRide(riding, rail)); setRide(null); frame();
  }
  function restart() { setGame(null); setSaved(null); scene.current?.setView("setup"); frame(); }

  if (!opened) return <div className="tw" data-arkez-localized>
    <div className="tw-cover">
      <img src={poster.src} width={1600} height={900} alt={t(T("Muñecos de bloques frente a la Torre del Ahorro, con la bóveda en el sótano y una montaña rusa en la fachada", "Block characters in front of Savings Tower, with the vault in the basement and a roller coaster on the facade"))} />
      <div className="tw-cover-card">
        <p className="tw-kicker">{t(T("Adelanto · Sótano y primera montaña rusa", "Preview · Basement and first roller coaster"))}</p>
        <h3>{t(T("Llena la bóveda. Abre el piso. Sube.", "Fill the vault. Open the floor. Ride up."))}</h3>
        <div className="tw-row">
          {saved && <button type="button" className="tw-main" onClick={() => void open(saved)}>{t(T("Seguir la partida", "Resume game"))}</button>}
          <button type="button" className={saved ? "tw-soft" : "tw-main"} onClick={() => void open(null)}>{t(saved ? T("Empezar de nuevo", "Start over") : T("Jugar en 3D", "Play in 3D"))}</button>
        </div>
      </div>
    </div>
  </div>;

  const quiz = game?.phase === "quiz" ? quizzes.find((q) => q.id === game.quiz!.id)! : null;
  const surprise = game?.phase === "surprise" ? surprises.find((s) => s.id === game.surprise!.id)! : null;
  const riding = game?.phase === "ride";
  const pocket = player ? player.coins * coinValue : 0;

  return <div className="tw" data-arkez-localized>
    <div className="tw-stage" ref={stage} data-view={riding ? "ride" : view} data-flat={flat || undefined}>
      <div className="tw-screen">
        <canvas ref={canvas} tabIndex={flat ? -1 : 0} role="img" aria-label={t(view === "room" && !riding
          ? T("Sótano de la torre en 3D. Con las flechas caminas; con Enter usas la estación cercana. Todo se puede hacer también con los botones del panel.", "3D tower basement. Arrow keys walk; Enter uses the nearby station. Everything can also be done with the panel buttons.")
          : T("La Torre del Ahorro en 3D", "Savings Tower in 3D"))} />
        {loading && <p className="tw-loading" role="status">{t(T("Construyendo la torre…", "Building the tower…"))}</p>}
        {flat && <p className="tw-loading">{t(T("Este equipo no puede mostrar el 3D. Puedes jugar igual con los botones.", "This device can't show the 3D view. You can still play with the buttons."))}</p>}
        <div className="tw-tags" aria-hidden="true">{([["vault", T("Bóveda", "Vault")], ["treat", T("Antojos", "Treats")], ["work", T("Reto", "Challenge")]] as const).map(([id, label]) =>
          <button key={id} type="button" tabIndex={-1} ref={(el) => { tags.current[id] = el; }} data-near={near === id || undefined} hidden={game?.phase !== "week"} onClick={() => void act(id)}>{t(label)}</button>)}</div>
        {!flat && <button type="button" className="tw-sound" aria-pressed={sound} onClick={() => { setSound(!sound); if (scene.current) scene.current.sound.on = !sound; }}>
          <span aria-hidden="true">{sound ? "🔊" : "🔇"}</span><span className="tw-sr">{t(T("Sonido", "Sound"))}</span></button>}
        {riding && ride && <div className="tw-ride">
          <div className="tw-ride-top"><b>{t(T("Conduce", "Driving"))}: {t(nameOf(game.players[ride.driver].avatar))}</b><span>🪙 {ride.coins}</span><span>🍦 {ride.treats}</span></div>
          <div className="tw-ride-bar"><i style={{ width: `${ride.progress * 100}%` }} /></div>
          <div className="tw-ride-pads">
            <button type="button" aria-label={t(T("Carril izquierdo", "Left lane"))} onClick={() => scene.current?.steer(-1)}>◀</button>
            <button type="button" className="tw-skip" onClick={() => scene.current?.skipRide()}>{t(T("Saltar", "Skip"))}</button>
            <button type="button" aria-label={t(T("Carril derecho", "Right lane"))} onClick={() => scene.current?.steer(1)}>▶</button>
          </div>
        </div>}
      </div>

      <div className="tw-panel" ref={panel}>
        {!game ? <Setup t={t} mode={mode} setMode={setMode} picks={picks} setPicks={setPicks} onStart={begin} disabled={loading} />
          : riding ? <>
            <h3 tabIndex={-1} data-focus>{t(T("¡Subiendo al piso 1!", "Heading up to floor 1!"))}</h3>
            <p>{t(T("Cambia de carril con ◀ ▶, las flechas o deslizando el dedo. Recoge monedas y esquiva los antojos.", "Switch lanes with ◀ ▶, the arrow keys or a swipe. Grab coins and dodge the treats."))}</p>
          </>
          : game.phase === "arrived" ? <Arrived game={game} t={t} onRestart={restart} />
          : game.phase === "ready" ? <>
            <p className="tw-kicker">{t(floors[0].name)}</p>
            <h3 tabIndex={-1} data-focus>{t(T("¡Piso abierto!", "Floor unlocked!"))}</h3>
            <p>{t(calmness(game) > 0.7
              ? T("El colchón está firme: la primera caída será corta.", "Your cushion is solid: the first drop will be short.")
              : T("Hubo sorpresas sin cubrir o antojos de más: la primera caída será más honda.", "Some surprises went uncovered or there were extra treats: the first drop will be deeper."))}</p>
            <button type="button" className="tw-main" onClick={() => void board()}>{t(calmRide || flat ? T("Subir en ascensor", "Take the elevator") : T("Subir a la montaña rusa", "Board the roller coaster"))}</button>
            {!flat && <label className="tw-check"><input type="checkbox" checked={calmRide} onChange={(e) => setCalmRide(e.target.checked)} /> {t(T("Prefiero el ascensor tranquilo", "I prefer the calm elevator"))}</label>}
          </>
          : player && <>
            <header className="tw-turn">
              <i className="tw-dot" style={dot(player.avatar)} aria-hidden="true" />
              <div><p className="tw-kicker">{t(T(`Semana ${game.week}`, `Week ${game.week}`))}</p><h3 tabIndex={-1} data-focus>{t(nameOf(player.avatar))}</h3></div>
              <span className="tw-pocket" aria-label={t(T(`$${pocket} para decidir`, `$${pocket} to decide`))}>{player.coins > 0 ? "🪙".repeat(player.coins) : "–"}</span>
            </header>
            <Shelves vault={player.vault} t={t} />

            {quiz ? <section className="tw-card" aria-live="polite">
              <p className="tw-kicker">{t(T("Reto · ¿Usarías la bóveda?", "Challenge · Would you use the vault?"))}</p>
              <p className="tw-ask">{t(quiz.ask)}</p>
              {game.quiz!.answer === null ? <div className="tw-row">
                <button type="button" onClick={() => answer(true)}>{t(T("Sí, es emergencia", "Yes, it's an emergency"))}</button>
                <button type="button" onClick={() => answer(false)}>{t(T("No, puede esperar", "No, it can wait"))}</button>
              </div> : <>
                <p><b>{t(quizRight(game) ? T("¡Bien! Ganas una moneda de $5.", "Right! You earn a $5 coin.") : T("Esta vez no.", "Not this time."))}</b> {t(quiz.why)}</p>
                <button type="button" className="tw-main" onClick={() => setGame(closeQuiz(game))}>{t(T("Seguir", "Continue"))}</button>
              </>}
            </section>
            : surprise ? <section className="tw-card tw-alert" aria-live="polite">
              <p className="tw-ask"><span aria-hidden="true">{surprise.icon}</span> {t(surprise.title)}: ${surprise.cost}</p>
              <p>{t(game.surprise!.paid === surprise.cost
                ? T("La bóveda lo pagó completo. Para eso está.", "The vault covered it all. That's what it's for.")
                : T(`La bóveda solo tenía $${game.surprise!.paid}. Faltaron $${surprise.cost - game.surprise!.paid}: la vía tendrá una caída más honda.`, `The vault only had $${game.surprise!.paid}. You were $${surprise.cost - game.surprise!.paid} short: the track will have a deeper drop.`))}</p>
              <p className="tw-talk">💬 {t(surprise.talk)}</p>
              <button type="button" className="tw-main" onClick={() => advance(closeSurprise(game))}>{t(T("Seguir", "Continue"))}</button>
            </section>
            : <section className="tw-actions">
              <p>{player.coins > 0
                ? t(T(`Entraron $${income} y $${weeklyCost} pagaron los gastos. ¿Qué haces con cada moneda de $${coinValue}?`, `$${income} came in and $${weeklyCost} paid the bills. What will you do with each $${coinValue} coin?`))
                : t(T("Ya usaste tus monedas de esta semana.", "You've used this week's coins."))}</p>
              {player.coins > 0 && <button type="button" className="tw-main" disabled={busy} onClick={() => void act("vault")}>{t(T(`Guardar $${coinValue} en la bóveda`, `Put $${coinValue} in the vault`))}</button>}
              {player.coins > 0 && <button type="button" disabled={busy} onClick={() => void act("treat")}>{t(T(`Darme un antojo de $${coinValue}`, `Buy a $${coinValue} treat`))}</button>}
              {!player.worked && <button type="button" disabled={busy} onClick={() => void act("work")}>{t(T(`Hacer el reto y ganar $${coinValue}`, `Take the challenge to earn $${coinValue}`))}</button>}
              {player.coins === 0 && <button type="button" className="tw-main" disabled={busy} onClick={() => advance(endWeek(game))}>{t(T("Terminar la semana", "End the week"))}</button>}
            </section>}

            {game.players.length > 1 && <ul className="tw-party">{game.players.map((p, i) => <li key={p.avatar} data-on={i === game.turn || undefined}>
              <i className="tw-dot" style={dot(p.avatar)} aria-hidden="true" /> {t(nameOf(p.avatar))} <b>{p.done ? "✓ " : ""}${p.vault}</b></li>)}</ul>}
          </>}
        {game && !riding && game.phase !== "arrived" && <button type="button" className="tw-link" onClick={restart}>{t(T("Empezar otra partida", "Start another game"))}</button>}
      </div>
    </div>
  </div>;
}

function dot(id: string): CSSProperties {
  const a = avatars.find((v) => v.id === id)!;
  return { background: `linear-gradient(${a.top} 55%, ${a.bottom} 55%)` };
}

function Shelves({ vault, t }: { vault: number; t: (x: Text) => string }) {
  return <div className="tw-shelves" role="img" aria-label={t(T(`Bóveda: $${vault} de $${vaultTarget}`, `Vault: $${vault} of $${vaultTarget}`))}>
    <p><b>{t(T("Bóveda", "Vault"))}</b> <span>${vault} / ${vaultTarget}</span></p>
    <div>{[0, 1, 2].map((i) => <span key={i} data-full={vault >= (i + 1) * weeklyCost || undefined}>
      <i style={{ transform: `scaleX(${Math.max(0, Math.min(1, vault / weeklyCost - i))})` }} /><small>{t(T(`Semana ${i + 1}`, `Week ${i + 1}`))}</small></span>)}</div>
  </div>;
}

function Setup({ t, mode, setMode, picks, setPicks, onStart, disabled }: {
  t: (x: Text) => string; mode: Mode; setMode(m: Mode): void; picks: Pick[]; setPicks(p: Pick[]): void; onStart(): void; disabled: boolean;
}) {
  const [editing, setEditing] = useState(0);
  const now = Math.min(editing, picks.length - 1), current = picks[now];
  const edit = (change: Partial<Pick>) => setPicks(picks.map((p, i) => i === now ? { ...p, ...change } : p));
  const resize = (n: number) => {
    const next = picks.slice(0, n);
    while (next.length < n) next.push({ avatar: avatars.find((a) => !next.some((p) => p.avatar === a.id))!.id, goal: goals[next.length].id });
    setPicks(next); setEditing(Math.min(now, n - 1));
  };
  return <form className="tw-setup" onSubmit={(e) => { e.preventDefault(); onStart(); }}>
    <h3 tabIndex={-1} data-focus>{t(T("Arma tu equipo", "Build your team"))}</h3>
    <fieldset><legend>{t(T("¿Cuántos juegan?", "How many players?"))}</legend><div className="tw-seg">{[1, 2, 3, 4].map((n) =>
      <label key={n}><input type="radio" name="tw-count" checked={picks.length === n} onChange={() => resize(n)} /><span>{n}</span></label>)}</div></fieldset>
    <fieldset><legend>{t(T("Edades", "Ages"))}</legend><div className="tw-seg">
      <label><input type="radio" name="tw-mode" checked={mode === "kids"} onChange={() => setMode("kids")} /><span>{t(T("7 a 12", "7 to 12"))}</span></label>
      <label><input type="radio" name="tw-mode" checked={mode === "teens"} onChange={() => setMode("teens")} /><span>{t(T("13 a 17", "13 to 17"))}</span></label></div></fieldset>
    {picks.length > 1 && <div className="tw-seg tw-who" role="group" aria-label={t(T("Jugador que eliges", "Player you're setting up"))}>{picks.map((p, i) =>
      <button key={i} type="button" aria-pressed={i === now} onClick={() => setEditing(i)}><i className="tw-dot" style={dot(p.avatar)} aria-hidden="true" />{t(nameOf(p.avatar))}</button>)}</div>}
    <fieldset><legend>{t(T("Muñeco", "Character"))}</legend><div className="tw-pick">{avatars.map((a) => {
      const taken = picks.some((p, i) => i !== now && p.avatar === a.id);
      return <label key={a.id}><input type="radio" name="tw-avatar" disabled={taken} checked={current.avatar === a.id} onChange={() => edit({ avatar: a.id })} /><span><i className="tw-dot" style={dot(a.id)} aria-hidden="true" />{t(a.name)}</span></label>;
    })}</div></fieldset>
    <fieldset><legend>{t(T("¿Para qué ahorras?", "What are you saving for?"))}</legend><div className="tw-pick">{goals.map((g) =>
      <label key={g.id}><input type="radio" name="tw-goal" checked={current.goal === g.id} onChange={() => edit({ goal: g.id })} /><span><span aria-hidden="true">{g.icon}</span> {t(g.name)}</span></label>)}</div></fieldset>
    <button type="submit" className="tw-main" disabled={disabled}>{t(T("Entrar a la torre", "Enter the tower"))}</button>
  </form>;
}

function Arrived({ game, t, onRestart }: { game: Tower; t: (x: Text) => string; onRestart(): void }) {
  return <>
    <p className="tw-kicker">{t(floors[1].name)}</p>
    <h3 tabIndex={-1} data-focus>{t(T("¡Piso 1 alcanzado!", "You made it to floor 1!"))}</h3>
    <ul className="tw-results">{game.players.map((p) => <li key={p.avatar}>
      <p><i className="tw-dot" style={dot(p.avatar)} aria-hidden="true" /> <b>{t(nameOf(p.avatar))}</b> <span>{t(T("Bóveda", "Vault"))} ${p.vault} · 🪙 {p.railCoins}</span></p>
      <ul>{badgesOf(p).map((id) => <li key={id}><span aria-hidden="true">{badges[id].icon}</span> <b>{t(badges[id].name)}.</b> {t(badges[id].text)}.</li>)}</ul>
    </li>)}</ul>
    <p className="tw-talk">💬 {t(T("Si mañana faltara un ingreso en casa, ¿cuántas semanas alcanzaría lo guardado?", "If an income stopped tomorrow, how many weeks would your savings last?"))}</p>
    <ol className="tw-floors" reversed>{[...floors].reverse().map((f) => <li key={f.id} data-on={f.ready || undefined}>{t(f.name)} <span>{f.ready ? "✓" : t(T("En construcción", "Under construction"))}</span></li>)}</ol>
    <button type="button" className="tw-main" onClick={onRestart}>{t(T("Jugar otra vez", "Play again"))}</button>
  </>;
}
