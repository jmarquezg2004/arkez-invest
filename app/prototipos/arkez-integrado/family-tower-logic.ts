// Reglas de La Torre del Ahorro. Funciones puras: no tocan la pantalla ni el 3D.
// Cada piso son 3 retos jugables y siempre se abre: ninguna partida puede quedar dando vueltas.
import { avatars, goals, payments, plans, surprises, vaultTarget, wallets, weeks, type Badge, type Mode } from "./family-tower-data.ts";
import type { PlayKind, PlayResult } from "./family-tower-play.ts";

export type Player = {
  avatar: string; goal: string; vault: number; treats: number;
  /** Mercado: billetera, antojos comprados, lista completa, buenos precios y si venció al vendedor. */
  purse: number; cravings: number; listed: boolean; compared: boolean; firm: boolean | null; returned: boolean;
  /** Taller: caja del negocio, buen pulso, clientes atendidos, cuentas al día y si tuvo que liquidar. */
  till: number; steady: boolean; served: boolean; paid: boolean | null; reopened: boolean;
  /** Banco: cuenta, torre casi sin recortes, cuotas en la fecha, clave a salvo y si tuvo que esperar otro plazo. */
  account: number; tall: boolean; punctual: boolean; safe: boolean | null; waited: boolean;
  right: boolean | null; covered: boolean | null; rescued: boolean; stars: number; railCoins: number; railTreats: number; railGames: number; flights: number;
};
export type Tower = { version: 7; floor: number; mode: Mode; players: Player[]; turn: number; week: number; phase: "play" | "ready" | "ride" | "arrived"; used: string[]; surprise: string | null };
const freshMarket = { purse: 0, cravings: 0, listed: false, compared: false, firm: null, returned: false };
const freshShop = { till: 0, steady: false, served: false, paid: null, reopened: false };
const freshBank = { account: 0, tall: false, punctual: false, safe: null, waited: false };
const freshStars = { stars: 0 };
const fresh = [{}, freshMarket, freshShop, freshBank];
const freshRail = { railCoins: 0, railTreats: 0, railGames: 0, flights: 0 };
export type Rng = () => number;

export function newTower(mode: Mode, picks: readonly { avatar: string; goal: string }[]): Tower {
  if (picks.length < 1 || picks.length > 4) throw new RangeError("De 1 a 4 jugadores");
  return {
    version: 7, floor: 0, mode, turn: 0, week: 1, phase: "play", used: [], surprise: null,
    players: picks.map(({ avatar, goal }) => ({ avatar, goal, vault: 0, treats: 0, ...freshMarket, ...freshShop, ...freshBank, right: null, covered: null, rescued: false, ...freshStars, ...freshRail })),
  };
}
export const kindOf = (tower: Tower) => plans[tower.floor][tower.week - 1].kind;
/** Dinero en juego en este piso: bóveda, billetera del mercado, caja del taller o cuenta del banco. */
const pocket = ["vault", "purse", "till", "account"] as const;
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

/** Premio de cada reto: de 1 a 3 estrellas. Quien juega siempre gana al menos una; solo saltarlo deja cero. */
export function starsOf(kind: PlayKind, r: PlayResult): number {
  if (r.skipped) return 0;
  const { missed: { length: missed }, wrong: { length: wrong }, fixed, treats, won, sold = 0 } = r, rank = (three: boolean, two: boolean) => three ? 3 : two ? 2 : 1;
  switch (kind) {
    case "rain": return rank(treats < 2 && r.vault > 12, treats < 5 && r.vault > 6);
    case "tunnel": return rank(missed === 0 && treats < 2, missed < 3);
    case "boss": return won ? 3 : 1;
    case "carts": return rank(missed === 0 && treats < 2, missed < 3);
    case "climb": return rank(won && wrong < 3, won);
    case "magic": return rank(won && wrong === 0, won);
    case "belt": return rank(fixed > missed * 2 && wrong < 3, fixed > missed);
    case "serve": return rank(sold > missed * 3, sold > missed);
    case "plan": return rank(won && missed === 0, won);
    case "stack": return rank(fixed >= 9 && sold * 2 >= fixed, fixed >= 5);
    case "swing": return rank(won && missed < 2, fixed >= payments / 2);
    default: return rank(fixed >= 4, fixed >= 2);
  }
}

/** Guarda lo jugado y pasa al siguiente jugador, semana o piso. Si al final falta dinero, la venta de juguetes (o devolver compras) lo completa. */
export function finishPlay(tower: Tower, result: PlayResult, rng: Rng = Math.random): Tower {
  if (tower.phase !== "play") return tower;
  const next = structuredClone(tower), p = next.players[next.turn], kind = kindOf(next);
  const money = Math.max(0, Math.round(result.vault)), short = next.week === weeks && money < goalOf(next.floor);
  p.stars += starsOf(kind, result);
  if (next.floor === 3) {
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
    if (kind === "climb") p.compared = result.won && result.wrong.length < 3;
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
  next.players.forEach((p, i) => { p.railCoins += rail[i]?.coins ?? 0; p.railTreats += rail[i]?.treats ?? 0; p.railGames += rail[i]?.games ?? 0; p.flights += rail[i]?.flew ? 1 : 0; });
  next.phase = "arrived";
  return next;
}

/** 1 = caída corta; 0 = caída honda. Baja si ganó el jefe del piso o hizo falta ayuda al final. */
export function calmness(tower: Tower): number {
  const f = tower.floor, rough = tower.players.reduce((sum, p) => sum + ([p.covered, p.firm, p.paid, p.safe][f] === false ? 0.5 : 0) + ([p.rescued, p.returned, p.reopened, p.waited][f] ? 0.5 : 0), 0) / tower.players.length;
  return Math.max(0, 1 - rough);
}

export function badgesOf(p: Player, floor = 0): Badge[] {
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
    if (t && [3, 4, 5, 6].includes(t.version as number) && Array.isArray(t.players)) { t.version = 7; t.floor ??= 0; t.players = t.players.map((p) => ({ ...freshMarket, ...freshShop, ...freshBank, ...freshStars, ...freshRail, ...p })); }
    if (!t || t.version !== 7 || !plans[t.floor] || !Array.isArray(t.players) || t.players.length < 1 || t.players.length > 4 || !t.players[t.turn]) return null;
    if (!["play", "ready", "ride", "arrived"].includes(t.phase) || !Array.isArray(t.used) || !Number.isInteger(t.week) || t.week < 1 || t.week > weeks) return null;
    if (!t.players.every((p) => avatars.some((a) => a.id === p.avatar) && goals.some((g) => g.id === p.goal) && [p.vault, p.treats, p.railCoins, p.railTreats, p.purse, p.cravings, p.till, p.account, p.stars, p.railGames, p.flights].every(Number.isFinite))) return null;
    if (t.phase === "play" && kindOf(t) === "boss" && !surpriseOf(t)) return null;
    return t.phase === "ride" ? { ...t, phase: "ready" } : t;
  } catch { return null; }
}
