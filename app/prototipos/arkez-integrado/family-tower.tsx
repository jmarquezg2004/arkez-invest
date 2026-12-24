"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLanguage } from "./language";
import {
  avatars, badges, coinValue, floors, goals, income, quizzes, surprises, vaultTarget, weekPlan, weeklyCost, weeks,
  type Mode, type Station, type Text,
} from "./family-tower-data";
import {
  advance, answerQuiz, badgesOf, calmness, choose, finishRide, missing, needsRescue, newTower, quizRight, rescue, restore, startRide, toChoice,
  type Tower,
} from "./family-tower-logic";
import type { RideInfo, TowerScene } from "./family-tower-scene";
import poster from "./illustrations/torre-ahorro.webp";
import faces from "./illustrations/torre-avatares.webp";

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
  const [picks, setPicks] = useState<Pick[]>([{ avatar: "zorro", goal: "cercano" }, { avatar: "panda", goal: "viaje" }]);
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
  // Cada turno empieza en su lugar: monedas nuevas, mesa del reto o la sorpresa.
  const week = game?.week;
  useEffect(() => {
    const s = scene.current, g = live.current.game; if (!s || loading || !g || view !== "room") return;
    const p = g.players[g.turn];
    s.setActive(g.turn); s.setVault(p.vault);
    if (g.phase === "quiz") void s.go("work");
    else if (g.phase === "surprise") s.surprise(p.vault + g.surprise!.paid, p.vault);
    else if (g.phase === "choose") s.payday(p.coins);
  }, [turn, week, loading, view]);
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
    scene.current?.setView("room"); 
    frame();
  }

  /** Una decisión por semana: el avatar va por el antojo, si lo hay, y después a la bóveda. */
  async function decide(treats: number) {
    const before = live.current.game;
    if (!before || live.current.busy || before.phase !== "choose") return;
    const next = choose(before, treats); if (next === before) return;
    live.current.busy = true; setBusy(true);
    const s = scene.current, p = before.players[before.turn];
    if (s && treats > 0) { await s.go("treat"); s.treat(); await new Promise((done) => setTimeout(done, 550)); }
    if (s && next.last!.saved > 0) { await s.go("vault"); s.saved(p.vault, p.vault + next.last!.saved); }
    live.current.busy = false; setBusy(false);
    if (live.current.game === before) setGame(next);
  }
  live.current.game = game;
  live.current.act = (station) => { if (station === "vault") void decide(0); if (station === "treat") void decide(1); };

  function forward() {
    const next = advance(game!);
    setGame(next);
    if (next.phase === "ready") scene.current?.celebrate();
  }
  function answer(emergency: boolean) {
    const next = answerQuiz(game!, emergency);
    setGame(next); scene.current?.react(quizRight(next));
  }
  async function sellToys() {
    const before = game!, p = before.players[before.turn], next = rescue(before);
    setGame(next);
    await scene.current?.go("vault"); scene.current?.saved(p.vault, vaultTarget);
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
      <img src={poster.src} width={1600} height={900} alt={t(T("Avatares animales de bloques frente a la Torre del Ahorro, con la bóveda en el sótano y una montaña rusa en la fachada", "Block animal avatars in front of Savings Tower, with the vault in the basement and a roller coaster on the facade"))} />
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

  return <div className="tw" data-arkez-localized>
    <div className="tw-stage" ref={stage} data-view={riding ? "ride" : view} data-flat={flat || undefined}>
      <div className="tw-screen">
        <canvas ref={canvas} tabIndex={flat ? -1 : 0} role="img" aria-label={t(view === "room" && !riding
          ? T("Sótano de la torre en 3D. Con las flechas caminas; con Enter usas la estación cercana. Todo se puede hacer también con los botones del panel.", "3D tower basement. Arrow keys walk; Enter uses the nearby station. Everything can also be done with the panel buttons.")
          : T("La Torre del Ahorro en 3D", "Savings Tower in 3D"))} />
        {loading && <p className="tw-loading" role="status">{t(T("Construyendo la torre…", "Building the tower…"))}</p>}
        {flat && <p className="tw-loading">{t(T("Este equipo no puede mostrar el 3D. Puedes jugar igual con los botones.", "This device can't show the 3D view. You can still play with the buttons."))}</p>}
        <div className="tw-tags" aria-hidden="true">{([["vault", T("Guardar todo", "Save it all")], ["treat", T("Un antojo", "One treat")]] as const).map(([id, label]) =>
          <button key={id} type="button" tabIndex={-1} ref={(el) => { tags.current[id] = el; }} data-near={near === id || undefined} hidden={game?.phase !== "choose" || busy} onClick={() => live.current.act(id)}>{t(label)}</button>)}</div>
        {!flat && <button type="button" className="tw-sound" aria-pressed={sound} onClick={() => { setSound(!sound); if (scene.current) scene.current.sound.on = !sound; }}>
          <span aria-hidden="true">{sound ? "🔊" : "🔇"}</span><span className="tw-sr">{t(T("Sonido", "Sound"))}</span></button>}
        {riding && ride && <div className="tw-ride">
          <div className="tw-ride-top"><b>{t(T("Conduce", "Driving"))}: {nameOf(game.players[ride.driver].avatar)}</b><span>🪙 {ride.coins}</span><span>🍦 {ride.treats}</span></div>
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
              : T("A alguna bóveda le faltó dinero: la primera caída será más honda.", "One of the vaults came up short: the first drop will be deeper."))}</p>
            <button type="button" className="tw-main" onClick={() => void board()}>{t(calmRide || flat ? T("Subir en ascensor", "Take the elevator") : T("Subir a la montaña rusa", "Board the roller coaster"))}</button>
            {!flat && <label className="tw-check"><input type="checkbox" checked={calmRide} onChange={(e) => setCalmRide(e.target.checked)} /> {t(T("Prefiero el ascensor tranquilo", "I prefer the calm elevator"))}</label>}
          </>
          : player && <>
            <ol className="tw-weeks" aria-label={t(T(`Semana ${game.week} de ${weeks}`, `Week ${game.week} of ${weeks}`))}>{weekPlan.map((w, i) =>
              <li key={w.icon} data-on={i + 1 === game.week || undefined} data-past={i + 1 < game.week || undefined}><small>{t(T(`Semana ${i + 1}`, `Week ${i + 1}`))}</small><span><span aria-hidden="true">{i + 1 < game.week ? "✓" : w.icon}</span> {t(w.name)}</span></li>)}</ol>
            <header className="tw-turn">
              <Face id={player.avatar} />
              <div><p className="tw-kicker">{t(T("Turno de", "Turn"))}</p><h3 tabIndex={-1} data-focus>{nameOf(player.avatar)}</h3></div>
            </header>
            <Shelves vault={player.vault} t={t} />

            {quiz ? <section className="tw-card" aria-live="polite">
              <p className="tw-kicker">{t(T("Reto · ¿Usarías la bóveda para esto?", "Challenge · Would you use the vault for this?"))}</p>
              <p className="tw-ask">{t(quiz.ask)}</p>
              {game.quiz!.answer === null ? <div className="tw-row">
                <button type="button" onClick={() => answer(true)}>{t(T("Sí, es emergencia", "Yes, it's an emergency"))}</button>
                <button type="button" onClick={() => answer(false)}>{t(T("No, puede esperar", "No, it can wait"))}</button>
              </div> : <>
                <p><b>{t(quizRight(game) ? T(`¡Bien! Ganas $${coinValue} más.`, `Right! You earn $${coinValue} more.`) : T("Esta vez no.", "Not this time."))}</b> {t(quiz.why)}</p>
                <button type="button" className="tw-main" onClick={() => setGame(toChoice(game))}>{t(T("Repartir mis monedas", "Split my coins"))}</button>
              </>}
            </section>
            : surprise ? <section className="tw-card tw-alert" aria-live="polite">
              <p className="tw-ask"><span aria-hidden="true">{surprise.icon}</span> {t(surprise.title)}: ${surprise.cost}</p>
              <p>{t(game.surprise!.paid === surprise.cost
                ? T("La bóveda lo pagó completo. Para eso está.", "The vault covered it all. That's what it's for.")
                : T(`La bóveda solo tenía $${game.surprise!.paid}. Faltaron $${surprise.cost - game.surprise!.paid}.`, `The vault only had $${game.surprise!.paid}. You were $${surprise.cost - game.surprise!.paid} short.`))}</p>
              <p className="tw-talk">💬 {t(surprise.talk)}</p>
              <button type="button" className="tw-main" onClick={() => setGame(toChoice(game))}>{t(T("Repartir mis monedas", "Split my coins"))}</button>
            </section>
            : game.phase === "result" ? <section className="tw-card" aria-live="polite">
              <p className="tw-ask">{t(T(`Guardaste $${game.last!.saved}.`, `You saved $${game.last!.saved}.`))}{game.last!.treats > 0 && <> {t(T(`Gastaste $${game.last!.treats * coinValue} en antojos.`, `You spent $${game.last!.treats * coinValue} on treats.`))}</>}</p>
              <p>{t(missing(player) === 0 ? T("¡Tu bóveda ya cubre 3 semanas de gastos!", "Your vault now covers 3 weeks of expenses!")
                : T(`Te faltan $${missing(player)} para llenar la bóveda.`, `You need $${missing(player)} more to fill the vault.`))}</p>
              <button type="button" className="tw-main" onClick={forward}>{t(nextLabel(game))}</button>
            </section>
            : game.phase === "rescue" ? <section className="tw-card tw-alert" aria-live="polite">
              <p className="tw-ask">🧸 {t(T(`Te faltaron $${missing(player)}`, `You're $${missing(player)} short`))}</p>
              <p>{t(T("Vendes juguetes que ya no usas y completas la bóveda. Subes igual, pero la caída será más honda.", "You sell toys you no longer use and fill the vault. You still go up, but the drop will be deeper."))}</p>
              <button type="button" className="tw-main" onClick={() => void sellToys()}>{t(T(`Vender juguetes y guardar $${missing(player)}`, `Sell toys and save $${missing(player)}`))}</button>
            </section>
            : <section className="tw-actions">
              <p>{t(T(`Entraron $${income} y $${weeklyCost} pagaron los gastos.`, `$${income} came in and $${weeklyCost} paid the bills.`))} {player.coins * coinValue > income - weeklyCost && t(T(`Más $${coinValue} del reto.`, `Plus $${coinValue} from the challenge.`))} <b>{t(T(`¿Qué haces con tus $${player.coins * coinValue}?`, `What will you do with your $${player.coins * coinValue}?`))}</b></p>
              {[0, 1, 2].map((n) => <button key={n} type="button" className={n ? undefined : "tw-main"} disabled={busy} onClick={() => void decide(n)}>{t(n === 0
                ? T(`Guardar los $${player.coins * coinValue}`, `Save all $${player.coins * coinValue}`)
                : T(`Guardar $${(player.coins - n) * coinValue} y ${n === 1 ? "un antojo" : "dos antojos"}`, `Save $${(player.coins - n) * coinValue} and buy ${n === 1 ? "one treat" : "two treats"}`))}</button>)}
            </section>}

            {game.players.length > 1 && <ul className="tw-party">{game.players.map((p, i) => <li key={p.avatar} data-on={i === game.turn || undefined}>
              <Face id={p.avatar} /> {nameOf(p.avatar)} <b>${p.vault}</b></li>)}</ul>}
          </>}
        {game && !riding && game.phase !== "arrived" && <button type="button" className="tw-link" onClick={restart}>{t(T("Empezar otra partida", "Start another game"))}</button>}
      </div>
    </div>
  </div>;
}

