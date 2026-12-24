import assert from "node:assert/strict";
import test from "node:test";
import * as data from "../app/prototipos/arkez-integrado/family-tower-data.ts";
import * as game from "../app/prototipos/arkez-integrado/family-tower-logic.ts";
import { Rail } from "../app/prototipos/arkez-integrado/family-tower-rail.ts";

const picks = (n) => data.avatars.slice(0, n).map((a, i) => ({ avatar: a.id, goal: data.goals[i % data.goals.length].id }));
const save = (t) => { while (t.phase === "week" && t.players[t.turn].coins) t = game.spendCoin(t, "vault"); return t; };
const pass = (t, rng) => { t = game.endWeek(save(t), rng); return game.closeSurprise(t); };

test("Torre: la meta de la bóveda son 3 semanas de gastos", () => {
  assert.equal(data.vaultTarget, 30);
  assert.equal(data.coinsPerWeek * data.coinValue, data.income - data.weeklyCost);
});

test("Torre: hay que gastar las monedas antes de cerrar la semana y nunca quedan en negativo", () => {
  let t = game.newTower("kids", picks(1));
  assert.equal(game.endWeek(t), t);
  t = game.spendCoin(game.spendCoin(t, "vault"), "treat");
  assert.equal(game.spendCoin(t, "vault"), t);
  assert.deepEqual([t.players[0].vault, t.players[0].treats, t.players[0].coins], [5, 1, 0]);
});

test("Torre: la semana 2 siempre trae una sorpresa y la paga la bóveda", () => {
  let t = pass(game.newTower("kids", picks(1)), () => 0.99);
  assert.equal(t.week, 2);
  t = game.endWeek(save(t), () => 0);
  assert.equal(t.phase, "surprise");
  assert.equal(t.players[0].vault, 20 - data.surprises[0].cost);
  assert.equal(t.players[0].covered, 1);
});

test("Torre: sin colchón la sorpresa queda sin cubrir y la caída es más honda", () => {
  let t = game.newTower("kids", picks(1));
  for (let week = 0; week < 2; week++) {
    t = game.spendCoin(game.spendCoin(t, "treat"), "treat");
    t = game.closeSurprise(game.endWeek(t, () => 0));
  }
  assert.deepEqual([t.players[0].vault, t.players[0].missed], [0, 1]);
  assert.ok(game.calmness(t) < game.calmness(game.newTower("kids", picks(1))));
});

test("Torre: el reto paga una moneda solo si se acierta, y hay uno por semana", () => {
  for (const good of [true, false]) {
    let t = game.openQuiz(game.newTower("kids", picks(1)), () => 0);
    const { emergency } = data.quizzes.find((q) => q.id === t.quiz.id);
    assert.equal(game.closeQuiz(t), t, "no se cierra sin responder");
    t = game.answerQuiz(t, good ? emergency : !emergency);
    assert.equal(t.players[0].coins, data.coinsPerWeek + (good ? 1 : 0));
    t = game.closeQuiz(t);
    assert.equal(game.openQuiz(t), t);
  }
});

test("Torre: el piso se abre solo cuando todos cumplen y nadie juega después de cumplir", () => {
  for (const mode of ["kids", "teens"]) for (const n of [1, 2, 3, 4]) {
    let seed = n * 7 + 1;
    const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let t = game.newTower(mode, picks(n));
    for (let i = 0; i < 400 && t.phase !== "ready"; i++) {
      assert.equal(t.players[t.turn].done, false);
      t = pass(t, rng);
    }
    assert.equal(t.phase, "ready", `${mode} ${n}`);
    assert.ok(t.players.every((p) => p.done && p.vault >= data.vaultTarget && game.badgesOf(p).includes("colchon")));
    t = game.finishRide(game.startRide(t), [{ coins: 4, treats: 1 }]);
    assert.equal(t.phase, "arrived");
    assert.equal(t.players[0].railCoins, 4);
  }
});

test("Torre: los niños no reciben contenido de jóvenes", () => {
  const seen = new Set();
  let t = game.newTower("kids", picks(1));
  for (let i = 0; i < 60; i++) {
    t = game.openQuiz({ ...t, phase: "week", players: [{ ...t.players[0], worked: false }] });
    seen.add(t.quiz.id);
  }
  for (const id of seen) assert.ok(!data.quizzes.find((q) => q.id === id).teens);
  assert.equal(seen.size, data.quizzes.filter((q) => !q.teens).length);
});

test("Torre: una partida guardada dañada se descarta y una vuelta a medias se repite", () => {
  const t = game.newTower("kids", picks(2));
  assert.deepEqual(game.restore(JSON.stringify(t)), t);
  assert.equal(game.restore(JSON.stringify({ ...t, phase: "ride" })).phase, "ready");
  for (const bad of [null, "", "{", "[]", JSON.stringify({ ...t, version: 0 }), JSON.stringify({ ...t, turn: 9 }), JSON.stringify({ ...t, phase: "quiz" }),
    JSON.stringify({ ...t, players: [{ avatar: "x" }] })]) assert.equal(game.restore(bad), null);
});

test("Torre: todo texto está en español e inglés", () => {
  const walk = (value, path) => {
    if (!value || typeof value !== "object") return;
    if ("es" in value || "en" in value) { assert.ok(value.es?.trim() && value.en?.trim(), path); return; }
    for (const [key, item] of Object.entries(value)) walk(item, `${path}.${key}`);
  };
  walk({ ...data }, "data");
});

test("Torre: la montaña rusa no atraviesa la calle, la plaza ni la torre, no se quiebra y dura lo previsto", () => {
  const drops = [0, 0.25, 0.5, 0.75, 1].map((calm) => {
    const rail = new Rail(calm), c = rail.check();
    assert.ok(c.street > 0.5 && c.plaza > 0.5 && c.insideTower === 0, `${calm}: ${JSON.stringify(c)}`);
    assert.ok(c.radius > 2.6, `${calm}: curva de ${c.radius}`);
    let seconds = 0, low = 99;
    for (let s = 1; s < rail.length - 1.3; seconds += 0.02) { s += rail.speed(s) * 0.02; if (s > rail.crest && s < rail.crest + 45) low = Math.min(low, rail.at(s).p.y); }
    assert.ok(seconds > 12 && seconds < 25, `${calm}: ${seconds} s`);
    assert.ok(rail.pickups(Math.random).every((p) => p.s < rail.length - 10 && Math.abs(p.lane) <= 1));
    return rail.crestY - low;
  });
  for (let i = 1; i < drops.length; i++) assert.ok(drops[i] < drops[i - 1], "con más calma, menos caída");
});
