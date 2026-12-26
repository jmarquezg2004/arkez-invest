"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLanguage } from "./language";
import { holdStars, keyCost, avatars, boatsBad, boatsGood, bridges, gardenWords, gusts, weeds, viewWords, badges, bankWords, bills, dangers, floors, goals, groceries, levelNames, topStars, liftPay, marketWants, payments, plans, planWords, priceWords, slips, saleTrap, spies, stumbles, tricks, vaultTarget, wallets, wants, weeklyCost, weeks, type Badge, type Mode, type Text } from "./family-tower-data";
import { addMarks, badgesOf, bestOf, calmness, canClimb, canFall, fallFloor, starsHere, canPass, canRepeat, repeatPlay, finishPlay, finishRide, goalOf, kindOf, moneyOf, newTower, nextFloor, pointsOf, rankOf, readRanking, restore, sampleEnd, starsOf, startRide, starsTotal, surpriseOf, towerAt, usePass, type Mark, type Tower } from "./family-tower-logic";
import type { PlayInfo, RideInfo, TowerScene } from "./family-tower-scene";
import { magic, steps } from "./family-tower-market";
import { span } from "./family-tower-garden";
import { playTime } from "./family-tower-play";
import { readReward, rewardCredits, rewardKeys, rewardStars } from "./tower-reward-data";
import { Confetti, Finale } from "./family-finale";
import { FamilyRoute } from "./family-route";
import { researchAccountPath } from "./routes";
import poster from "./illustrations/torre-ahorro.webp";
import faces from "./illustrations/torre-avatares.webp";

