// Reglas de La Torre del Ahorro. Funciones puras: no tocan la pantalla ni el 3D.
// El piso dura 3 semanas y siempre se abre: ninguna decisión puede dejar la partida dando vueltas.
import {
  avatars, coinsPerWeek, coinValue, goals, quizzes, surprises, vaultTarget, weeks,
  type Badge, type Mode,
} from "./family-tower-data.ts";

export type Player = {
  avatar: string; goal: string; vault: number; coins: number; treats: number;
  right: boolean | null; covered: boolean | null; rescued: boolean; railCoins: number; railTreats: number;
};
export type Phase = "quiz" | "surprise" | "choose" | "result" | "rescue" | "ready" | "ride" | "arrived";
export type Tower = {
  version: 2; mode: Mode; players: Player[]; turn: number; week: number; phase: Phase; used: string[];
  quiz: { id: string; answer: boolean | null } | null;
  surprise: { id: string; paid: number } | null;
  last: { saved: number; treats: number } | null;
};
export type Rng = () => number;

/** Saca una carta sin repetir hasta agotar el mazo. */
function draw(next: Tower, deck: readonly { id: string; teens?: boolean }[], rng: Rng) {
  const all = deck.filter((c) => next.mode === "teens" || !c.teens);
  if (all.every((c) => next.used.includes(c.id))) next.used = next.used.filter((id) => !all.some((c) => c.id === id));
  const left = all.filter((c) => !next.used.includes(c.id)), card = left[Math.min(left.length - 1, Math.floor(rng() * left.length))];
  next.used.push(card.id);
  return card.id;
}

/** Semana 1: guardar. Semana 2: reto y guardar. Semana 3: sorpresa y guardar. */
function enter(next: Tower, rng: Rng) {
  const p = next.players[next.turn];
  p.coins = coinsPerWeek;
  next.quiz = next.surprise = next.last = null;
  next.phase = "choose";
  if (next.week === 2) { next.quiz = { id: draw(next, quizzes, rng), answer: null }; next.phase = "quiz"; }
  if (next.week === 3) {
    const id = draw(next, surprises, rng), card = surprises.find((s) => s.id === id)!, paid = Math.min(p.vault, card.cost);
    p.vault -= paid; p.covered = paid === card.cost;
    next.surprise = { id: card.id, paid }; next.phase = "surprise";
  }
}

export function newTower(mode: Mode, picks: readonly { avatar: string; goal: string }[]): Tower {
  if (picks.length < 1 || picks.length > 4) throw new RangeError("De 1 a 4 jugadores");
  return {
    version: 2, mode, turn: 0, week: 1, phase: "choose", used: [], quiz: null, surprise: null, last: null,
    players: picks.map(({ avatar, goal }) => ({
      avatar, goal, vault: 0, coins: coinsPerWeek, treats: 0, right: null, covered: null, rescued: false, railCoins: 0, railTreats: 0,
    })),
  };
}

function change(tower: Tower, edit: (next: Tower, player: Player) => void): Tower {
  const next = structuredClone(tower);
  edit(next, next.players[next.turn]);
  return next;
}

export const quizRight = (tower: Tower) =>
  tower.quiz !== null && tower.quiz.answer !== null && tower.quiz.answer === quizzes.find((q) => q.id === tower.quiz!.id)?.emergency;

export function answerQuiz(tower: Tower, emergency: boolean): Tower {
  if (tower.phase !== "quiz" || !tower.quiz || tower.quiz.answer !== null) return tower;
  return change(tower, (next, p) => {
    next.quiz!.answer = emergency;
    p.right = quizRight(next);
    if (p.right) p.coins += 1;
  });
}

/** Cierra el reto o la sorpresa y pasa a repartir las monedas. */
export function toChoice(tower: Tower): Tower {
  if (tower.phase !== "surprise" && !(tower.phase === "quiz" && tower.quiz?.answer != null)) return tower;
  return change(tower, (next) => { next.phase = "choose"; });
}

