"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLanguage } from "./language";
import { avatars, badges, dangers, floors, goals, vaultTarget, wants, weekPlan, weeklyCost, weeks, type Mode, type Text } from "./family-tower-data";
import { badgesOf, calmness, finishPlay, finishRide, kindOf, newTower, restore, startRide, surpriseOf, type Tower } from "./family-tower-logic";
import type { PlayInfo, RideInfo, TowerScene } from "./family-tower-scene";
import { playTime } from "./family-tower-play";
import poster from "./illustrations/torre-ahorro.webp";
import faces from "./illustrations/torre-avatares.webp";

const storageKey = "arkez-torre-ahorro";
const T = (es: string, en: string): Text => ({ es, en });
const nameOf = (id: string) => avatars.find((a) => a.id === id)!.name;
const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const calmMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
type Pick = { avatar: string; goal: string };
/** Lo que pasó en el reto recién jugado; se muestra unos segundos y sigue solo. */
type Outcome = { turn: number; avatar: string; title: Text; gain: number; vault: number; lesson: Text | null; short: number };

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
  const [playing, setPlaying] = useState(false);
  const [info, setInfo] = useState<PlayInfo | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [wiping, setWiping] = useState(0);
  const [ride, setRide] = useState<RideInfo | null>(null);
  const [calmRide, setCalmRide] = useState(false);
  const [sound, setSound] = useState(true);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<TowerScene | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const run = useRef(0);
  const frame = () => requestAnimationFrame(() => stage.current?.scrollIntoView({ block: "start", behavior: "auto" }));

  useEffect(() => {
    try { setSaved(restore(localStorage.getItem(storageKey))); } catch {}
    setCalmRide(calmMotion());
    return () => { run.current += 1; scene.current?.dispose(); scene.current = null; };
  }, []);
  useEffect(() => {
    if (!opened) return;
    try { if (game) localStorage.setItem(storageKey, JSON.stringify(game)); else localStorage.removeItem(storageKey); } catch {}
  }, [game, opened]);

  // Lo que se ve en 3D siempre sale del estado del juego.
  const party = (game?.players ?? picks).map((p) => p.avatar).join(",");
  const view = !game ? "setup" : game.phase === "arrived" ? "arrived" : "room";
  const turn = outcome?.turn ?? game?.turn ?? 0, vault = outcome?.vault ?? game?.players[turn].vault ?? 0;
  useEffect(() => {
    const s = scene.current; if (!s || loading) return;
    s.setParty(party.split(","), turn); s.setView(view);
  }, [party, loading]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const s = scene.current; if (!s || loading || playing || view !== "room") return;
    s.setActive(turn); if (!outcome?.short) s.setVault(vault);
  }, [turn, vault, loading, playing, view, outcome]);
  // Teclado y lector de pantalla siguen cada pantalla nueva.
  const step = playing ? "play" : outcome ? "outcome" : game ? `${game.phase}-${game.turn}-${game.week}` : "setup", first = useRef(true);
  useEffect(() => {
    if (!opened || loading) return;
    if (first.current) { first.current = false; return; }
    if (playing) canvas.current?.focus({ preventScroll: true }); else stage.current?.querySelector<HTMLElement>("[data-focus]")?.focus({ preventScroll: true });
  }, [step, opened, loading]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Transición de formas: tapa la pantalla, cambia la escena detrás y la destapa. */
  async function wipe(middle: () => void) {
    if (calmMotion()) { middle(); return; }
    setWiping((n) => n + 1); await wait(520); middle();
  }

  async function open(resume: Tower | null) {
    setOpened(true); setLoading(true); setGame(resume); setOutcome(null); setPlaying(false); setWiping(0); first.current = true;
    try {
      const { TowerScene } = await import("./family-tower-scene");
      if (!canvas.current) return;
      scene.current = new TowerScene(canvas.current, { reduced: calmMotion(), onPlay: setInfo, onRide: setRide });
      scene.current.sound.on = sound; scene.current.sound.wake();
    } catch { setFlat(true); }
    setLoading(false); frame();
  }
  /** Pantalla completa donde el navegador lo permite; si no, el juego igual ocupa toda la ventana. */
  function immerse() { if (matchMedia("(pointer: coarse)").matches) void stage.current?.requestFullscreen?.().catch(() => {}); }
  function surface() { if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); }
  function begin() { immerse(); void wipe(() => { setGame(newTower(mode, picks)); scene.current?.setView("room"); }); }
  function leave() {
    run.current += 1; surface(); scene.current?.dispose(); scene.current = null;
    setSaved(game && game.phase !== "arrived" ? restore(JSON.stringify(game)) : null); setPlaying(false); setOutcome(null); setInfo(null); setRide(null); setOpened(false); frame();
  }

  async function play() {
    const s = scene.current, before = game; if (!s || !before || playing) return;
    const id = ++run.current, kind = kindOf(before), player = before.players[before.turn], surprise = surpriseOf(before);
    immerse(); s.sound.wake(); setInfo(null);
    let result: Parameters<typeof finishPlay>[1] | null = null;
    await new Promise<void>((over) => { void wipe(() => {
      if (id !== run.current) return;
      setPlaying(true);
      void s.play({
        kind, vault: player.vault, cost: surprise?.cost ?? 0, mode: before.mode, title: surprise ? `${surprise.icon} ${t(surprise.title)} · $${surprise.cost}` : "",
        label: (item) => t([...dangers, ...wants].find((i) => i.id === item)!.name),
      }).then((r) => { result = r; over(); });
    }); });
    if (id !== run.current || !result) return;
    const { vault: after, missed, wrong, won, skipped } = result as Parameters<typeof finishPlay>[1], next = finishPlay(before, result);
    const short = before.week === weeks ? Math.max(0, vaultTarget - after) : 0, slip = missed[0] ?? wrong[0];
    const lesson = skipped ? null : kind === "boss" ? (won ? surprise!.talk : T("Con más ahorro, el próximo imprevisto asusta menos.", "With more savings, the next surprise is less scary.")) : [...dangers, ...wants].find((i) => i.id === slip)?.why ?? null;
    setOutcome({ turn: before.turn, avatar: player.avatar, gain: after - player.vault, vault: after, lesson, short,
      title: skipped ? T("Reto saltado", "Challenge skipped") : kind === "boss" ? (won ? T("¡Imprevisto vencido!", "Surprise defeated!") : T("Se escapó", "It got away")) : kind === "tunnel" ? (missed.length ? T("¡Saliste del túnel!", "Out of the tunnel!") : T("¡Todo arreglado!", "All fixed!")) : T("¡Qué lluvia!", "What a storm!") });
    setGame(next); setPlaying(false);
    if (short) { await wait(1500); if (id !== run.current) return; scene.current?.toys(after, vaultTarget); }
    await wait(short ? 4200 : lesson ? 4200 : 2800); if (id !== run.current) return;
    await wipe(() => { setOutcome(null); if (next.phase === "ready") scene.current?.celebrate(); });
  }
  async function board() {
    const riding = startRide(game!), id = ++run.current;
    immerse();
    await wipe(() => { setGame(riding); setRide(null); });
    const rail = await scene.current?.startRide(calmness(riding), calmRide) ?? [];
    if (id !== run.current) return;
    setGame(finishRide(riding, rail)); setRide(null); surface(); frame();
  }
  function restart() { setGame(null); setSaved(null); scene.current?.setView("setup"); frame(); }

  if (!opened) return <div className="tw" data-arkez-localized>
    <div className="tw-cover">
      <img src={poster.src} width={1600} height={900} alt={t(T("Avatares animales de bloques frente a la Torre del Ahorro, con la bóveda en el sótano y una montaña rusa en la fachada", "Block animal avatars in front of Savings Tower, with the vault in the basement and a roller coaster on the facade"))} />
      <div className="tw-cover-card">
        <p className="tw-kicker">{t(T("Adelanto · 3 retos y primera montaña rusa", "Preview · 3 challenges and first roller coaster"))}</p>
        <h3>{t(T("Atrapa. Esquiva. Vence al Imprevisto.", "Catch. Dodge. Beat the Unexpected."))}</h3>
        <div className="tw-row">
          {saved && <button type="button" className="tw-main" onClick={() => void open(saved)}>{t(T("Seguir la partida", "Resume game"))}</button>}
          <button type="button" className={saved ? "tw-soft" : "tw-main"} onClick={() => void open(null)}>{t(saved ? T("Empezar de nuevo", "Start over") : T("Jugar en 3D", "Play in 3D"))}</button>
        </div>
      </div>
    </div>
  </div>;

  const riding = game?.phase === "ride", full = !flat && !!game && game.phase !== "arrived";
  const plan = game ? weekPlan[game.week - 1] : null, player = game?.players[game.turn], surprise = game ? surpriseOf(game) : null;

  return <div className="tw" data-arkez-localized>
    <div className="tw-stage" ref={stage} data-view={riding ? "ride" : view} data-full={full || undefined} data-flat={flat || undefined}>
      <div className="tw-screen">
        <canvas ref={canvas} tabIndex={flat ? -1 : 0} role="img" aria-label={t(playing && plan ? T(`${plan.name.es}. ${plan.how.es} ${plan.hint.es}`, `${plan.name.en}. ${plan.how.en} ${plan.hint.en}`) : T("La Torre del Ahorro en 3D", "Savings Tower in 3D"))} />
        {loading && <p className="tw-loading" role="status">{t(T("Construyendo la torre…", "Building the tower…"))}</p>}
        {flat && <p className="tw-loading"><span>{t(T("Este equipo no puede mostrar el 3D.", "This device can't show the 3D view."))} <a href="#jugar">{t(T("Jueguen con el tablero de abajo", "Play the board game below"))}</a></span></p>}

        {playing && plan && player && <div className="tw-hud">
          <div className="tw-hud-top">
            <Face id={player.avatar} />
            <Meter vault={info?.vault ?? player.vault} t={t} />
          </div>
          {info?.live && <div className="tw-time" data-low={info.time < 5 || undefined}><i style={{ transform: `scaleX(${info.time / playTime[plan.kind]})` }} /></div>}
          {plan.kind === "boss" && info && info.stage === 0 && surprise && <div className="tw-boss"><span>{surprise.icon} ${info.hp}</span><b><i style={{ transform: `scaleX(${info.hp / surprise.cost})` }} /></b></div>}
          {info && info.combo > 2 && <p className="tw-combo" key={info.combo} aria-hidden="true">x{info.combo}</p>}
          {!info?.live ? <div className="tw-count"><Title text={t(plan.name)} /><p>{t(plan.how)}</p><div aria-hidden="true"><b>3</b><b>2</b><b>1</b></div></div> : <p className="tw-go" aria-hidden="true">{t(T("¡YA!", "GO!"))}</p>}
          <div className="tw-hud-pads">
            <button type="button" className="tw-skip" onClick={() => scene.current?.skipPlay()}>{t(T("Saltar reto", "Skip challenge"))}</button>
            <button type="button" className="tw-act" aria-label={t(plan.kind === "boss" ? T("Lanzar moneda", "Throw a coin") : T("Saltar", "Jump"))}
              onPointerDown={(e) => { e.preventDefault(); scene.current?.act(); scene.current?.fire(true); }} onPointerUp={() => scene.current?.fire(false)} onPointerLeave={() => scene.current?.fire(false)} onClick={(e) => { if (e.detail === 0) scene.current?.act(); }}>{plan.kind === "boss" ? "🪙" : "⤴"}</button>
          </div>
        </div>}

        {game && !playing && outcome && <div className="tw-over" role="status" key={`o${game.turn}${game.week}${game.phase}`}>
          <Title text={t(outcome.title)} focus />
          <p className="tw-gain" data-down={outcome.gain < 0 || undefined}>{outcome.gain < 0 ? "−" : "+"}${Math.abs(outcome.gain)}</p>
          <div className="tw-over-line"><Face id={outcome.avatar} /><Meter vault={outcome.short ? vaultTarget : outcome.vault} t={t} /></div>
          {outcome.short > 0 && <p className="tw-note">🧸 {t(T(`Faltaron $${outcome.short}: vendes juguetes que ya no usas y completas la bóveda.`, `You were $${outcome.short} short: you sell toys you no longer use and fill the vault.`))}</p>}
          {outcome.lesson && !outcome.short && <p className="tw-note">{t(outcome.lesson)}</p>}
        </div>}

        {game?.phase === "play" && !playing && !outcome && plan && player && <div className="tw-over" key={`c${game.turn}${game.week}`}>
          <p className="tw-tag"><Face id={player.avatar} /> {t(game.players.length > 1 ? T(`Te toca, ${nameOf(player.avatar)}`, `Your turn, ${nameOf(player.avatar)}`) : T(`Vamos, ${nameOf(player.avatar)}`, `Let's go, ${nameOf(player.avatar)}`))} · {t(T(`Reto ${game.week} de ${weeks}`, `Challenge ${game.week} of ${weeks}`))}</p>
          <Title text={t(plan.name)} />
          {surprise && <p className="tw-tag tw-gold">{surprise.icon} {t(surprise.title)} · ${surprise.cost}</p>}
          <p className="tw-how">{t(plan.how)}</p>
          <button type="button" className="tw-main tw-big" data-focus disabled={loading} onClick={() => void play()}>{t(T("¡Jugar!", "Play!"))}</button>
          <p className="tw-hint">{t(plan.hint)}</p>
        </div>}

        {game?.phase === "ready" && !outcome && <div className="tw-over">
          <p className="tw-tag">{t(floors[0].name)}</p>
          <Title text={t(T("¡Piso abierto!", "Floor unlocked!"))} />
          <p className="tw-how">{t(calmness(game) > 0.7 ? T("El colchón está firme: la primera caída será corta.", "Your cushion is solid: the first drop will be short.") : T("A alguna bóveda le faltó dinero: la primera caída será más honda.", "One of the vaults came up short: the first drop will be deeper."))}</p>
          <button type="button" className="tw-main tw-big" data-focus onClick={() => void board()}>{t(calmRide ? T("Subir en ascensor", "Take the elevator") : T("Subir a la montaña rusa", "Board the roller coaster"))}</button>
          <label className="tw-check"><input type="checkbox" checked={calmRide} onChange={(e) => setCalmRide(e.target.checked)} /> {t(T("Prefiero el ascensor tranquilo", "I prefer the calm elevator"))}</label>
        </div>}

        {riding && ride && <div className="tw-ride">
          <div className="tw-ride-top"><b>{t(T("Conduce", "Driving"))}: {nameOf(game.players[ride.driver].avatar)}</b><span>🪙 {ride.coins}</span><span>🍦 {ride.treats}</span></div>
          <div className="tw-ride-bar"><i style={{ width: `${ride.progress * 100}%` }} /></div>
          <div className="tw-ride-pads">
            <button type="button" aria-label={t(T("Carril izquierdo", "Left lane"))} onClick={() => scene.current?.steer(-1)}>◀</button>
            <button type="button" className="tw-skip" onClick={() => scene.current?.skipRide()}>{t(T("Saltar", "Skip"))}</button>
            <button type="button" aria-label={t(T("Carril derecho", "Right lane"))} onClick={() => scene.current?.steer(1)}>▶</button>
          </div>
        </div>}

        {!flat && <div className="tw-tools">
          <button type="button" aria-pressed={sound} onClick={() => { setSound(!sound); if (scene.current) { scene.current.sound.on = !sound; if (sound) scene.current.sound.rush(0); } }}><span aria-hidden="true">{sound ? "🔊" : "🔇"}</span><span className="tw-sr">{t(T("Sonido", "Sound"))}</span></button>
          {full && <button type="button" onClick={leave}><span aria-hidden="true">✕</span><span className="tw-sr">{t(T("Salir y guardar", "Save and exit"))}</span></button>}
        </div>}
        {wiping > 0 && <div className="tw-wipe" key={wiping} aria-hidden="true"><i /><i /><i /><i /></div>}
      </div>

      {!full && !flat && <div className="tw-panel">
        {!game ? <Setup t={t} mode={mode} setMode={setMode} picks={picks} setPicks={setPicks} onStart={begin} disabled={loading} />
          : <Arrived game={game} t={t} onRestart={restart} />}
      </div>}
    </div>
  </div>;
}

