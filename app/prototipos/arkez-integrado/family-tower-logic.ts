// Reglas de La Torre del Ahorro. Funciones puras: no tocan la pantalla ni el 3D.
// Cada piso son 3 retos jugables y siempre se abre: ninguna partida puede quedar dando vueltas.
import { avatars, goals, payments, plans, starAt, surprises, vaultTarget, wallets, weeks, type Badge, type Mode } from "./family-tower-data.ts";
import type { PlayKind, PlayResult } from "./family-tower-play.ts";

export type Player = {
  avatar: string; goal: string; vault: number; treats: number;
  /** Mercado: billetera, antojos comprados, lista completa, buenos precios y si venció al vendedor. */
  purse: number; cravings: number; listed: boolean; compared: boolean; firm: boolean | null; returned: boolean;
  /** Taller: caja del negocio, buen pulso, clientes atendidos, cuentas al día y si tuvo que liquidar. */
  till: number; steady: boolean; served: boolean; paid: boolean | null; reopened: boolean;
  /** Banco: cuenta, torre casi sin recortes, cuotas en la fecha, clave a salvo y si tuvo que esperar otro plazo. */
  account: number; tall: boolean; punctual: boolean; safe: boolean | null; waited: boolean;
  /** Mirador: cartera, huevos bien repartidos, caídas aguantadas, estafas reconocidas y si necesitó más tiempo. */
  folio: number; spread: boolean; cool: boolean; alert: boolean | null; regrown: boolean;
  /** Huerta: cosecha, árboles bien regados, puentes con plan, semillas sembradas y si la familia ayudó a completar. */
  crop: number; watered: boolean; planned: boolean; sown: boolean | null; helped: boolean;
  right: boolean | null; covered: boolean | null; rescued: boolean; stars: number; railCoins: number; railTreats: number; railGames: number; flights: number;
  /** Monedas del último viaje: las ganadas menos las perdidas en choques. */
  trip: number;
};
export type Tower = { version: 10; floor: number; mode: Mode; players: Player[]; turn: number; week: number; phase: "play" | "ready" | "ride" | "arrived"; used: string[]; surprise: string | null };
const freshMarket = { purse: 0, cravings: 0, listed: false, compared: false, firm: null, returned: false };
const freshShop = { till: 0, steady: false, served: false, paid: null, reopened: false };
const freshBank = { account: 0, tall: false, punctual: false, safe: null, waited: false };
const freshView = { folio: 0, spread: false, cool: false, alert: null, regrown: false };
const freshGarden = { crop: 0, watered: false, planned: false, sown: null, helped: false };
const freshStars = { stars: 0 };
const fresh = [{}, freshMarket, freshShop, freshBank, freshView, freshGarden];
const freshRail = { railCoins: 0, railTreats: 0, railGames: 0, flights: 0, trip: 0 };
export type Rng = () => number;

export function newTower(mode: Mode, picks: readonly { avatar: string; goal: string }[]): Tower {
  if (picks.length < 1 || picks.length > 4) throw new RangeError("De 1 a 4 jugadores");
  return {
    version: 10, floor: 0, mode, turn: 0, week: 1, phase: "play", used: [], surprise: null,
    players: picks.map(({ avatar, goal }) => ({ avatar, goal, vault: 0, treats: 0, ...freshMarket, ...freshShop, ...freshBank, ...freshView, ...freshGarden, right: null, covered: null, rescued: false, ...freshStars, ...freshRail })),
  };
}
/** Entra directo a un piso y a un reto, sin jugar lo anterior: sirve para los enlaces de cada piso. Con «ride», deja lista la salida al piso siguiente. */
export function towerAt(mode: Mode, picks: readonly { avatar: string; goal: string }[], floor: number, week = 1, ride = false, rng: Rng = Math.random): Tower {
  const t = newTower(mode, picks); t.floor = Math.max(0, Math.min(plans.length - 1, Math.floor(floor) || 0)); t.week = ride ? weeks : Math.max(1, Math.min(weeks, Math.floor(week) || 1));
  for (const p of t.players) for (let f = 0; f <= t.floor; f++) { const from = wallets[f]?.start ?? 0; p[pocket[f]] = f < t.floor || ride ? goalOf(f) : Math.round(from + (goalOf(f) - from) * (t.week - 1) / weeks); }
  if (ride) t.phase = "ready"; else if (kindOf(t) === "boss") draw(t, rng);
  return t;
}
export const kindOf = (tower: Tower) => plans[tower.floor][tower.week - 1].kind;
/** Dinero en juego en este piso: bóveda, billetera del mercado, caja del taller, cuenta del banco o cartera del mirador. */
const pocket = ["vault", "purse", "till", "account", "folio", "crop"] as const;
export const moneyOf = (tower: Tower, player: Player) => player[pocket[tower.floor]];
export const goalOf = (floor: number) => wallets[floor]?.goal ?? vaultTarget;
/** Del último piso alcanzado al siguiente, si ya existe. Lo ganado antes queda intacto: cada piso usa otro dinero. */
export const canClimb = (tower: Tower) => tower.phase === "arrived" && tower.floor + 1 < plans.length;
export const nextFloor = (tower: Tower): Tower => canClimb(tower) ? { ...structuredClone(tower), floor: tower.floor + 1, week: 1, turn: 0, phase: "play", surprise: null, players: tower.players.map((p) => ({ ...p, ...fresh[tower.floor + 1], ...freshStars, [pocket[tower.floor + 1]]: wallets[tower.floor + 1]!.start })) } : tower;
export const surpriseOf = (tower: Tower) => surprises.find((s) => s.id === tower.surprise) ?? null;