const storageKey = "arkez-torre-ahorro", rankingKey = "arkez-torre-ranking";
const audienceOf = { kids: "kid", teens: "teen", adults: "adult" } as const;
const T = (es: string, en: string): Text => ({ es, en });
const nameOf = (id: string) => avatars.find((a) => a.id === id)!.name;
const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const calmMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const items = [...dangers, ...wants, ...groceries, ...marketWants, ...bills, ...tricks, ...slips, ...planWords, ...spies, ...stumbles, ...bankWords, ...priceWords, ...boatsGood, ...boatsBad, ...viewWords, ...bridges, ...weeds, ...gardenWords];
/** Textos que cambian según el piso: sótano, mercado, taller y banco. */
const enter = [null, T("Entrar al mercado", "Enter the market"), T("Entrar al taller", "Enter the workshop"), T("Entrar al banco", "Enter the bank"), T("Entrar al mirador", "Enter the lookout"), T("Entrar a la huerta", "Enter the garden")];
const openText = [
  [T("El colchón está firme: la primera caída será corta.", "Your cushion is solid: the first drop will be short."), T("A alguna bóveda le faltó dinero: la primera caída será más honda.", "One of the vaults came up short: the first drop will be deeper.")],
  [T("Compraron con cabeza: la caída desde la azotea será corta.", "Smart shopping: the drop from the rooftop will be short."), T("A alguien se le fue el dinero: la caída desde la azotea será más honda.", "Someone overspent: the drop from the rooftop will be deeper.")],
  [T("El negocio aguantó el mal mes: la caída será corta.", "The business made it through the bad month: the drop will be short."), T("El mal mes pegó duro: la caída será más honda.", "The bad month hit hard: the drop will be deeper.")],
  [T("Tu ahorro quedó a salvo y creció: la caída será corta.", "Your savings are safe and growing: the drop will be short."), T("A la cuenta le faltó tiempo o cuidado: la caída será más honda.", "The account needed more time or care: the drop will be deeper.")],
  [T("Tu cartera aguantó la tormenta: la caída será corta.", "Your portfolio weathered the storm: the drop will be short."), T("La cartera sufrió: la caída será más honda.", "The portfolio took a hit: the drop will be deeper.")],
  [T("Cumpliste la meta y dejaste buena parte sembrada: la torre está completa.", "You reached the goal and left a good part planted: the tower is complete."), T("Cumpliste la meta. La próxima vez, siembra un poco más: así la torre sigue creciendo.", "You reached the goal. Next time, plant a little more: that keeps the tower growing.")],
];
const shortText = [
  (n: number) => T(`Para abrir el piso faltan $${n}: los consigues vendiendo juguetes que ya no usas.`, `You need $${n} more to open the floor: you get it by selling toys you no longer use.`),
  (n: number) => T(`Para abrir el piso faltan $${n}: los recuperas devolviendo compras que no necesitabas.`, `You need $${n} more to open the floor: you get it back by returning things you didn't need.`),
  (n: number) => T(`Para abrir el piso faltan $${n}: los consigues vendiendo lo que sobró del taller.`, `You need $${n} more to open the floor: you get it by selling the workshop's leftovers.`),
  (n: number) => T(`Para abrir el piso faltan $${n}: dejas el ahorro quieto otro plazo y los intereses lo completan.`, `You need $${n} more to open the floor: you leave your savings alone for another term and the interest makes up the rest.`),
  (n: number) => T(`Para abrir el piso faltan $${n}: en este juego, los consigues dándole más tiempo a tu cartera.`, `You need $${n} more to open the floor: in this game, you get it by giving your portfolio more time.`),
  (n: number) => T(`Para completar la torre faltan $${n}: la familia se une y los pone entre todos.`, `You need $${n} more to complete the tower: the family pitches in together.`),
];
/** Qué hacer en cada momento de la magia de precios. */
const magicStep = {
  peek: T("Busca el precio final más bajo", "Find the lowest final price"), lids: T("Síguela con los ojos", "Keep your eyes on it"), mix: T("Síguela con los ojos", "Keep your eyes on it"), pick: T("¿Dónde quedó? Ábrela", "Where is it? Open it"), open: T("¡Mira!", "Look!"),
};
const levers: readonly (readonly [string, number, number, Text])[] = [["▲", 0, 1, T("Subir", "Up")], ["◀", -1, 0, T("Izquierda", "Left")], ["▶", 1, 0, T("Derecha", "Right")], ["▼", 0, -1, T("Bajar", "Down")]];
const backText = T("El 3D se cortó y ya volvió. No perdiste nada.", "The 3D view dropped and is back. You lost nothing.");
const talk = [
  T("Si mañana faltara un ingreso en casa, ¿cuántas semanas alcanzaría lo guardado?", "If an income stopped tomorrow, how many weeks would your savings last?"),
  T("¿Qué compramos la última vez que no estaba en la lista?", "What did we buy last time that wasn't on the list?"),
  T("Si abriéramos un negocio, ¿cuánto costaría hacer cada producto y a cuánto lo venderíamos?", "If we opened a business, how much would each product cost to make and what would we charge?"),
  T("¿Qué dinero podríamos guardar hoy y no tocar durante un año?", "What money could we put away today and not touch for a year?"),
  T("Si alguien nos prometiera ganar el doble en una semana, ¿qué le preguntaríamos?", "If someone promised to double our money in a week, what would we ask them?"),
  T("Cuando cumplamos la próxima meta, ¿qué parte dejamos sembrada para la que sigue?", "When we reach our next goal, how much will we leave planted for the one after?"),
];
type Pick = { avatar: string; goal: string };
/** key: con el comodín ya en la mano. final: partida de ejemplo ya terminada. */
type Jump = { floor: number; week: number; ride: boolean; key?: boolean; final?: boolean; fall?: boolean };
/** Lo que pasó en el reto recién jugado. Se queda en pantalla hasta que alguien sigue o repite. */
type Outcome = { key?: boolean; /** Si juega por créditos y si todavía puede repetir. */ credits: boolean; again: boolean; skipped: boolean; floor: number; turn: number; avatar: string; title: Text; gain: number; vault: number; lesson: Text | null; short: number; stars: number; detail: Text | null };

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
  const [light, setLight] = useState<"in" | "out" | null>(null), [landing, setLanding] = useState(false);
  const [ride, setRide] = useState<RideInfo | null>(null);
  const [calmRide, setCalmRide] = useState(false);
  const [sound, setSound] = useState(true);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<TowerScene | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const run = useRef(0);
  /** Puertas del ascensor: cada cierre es una animación nueva. */
  const [doors, setDoors] = useState(0); const [goldDoors, setGoldDoors] = useState(false);
  /** Respuesta a «¿seguir o repetir?» al final de cada reto. */
  const choose = useRef<((again: boolean) => void) | null>(null);
  /** Partida justo antes del último viaje en tren, para poder repetirlo desde la llegada. */
  const [lastRide, setLastRide] = useState<Tower | null>(null);
  /** Vuelta de la escena: sube cada vez que el teléfono corta el 3D y hay que armarla en un lienzo nuevo. */
  const [round, setRound] = useState(0), [back, setBack] = useState(false), cuts = useRef(0);
  /** Subiendo con el comodín, para mostrarlo en grande. */
  const [gilded, setGilded] = useState(false);
  /** Llave recién ganada: atrapada en la vía o por un reto perfecto. */
  const [keyNews, setKeyNews] = useState<"found" | "won" | null>(null);
  /** Piso del que se acaba de caer por el tubo, para explicarlo al llegar abajo. */
  const [fell, setFell] = useState(0);
  const [prizes, setPrizes] = useState(false), [asking, setAsking] = useState(false);
  /** Abre o cierra la pregunta de la llave; el reto se detiene mientras tanto. */
  function ask(on: boolean) { if (scene.current) scene.current.hold = on; setAsking(on); }
  /** Un toque doble no arranca dos veces la misma pantalla. */
  const busy = useRef(0), claim = () => { const now = performance.now(); if (now - busy.current < 700) return false; busy.current = now; return true; };
  /** Enlace directo a un piso: ?piso=4, ?piso=4&reto=2 o ?piso=3&reto=viaje, ?piso=3&reto=ascensor, ?piso=2&reto=comodin o ?piso=5&reto=final. &nivel=adultos cambia el nivel. No toca la partida guardada. */
  /** Pantalla del adulto: se abre al completar la torre o con ?ruta=1. */
  const [adult, setAdult] = useState<{ goal: string; won: Badge[] } | null>(null);
  const [jump, setJump] = useState<Jump | null>(null);
  const [ranking, setRanking] = useState<Mark[]>([]);
  const [party3, setParty3] = useState(0);
  /** Un adulto entró desde «Mi cuenta» con un pase para ganar créditos. El juego no se conecta a nada: solo deja aquí sus estrellas. */
  const [paid, setPaid] = useState(false);
  /** Deja el juego a la vista. Al salir de pantalla completa el navegador mueve la página un poco después: por eso se repite. */
  const frame = () => {
    const show = () => (stage.current ?? cover.current)?.scrollIntoView({ block: "start", behavior: "instant" });
    requestAnimationFrame(() => requestAnimationFrame(show));
    if (document.fullscreenElement) document.addEventListener("fullscreenchange", () => requestAnimationFrame(() => requestAnimationFrame(show)), { once: true });
  };

  useEffect(() => {
    try { setSaved(restore(localStorage.getItem(storageKey))); setRanking(readRanking(localStorage.getItem(rankingKey))); } catch {}
    const ask = new URLSearchParams(location.search), to = ask.get("piso");
    setCalmRide(calmMotion() || ask.get("reto") === "ascensor");
    const level = ({ ninos: "kids", jovenes: "teens", adultos: "adults" } as Record<string, Mode>)[ask.get("nivel") ?? ""]; if (level) setMode(level);
    if (ask.get("pase") && readReward().pass) { setMode("adults"); setPaid(true); frame(); }
    if (ask.get("ruta")) setAdult({ goal: "cercano", won: [] });
    if (to !== null && /^[0-5]$/.test(to)) { setJump({ floor: +to, week: Math.max(1, Math.min(weeks, Number(ask.get("reto")) || 1)), ride: ["viaje", "ascensor"].includes(ask.get("reto") ?? "") && +to < 5, key: ask.get("reto") === "comodin" && +to > 0 && +to < 5, final: ask.get("reto") === "final", fall: ask.get("reto") === "tubo" && +to > 0 }); if (ask.get("reto") === "tubo" && level !== "adults") setMode("teens"); frame(); }
    return () => { run.current += 1; scene.current?.dispose(); scene.current = null; };
  }, []);
  useEffect(() => {
    if (!opened || jump) return;
    try { if (game) localStorage.setItem(storageKey, JSON.stringify(game)); else localStorage.removeItem(storageKey); } catch {}
  }, [game, opened, jump]);

  // Lo que se ve en 3D siempre sale del estado del juego.
  const party = (game?.players ?? picks).map((p) => p.avatar).join(",");
  const view = !game ? "setup" : game.phase === "arrived" ? "arrived" : "room";
  const turn = outcome?.turn ?? game?.turn ?? 0, vault = outcome?.vault ?? (game ? moneyOf(game, game.players[turn]) : 0), floor = game?.floor ?? 0;
  useEffect(() => {
    const s = scene.current; if (!s || loading) return;
    s.setFloor(floor); s.setParty(party.split(","), turn); s.setView(view);
  }, [party, loading]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const s = scene.current; if (!s || loading || playing || view !== "room") return;
    s.setActive(turn); if (!floor && !outcome?.short) s.setVault(vault);
  }, [turn, vault, loading, playing, view, outcome, floor]);
  // Alto que de verdad se ve: cambia con la barra del navegador, la pantalla completa y el giro del teléfono.
  const filled = !!game && game.phase !== "arrived";
  useEffect(() => {
    const el = stage.current; if (!el || !filled) return;
    const seen = window.visualViewport, measure = () => el.style.setProperty("--tw-visible", `${Math.floor(Math.min(innerHeight, seen && seen.scale < 1.01 ? seen.height : innerHeight, el.clientHeight || innerHeight))}px`);
    // Android avisa del cambio antes de terminar de mover las barras: se mide otra vez al asentarse.
    const later: ReturnType<typeof setTimeout>[] = [], settle = () => { measure(); for (const ms of [120, 400, 900]) later.push(setTimeout(measure, ms)); };
    settle(); window.addEventListener("resize", settle); seen?.addEventListener("resize", settle); document.addEventListener("fullscreenchange", settle);
    return () => { later.forEach(clearTimeout); window.removeEventListener("resize", settle); seen?.removeEventListener("resize", settle); document.removeEventListener("fullscreenchange", settle); el.style.removeProperty("--tw-visible"); };
  }, [filled]);
  // Teclado y lector de pantalla siguen cada pantalla nueva.
  const step = playing ? "play" : outcome ? "outcome" : game ? `${game.floor}-${game.phase}-${game.turn}-${game.week}` : "setup", first = useRef(true);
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

  async function build() {
    const { TowerScene } = await import("./family-tower-scene");
    if (!canvas.current) return;
    scene.current = new TowerScene(canvas.current, { reduced: calmMotion(), lite: cuts.current > 0, onPlay: setInfo, onRide: setRide, onDoors: async () => { setDoors((n) => n + 1); setGoldDoors(scene.current?.golden ?? false); await wait(430); }, onLost: revive, gain: t(T("interés", "interest")), joker: t(T("¡La llave!", "The key!")), signs: floors.map((f) => t(f.name).split(" · ")[0].toUpperCase()) });
    scene.current.sound.on = sound; scene.current.sound.wake();
  }
  /** El teléfono cortó el 3D: se arma otra vez, más liviano, y se repite el reto o el viaje que iba a medias. Nada de lo ganado se pierde. */
  function revive() {
    run.current += 1; scene.current?.dispose(); scene.current = null;
    if (++cuts.current > 4) { setFlat(true); return; }
    setPlaying(false); setInfo(null); setOutcome(null); setRide(null); setGilded(false); setWiping(0); setLight(null); setLanding(false); setBack(true); setLoading(true);
    setGame((g) => g?.phase === "ride" ? { ...g, phase: "ready" } : g?.phase === "fall" ? fallFloor(g) : g); setRound((n) => n + 1);
  }
  useEffect(() => {
    if (!round) return; let on = true;
    // Un respiro para que el teléfono recupere memoria.
    void wait(600).then(async () => { if (!on) return; try { await build(); } catch { setFlat(true); } if (on) setLoading(false); });
    return () => { on = false; };
  }, [round]); // eslint-disable-line react-hooks/exhaustive-deps

  async function open(resume: Tower | null) {
    cuts.current = 0; setBack(false); setGilded(false); setKeyNews(null); setLastRide(null); setFell(0); setOpened(true); setLoading(true); setGame(resume); setOutcome(null); setPlaying(false); setWiping(0); first.current = true;
    try {
      await build();
    } catch { setFlat(true); }
    setLoading(false); frame();
    if (resume?.phase === "arrived" && resume.floor === 5) { await wait(700); cheer(); }
  }
  /** Fiesta en el 3D y confeti sobre toda la página. */
  function cheer() { scene.current?.party3(); setParty3((n) => n + 1); }
  /** Entra directo a un reto de cualquier piso. */
  function go(to: Jump) {
    setJump(to); const one = picks.slice(0, 1);
    if (to.fall) { const down = { ...towerAt(mode, one, to.floor, weeks), phase: "fall" as const, surprise: null }; void open(down).then(() => { if (scene.current) void drop(down); }); return; }
    const at = towerAt(mode, one, to.floor, to.week, to.ride);
    // Quien entra a mitad de piso trae una estrella por cada reto que no jugó.
    if (!to.ride) for (const p of at.players) p.stars = to.week - 1;
    void open(to.final ? sampleEnd(mode, picks) : { ...at, ...(to.key && { pass: "held" as const }) });
  }
  /** Pantalla completa donde el navegador lo permite; si no, el juego igual ocupa toda la ventana. */
  function immerse() { if (matchMedia("(pointer: coarse)").matches) void stage.current?.requestFullscreen?.().catch(() => {}); }
  function surface() { if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); }
  function begin() { if (!claim()) return; immerse(); void wipe(() => { setGame(newTower(mode, picks)); scene.current?.setFloor(0); scene.current?.setView("room"); }); }
  function climb() { if (!claim()) return; const up = nextFloor(game!); setKeyNews(null); immerse(); void wipe(() => { setGame(up); scene.current?.setFloor(up.floor); scene.current?.setView("room"); }); }
  function leave() {
    run.current += 1; frame(); surface(); scene.current?.dispose(); scene.current = null;
    if (!jump) setSaved(game && (game.phase !== "arrived" || canClimb(game)) ? restore(JSON.stringify(game)) : null); setPlaying(false); setOutcome(null); setInfo(null); setRide(null); setOpened(false);
  }

  /** Juega el reto que toca, o repite el anterior desde la partida que había antes de jugarlo: vale solo el último intento. */
  async function play(from: Tower | null = game) {
    setFell(0);
    const s = scene.current, before = from; if (!s || !before || playing || !claim()) return; setBack(false);
    const id = ++run.current, kind = kindOf(before), player = before.players[before.turn], surprise = surpriseOf(before);
    immerse(); s.sound.wake(); setInfo(null);
    let result: Parameters<typeof finishPlay>[1] | null = null;
    await new Promise<void>((over) => { void wipe(() => {
      if (id !== run.current) return;
      setOutcome(null); setGame(before); setPlaying(true);
      void s.play({
        kind, vault: moneyOf(before, player), cost: surprise?.cost ?? 0, mode: before.mode, sale: t(T("¡OFERTA!", "SALE!")), title: surprise ? `${surprise.icon} ${t(surprise.title)} · $${surprise.cost}` : "",
        label: (item) => t(items.find((i) => i.id === item)!.name),
      }).then((r) => { result = r; over(); });
    }); });
    if (id !== run.current || !result) return;
    const { vault: after, missed, wrong, won, skipped } = result as Parameters<typeof finishPlay>[1], next = finishPlay(before, result);
    const target = goalOf(before.floor), short = before.week === weeks && next.phase !== "fall" ? Math.max(0, target - after) : 0, slip = before.floor >= 2 ? wrong[0] ?? missed[0] : missed[0] ?? wrong[0];
    const lesson: Text | null = skipped ? null : kind === "boss" ? (won ? surprise!.talk : T("Con más ahorro, el próximo imprevisto asusta menos.", "With more savings, the next surprise is less scary."))
      : kind === "carts" && missed.length ? T(`${missed.length === 1 ? "Faltó" : "Faltaron"} ${missed.length === 1 ? "1 producto" : `${missed.length} productos`}: comprar a última hora te costó más.`, `${missed.length === 1 ? "1 item was" : `${missed.length} items were`} missing: buying last minute cost you more.`)
      : kind === "climb" ? missed.length > wrong.length ? T("Se te acabó el tiempo: comprar sin decidir sale caro. Mira los dos precios mientras saltas.", "You ran out of time: buying without deciding costs more. Look at both prices while you jump.") : wrong.length ? saleTrap.why : null
      : [...dangers, ...wants, ...groceries, ...marketWants, ...bills, ...tricks, ...slips, ...spies, ...stumbles, ...gusts, ...boatsBad, ...weeds, saleTrap].find((i) => i.id === slip)?.why ?? null;
    const stars = starsOf(kind, result, before.mode), good = stars > 1;
    const title = skipped ? T("Reto saltado", "Challenge skipped") : {
      rain: good ? T("¡Qué lluvia!", "What a storm!") : T("¡Pasó la lluvia!", "The storm is over!"),
      tunnel: good && !missed.length ? T("¡Todo arreglado!", "All fixed!") : T("¡Saliste del túnel!", "Out of the tunnel!"),
      boss: won ? T("¡Imprevisto vencido!", "Surprise defeated!") : T("Se escapó", "It got away"),
      carts: missed.length ? T("¡Cerró la caja!", "Checkout closed!") : T("¡Lista completa!", "List complete!"),
      climb: won ? T("¡Llegaste a la cima!", "You reached the top!") : T("¡Se acabó el tiempo!", "Time's up!"),
      belt: good ? T("¡Pedido listo!", "Order ready!") : T("¡Se paró la fábrica!", "The factory stopped!"),
      serve: good ? T("¡Fila atendida!", "Line served!") : T("¡Se fue la gente!", "The crowd left!"),
      plan: won ? T("¡Tu plan funcionó!", "Your plan worked!") : T("Faltó ahorro", "Not enough savings"),
      stack: good ? T("¡Qué torre!", "What a tower!") : T("Torre pequeña", "A small tower"),
      swing: won ? T("¡Deuda pagada!", "Loan paid off!") : T("Quedaron cuotas", "Payments still due"),
      guard: won ? T("¡Cuenta segura!", "Account secured!") : T("¡Amaneció!", "Morning came!"),
      spread: won ? T("¡Bien repartido!", "Well spread!") : T("¡Pasó la tormenta!", "The storm has passed!"),
      surf: won ? T("¡Qué equilibrio!", "What balance!") : T("¡Fin de la ola!", "The wave is over!"),
      beam: won ? T("¡Puerto seguro!", "Safe harbor!") : T("¡Amaneció!", "Morning came!"),
      water: won ? T("¡Todo floreció!", "Everything bloomed!") : T("¡Se acabó el riego!", "Watering is over!"),
      bridge: won ? T("¡Metas alcanzadas!", "Goals reached!") : T("¡Fin del camino!", "End of the road!"),
      field: won ? T("¡Qué cosecha!", "What a harvest!") : T("¡Cayó el sol!", "The sun has set!"),
      magic: won ? T("¡Buen ojo!", "Good eye!") : T("¡Qué truco!", "What a trick!"),
    }[kind];
    const { fixed, sold = 0, interest = 0, earned = 0, lost = 0 } = result as Parameters<typeof finishPlay>[1];
    const tail = [lost ? ` · ❌ Perdiste $${lost}` : "", lost ? ` · ❌ Lost $${lost}` : ""];
    const detail: Text | null = skipped ? T("Sin jugar no suma ni resta.", "Not played: nothing added, nothing lost.") : kind === "stack" ? T(`🧱 ${fixed} bloques · 📈 $${interest} de intereses`, `🧱 ${fixed} blocks · 📈 $${interest} in interest`)
      : kind === "swing" ? T(`📅 ${sold} de ${payments} cuotas a tiempo`, `📅 ${sold} of ${payments} payments on time`)
      : kind === "guard" ? T(`💰 ${fixed} viajes · 📈 $${interest} de intereses`, `💰 ${fixed} trips · 📈 $${interest} in interest`)
      : kind === "spread" ? T(`🥚 ${fixed} huevos a salvo: +$${earned}`, `🥚 ${fixed} eggs safe: +$${earned}`)
      : kind === "surf" ? T(`🏄 ${sold} caídas aguantadas · ✅ Ganaste $${earned}${tail[0]}`, `🏄 ${sold} drops held · ✅ Earned $${earned}${tail[1]}`)
      : kind === "beam" ? T(`🔦 ${sold} estafas espantadas · ⛵ ${fixed - sold} barcos en puerto · ✅ Ganaste $${earned}${tail[0]}`, `🔦 ${sold} scams scared off · ⛵ ${fixed - sold} boats in port · ✅ Earned $${earned}${tail[1]}`)
      : kind === "water" ? T(`🌳 ${fixed} cosechas · ✅ Ganaste $${earned}${tail[0]}`, `🌳 ${fixed} harvests · ✅ Earned $${earned}${tail[1]}`)
      : kind === "bridge" ? T(`🌉 ${fixed} de ${span.rounds} metas, ${sold} justas · ✅ Ganaste $${earned}${tail[0]}`, `🌉 ${fixed} of ${span.rounds} goals, ${sold} exact · ✅ Earned $${earned}${tail[1]}`)
      : kind === "field" ? T(`🍎 ${fixed} frutos · 🌱 ${sold} sembrados · ✅ Ganaste $${earned}${tail[0]}`, `🍎 ${fixed} fruits · 🌱 ${sold} planted · ✅ Earned $${earned}${tail[1]}`)
      : kind === "belt" ? T(`🍋 ${fixed} tapadas: +$${earned}${wrong.length ? ` · 💔 ${wrong.length} ${wrong.length === 1 ? "rota" : "rotas"}: −$${lost}` : ""}`, `🍋 ${fixed} capped: +$${earned}${wrong.length ? ` · 💔 ${wrong.length} broken: −$${lost}` : ""}`)
      : kind === "climb" || kind === "magic" ? T(`✅ ${fixed} de ${kind === "climb" ? steps.count : magic.rounds} al precio más bajo${lost ? ` · ❌ Pagaste de más $${lost}` : ""}`, `✅ ${fixed} of ${kind === "climb" ? steps.count : magic.rounds} at the lowest price${lost ? ` · ❌ Overpaid $${lost}` : ""}`)
      : T(`✅ Ganaste $${earned}${lost ? ` · ❌ Perdiste $${lost}` : ""}`, `✅ Earned $${earned}${lost ? ` · ❌ Lost $${lost}` : ""}`);
    const paying = !jump && before.mode === "adults" && !!readReward().pass;
    setOutcome({ floor: before.floor, turn: before.turn, avatar: player.avatar, gain: after - moneyOf(before, player), vault: after, lesson, short, skipped: !!skipped, title, stars, detail, credits: paying, again: canRepeat(before, paying), key: before.pass === "none" && next.pass === "held" });
    if (before.pass === "none" && next.pass === "held") setKeyNews("won");
    setGame(next); setPlaying(false);
    if (short) void wait(1500).then(() => { if (id === run.current && choose.current) scene.current?.toys(after, target); });
    // Nada avanza solo: hay tiempo de leer y de decidir si se repite.
    const again = await new Promise<boolean>((done) => { choose.current = done; }); choose.current = null; if (id !== run.current) return;
    if (again) { if (before.pass === "none") setKeyNews(null); void play(repeatPlay(before)); return; }
    await wipe(() => { setOutcome(null); if (next.phase === "ready") scene.current?.celebrate(); });
    if (next.phase === "fall" && id === run.current) await drop(next);
  }
  /** Piso perdido: el equipo baja por el tubo al anterior y lo juega de nuevo. */
  async function drop(from: Tower) {
    const id = ++run.current; immerse(); scene.current?.setFloor(from.floor); await scene.current?.fallTube(() => { if (id === run.current) setLight("in"); }); if (id !== run.current) { setLight(null); return; }
    // Se sale a un sitio claro: todo queda en blanco, se arma la sala detrás y los ojos se acostumbran.
    const down = fallFloor(from); setLight("in"); setLanding(true); setFell(from.floor); setGame(down); scene.current?.setFloor(down.floor); scene.current?.setView("room");
    await wait(260); if (id === run.current) { setLight("out"); await scene.current?.land(); }
    setLanding(false); await wait(700); if (id === run.current) setLight(null);
  }
  /** Al piso siguiente: en tren o en ascensor. Con el comodín, el piso se abre solo y se sube en el ascensor. */
  async function board(from: Tower = game!, lift = calmRide, gold = false) {
    if (loading || !claim()) return; setBack(false);
    const riding = startRide(from), id = ++run.current;
    immerse();
    setLastRide(lift || gold ? null : from); setDoors(0);
    await wipe(() => { if (from !== game) scene.current?.setView("room"); setGame(riding); setRide(null); setGilded(gold); });
    if (id !== run.current) return;
    const rail = await scene.current?.startRide(calmness(riding), lift, riding.pass === "none" && riding.floor < 4, gold) ?? [];
    if (id !== run.current) return;
    const arrived = finishRide(riding, rail); if (riding.pass === "none" && arrived.pass === "held") setKeyNews("found");
    setGame(arrived); setRide(null); setGilded(false); frame(); surface();
  }
  /** Repite el viaje recién terminado: lo que se ganó en él se borra y vale el nuevo. */
  function rideAgain() { if (!lastRide) return; if (lastRide.pass === "none") setKeyNews(null); void board(lastRide, false); }
  /** Usa la llave, también con el reto a medias: ese reto se abandona sin sumar ni restar. */
  function useKey() {
    const from = game; ask(false); if (!from || !canPass(from)) return;
    if (playing) { run.current += 1; scene.current?.dropPlay(); setPlaying(false); setInfo(null); }
    void board(usePass(from), true, true);
  }
  /** Fin de la torre: desde la azotea ya no hay más viaje, solo la celebración. */
  async function finish() {
    if (loading || !claim()) return; const done = finishRide(startRide(game!), []);
    if (!jump && done.mode === "adults" && readReward().pass) try { const was = readReward().stars ?? 0; localStorage.setItem(rewardKeys.result, String(Math.max(was, ...done.players.map(starsTotal)))); } catch {}
    if (!jump) { let list = ranking; try { list = readRanking(localStorage.getItem(rankingKey)); } catch {} list = addMarks(list, done); setRanking(list); try { localStorage.setItem(rankingKey, JSON.stringify(list)); } catch {} }
    await wipe(() => { setGame(done); scene.current?.setView("arrived"); }); frame(); surface(); cheer();
  }
  function restart() {
    // Quien vino por un enlace directo vuelve a la portada: así no se toca su partida guardada.
    if (jump) { leave(); setJump(null); setAdult(null); setParty3(0); return; }
    setGame(null); setAdult(null); setParty3(0); setSaved(null); scene.current?.setView("setup"); frame(); }

  if (!opened) return <div className="tw" data-arkez-localized>
    <div className="tw-cover" ref={cover}>
      <img src={poster.src} width={1600} height={900} alt={t(T("Avatares animales de bloques frente a la Torre del Ahorro, con la bóveda en el sótano y una montaña rusa en la fachada", "Block animal avatars in front of Savings Tower, with the vault in the basement and a roller coaster on the facade"))} />
      <div className="tw-cover-card">
        <p className="tw-kicker">{t(T("Adelanto · 6 pisos, 18 retos y 5 montañas rusas", "Preview · 6 floors, 18 challenges and 5 roller coasters"))}</p>
        <h3>{t(T("Atrapa. Esquiva. Vence al Imprevisto.", "Catch. Dodge. Beat the Unexpected."))}</h3>
        {jump ? <>
          <p className="tw-tag tw-gold">{t(floors[jump.floor].name)}</p>
          <div className="tw-row">{plans[jump.floor].map((p, i) => <button key={p.kind} type="button" className={!jump.ride && !jump.key && !jump.final && !jump.fall && jump.week === i + 1 ? "tw-main" : "tw-soft"} onClick={() => go({ floor: jump.floor, week: i + 1, ride: false })}>{i + 1}. {t(p.name)}</button>)}
            {jump.floor < 5 && <button type="button" className={jump.ride ? "tw-main" : "tw-soft"} onClick={() => go({ floor: jump.floor, week: 1, ride: true })}>🎢 {t(jump.floor === 4 ? T("Viaje a la azotea", "Ride to the rooftop") : T("Viaje al piso siguiente", "Ride to the next floor"))}</button>}
            {jump.floor > 0 && jump.floor < 5 && <button type="button" className={jump.key ? "tw-main" : "tw-soft"} onClick={() => go({ floor: jump.floor, week: 1, ride: false, key: true })}>🗝️ {t(T("Ascensor de privilegios", "Privilege elevator"))}</button>}
            {jump.floor > 0 && mode !== "kids" && <button type="button" className={jump.fall ? "tw-main" : "tw-soft"} onClick={() => go({ floor: jump.floor, week: 1, ride: false, fall: true })}>🕳️ {t(T("Bajar por el tubo", "Down the tube"))}</button>}
            {jump.floor === 5 && <button type="button" className={jump.final ? "tw-main" : "tw-soft"} onClick={() => go({ floor: 5, week: 1, ride: false, final: true })}>🎉 {t(T("El gran final (ejemplo)", "The grand finale (sample)"))}</button>}</div>
          <div className="tw-row" role="group" aria-label={t(T("Nivel", "Level"))}>{(["kids", "teens", "adults"] as const).map((m) => <button key={m} type="button" className="tw-soft" aria-pressed={mode === m} onClick={() => setMode(m)}>{t(levelNames[m])}</button>)}</div>
          <nav className="tw-row" aria-label={t(T("Ir a otro piso", "Go to another floor"))}>{plans.map((_, i) => <button key={i} type="button" className="tw-soft" aria-pressed={i === jump.floor} onClick={() => setJump({ floor: i, week: 1, ride: false })}>{t(floors[i].name).split(" · ")[0]}</button>)}</nav>
        </> : <div className="tw-row">
          {paid && <p className="tw-tag tw-gold">🎁 {t(T(`Juegas por ${rewardCredits} créditos: termina en nivel Adultos con ${rewardStars} estrellas`, `Playing for ${rewardCredits} credits: finish at the Adults level with ${rewardStars} stars`))}</p>}
          {saved && <button type="button" className="tw-main" onClick={() => void open(saved)}>{t(T("Seguir la partida", "Resume game"))}</button>}
          <button type="button" className={saved ? "tw-soft" : "tw-main"} onClick={() => void open(null)}>{t(saved ? T("Empezar de nuevo", "Start over") : T("Jugar en 3D", "Play in 3D"))}</button>
          {saved && <button type="button" className="tw-soft" onClick={() => setPrizes(true)}>🏆 {t(T("Mis premios", "My prizes"))}</button>}
        </div>}
      </div>
    </div>
    {adult && <FamilyRoute {...adult} />}
    {prizes && saved && <Prizes game={saved} t={t} onClose={() => setPrizes(false)} />}
  </div>;

  const riding = game?.phase === "ride", full = !flat && !!game && game.phase !== "arrived";
  const plan = game ? plans[game.floor][game.week - 1] : null, how = plan && (game?.mode === "adults" && plan.adults || game?.mode !== "kids" && plan.teens) || plan?.how, player = game?.players[game.turn], surprise = game ? surpriseOf(game) : null;

  return <div className="tw" data-arkez-localized>
    <div className="tw-stage" ref={stage} data-view={riding ? "ride" : view} data-full={full || undefined} data-flat={flat || undefined}>
      <div className="tw-screen">
        <canvas key={round} ref={canvas} tabIndex={flat ? -1 : 0} role="img" aria-label={t(playing && plan ? T(`${plan.name.es}. ${how!.es} ${plan.keys.map(([k, w]) => `${k} ${w.es}`).join(". ")}`, `${plan.name.en}. ${how!.en} ${plan.keys.map(([k, w]) => `${k} ${w.en}`).join(". ")}`) : T("La Torre del Ahorro en 3D", "Savings Tower in 3D"))} />
        {loading && <p className="tw-loading" role="status">{t(T("Construyendo la torre…", "Building the tower…"))}</p>}
        {flat && <p className="tw-loading"><span>{t(T("Este equipo no puede mostrar el 3D.", "This device can't show the 3D view."))} {t(T("Prueben en otro celular o computador.", "Try another phone or computer."))}</span></p>}

        {playing && plan && player && <div className="tw-hud">
          <div className="tw-hud-top">
            <Face id={player.avatar} />
            <Meter floor={floor} money={info?.vault ?? vault} t={t} />
          </div>
          {info?.live && <p className="tw-level tw-now">{t(T("Este reto", "This challenge"))}: <b>{info.vault < vault ? "−" : "+"}${Math.abs(info.vault - vault)}</b></p>}
          {info?.live && <div className="tw-time" data-low={info.time < 5 || undefined}><i style={{ transform: `scaleX(${info.time / playTime[plan.kind]})` }} /></div>}
          {plan.kind === "boss" && info && info.stage === 0 && surprise && <div className="tw-boss"><span>{surprise.icon} ${info.hp}</span><b><i style={{ transform: `scaleX(${info.hp / surprise.cost})` }} /></b></div>}
          {plan.kind === "magic" && info?.live && <p className="tw-level">🎩 {info.level}/{info.levels} · <b>{t(magicStep[info.act3!])}</b></p>}
          {plan.kind === "carts" && info?.need && <ul className="tw-list" aria-label={t(T("Lista del mercado", "Shopping list"))}>{info.need.map((id) => { const item = groceries.find((g) => g.id === id)!, on = info.got!.includes(id); return <li key={id} data-on={on || undefined}><span aria-hidden="true">{item.icon}</span><span className="tw-sr">{t(item.name)}{on ? " ✓" : ""}</span></li>; })}</ul>}
          {plan.kind === "climb" && info?.levels ? <p className="tw-level">⛰️ {info.level}/{info.levels} · <b>{t(game?.mode === "adults" ? T("Salta al más barato por unidad", "Lowest price per unit") : T("Salta al precio más bajo", "Jump to the lower price"))}</b></p> : null}
          {plan.kind === "belt" && info?.live && <p className="tw-level">🍋 {t(T(`Botellas tapadas: ${info.capped}`, `Bottles capped: ${info.capped}`))}</p>}
          {plan.kind === "stack" && info?.live && <p className="tw-level">🗓️ {t(T(`Años: ${info.years}`, `Years: ${info.years}`))}</p>}
          {plan.kind === "swing" && info?.live && <p className="tw-level">🚲 {t(T(`Cuotas pagadas: ${info.paid}/${payments}`, `Payments made: ${info.paid}/${payments}`))}</p>}
          {plan.kind === "guard" && info?.live && <p className="tw-level">💰 {t(T(`Viajes a la cuenta: ${info.trips}`, `Trips to the account: ${info.trips}`))}</p>}
          {plan.kind === "spread" && info?.live && <p className="tw-level">🧺 {t(T(`Tormenta ${info.round} de 3 · A salvo: ${info.safe}`, `Storm ${info.round} of 3 · Safe: ${info.safe}`))}</p>}
          {plan.kind === "surf" && info?.live && <p className="tw-level">🏄 {t(T(`Caídas aguantadas: ${info.held}`, `Drops held: ${info.held}`))}</p>}
          {plan.kind === "beam" && info?.live && <p className="tw-level">⛵ {info.docked} · 🔦 {t(T(`Estafas fuera: ${info.repelled}`, `Scams out: ${info.repelled}`))}</p>}
          {plan.kind === "water" && info?.live && <p className="tw-level">🌳 {t(T(`Cosechas: ${info.big}`, `Harvests: ${info.big}`))}</p>}
          {plan.kind === "bridge" && info?.live && <p className="tw-level">🌉 {t(T(`Meta ${Math.min(info.round!, span.rounds)} de ${span.rounds}: $${info.price} en ${info.months} meses`, `Goal ${Math.min(info.round!, span.rounds)} of ${span.rounds}: $${info.price} in ${info.months} months`))}</p>}
          {plan.kind === "field" && info?.live && <p className="tw-level">🌱 {t(T(`Semillas: ${info.seeds} · Sembrados: ${info.planted}`, `Seeds: ${info.seeds} · Planted: ${info.planted}`))}</p>}
          {plan.kind === "plan" && info?.live && <p className="tw-level">{info.stage === 0 ? `☀️ ${t(T("Mes bueno: reparte", "Good month: split it"))}` : info.stage === 1 ? `⛈️ ${t(T("Mal mes: usa tu ahorro", "Bad month: use savings"))}` : `🌤️ ${t(T("¡Pasó el mal mes!", "The bad month is over!"))}`}</p>}
          {info && info.combo > 2 && <p className="tw-combo" key={info.combo} aria-hidden="true">x{info.combo}</p>}
          {!info?.live ? <div className="tw-count"><Title text={t(plan.name)} /><ul className="tw-keys">{plan.keys.map(([key, does]) => <li key={key}><kbd>{key}</kbd> {t(does)}</li>)}</ul><div aria-hidden="true"><b>3</b><b>2</b><b>1</b></div></div> : <p className="tw-go" aria-hidden="true">{t(T("¡YA!", "GO!"))}</p>}
          <div className="tw-hud-pads">
            {plan.kind === "field" ? <div className="tw-cross">{levers.map(([sign, x, y, name]) => <button key={sign} type="button" aria-label={t(name)} style={{ gridArea: `${2 - y} / ${2 + x}` }}
              onPointerDown={(e) => { e.preventDefault(); e.currentTarget.releasePointerCapture?.(e.pointerId); scene.current?.lever(x, y); }} onPointerEnter={(e) => { if (e.buttons) scene.current?.lever(x, y); }} onPointerUp={() => scene.current?.lever(0, 0)} onPointerLeave={() => scene.current?.lever(0, 0)} onPointerCancel={() => scene.current?.lever(0, 0)}
              onClick={(e) => { if (e.detail === 0) { scene.current?.lever(x, y); setTimeout(() => scene.current?.lever(0, 0), 350); } }}>{sign}</button>)}</div>
              : !["stack", "swing"].includes(plan.kind) && <div className="tw-walk">{([[-1, "◀", T("Izquierda", "Left")], [1, "▶", T("Derecha", "Right")]] as const).map(([dir, sign, name]) => <button key={dir} type="button" aria-label={t(name)}
              onPointerDown={(e) => { e.preventDefault(); scene.current?.walk(dir); }} onPointerUp={() => scene.current?.walk(0)} onPointerLeave={() => scene.current?.walk(0)} onPointerCancel={() => scene.current?.walk(0)}
              onClick={(e) => { if (e.detail === 0) { scene.current?.walk(dir); setTimeout(() => scene.current?.walk(0), 250); } }}>{sign}</button>)}</div>}
            <button type="button" className="tw-skip" onClick={() => scene.current?.skipPlay()}>{t(T("Saltar reto", "Skip challenge"))}</button>
            {!["guard", "climb", "surf", "field"].includes(plan.kind) && <button type="button" className="tw-act" data-now={info?.now || undefined} aria-label={t(plan.keys[plan.keys.length - 1][1])}
              onPointerDown={(e) => { e.preventDefault(); scene.current?.act(); scene.current?.fire(true); }} onPointerUp={() => scene.current?.fire(false)} onPointerLeave={() => scene.current?.fire(false)} onClick={(e) => { if (e.detail === 0) scene.current?.act(); }}>{plan.keys[plan.keys.length - 1][0]}</button>}
          </div>
        </div>}

        {game && !playing && outcome && <div className="tw-over" role="status" key={`o${game.floor}${game.turn}${game.week}${game.phase}`}>
          <Title text={t(outcome.title)} />
          {!outcome.skipped && <p className="tw-stars" role="img" aria-label={t(T(`${outcome.stars} de 3 estrellas`, `${outcome.stars} of 3 stars`))}>{[1, 2, 3].map((n) => <i key={n} data-on={n <= outcome.stars || undefined}>★</i>)}</p>}
          {/* Lo que cambió en este reto: ganado menos perdido. Nunca baja de cero. */}
          <p className="tw-gain" data-zero={outcome.gain <= 0 || undefined}>{outcome.gain < 0 ? "−" : "+"}${Math.abs(outcome.gain)}</p>
          {outcome.key && <p className="tw-tag tw-gold">🗝️ {t(T("¡Tres estrellas! Ganaste la llave", "Three stars! You won the key"))}</p>}
          {outcome.detail && <p className="tw-detail">{t(outcome.detail)}</p>}
          <div className="tw-over-line"><Face id={outcome.avatar} /><Meter floor={outcome.floor} money={outcome.vault} t={t} /></div>
          {outcome.short > 0 && <p className="tw-note">{["🧸", "↩️", "🏷️", "⏳", "🌱", "🤝"][outcome.floor]} {t(shortText[outcome.floor](outcome.short))}</p>}
          {outcome.lesson && !outcome.short && <p className="tw-note">{t(outcome.lesson)}</p>}
          <div className="tw-again" data-one={!outcome.again || undefined}>
            <button type="button" className="tw-main" data-focus onClick={() => choose.current?.(false)}>{t(T("Seguir", "Continue"))}</button>
            {outcome.again && <button type="button" className="tw-soft" onClick={() => choose.current?.(true)}><span aria-hidden="true">🔁 </span>{t(T("Repetir", "Play again"))}</button>}
            <small>{t(!outcome.again ? T("Ya usaste tu repetición: por créditos hay una por reto.", "You used your replay: playing for credits, you get one per challenge.") : outcome.credits ? T("Si repites, vale el nuevo resultado. Por créditos, una sola vez.", "If you play again, the new result counts. For credits, only once.") : T("Si repites, vale el nuevo resultado.", "If you play again, the new result counts."))}</small>
          </div>
        </div>}

        {game?.phase === "play" && !playing && !outcome && !landing && plan && player && <div className="tw-over" key={`c${game.floor}${game.turn}${game.week}`}>
          <p className="tw-tag"><Face id={player.avatar} /> {t(game.players.length > 1 ? T(`Te toca, ${nameOf(player.avatar)}`, `Your turn, ${nameOf(player.avatar)}`) : T(`Vamos, ${nameOf(player.avatar)}`, `Let's go, ${nameOf(player.avatar)}`))} · {t(T(`Reto ${game.week} de ${weeks}`, `Challenge ${game.week} of ${weeks}`))}</p>
          {back && <p className="tw-tag tw-gold">{t(backText)}</p>}
          {fell > 0 && <p className="tw-tag tw-red">🕳️ {t(T(`Bajaste ${fell === 5 ? "de la azotea" : `del piso ${fell}`}. Lo de esos dos pisos se juega de nuevo`, `You dropped from ${fell === 5 ? "the rooftop" : `floor ${fell}`}. Those two floors are played again`))}</p>}
          <Title text={t(plan.name)} />
          {canFall(game) && starsHere(game) < holdStars * game.players.length && <p className="tw-tag tw-keyhint" data-hold>🕳️ {t(T(`${starsHere(game)} de ${holdStars * game.players.length} ⭐ para no bajar por el tubo`, `${starsHere(game)} of ${holdStars * game.players.length} ⭐ to stay off the tube`))}</p>}
          {game.pass === "none" && (floor < 4 || floor === 4 && (game.week < weeks || turn < game.players.length - 1)) && <p className="tw-tag tw-keyhint">🗝️ {t(T("Con ⭐⭐⭐ ganas la llave", "Get ⭐⭐⭐ to win the key"))}</p>}
          {canPass(game) && <div className="tw-joker"><p><b>🗝️ {t(T("Tienes la llave.", "You have the key."))}</b> {t(T(`Te salta este piso, pero es un atajo: cuesta ${keyCost} puntos. Sirve una sola vez.`, `It skips this floor, but it's a shortcut: it costs ${keyCost} points. It works only once.`))}</p>
            <button type="button" className="tw-privilege" disabled={loading} onClick={useKey}>🗝️ {t(floor === 4 ? T("Usar la llave: subir a la azotea", "Use the key: go up to the rooftop") : T(`Usar la llave: subir al piso ${floor + 1}`, `Use the key: go up to floor ${floor + 1}`))}</button></div>}
          {surprise && <p className="tw-tag tw-gold">{surprise.icon} {t(surprise.title)} · ${surprise.cost}</p>}
          {game.floor === 1 && game.week === 1 && <p className="tw-tag tw-gold">👛 {t(T(`Ahorra $${wallets[1].goal} comprando bien`, `Save $${wallets[1].goal} by shopping smart`))}</p>}
          {game.floor === 2 && game.week === 1 && <p className="tw-tag tw-gold">🧰 {t(T(`$${wallets[2].start} para abrir · hazlos crecer a $${wallets[2].goal}`, `$${wallets[2].start} to open · grow it to $${wallets[2].goal}`))}</p>}
          {game.floor === 3 && game.week === 1 && <p className="tw-tag tw-gold">🏦 {t(T(`$${wallets[3].start} para abrir la cuenta · hazlos crecer a $${wallets[3].goal}`, `$${wallets[3].start} to open the account · grow it to $${wallets[3].goal}`))}</p>}
          {game.floor === 4 && game.week === 1 && <p className="tw-tag tw-gold">🧺 {t(T(`$${wallets[4].start} para empezar la cartera · hazlos crecer a $${wallets[4].goal}`, `$${wallets[4].start} to start your portfolio · grow it to $${wallets[4].goal}`))}</p>}
          {game.floor === 5 && game.week === 1 && <p className="tw-tag tw-gold">🌳 {t(T(`$${wallets[5].start} para sembrar · hazlos crecer a $${wallets[5].goal}`, `$${wallets[5].start} to plant · grow it to $${wallets[5].goal}`))}</p>}
          <p className="tw-how">{t(how!)}</p>
          <ul className="tw-keys">{plan.keys.map(([key, does]) => <li key={key}><kbd>{key}</kbd> {t(does)}</li>)}</ul>
          <p className="tw-prize">✅ {t(plan.prize)}</p>
          <p className="tw-prize tw-loss">{plan.loss.es.startsWith("Fallar") ? "💚" : "❌"} {t(plan.loss)}</p>
          <button type="button" className="tw-main tw-big" data-focus disabled={loading} onClick={() => void play()}>{t(T("¡Jugar!", "Play!"))}</button>
        </div>}

        {game?.phase === "ready" && !outcome && <div className="tw-over">
          {back && <p className="tw-tag tw-gold">{t(backText)}</p>}
          <p className="tw-tag">{t(floors[floor].name)}</p>
          <Title text={t(floor === 5 ? T("¡Torre completa!", "Tower complete!") : T("¡Piso abierto!", "Floor unlocked!"))} />
          <p className="tw-how">{t(openText[floor][calmness(game) > 0.7 ? 0 : 1])}</p>
          {floor === 5 ? <button type="button" className="tw-main tw-big" data-focus disabled={loading} onClick={() => void finish()}>{t(T("Ver mi torre", "See my tower"))}</button> : <><button type="button" className="tw-main tw-big" data-focus disabled={loading} onClick={() => void board()}>{t(calmRide ? T("Subir en ascensor", "Take the elevator") : T("Subir a la montaña rusa", "Board the roller coaster"))}</button>
          <label className="tw-check"><input type="checkbox" checked={calmRide} onChange={(e) => setCalmRide(e.target.checked)} /> {t(T(`Prefiero el ascensor de la fiesta: $${liftPay} fijos`, `I prefer the party elevator: a fixed $${liftPay}`))}</label></>}
          {floor < 5 && !calmRide && <ul className="tw-legend" aria-label={t(T("Qué hay en la vía", "What's on the track"))}><li>🪙 {t(T("ahorro: +$1", "savings: +$1"))}</li><li>🍦 {t(T("antojo: turbo", "treat: boost"))}</li><li>🎮 {t(T("escudo", "shield"))}</li><li>🟢 {t(T("inversión: ¡vuela!", "investment: fly!"))}</li><li>🚧 {t(T("gasto sorpresa: salta", "surprise expense: jump"))}</li>{game.pass === "none" && floor < 4 && <li data-key>🗝️ {t(T("llave: salta un piso difícil", "key: skip a hard floor"))}</li>}</ul>}
        </div>}

        {game?.phase === "fall" && !outcome && !playing && <div className="tw-gilded" role="status"><Title text={t(T("¡Al tubo!", "Down the tube!"))} />
          <p className="tw-tag tw-red">⭐ {t(T(`${starsHere(game)} de ${holdStars * game.players.length} estrellas: faltó ahorro en este piso`, `${starsHere(game)} of ${holdStars * game.players.length} stars: not enough saved on this floor`))}</p>
          <p className="tw-tag">{t(floors[floor].name)} → <b>{t(floors[floor - 1].name)}</b></p></div>}

        {riding && gilded && <div className="tw-gilded" role="status"><Title text={t(T("Ascensor de privilegios", "Privilege elevator"))} />
          <p className="tw-tag tw-gold">🗝️ {t(T("Usaste tu llave", "You used your key"))}</p>
          <p className="tw-tag tw-plain">{t(floors[floor].name)} → <b>{t(floors[floor + 1].name)}</b></p></div>}

        {/* Toda la pantalla es la pista de baile: cada toque hace saltar a los avatares. */}
        {riding && ride?.party && <button type="button" className="tw-party" onPointerDown={() => scene.current?.dance()} onClick={(e) => { if (e.detail === 0) scene.current?.dance(); }}>
          <span className="tw-party-top"><strong>{t(T("¡Fiesta del interés!", "Interest party!"))}</strong><b>+${ride.coins}</b><span>{t(T("Tu ahorro crece solo mientras subes", "Your savings grow on their own as you go up"))}</span></span>
          <span className="tw-party-tap">👆 {t(T("Toca para saltar", "Tap to jump"))}</span></button>}

        {riding && ride && !ride.party && <div className="tw-ride">
          {/* Arriba y en una sola línea: la pista siempre queda a la vista. Qué es cada cosa se explica antes de subir. */}
          <div className="tw-ride-top">{game.players.length > 1 && <Face id={game.players[ride.driver].avatar} />}<b>🪙 +${ride.coins}</b><b>🍦 {ride.treats}</b><b>🎮 {ride.games}</b>{ride.shield && <b role="img" aria-label={t(T("Escudo", "Shield"))}>🛡️</b>}{ride.turbo && <b role="img" aria-label={t(T("Turbo", "Boost"))}>⚡</b>}{ride.key && <b role="img" aria-label={t(T("Comodín", "Joker"))}>🗝️</b>}</div>
          <div className="tw-ride-bar"><i style={{ width: `${ride.progress * 100}%` }} /></div>
          {ride.near ? <p className="tw-ride-now" data-key>🗝️ {t(T("¡La llave!", "The key!"))} {ride.near.x < 0 ? "◀" : ride.near.x > 0 ? "▶" : ""}{ride.flying ? ride.near.y > 0 ? "▲" : ride.near.y < 0 ? "▼" : "" : ""}</p>
            : ride.fresh && <p className="tw-ride-now">✈️ {t(T("Vuela con las flechas · ⭕ +$3", "Fly with the arrows · ⭕ +$3"))}</p>}
          <div className="tw-ride-pads" data-air={ride.flying || undefined}>
            {ride.flying ? <div className="tw-cross">{levers.map(([sign, x, y, name]) => <button key={sign} type="button" aria-label={t(name)} style={{ gridArea: `${2 - y} / ${2 + x}` }}
              onPointerDown={(e) => { e.currentTarget.releasePointerCapture?.(e.pointerId); scene.current?.lever(x, y); }} onPointerEnter={(e) => { if (e.buttons) scene.current?.lever(x, y); }} onPointerUp={() => scene.current?.lever(0, 0)} onPointerLeave={() => scene.current?.lever(0, 0)} onPointerCancel={() => scene.current?.lever(0, 0)}
              onClick={(e) => { if (e.detail === 0) { scene.current?.lever(x, y); setTimeout(() => scene.current?.lever(0, 0), 350); } }}>{sign}</button>)}</div>
              : <button type="button" aria-label={t(T("Carril izquierdo", "Left lane"))} onClick={() => scene.current?.steer(-1)}>◀</button>}
            <div>{!ride.flying && <button type="button" className="tw-jump" onPointerDown={(e) => { e.preventDefault(); scene.current?.jump(); }} onClick={(e) => { if (e.detail === 0) scene.current?.jump(); }}>{t(T("¡Salta!", "Jump!"))}</button>}
            <button type="button" className="tw-skip" onClick={() => scene.current?.skipRide()}>{t(T("Omitir viaje", "Skip ride"))}</button></div>
            {!ride.flying && <button type="button" aria-label={t(T("Carril derecho", "Right lane"))} onClick={() => scene.current?.steer(1)}>▶</button>}
          </div>
        </div>}

        {!flat && <div className="tw-tools">
          {game && !playing && !riding && <button type="button" onClick={() => setPrizes(true)}><span aria-hidden="true">🏆</span><span className="tw-sr">{t(T("Mis premios", "My prizes"))}</span></button>}
          <button type="button" aria-pressed={sound} onClick={() => { setSound(!sound); if (scene.current) { scene.current.sound.on = !sound; if (sound) scene.current.sound.rush(0); } }}><span aria-hidden="true">{sound ? "🔊" : "🔇"}</span><span className="tw-sr">{t(T("Sonido", "Sound"))}</span></button>
          {full && <button type="button" onClick={leave}><span aria-hidden="true">✕</span><span className="tw-sr">{t(T("Salir y guardar", "Save and exit"))}</span></button>}
        </div>}
        {/* Siempre en el mismo sitio, también jugando. */}
        {playing && info?.live && game && canPass(game) && <button type="button" className="tw-privilege tw-keybtn" onClick={() => ask(true)}>🗝️ {t(T("Usar llave", "Use key"))}</button>}
        {asking && <KeyAsk team={(game?.players.length ?? 1) > 1} floor={floor} t={t} onUse={useKey} onClose={() => ask(false)} />}
        {prizes && game && <Prizes game={game} t={t} onClose={() => setPrizes(false)} />}
        {doors > 0 && <div className="tw-doors" key={`d${doors}`} data-gold={goldDoors || undefined} aria-hidden="true"><i /><i /></div>}
        {light && <div className="tw-light" data-light={light} aria-hidden="true" />}
        {wiping > 0 && <div className="tw-wipe" key={wiping} aria-hidden="true"><i /><i /><i /><i /></div>}
      </div>

      {!full && !flat && <div className="tw-panel">
        {!game ? <Setup t={t} mode={mode} setMode={setMode} picks={picks} setPicks={setPicks} onStart={begin} disabled={loading} />
          : <Arrived news={keyNews} game={game} t={t} onRestart={restart} onNext={climb} onAgain={lastRide && !loading ? rideAgain : null} />}
      </div>}
    </div>
    {game?.phase === "arrived" && game.floor === 5 ? <>
      {party3 > 0 && <Confetti key={party3} />}
      <Finale game={game} ranking={ranking} counts={!jump} sample={!!jump?.final} t={t} face={(id) => <Face id={id} />} />
      <FamilyRoute quiet goal={game.players[0].goal} who={audienceOf[game.mode]} won={[...new Set(game.players.flatMap(bestOf))]} />
    </> : adult && !game && <FamilyRoute {...adult} quiet />}
  </div>;
}