/** El botón siempre dice qué pasa después. */
function nextLabel(game: Tower): Text {
  if (needsRescue(game)) return T("Completar lo que falta", "Cover the gap");
  const last = game.turn === game.players.length - 1, next = nameOf(game.players[last ? 0 : game.turn + 1].avatar);
  if (last && game.week === weeks) return T("¡Abrir el piso!", "Unlock the floor!");
  if (!last) return T(`Sigue ${next}`, `${next}'s turn`);
  return game.players.length > 1 ? T(`Semana ${game.week + 1}: sigue ${next}`, `Week ${game.week + 1}: ${next}'s turn`) : T(`Ir a la semana ${game.week + 1}`, `Go to week ${game.week + 1}`);
}

/** Retrato del avatar, sacado del propio 3D. */
function Face({ id }: { id: string }) {
  const at = avatars.findIndex((a) => a.id === id);
  return <i className="tw-face" style={{ backgroundImage: `url(${faces.src})`, backgroundPosition: `${(at / (avatars.length - 1)) * 100}% 0` }} aria-hidden="true" />;
}

function Shelves({ vault, t }: { vault: number; t: (x: Text) => string }) {
  return <div className="tw-shelves" role="img" aria-label={t(T(`Bóveda: $${vault} de $${vaultTarget}`, `Vault: $${vault} of $${vaultTarget}`))}>
    <p><b>{t(T("Meta: 3 semanas de gastos", "Goal: 3 weeks of expenses"))}</b> <span>${vault} / ${vaultTarget}</span></p>
    <div>{[0, 1, 2].map((i) => <span key={i} data-full={vault >= (i + 1) * weeklyCost || undefined}>
      <i style={{ transform: `scaleX(${Math.max(0, Math.min(1, vault / weeklyCost - i))})` }} /><small>{`$${(i + 1) * weeklyCost}`}</small></span>)}</div>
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
    {picks.length > 1 && <div className="tw-seg tw-who" role="group" aria-label={t(T("Jugador que escoge", "Player choosing now"))}>{picks.map((p, i) =>
      <button key={i} type="button" aria-pressed={i === now} onClick={() => setEditing(i)}><Face id={p.avatar} /><span><small>{t(T(`Jugador ${i + 1}`, `Player ${i + 1}`))}</small>{nameOf(p.avatar)}</span></button>)}</div>}
    <fieldset><legend>{t(picks.length > 1 ? T(`Jugador ${now + 1}, escoge tu avatar`, `Player ${now + 1}, choose your avatar`) : T("Escoge tu avatar", "Choose your avatar"))}</legend><div className="tw-faces">{avatars.map((a) => {
      const owner = picks.findIndex((p, i) => i !== now && p.avatar === a.id);
      return <label key={a.id}><input type="radio" name="tw-avatar" disabled={owner >= 0} checked={current.avatar === a.id} onChange={() => edit({ avatar: a.id })} />
        <span><Face id={a.id} /><b>{a.name}</b><small>{t(owner < 0 ? a.kind : T(`Jugador ${owner + 1}`, `Player ${owner + 1}`))}</small></span></label>;
    })}</div></fieldset>
    <fieldset><legend>{t(T("¿Para qué ahorras?", "What are you saving for?"))}</legend><div className="tw-pick">{goals.map((g) =>
      <label key={g.id}><input type="radio" name="tw-goal" checked={current.goal === g.id} onChange={() => edit({ goal: g.id })} /><span><span aria-hidden="true">{g.icon}</span> {t(g.name)}</span></label>)}</div></fieldset>
    <fieldset><legend>{t(T("Edades", "Ages"))}</legend><div className="tw-seg">
      <label><input type="radio" name="tw-mode" checked={mode === "kids"} onChange={() => setMode("kids")} /><span>{t(T("7 a 12", "7 to 12"))}</span></label>
      <label><input type="radio" name="tw-mode" checked={mode === "teens"} onChange={() => setMode("teens")} /><span>{t(T("13 a 17", "13 to 17"))}</span></label></div></fieldset>
    <button type="submit" className="tw-main" disabled={disabled}>{t(T("Entrar a la torre", "Enter the tower"))}</button>
  </form>;
}

