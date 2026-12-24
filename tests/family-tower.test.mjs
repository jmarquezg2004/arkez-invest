import assert from "node:assert/strict";
import test from "node:test";
import * as data from "../app/prototipos/arkez-integrado/family-tower-data.ts";
import * as game from "../app/prototipos/arkez-integrado/family-tower-logic.ts";
import { Rail } from "../app/prototipos/arkez-integrado/family-tower-rail.ts";

const picks = (n) => data.avatars.slice(0, n).map((a, i) => ({ avatar: a.id, goal: data.goals[i % data.goals.length].id }));
const rngOf = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** Juega el piso completo; plan(semana, jugador) dice cuántos antojos compra. Devuelve también los toques usados. */
function play(mode, n, plan, right = true, rng = rngOf(7)) {
  let t = game.newTower(mode, picks(n)), taps = 0;
  const seen = [];
  while (t.phase !== "ready") {
    assert.ok(++taps < 100, "la partida da vueltas");
    const before = t;
    if (t.phase === "quiz") {
      const { emergency } = data.quizzes.find((q) => q.id === t.quiz.id);
      seen.push(t.quiz.id);
      if (t.quiz.answer === null) assert.equal(game.toChoice(t), t, "no se cierra sin responder");
      t = t.quiz.answer === null ? game.answerQuiz(t, right ? emergency : !emergency) : game.toChoice(t);
    } else if (t.phase === "surprise") { seen.push(t.surprise.id); t = game.toChoice(t); }
    else if (t.phase === "choose") t = game.choose(t, plan(t.week, t.turn));
    else if (t.phase === "rescue") t = game.rescue(t);
    else t = game.advance(t, rng);
    assert.notEqual(t, before, "cada toque cambia algo");
    assert.ok(t.players.every((p) => p.vault >= 0 && p.coins >= 0));
  }
  return { t, taps, seen };
}

test("Torre: la meta son 3 semanas de gastos y las cuentas de la semana cuadran", () => {
  assert.equal(data.vaultTarget, 30);
  assert.equal(data.weekPlan.length, data.weeks);
  assert.equal(data.coinsPerWeek * data.coinValue, data.income - data.weeklyCost);
});

test("Torre: el piso SIEMPRE se abre en 3 semanas, con cualquier combinación de decisiones", () => {
  for (const mode of ["kids", "teens"]) for (const n of [1, 2, 3, 4]) for (const right of [true, false]) for (let code = 0; code < 27; code++) for (const seed of [1, 99, 4242]) {
    const plan = (week) => Math.floor(code / 3 ** (week - 1)) % 3;
    const { t, taps } = play(mode, n, plan, right, rngOf(seed));
    assert.ok(taps <= 11 * n, `${taps} toques para ${n}`);
    assert.equal(t.week, data.weeks);
    assert.ok(t.players.every((p) => p.vault >= data.vaultTarget));
  }
});

test("Torre: quien guarda llega sin ayuda; quien gasta en antojos necesita el rescate y cae más hondo", () => {
  const saver = play("kids", 1, () => 0).t, spender = play("kids", 1, () => 2, false).t;
  assert.equal(saver.players[0].rescued, false);
  assert.equal(spender.players[0].rescued, true);
  assert.equal(game.calmness(saver), 1);
  assert.ok(game.calmness(spender) < 1);
  assert.ok(game.badgesOf(saver.players[0]).includes("colchon") && !game.badgesOf(spender.players[0]).includes("colchon"));
  // Un gusto a la semana 1 no cuesta la meta: darse un antojo no es un castigo.
  assert.equal(play("kids", 1, (week) => week === 1 ? 1 : 0).t.players[0].rescued, false);
});

test("Torre: cada semana es distinta y acertar el reto paga una moneda", () => {
  let t = game.newTower("kids", picks(1));
  assert.equal(t.phase, "choose");
  assert.equal(game.choose(t, 4), t, "no se gasta más de lo que hay");
  t = game.advance(game.choose(t, 0), () => 0);
  assert.deepEqual([t.week, t.phase], [2, "quiz"]);
  const { emergency } = data.quizzes.find((q) => q.id === t.quiz.id);
  assert.equal(game.answerQuiz(t, !emergency).players[0].coins, data.coinsPerWeek);
  t = game.toChoice(game.answerQuiz(t, emergency));
  assert.equal(t.players[0].coins, data.coinsPerWeek + 1);
  t = game.advance(game.choose(t, 0), () => 0);
  assert.deepEqual([t.week, t.phase, t.players[0].vault], [3, "surprise", 35 - data.surprises[0].cost]);
});

test("Torre: los niños no reciben contenido de jóvenes", () => {
  const teens = new Set([...data.quizzes, ...data.surprises].filter((c) => c.teens).map((c) => c.id));
  for (let seed = 1; seed < 60; seed++) for (const id of play("kids", 4, () => 0, true, rngOf(seed)).seen) assert.ok(!teens.has(id), id);
});

test("Torre: ocho avatares animales con nombre propio, sin campos de piel ni pelo humano", () => {
  assert.equal(data.avatars.length, 8);
  for (const key of ["id", "name"]) assert.equal(new Set(data.avatars.map((a) => a[key])).size, 8, key);
  for (const a of data.avatars) assert.ok(a.name && a.kind.es && a.kind.en && !("skin" in a) && !("hair" in a), a.id);
});

test("Torre: una partida guardada dañada se descarta y una vuelta a medias se repite", () => {
  const t = game.newTower("kids", picks(2));
  assert.deepEqual(game.restore(JSON.stringify(t)), t);
  assert.equal(game.restore(JSON.stringify({ ...t, phase: "ride" })).phase, "ready");
  for (const bad of [null, "", "{", "[]", JSON.stringify({ ...t, version: 1 }), JSON.stringify({ ...t, turn: 9 }), JSON.stringify({ ...t, phase: "quiz" }),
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