/** Saca una sorpresa sin repetir hasta agotar el mazo. */
function draw(next: Tower, rng: Rng) {
  const deck = surprises.filter((s) => next.mode === "teens" || !s.teens);
  if (deck.every((s) => next.used.includes(s.id))) next.used = [];
  const left = deck.filter((s) => !next.used.includes(s.id)), card = left[Math.min(left.length - 1, Math.floor(rng() * left.length))];
  next.used.push(card.id); next.surprise = card.id;
}

/** Premio de cada reto: las estrellas salen del dinero ganado, así que nunca lo contradicen. Sin ganancia no hay estrellas. */
export function starsOf(kind: PlayKind, r: PlayResult): number {
  const net = r.skipped ? 0 : (r.earned ?? 0) - (r.lost ?? 0), [two, three] = starAt[kind];
  return net >= three ? 3 : net >= two ? 2 : net > 0 ? 1 : 0;
}

/** Guarda lo jugado y pasa al siguiente jugador, semana o piso. Si al final falta dinero, la venta de juguetes (o devolver compras) lo completa. */
export function finishPlay(tower: Tower, result: PlayResult, rng: Rng = Math.random): Tower {
  if (tower.phase !== "play") return tower;
  const next = structuredClone(tower), p = next.players[next.turn], kind = kindOf(next);
  const money = Math.max(0, Math.round(result.vault)), short = next.week === weeks && money < goalOf(next.floor);
  p.stars += starsOf(kind, result);
  if (next.floor === 5) {
    p.crop = short ? goalOf(5) : money; if (short) p.helped = true;
    if (kind === "water") p.watered = result.won;
    if (kind === "bridge") p.planned = result.won;
    if (kind === "field") p.sown = result.skipped ? null : result.won;
  } else if (next.floor === 4) {
    p.folio = short ? goalOf(4) : money; if (short) p.regrown = true;
    if (kind === "spread") p.spread = result.won;
    if (kind === "surf") p.cool = result.won;
    if (kind === "beam") p.alert = result.skipped ? null : result.won;
  } else if (next.floor === 3) {
    p.account = short ? goalOf(3) : money; if (short) p.waited = true;
    if (kind === "stack") p.tall = !result.skipped && !result.wrong.length && (result.sold ?? 0) >= result.missed.length * 2 && result.fixed > 7;
    if (kind === "swing") p.punctual = !result.skipped && (result.sold ?? 0) >= payments - 1;
    if (kind === "guard") p.safe = result.skipped ? null : result.won;
  } else if (next.floor === 2) {
    p.till = short ? goalOf(2) : money; if (short) p.reopened = true;
    if (kind === "belt") p.steady = !result.skipped && result.wrong.length < 3 && result.fixed > result.missed.length * 2;
    if (kind === "serve") p.served = !result.skipped && (result.sold ?? 0) > result.missed.length * 3;
    if (kind === "plan") p.paid = result.skipped ? null : result.won && result.missed.length < 3;
  } else if (next.floor) {
    p.purse = short ? goalOf(1) : money; p.cravings += result.treats; if (short) p.returned = true;
    if (kind === "carts") p.listed = !result.skipped && result.missed.length === 0;
    if (kind === "climb") p.compared = result.won && result.wrong.length + result.missed.length < 3;
    if (kind === "magic") p.firm = result.skipped ? null : result.won;
  } else { p.vault = short ? vaultTarget : money; p.treats += result.treats; if (short) p.rescued = true; }
  if (kind === "tunnel") p.right = !result.skipped && result.missed.length === 0 && result.fixed > 0;
  if (kind === "boss") p.covered = result.skipped ? null : result.won;
  next.turn += 1;
  if (next.turn === next.players.length) { next.turn = 0; next.week += 1; }
  if (next.week > weeks) { next.week = weeks; next.phase = "ready"; next.surprise = null; }
  else if (kindOf(next) === "boss") draw(next, rng);
  return next;
}