/** Título en movimiento: cada letra entra por su cuenta; el lector de pantalla lo lee entero. */
function Title({ text }: { text: string }) {
  let n = 0;
  return <h3 className="tw-title" aria-label={text}>{text.split(" ").map((word, w) => <span key={w} aria-hidden="true">{[...word].map((letter) => <i key={n} style={{ animationDelay: `${n++ * 28}ms` }}>{letter}</i>)}</span>)}</h3>;
}

/** Bóveda con sus 3 semanas de gastos, o billetera con la marca de lo que debe sobrar. */
function Meter({ floor, money, t }: { floor: number; money: number; t: (x: Text) => string }) {
  const wallet = wallets[floor];
  if (wallet) return <div className="tw-meter tw-purse" role="img" aria-label={t(floor === 1 ? T(`Ahorro: $${money}. La meta es $${wallet.goal}`, `Savings: $${money}. The goal is $${wallet.goal}`) : floor === 5 ? T(`Cosecha: $${money}. La meta es $${wallet.goal}`, `Harvest: $${money}. The goal is $${wallet.goal}`) : floor === 4 ? T(`Cartera: $${money}. La meta es $${wallet.goal}`, `Portfolio: $${money}. The goal is $${wallet.goal}`) : floor === 3 ? T(`Cuenta: $${money}. La meta es $${wallet.goal}`, `Account: $${money}. The goal is $${wallet.goal}`) : T(`Caja del negocio: $${money}. Al final debe haber $${wallet.goal}`, `Business till: $${money}. End with $${wallet.goal}`))}>
    <span aria-hidden="true">{wallet.icon}</span><div><span ><i style={{ transform: `scaleX(${Math.min(1, money / wallet.top)})` }} /></span><em style={{ left: `${(wallet.goal / wallet.top) * 100}%` }} /></div>
    <b key={money}>${money}</b>
  </div>;
  return <div className="tw-meter" role="img" aria-label={t(T(`Bóveda: $${money} de $${vaultTarget}`, `Vault: $${money} of $${vaultTarget}`))}>
    <div>{Array.from({ length: weeks }, (_, i) => <span key={i}><i style={{ transform: `scaleX(${Math.max(0, Math.min(1, money / weeklyCost - i))})` }} /></span>)}</div>
    <b key={money}>${money}</b>
  </div>;
}

