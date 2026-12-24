// Reglas de La Torre del Ahorro. Funciones puras: no tocan la pantalla ni el 3D.
// Cada piso son 3 retos jugables y siempre se abre: ninguna partida puede quedar dando vueltas.
import { avatars, goals, plans, purseGoal, purseStart, surprises, vaultTarget, weeks, type Badge, type Mode } from "./family-tower-data.ts";
import type { PlayResult } from "./family-tower-play.ts";

export type Player = {
  avatar: string; goal: string; vault: number; treats: number;
  /** Mercado: billetera, antojos comprados, lista completa, buenos precios y si venció al vendedor. */
  purse: number; cravings: number; listed: boolean; compared: boolean; firm: boolean | null; returned: boolean;
  right: boolean | null; covered: boolean | null; rescued: boolean; railCoins: number; railTreats: number;
};
export type Tower = { version: 4; floor: number; mode: Mode; players: Player[]; turn: number; week: number; phase: "play" | "ready" | "ride" | "arrived"; used: string[]; surprise: string | null };
const freshMarket = { purse: 0, cravings: 0, listed: false, compared: false, firm: null, returned: false };
export type Rng = () => number;

export function newTower(mode: Mode, picks: readonly { avatar: string; goal: string }[]): Tower {
  if (picks.length < 1 || picks.length > 4) throw new RangeError("De 1 a 4 jugadores");
  return {
    version: 4, floor: 0, mode, turn: 0, week: 1, phase: "play", used: [], surprise: null,
    players: picks.map(({ avatar, goal }) => ({ avatar, goal, vault: 0, treats: 0, ...freshMarket, right: null, covered: null, rescued: false, railCoins: 0, railTreats: 0 })),
  };
}
export const kindOf = (tower: Tower) => plans[tower.floor][tower.week - 1].kind;
/** Dinero en juego en este piso: la bóveda en el sótano, la billetera en el mercado. */
export const moneyOf = (tower: Tower, player: Player) => tower.floor ? player.purse : player.vault;
export const goalOf = (floor: number) => floor ? purseGoal : vaultTarget;
/** Del último piso alcanzado al siguiente, si ya existe. La bóveda queda intacta: el mercado se paga con otro dinero. */
export const canClimb = (tower: Tower) => tower.phase === "arrived" && tower.floor + 1 < plans.length;
export const nextFloor = (tower: Tower): Tower => canClimb(tower) ? { ...structuredClone(tower), floor: tower.floor + 1, week: 1, turn: 0, phase: "play", surprise: null, players: tower.players.map((p) => ({ ...p, ...freshMarket, purse: purseStart })) } : tower;
export const surpriseOf = (tower: Tower) => surprises.find((s) => s.id === tower.surprise) ?? null;

/** Saca una sorpresa sin repetir hasta agotar el mazo. */
function draw(next: Tower, rng: Rng) {
  const deck = surprises.filter((s) => next.mode === "teens" || !s.teens);
  if (deck.every((s) => next.used.includes(s.id))) next.used = [];
  const left = deck.filter((s) => !next.used.includes(s.id)), card = left[Math.min(left.length - 1, Math.floor(rng() * left.length))];
  next.used.push(card.id); next.surprise = card.id;
}

/** Guarda lo jugado y pasa al siguiente jugador, semana o piso. Si al final falta dinero, la venta de juguetes (o devolver compras) lo completa. */
export function finishPlay(tower: Tower, result: PlayResult, rng: Rng = Math.random): Tower {
  if (tower.phase !== "play") return tower;
  const next = structuredClone(tower), p = next.players[next.turn], kind = kindOf(next);
  const money = Math.max(0, Math.round(result.vault)), short = next.week === weeks && money < goalOf(next.floor);
  if (next.floor) {
    p.purse = short ? purseGoal : money; p.cravings += result.treats; if (short) p.returned = true;
    if (kind === "carts") p.listed = !result.skipped && result.missed.length === 0;
    if (kind === "climb") p.compared = result.won && result.wrong.length < 3;
    if (kind === "seller") p.firm = result.skipped ? null : result.won;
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
export function finishRide(tower: Tower, rail: readonly { coins: number; treats: number }[]): Tower {
  if (tower.phase !== "ride") return tower;
  const next = structuredClone(tower);
  next.players.forEach((p, i) => { p.railCoins += rail[i]?.coins ?? 0; p.railTreats += rail[i]?.treats ?? 0; });
  next.phase = "arrived";
  return next;
}

/** 1 = caída corta; 0 = caída honda. Baja si ganó el jefe del piso o hizo falta ayuda al final. */
export function calmness(tower: Tower): number {
  const rough = tower.players.reduce((sum, p) => sum + ((tower.floor ? p.firm : p.covered) === false ? 0.5 : 0) + ((tower.floor ? p.returned : p.rescued) ? 0.5 : 0), 0) / tower.players.length;
  return Math.max(0, 1 - rough);
}

export function badgesOf(p: Player, floor = 0): Badge[] {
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
    // Las partidas de cuando solo existía el sótano siguen sirviendo.
    if (t && (t.version as number) === 3 && Array.isArray(t.players)) { t.version = 4; t.floor = 0; t.players = t.players.map((p) => ({ ...freshMarket, ...p })); }
    if (!t || t.version !== 4 || !plans[t.floor] || !Array.isArray(t.players) || t.players.length < 1 || t.players.length > 4 || !t.players[t.turn]) return null;
    if (!["play", "ready", "ride", "arrived"].includes(t.phase) || !Array.isArray(t.used) || !Number.isInteger(t.week) || t.week < 1 || t.week > weeks) return null;
    if (!t.players.every((p) => avatars.some((a) => a.id === p.avatar) && goals.some((g) => g.id === p.goal) && [p.vault, p.treats, p.railCoins, p.railTreats, p.purse, p.cravings].every(Number.isFinite))) return null;
    if (t.phase === "play" && kindOf(t) === "boss" && !surpriseOf(t)) return null;
    return t.phase === "ride" ? { ...t, phase: "ready" } : t;
  } catch { return null; }
}