export const startRide = (tower: Tower): Tower => tower.phase === "ready" ? { ...tower, phase: "ride" } : tower;
/** Reparte lo recogido en la vía entre quienes condujeron cada tramo. */
export function finishRide(tower: Tower, rail: readonly { coins: number; treats: number; games?: number; flew?: boolean }[]): Tower {
  if (tower.phase !== "ride") return tower;
  const next = structuredClone(tower);
  next.players.forEach((p, i) => { p.trip = rail[i]?.coins ?? 0; p.railCoins += rail[i]?.coins ?? 0; p.railTreats += rail[i]?.treats ?? 0; p.railGames += rail[i]?.games ?? 0; p.flights += rail[i]?.flew ? 1 : 0; });
  next.phase = "arrived";
  return next;
}

/** Todo lo que la familia dejó en cada piso, más las monedas de los viajes: el patrimonio de la torre. */
export const wealthOf = (p: Player) => pocket.reduce((sum, key) => sum + p[key], 0) + p.railCoins;

/** 1 = caída corta; 0 = caída honda. Baja si ganó el jefe del piso o hizo falta ayuda al final. */
export function calmness(tower: Tower): number {
  const f = tower.floor, rough = tower.players.reduce((sum, p) => sum + ([p.covered, p.firm, p.paid, p.safe, p.alert, p.sown][f] === false ? 0.5 : 0) + ([p.rescued, p.returned, p.reopened, p.waited, p.regrown, p.helped][f] ? 0.5 : 0), 0) / tower.players.length;
  return Math.max(0, 1 - rough);
}

export function badgesOf(p: Player, floor = 0): Badge[] {
  if (floor === 5) {
    const won: Badge[] = ["constructor"];
    if (!p.helped) won.push("abundancia");
    if (p.watered) won.push("riego");
    if (p.planned) won.push("puente");
    if (p.sown) won.push("semilla");
    return won;
  }
  if (floor === 4) {
    const won: Badge[] = [p.regrown ? "repone" : "cosecha"];
    if (p.spread) won.push("canastas");
    if (p.cool) won.push("sangrefria");
    if (p.alert) won.push("vigia");
    return won;
  }
  if (floor === 3) {
    const won: Badge[] = [p.waited ? "plazo" : "paciencia"];
    if (p.tall) won.push("interes");
    if (p.punctual) won.push("puntual");
    if (p.safe) won.push("clave");
    return won;
  }
  if (floor === 2) {
    const won: Badge[] = [p.reopened ? "liquidar" : "emprendedor"];
    if (p.steady) won.push("sello");
    if (p.served) won.push("clientes");
    if (p.paid) won.push("tormenta");
    return won;
  }
  if (floor) {
    const won: Badge[] = [p.returned ? "devolver" : "comprador"];
    if (p.listed) won.push("lista");
    if (p.compared) won.push("comparar");
    if (p.firm) won.push("firme");
    return won;
  }
  const won: Badge[] = [p.rescued ? "rescate" : "colchon"];
  if (p.covered) won.push("sorpresa");
  if (p.right) won.push("cabeza");
  if (!p.rescued && p.treats > 0 && p.treats < 3) won.push("medida");
  return won;
}

/** Lee una partida guardada; si algo no cuadra o es de una versión anterior, se descarta. */
export function restore(raw: string | null): Tower | null {
  try {
    const t = JSON.parse(raw ?? "null") as Tower | null;
    // Las partidas de cuando la torre tenía menos pisos siguen sirviendo.
    if (t && [3, 4, 5, 6, 7, 8, 9].includes(t.version as number) && Array.isArray(t.players)) {
      const before = t.version as number; t.version = 10; t.floor ??= 0; t.players = t.players.map((p) => ({ ...freshMarket, ...freshShop, ...freshBank, ...freshView, ...freshGarden, ...freshStars, ...freshRail, ...p }));
      // El mercado ahora cuenta lo ahorrado, no lo gastado: quien iba a mitad de ese piso lo empieza de nuevo.
      if (before < 8 && t.floor === 1 && t.phase === "play") { t.week = 1; t.turn = 0; t.surprise = null; t.players = t.players.map((p) => ({ ...p, ...freshMarket, ...freshStars })); }
    }
    if (!t || t.version !== 10 || !plans[t.floor] || !Array.isArray(t.players) || t.players.length < 1 || t.players.length > 4 || !t.players[t.turn]) return null;
    if (!["play", "ready", "ride", "arrived"].includes(t.phase) || !Array.isArray(t.used) || !Number.isInteger(t.week) || t.week < 1 || t.week > weeks) return null;
    if (!t.players.every((p) => avatars.some((a) => a.id === p.avatar) && goals.some((g) => g.id === p.goal) && [p.vault, p.treats, p.railCoins, p.railTreats, p.purse, p.cravings, p.till, p.account, p.folio, p.crop, p.trip, p.stars, p.railGames, p.flights].every(Number.isFinite))) return null;
    if (t.phase === "play" && kindOf(t) === "boss" && !surpriseOf(t)) return null;
    return t.phase === "ride" ? { ...t, phase: "ready" } : t;
  } catch { return null; }
}