/** Una sola decisión por semana: cuántas monedas van a antojos; el resto va a la bóveda. */
export function choose(tower: Tower, treats: number): Tower {
  const p = tower.players[tower.turn];
  if (tower.phase !== "choose" || !Number.isInteger(treats) || treats < 0 || treats > p.coins) return tower;
  return change(tower, (next, q) => {
    const saved = (q.coins - treats) * coinValue;
    q.vault += saved; q.treats += treats; q.coins = 0;
    next.last = { saved, treats }; next.phase = "result";
  });
}

export const missing = (p: Player) => Math.max(0, vaultTarget - p.vault);
export const needsRescue = (tower: Tower) => tower.phase === "result" && tower.week === weeks && missing(tower.players[tower.turn]) > 0;

/** Pasa al siguiente jugador, a la semana siguiente o abre el piso. */
export function advance(tower: Tower, rng: Rng = Math.random): Tower {
  if (tower.phase !== "result") return tower;
  return change(tower, (next) => {
    if (needsRescue(next)) { next.phase = "rescue"; return; }
    next.turn += 1;
    if (next.turn === next.players.length) { next.turn = 0; next.week += 1; }
    if (next.week > weeks) { next.week = weeks; next.phase = "ready"; return; }
    enter(next, rng);
  });
}

/** Venta de juguetes: gana justo lo que falta. Abre el piso, pero la caída será más honda. */
export function rescue(tower: Tower): Tower {
  if (tower.phase !== "rescue") return tower;
  return change(tower, (next, p) => {
    next.last = { saved: missing(p), treats: 0 };
    p.vault = vaultTarget; p.rescued = true; next.phase = "result";
  });
}

export const startRide = (tower: Tower): Tower => tower.phase === "ready" ? { ...tower, phase: "ride" } : tower;

/** Reparte lo recogido en la vía entre quienes condujeron cada tramo. */
export function finishRide(tower: Tower, rail: readonly { coins: number; treats: number }[]): Tower {
  if (tower.phase !== "ride") return tower;
  return change(tower, (next) => {
    next.players.forEach((p, i) => { p.railCoins = rail[i]?.coins ?? 0; p.railTreats = rail[i]?.treats ?? 0; });
    next.phase = "arrived";
  });
}

/** 1 = caída corta; 0 = caída honda. Baja si faltó colchón o hizo falta el rescate. */
export function calmness(tower: Tower): number {
  const rough = tower.players.reduce((sum, p) => sum + (p.covered === false ? 0.5 : 0) + (p.rescued ? 0.5 : 0), 0) / tower.players.length;
  return Math.max(0, 1 - rough);
}

export function badgesOf(p: Player): Badge[] {
  const won: Badge[] = [p.rescued ? "rescate" : "colchon"];
  if (p.covered) won.push("sorpresa");
  if (p.right) won.push("cabeza");
  if (!p.rescued && p.treats === 1) won.push("medida");
  return won;
}

/** Lee una partida guardada; si algo no cuadra o es de una versión anterior, se descarta. */
export function restore(raw: string | null): Tower | null {
  try {
    const t = JSON.parse(raw ?? "null") as Tower | null;
    if (!t || t.version !== 2 || !Array.isArray(t.players) || t.players.length < 1 || t.players.length > 4 || !t.players[t.turn]) return null;
    if (!["quiz", "surprise", "choose", "result", "rescue", "ready", "ride", "arrived"].includes(t.phase) || !Array.isArray(t.used) || !(t.week >= 1 && t.week <= weeks)) return null;
    if (!t.players.every((p) => avatars.some((a) => a.id === p.avatar) && goals.some((g) => g.id === p.goal)
      && [p.vault, p.coins, p.treats, p.railCoins, p.railTreats].every(Number.isFinite))) return null;
    if (t.phase === "quiz" && !quizzes.some((q) => q.id === t.quiz?.id)) return null;
    if (t.phase === "surprise" && !surprises.some((s) => s.id === t.surprise?.id)) return null;
    if (t.phase === "result" && !t.last) return null;
    return t.phase === "ride" ? { ...t, phase: "ready" } : t;
  } catch { return null; }
}
