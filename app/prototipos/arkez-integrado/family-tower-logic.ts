// Reglas de La Torre del Ahorro. Funciones puras: no tocan la pantalla ni el 3D.
import {
  avatars, coinsPerWeek, coinValue, goals, quizzes, surprises, vaultTarget,
  type Badge, type Mode,
} from "./family-tower-data.ts";

export type Player = {
  avatar: string; goal: string; vault: number; coins: number; treats: number; worked: boolean; done: boolean;
  covered: number; missed: number; right: number; wrong: number; railCoins: number; railTreats: number;
};
export type Phase = "week" | "quiz" | "surprise" | "ready" | "ride" | "arrived";
export type Tower = {
  version: 1; mode: Mode; players: Player[]; turn: number; week: number; phase: Phase;
  quiz: { id: string; answer: boolean | null } | null; asked: string[];
  surprise: { id: string; paid: number } | null;
};
export type Rng = () => number;

const pick = <V,>(list: readonly V[], rng: Rng) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];

export function newTower(mode: Mode, picks: readonly { avatar: string; goal: string }[]): Tower {
  if (picks.length < 1 || picks.length > 4) throw new RangeError("De 1 a 4 jugadores");
  return {
    version: 1, mode, turn: 0, week: 1, phase: "week", quiz: null, asked: [], surprise: null,
    players: picks.map(({ avatar, goal }) => ({
      avatar, goal, vault: 0, coins: coinsPerWeek, treats: 0, worked: false, done: false,
      covered: 0, missed: 0, right: 0, wrong: 0, railCoins: 0, railTreats: 0,
    })),
  };
}

function change(tower: Tower, edit: (next: Tower, player: Player) => void): Tower {
  const next = structuredClone(tower);
  edit(next, next.players[next.turn]);
  return next;
}

/** Usa una moneda: a la bóveda o en un antojo. */
export function spendCoin(tower: Tower, where: "vault" | "treat"): Tower {
  if (tower.phase !== "week" || tower.players[tower.turn].coins < 1) return tower;
  return change(tower, (_, p) => {
    p.coins -= 1;
    if (where === "vault") p.vault += coinValue; else p.treats += 1;
  });
}

/** Un reto por semana. No repite preguntas hasta agotarlas. */
export function openQuiz(tower: Tower, rng: Rng = Math.random): Tower {
  if (tower.phase !== "week" || tower.players[tower.turn].worked) return tower;
  return change(tower, (next, p) => {
    const deck = quizzes.filter((q) => next.mode === "teens" || !q.teens);
    if (deck.every((q) => next.asked.includes(q.id))) next.asked = [];
    const quiz = pick(deck.filter((q) => !next.asked.includes(q.id)), rng);
    next.asked.push(quiz.id);
    next.quiz = { id: quiz.id, answer: null };
    next.phase = "quiz";
    p.worked = true;
  });
}

export const quizRight = (tower: Tower) =>
  tower.quiz !== null && tower.quiz.answer !== null && tower.quiz.answer === quizzes.find((q) => q.id === tower.quiz!.id)?.emergency;

export function answerQuiz(tower: Tower, emergency: boolean): Tower {
  if (tower.phase !== "quiz" || !tower.quiz || tower.quiz.answer !== null) return tower;
  return change(tower, (next, p) => {
    next.quiz!.answer = emergency;
    if (quizRight(next)) { p.right += 1; p.coins += 1; } else p.wrong += 1;
  });
}

export function closeQuiz(tower: Tower): Tower {
  if (tower.phase !== "quiz" || tower.quiz?.answer == null) return tower;
  return change(tower, (next) => { next.quiz = null; next.phase = "week"; });
}

function nextTurn(next: Tower) {
  const p = next.players[next.turn];
  p.done = p.vault >= vaultTarget;
  next.surprise = null;
  if (next.players.every((player) => player.done)) { next.phase = "ready"; return; }
  do {
    next.turn = (next.turn + 1) % next.players.length;
    if (next.turn === 0) next.week += 1;
  } while (next.players[next.turn].done);
  const q = next.players[next.turn];
  q.coins = coinsPerWeek;
  q.worked = false;
  next.phase = "week";
}

/** Cierra la semana. La semana 2 siempre trae una sorpresa; después, casi la mitad de las veces. */
export function endWeek(tower: Tower, rng: Rng = Math.random): Tower {
  if (tower.phase !== "week" || tower.players[tower.turn].coins > 0) return tower;
  return change(tower, (next, p) => {
    if (next.week === 2 || (next.week > 2 && rng() < 0.45)) {
      const card = pick(surprises.filter((s) => next.mode === "teens" || !s.teens), rng);
      const paid = Math.min(p.vault, card.cost);
      p.vault -= paid;
      if (paid === card.cost) p.covered += 1; else p.missed += 1;
      next.surprise = { id: card.id, paid };
      next.phase = "surprise";
    } else nextTurn(next);
  });
}

export function closeSurprise(tower: Tower): Tower {
  return tower.phase === "surprise" ? change(tower, nextTurn) : tower;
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

/** 1 = caída corta; 0 = caída honda. Baja con imprevistos sin cubrir y con antojos de más. */
export function calmness(tower: Tower): number {
  const n = tower.players.length;
  const missed = tower.players.reduce((sum, p) => sum + p.missed, 0) / n;
  const extra = tower.players.reduce((sum, p) => sum + Math.max(0, p.treats - 1), 0) / n;
  return Math.max(0, Math.min(1, 1 - missed * 0.5 - extra * 0.25));
}

export function badgesOf(p: Player): Badge[] {
  const won: Badge[] = [];
  if (p.done) won.push("colchon");
  if (p.covered > 0 && p.missed === 0) won.push("sorpresa");
  if (p.right >= 2 && p.wrong === 0) won.push("cabeza");
  if (p.done && p.treats === 1) won.push("medida");
  return won;
}

/** Lee una partida guardada; si algo no cuadra, se descarta. */
export function restore(raw: string | null): Tower | null {
  try {
    const t = JSON.parse(raw ?? "null") as Tower | null;
    if (!t || t.version !== 1 || !Array.isArray(t.players) || t.players.length < 1 || t.players.length > 4 || !t.players[t.turn]) return null;
    if (!["week", "quiz", "surprise", "ready", "ride", "arrived"].includes(t.phase) || !Array.isArray(t.asked)) return null;
    if (!t.players.every((p) => avatars.some((a) => a.id === p.avatar) && goals.some((g) => g.id === p.goal)
      && [p.vault, p.coins, p.treats, p.covered, p.missed, p.right, p.wrong, p.railCoins, p.railTreats].every(Number.isFinite))) return null;
    if (t.phase === "quiz" && !quizzes.some((q) => q.id === t.quiz?.id)) return null;
    if (t.phase === "surprise" && !surprises.some((s) => s.id === t.surprise?.id)) return null;
    return t.phase === "ride" ? { ...t, phase: "ready" } : t;
  } catch { return null; }
}