/** Retrato del avatar, sacado del propio 3D. */
function Face({ id }: { id: string }) {
  const at = avatars.findIndex((a) => a.id === id);
  return <i className="tw-face" style={{ backgroundImage: `url(${faces.src})`, backgroundPosition: `${(at / (avatars.length - 1)) * 100}% 0` }} aria-hidden="true" />;
}

const levelHint: Record<Mode, Text> = {
  kids: T("Con pistas en pantalla y tiempo de sobra.", "With on-screen hints and plenty of time."),
  teens: T("Más rápido, con menos pistas, más trampas y estrellas más difíciles.", "Faster, with fewer hints, more traps and harder stars."),
  adults: T("El más exigente: precio por unidad, descuentos, metas largas y poco tiempo para responder.", "The toughest: unit prices, discounts, long goals and little time to answer."),
};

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
    <fieldset><legend>{t(T("Nivel", "Level"))}</legend><div className="tw-seg">
      <label><input type="radio" name="tw-mode" checked={mode === "kids"} onChange={() => setMode("kids")} /><span>{t(T("7 a 12", "7 to 12"))}</span></label>
      <label><input type="radio" name="tw-mode" checked={mode === "teens"} onChange={() => setMode("teens")} /><span>{t(T("13 a 17", "13 to 17"))}</span></label>
      <label><input type="radio" name="tw-mode" checked={mode === "adults"} onChange={() => setMode("adults")} /><span>{t(T("Adultos", "Adults"))}</span></label></div>
      <p className="tw-fine">{t(levelHint[mode])}</p>{mode === "adults" && <Credits t={t} />}</fieldset>
    <button type="submit" className="tw-main" disabled={disabled}>{t(T("Entrar a la torre", "Enter the tower"))}</button>
  </form>;
}