function Arrived({ game, t, onRestart }: { game: Tower; t: (x: Text) => string; onRestart(): void }) {
  return <>
    <p className="tw-kicker">{t(floors[1].name)}</p>
    <h3 tabIndex={-1} data-focus>{t(T("¡Piso 1 alcanzado!", "You made it to floor 1!"))}</h3>
    <ul className="tw-results">{game.players.map((p) => <li key={p.avatar}>
      <p><Face id={p.avatar} /> <b>{nameOf(p.avatar)}</b> <span>{t(T("Bóveda", "Vault"))} ${p.vault} · 🪙 {p.railCoins}</span></p>
      <ul>{badgesOf(p).map((id) => <li key={id}><span aria-hidden="true">{badges[id].icon}</span> <b>{t(badges[id].name)}.</b> {t(badges[id].text)}.</li>)}</ul>
    </li>)}</ul>
    <p className="tw-talk">💬 {t(T("Si mañana faltara un ingreso en casa, ¿cuántas semanas alcanzaría lo guardado?", "If an income stopped tomorrow, how many weeks would your savings last?"))}</p>
    <p><b>{t(T("Aquí termina el adelanto.", "This is the end of the preview."))}</b> {t(T("Los demás pisos están en construcción.", "The other floors are under construction."))}</p>
    <ol className="tw-floors" reversed>{[...floors].reverse().map((f) => <li key={f.id} data-on={f.ready || undefined}>{t(f.name)} <span>{f.ready ? "✓" : t(T("En construcción", "Under construction"))}</span></li>)}</ol>
    <button type="button" className="tw-main" onClick={onRestart}>{t(T("Jugar otra vez", "Play again"))}</button>
  </>;
}