/** Título en movimiento: cada letra entra por su cuenta; el lector de pantalla lo lee entero. */
function Title({ text, focus }: { text: string; focus?: boolean }) {
  let n = 0;
  return <h3 className="tw-title" tabIndex={-1} data-focus={focus || undefined} aria-label={text}>{text.split(" ").map((word, w) => <span key={w} aria-hidden="true">{[...word].map((letter) => <i key={n} style={{ animationDelay: `${n++ * 28}ms` }}>{letter}</i>)}</span>)}</h3>;
}

/** Bóveda con sus 3 semanas de gastos. */
function Meter({ vault, t }: { vault: number; t: (x: Text) => string }) {
  return <div className="tw-meter" role="img" aria-label={t(T(`Bóveda: $${vault} de $${vaultTarget}`, `Vault: $${vault} of $${vaultTarget}`))}>
    <div>{Array.from({ length: weeks }, (_, i) => <span key={i}><i style={{ transform: `scaleX(${Math.max(0, Math.min(1, vault / weeklyCost - i))})` }} /></span>)}</div>
    <b key={vault}>${vault}</b>
  </div>;
}

/** Retrato del avatar, sacado del propio 3D. */
function Face({ id }: { id: string }) {
  const at = avatars.findIndex((a) => a.id === id);
  return <i className="tw-face" style={{ backgroundImage: `url(${faces.src})`, backgroundPosition: `${(at / (avatars.length - 1)) * 100}% 0` }} aria-hidden="true" />;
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