/** Solo en nivel Adultos y en la vista previa: dónde se ganan los créditos. El juego no se conecta a nada. */
function Credits({ t }: { t: (x: Text) => string }) {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(/(?:^|\.)arkez-invest-staging\.pages\.dev$|^(?:127\.0\.0\.1|localhost)$/.test(location.hostname) && !readReward().pass), []);
  return on ? <p className="tw-mail">🎁 {t(T(`Mayores de 18: ganen ${rewardCredits} créditos con ${rewardStars} de ${topStars} estrellas. Se empieza en`, `Over 18: earn ${rewardCredits} credits with ${rewardStars} of ${topStars} stars. Start in`))} <a href={researchAccountPath + "#torre"}>{t(T("Mi cuenta", "My account"))}</a>.</p> : null;
}

/** Todo lo ganado en un solo lugar: comodín, estrellas, puntos y logros por piso. */
function Prizes({ game, t, onClose }: { game: Tower; t: (x: Text) => string; onClose(): void }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { box.current?.showModal(); box.current?.querySelector<HTMLElement>("h3")?.focus({ preventScroll: true }); if (box.current) box.current.scrollTop = 0; }, []);
  const opened = (f: number) => f < game.floor || f === game.floor && game.phase !== "play";
  return <dialog ref={box} className="tw-prizes" aria-labelledby="tw-prizes-title" onClose={onClose} onClick={(e) => { if (e.target === box.current) box.current?.close(); }}><div>
    <h3 id="tw-prizes-title" tabIndex={-1}>🏆 {t(T("Mis premios", "My prizes"))}</h3>
    <p className="tw-mail" data-key={game.pass}><b>🗝️ {t(T("Llave", "Key"))}: {t(game.pass === "held" ? T("la tienes", "you have it") : game.pass === "used" ? T("ya la usaste", "already used") : T("sin ganar", "not won yet"))}</b><br />{t(game.pass === "held" ? game.floor > 3 && game.phase !== "play" || game.floor > 4 ? T("En la azotea no se usa: ahí se llega por mérito.", "It can't be used on the rooftop: you get there on merit.") : T(`Úsala en los pisos 1 a 4, antes de un reto o jugándolo, con el botón «Usar la llave». Subes de una vez al piso siguiente, pero cuesta ${keyCost} puntos.`, `Use it on floors 1 to 4, before or during a challenge, with the “Use the key” button. You go straight up to the next floor, but it costs ${keyCost} points.`) : game.pass === "used" ? T(`Subiste un piso con ella y costó ${keyCost} puntos. Solo hay una por torre.`, `You went up a floor with it and it cost ${keyCost} points. There is only one per tower.`) : T("Se gana de dos formas: con 3 estrellas en un reto o atrapándola en un viaje en tren.", "There are two ways to win it: earn 3 stars in a challenge or catch it on a train ride."))}</p>
    {game.players.map((p) => { const rank = rankOf(p), won = plans.flatMap((_, f) => opened(f) ? badgesOf(p, f) : []); return <section key={p.avatar}>
      <p><Face id={p.avatar} /> <b>{nameOf(p.avatar)}</b> · {rank.icon} {t(rank.name)}</p>
      <p>⭐ <b>{starsTotal(p)}</b>/{topStars} · 🎯 <b>{pointsOf(p).total.toLocaleString(t(T("es-CO", "en-US")))}</b> {t(T("puntos", "points"))} · 🎢 <b>${p.railCoins}</b></p>
      {won.length ? <ul>{won.map((id) => <li key={id}><span aria-hidden="true">{badges[id].icon}</span> <span><b>{t(badges[id].name)}.</b> {t(badges[id].text)}.</span></li>)}</ul> : <p className="tw-fine">{t(T("Los logros llegan al abrir cada piso.", "Badges arrive when you open each floor."))}</p>}
    </section>; })}
    {game.mode === "adults" && <Credits t={t} />}
    <button type="button" className="tw-main" onClick={() => box.current?.close()}>{t(T("Cerrar", "Close"))}</button>
  </div></dialog>;
}

