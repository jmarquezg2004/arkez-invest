// Reglas de La Torre del Ahorro. Funciones puras: no tocan la pantalla ni el 3D.
// El piso son 3 retos jugables y siempre se abre: ninguna partida puede quedar dando vueltas.
import { avatars, goals, surprises, vaultTarget, weekPlan, weeks, type Badge, type Mode } from "./family-tower-data.ts";
import type { PlayResult } from "./family-tower-play.ts";

export type Player = {
  avatar: string; goal: string; vault: number; treats: number;
  right: boolean | null; covered: boolean | null; rescued: boolean; railCoins: number; railTreats: number;
};
export type Tower = { version: 3; mode: Mode; players: Player[]; turn: number; week: number; phase: "play" | "ready" | "ride" | "arrived"; used: string[]; surprise: string | null };
export type Rng = () => number;

export function newTower(mode: Mode, picks: readonly { avatar: string; goal: string }[]): Tower {
  if (picks.length < 1 || picks.length > 4) throw new RangeError("De 1 a 4 jugadores");
  return {
    version: 3, mode, turn: 0, week: 1, phase: "play", used: [], surprise: null,
    players: picks.map(({ avatar, goal }) => ({ avatar, goal, vault: 0, treats: 0, right: null, covered: null, rescued: false, railCoins: 0, railTreats: 0 })),
  };
}
export const kindOf = (tower: Tower) => weekPlan[tower.week - 1].kind;
export const surpriseOf = (tower: Tower) => surprises.find((s) => s.id === tower.surprise) ?? null;

/** Saca una sorpresa sin repetir hasta agotar el mazo. */
function draw(next: Tower, rng: Rng) {
  const deck = surprises.filter((s) => next.mode === "teens" || !s.teens);
  if (deck.every((s) => next.used.includes(s.id))) next.used = [];
  const left = deck.filter((s) => !next.used.includes(s.id)), card = left[Math.min(left.length - 1, Math.floor(rng() * left.length))];
  next.used.push(card.id); next.surprise = card.id;
}

/** Guarda lo jugado y pasa al siguiente jugador, semana o piso. Si al final falta dinero, la venta de juguetes lo completa. */
export function finishPlay(tower: Tower, result: PlayResult, rng: Rng = Math.random): Tower {
  if (tower.phase !== "play") return tower;
  const next = structuredClone(tower), p = next.players[next.turn], kind = kindOf(next);
  p.vault = Math.max(0, Math.round(result.vault)); p.treats += result.treats;
  if (kind === "tunnel") p.right = !result.skipped && result.missed.length === 0 && result.fixed > 0;
  if (kind === "boss") p.covered = result.skipped ? null : result.won;
  if (next.week === weeks && p.vault < vaultTarget) { p.rescued = true; p.vault = vaultTarget; }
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
  next.players.forEach((p, i) => { p.railCoins = rail[i]?.coins ?? 0; p.railTreats = rail[i]?.treats ?? 0; });
  next.phase = "arrived";
  return next;
}

/** 1 = caída corta; 0 = caída honda. Baja si el Imprevisto ganó o hizo falta el rescate. */
export function calmness(tower: Tower): number {
  const rough = tower.players.reduce((sum, p) => sum + (p.covered === false ? 0.5 : 0) + (p.rescued ? 0.5 : 0), 0) / tower.players.length;
  return Math.max(0, 1 - rough);
}

export function badgesOf(p: Player): Badge[] {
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
    if (!t || t.version !== 3 || !Array.isArray(t.players) || t.players.length < 1 || t.players.length > 4 || !t.players[t.turn]) return null;
    if (!["play", "ready", "ride", "arrived"].includes(t.phase) || !Array.isArray(t.used) || !Number.isInteger(t.week) || t.week < 1 || t.week > weeks) return null;
    if (!t.players.every((p) => avatars.some((a) => a.id === p.avatar) && goals.some((g) => g.id === p.goal) && [p.vault, p.treats, p.railCoins, p.railTreats].every(Number.isFinite))) return null;
    if (t.phase === "play" && kindOf(t) === "boss" && !surpriseOf(t)) return null;
    return t.phase === "ride" ? { ...t, phase: "ready" } : t;
  } catch { return null; }
}