/** Pregunta antes de gastar la llave en pleno reto. */
function KeyAsk({ team, floor, t, onUse, onClose }: { team: boolean; floor: number; t: (x: Text) => string; onUse(): void; onClose(): void }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { box.current?.showModal(); }, []);
  return <dialog ref={box} className="tw-prizes" aria-labelledby="tw-key-title" onClose={onClose}><div>
    <h3 id="tw-key-title">🗝️ {t(floor === 4 ? T("¿Subir ya a la azotea?", "Go up to the rooftop now?") : T(`¿Subir ya al piso ${floor + 1}?`, `Go up to floor ${floor + 1} now?`))}</h3>
    <p>{t(T(`Es un atajo: ${team ? "cada jugador pierde" : "pierdes"} ${keyCost} puntos, y lo que no juegues no da estrellas. La llave sirve una sola vez.`, `It's a shortcut: ${team ? "each player loses" : "you lose"} ${keyCost} points, and what you don't play gives no stars. The key works only once.`))}</p>
    <button type="button" className="tw-main" onClick={onUse}>🗝️ {t(T(`Usarla: −${keyCost} puntos`, `Use it: −${keyCost} points`))}</button>
    <button type="button" className="tw-soft" onClick={() => box.current?.close()}>{t(T("Seguir jugando", "Keep playing"))}</button>
  </div></dialog>;
}

/** Lleva la vista y el teclado a una sección de más abajo. */
const jumpTo = (id: string) => { const at = document.getElementById(id); at?.scrollIntoView({ block: "start", behavior: calmMotion() ? "instant" : "smooth" }); at?.querySelector<HTMLElement>("h3")?.focus({ preventScroll: true }); };

/** Fin de la torre, junto al 3D: corto. El detalle y las opciones reales quedan abajo. */
function Ended({ game, t, onRestart }: { game: Tower; t: (x: Text) => string; onRestart(): void }) {
  const prize = game.mode === "adults" ? readReward().stars : null;
  const goal = goals.find((g) => g.id === game.players[0].goal)!;
  return <>
    <p className="tw-kicker">{t(T("La Torre del Ahorro", "Savings Tower"))} · {t(levelNames[game.mode])}</p>
    <h3 tabIndex={-1} data-focus>{t(T("¡Construiste toda la torre!", "You built the whole tower!"))}</h3>
    <ul className="tw-results">{game.players.map((p) => { const rank = rankOf(p); return <li key={p.avatar}><p><Face id={p.avatar} /> <b>{nameOf(p.avatar)}</b></p>
      <p className="tw-record-total"><b>{pointsOf(p).total.toLocaleString(t(T("es-CO", "en-US")))}</b> {t(T("puntos", "points"))}</p>
      <p>{rank.icon} {t(rank.name)} · ⭐ {starsTotal(p)}/{topStars}</p></li>; })}</ul>
    {prize !== null && <div className="tw-mail"><p><b>🎁 {t(prize >= rewardStars ? T(`¡Ganaste ${rewardCredits} créditos!`, `You earned ${rewardCredits} credits!`) : T(`Te faltaron ${rewardStars - prize} estrellas para los créditos`, `You were ${rewardStars - prize} stars short of the credits`))}</b></p>
      {prize >= rewardStars ? <a className="tw-claim" href={researchAccountPath + "#torre"}>{t(T("Reclamar en mi cuenta", "Claim in my account"))}</a> : <p>{t(T("Tu pase sigue activo: juega otra vez y mejora tu marca.", "Your pass is still active: play again and beat your mark."))}</p>}</div>}
    <button type="button" className="tw-soft" onClick={() => jumpTo("final")}>{t(T("Ver récord y logros", "See record and badges"))}</button>
    <div className="tw-mail"><p><b>📬 {t(T("Tu torre tiene un mensaje", "Your tower has a message"))}</b></p>
      <p>{t(game.mode === "adults" ? T("Lo que practicaste existe de verdad. Mira las opciones del mercado para tu meta:", "What you practiced is real. See the market options for your goal:") : T("Lo que practicaste existe de verdad. Llama a mamá, papá o tutor y miren juntos las opciones para tu meta:", "What you practiced is real. Call a parent or guardian and look together at the options for your goal:"))} {goal.icon} {t(goal.name)}.</p>
      <button type="button" className="tw-main" onClick={() => jumpTo("ruta")}>{t(T("Ver las opciones reales", "See the real options"))}</button></div>
    <p className="tw-talk">💬 {t(talk[5])}</p>
    <button type="button" className="tw-soft" onClick={onRestart}>{t(T("Jugar otra vez", "Play again"))}</button>
  </>;
}

function Arrived({ game, news, t, onRestart, onNext, onAgain }: { game: Tower; news: "found" | "won" | null; t: (x: Text) => string; onRestart(): void; onNext(): void; onAgain: (() => void) | null }) {
  const { floor } = game, more = canClimb(game), next = floors[floor + 1];
  if (!next) return <Ended game={game} t={t} onRestart={onRestart} />;
  return <>
    <p className="tw-kicker">{t(next.name)}</p>
    <h3 tabIndex={-1} data-focus>{t(floor === 4 ? T("¡Llegaste a la azotea!", "You made it to the rooftop!") : T(`¡Piso ${floor + 1} alcanzado!`, `You made it to floor ${floor + 1}!`))}</h3>
    <ul className="tw-results">{game.players.map((p) => { const goal = goals.find((g) => g.id === p.goal)!; return <li key={p.avatar}>
      <p><Face id={p.avatar} /> <b>{nameOf(p.avatar)}</b> <span>{floor === 4 ? <>🧺 {t(T("Cartera", "Portfolio"))} ${p.folio}</> : floor === 3 ? <>🏦 {t(T("Cuenta", "Account"))} ${p.account}</> : floor === 2 ? <>🧰 {t(T("Caja", "Till"))} ${p.till}</> : floor ? <>{goal.icon} {t(T("Para tu meta", "For your goal"))} ${p.purse}</> : <>{t(T("Bóveda", "Vault"))} ${p.vault}</>}{p.stars ? ` · ⭐ ${p.stars}/9` : ""}</span></p>
      <p className="tw-trip">🪙 {t(T("Este viaje", "This ride"))}: <b>+${p.trip}</b> · {t(T("Todos tus viajes", "All your rides"))}: <b>${p.railCoins}</b></p>
      {p.lifted === floor && <p>🗝️ {t(T(`Subiste con la llave: −${keyCost} puntos. Este piso no da logros, y lo que no jugaste no suma.`, `You came up with the key: −${keyCost} points. This floor gives no badges, and what you didn't play adds nothing.`))}</p>}
      <ul>{badgesOf(p, floor).map((id) => <li key={id}><span aria-hidden="true">{badges[id].icon}</span> <b>{t(badges[id].name)}.</b> {t(badges[id].text)}.</li>)}</ul>
    </li>; })}</ul>
    {game.pass === "held" && floor < 4 && (news ? <div className="tw-keycard"><span aria-hidden="true">🗝️</span><p><b>{t(news === "won" ? T("¡Ganaste la llave con 3 estrellas!", "You won the key with 3 stars!") : T("¡Atrapaste la llave!", "You caught the key!"))}</b></p>
      <ul><li><b>{t(T("Para qué:", "What for:"))}</b> {t(T(`saltarte un piso difícil. Es un atajo: cuesta ${keyCost} puntos.`, `skipping a hard floor. It's a shortcut: it costs ${keyCost} points.`))}</li><li><b>{t(T("Cuándo:", "When:"))}</b> {t(T("en cualquier reto de los pisos 1 a 4. Una sola vez.", "in any challenge on floors 1 to 4. Only once."))}</li><li><b>{t(T("Cómo:", "How:"))}</b> {t(T("toca el botón «Usar la llave». Sale antes de cada reto y también arriba a la derecha mientras juegas.", "tap the “Use the key” button. It shows before each challenge and also at the top right while you play."))}</li></ul></div>
      : <p className="tw-mail">🗝️ {t(T("Todavía tienes la llave: úsala en cualquier reto, hasta el piso 4.", "You still have the key: use it in any challenge, up to floor 4."))}</p>)}
    <p className="tw-talk">💬 {t(talk[floor])}</p>
    {more && <button type="button" className="tw-main" onClick={onNext}>{t(enter[floor + 1]!)}</button>}
    {onAgain && <button type="button" className="tw-soft" onClick={onAgain}><span aria-hidden="true">🔁 </span>{t(T("Repetir el viaje", "Ride again"))}</button>}
    <ol className="tw-floors" reversed>{[...floors].reverse().map((f, i) => { const at = floors.length - 1 - i; return <li key={f.id} data-on={at <= floor || undefined}>{t(f.name)} <span>{at <= floor ? "✓" : f.ready ? t(T("Sigue", "Up next")) : t(T("En construcción", "Under construction"))}</span></li>; })}</ol>
    <button type="button" className="tw-soft" onClick={onRestart}>{t(more ? T("Empezar de nuevo", "Start over") : T("Jugar otra vez", "Play again"))}</button>
  </>;
}
