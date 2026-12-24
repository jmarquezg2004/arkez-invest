import assert from "node:assert/strict";
import test from "node:test";
import * as data from "../app/prototipos/arkez-integrado/family-tower-data.ts";
import * as game from "../app/prototipos/arkez-integrado/family-tower-logic.ts";
import { Play, playTime } from "../app/prototipos/arkez-integrado/family-tower-play.ts";
import { Rail } from "../app/prototipos/arkez-integrado/family-tower-rail.ts";

const picks = (n) => data.avatars.slice(0, n).map((a, i) => ({ avatar: a.id, goal: data.goals[i % data.goals.length].id }));
const rngOf = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** Jugadores automáticos: decide(play) mueve al avatar en cada paso, igual que un dedo o el teclado. */
const bots = {
  quieto: () => {},
  habil: (p) => {
    const tunnel = p.kind === "tunnel", z = (t) => tunnel ? t.z - p.s : t.z;
    const good = p.things.filter((t) => (t.kind === "coin" || t.kind === "big" || t.urgent) && z(t) > -0.5 && (tunnel ? z(t) < 34 : t.age > (t.fly ?? 0) - 0.7));
    const x = (t) => t.to ?? t.x, bolt = p.things.find((t) => t.kind === "bolt" && Math.abs(t.to - p.x) < 1.2);
    good.sort((a, b) => tunnel ? z(a) - z(b) : Math.abs(x(a) - p.x) - Math.abs(x(b) - p.x));
    if (good[0]) p.aim = x(good[0]);
    if (bolt) p.aim = p.x + (p.x > 0 ? -1.6 : 1.6);
    p.firing = p.vault >= 2;
  },
  /** Como un niño que apenas aprende: reacciona tarde y a veces va al lado equivocado. */
  novato: (p) => { if (Math.floor(p.time * 60) % 50 === 0) { bots.habil(p); if (Math.floor(p.time) % 4 === 0) p.aim = -p.aim; } p.firing = p.vault >= 2; },
  antojado: (p) => { const t = p.things.find((i) => i.kind === "item" && !i.urgent && (p.kind !== "tunnel" || i.z > p.s)); if (t) p.aim = t.to ?? t.x; },
};
function run(kind, bot, { vault = 0, cost = 14, mode = "kids", seed = 5, dt = 1 / 60 } = {}) {
  const play = new Play(kind, { vault, cost, mode, rng: rngOf(seed) }), events = [];
  let steps = 0;
  while (!play.done) { assert.ok(++steps * dt < 45, `${kind} no termina`); bots[bot](play); events.push(...play.step(dt)); assert.ok(play.vault >= 0 && Math.abs(play.x) <= play.half + 1e-6); }
  return { play, events, seconds: steps * dt, result: play.result() };
}
function floor(bot, n = 1, seed = 5, mode = "kids") {
  let t = game.newTower(mode, picks(n)), plays = 0;
  while (t.phase === "play") {
    assert.ok(++plays <= 3 * n, "la partida da vueltas");
    const rng = rngOf(seed + plays * 31), result = run(game.kindOf(t), bot, { vault: t.players[t.turn].vault, cost: game.surpriseOf(t)?.cost ?? 0, mode, seed: seed + plays * 97 }).result;
    t = game.finishPlay(t, result, rng);
  }
  return t;
}

test("Torre: el piso SIEMPRE se abre con 3 retos por jugador, juegue como juegue", () => {
  for (const bot of Object.keys(bots)) for (const mode of ["kids", "teens"]) for (const n of [1, 4]) {
    const t = floor(bot, n, 11, mode);
    assert.equal(t.phase, "ready");
    assert.ok(t.players.every((p) => p.vault >= data.vaultTarget));
  }
});

test("Torre: jugar bien llena la bóveda; quedarse quieto o perseguir antojos no", () => {
  const share = (bot) => { let ok = 0; for (let seed = 1; seed <= 20; seed++) ok += floor(bot, 1, seed * 13).players[0].rescued ? 0 : 1; return ok / 20; };
  assert.ok(share("habil") >= 0.9, `hábil ${share("habil")}`);
  assert.equal(share("quieto"), 0); assert.equal(share("antojado"), 0);
  assert.ok(game.calmness(floor("habil")) > game.calmness(floor("quieto")));
});

test("Torre: un reto dura menos de 40 s y da lo mismo en un equipo lento", () => {
  for (const kind of ["rain", "tunnel", "boss"]) for (const dt of [1 / 60, 1 / 20]) {
    const { seconds } = run(kind, "habil", { vault: 30, dt });
    assert.ok(seconds > 8 && seconds < playTime[kind] + 8, `${kind}: ${seconds}`);
  }
});

test("Torre: en cada puerta del túnel hay una sola urgencia y siempre se alcanza", () => {
  for (let seed = 1; seed < 40; seed++) {
    const { things } = new Play("tunnel", { vault: 0, cost: 0, mode: "teens", rng: rngOf(seed * 7) }), gates = Map.groupBy(things.filter((t) => t.kind === "item"), (t) => t.z);
    for (const items of gates.values()) {
      assert.equal(items.filter((i) => i.urgent).length, 1);
      assert.equal(new Set(items.map((i) => i.x)).size, items.length, "dos objetos en el mismo carril");
      for (const i of items) assert.ok((i.urgent ? data.dangers : data.wants).some((d) => d.id === i.item));
    }
  }
  assert.equal(run("tunnel", "habil").result.missed.length, 0);
});

test("Torre: al Imprevisto se le vence con ahorro; sin ahorro cuesta mucho más", () => {
  const rich = run("boss", "habil", { vault: 40 }), poor = run("boss", "quieto", { vault: 0 });
  assert.equal(rich.result.won, true); assert.equal(poor.result.won, false);
  assert.equal(poor.result.vault, 0);
  assert.ok(rich.events.some((e) => e.type === "win"));
});

test("Torre: los niños no reciben contenido de jóvenes y saltar un reto no atasca ni premia de más", () => {
  const teens = new Set([...data.dangers, ...data.wants, ...data.surprises].filter((c) => c.teens).map((c) => c.id));
  for (let seed = 1; seed < 40; seed++) for (const kind of ["rain", "tunnel"]) {
    const play = new Play(kind, { vault: 0, cost: 0, mode: "kids", rng: rngOf(seed) });
    for (let i = 0; i < 900; i++) { for (const t of play.things) assert.ok(!t.item || !teens.has(t.item), t.item); play.step(1 / 40); }
  }
  let t = game.newTower("kids", picks(1));
  while (t.phase === "play") t = game.finishPlay(t, new Play(game.kindOf(t), { vault: t.players[0].vault, cost: game.surpriseOf(t)?.cost ?? 0, mode: "kids", rng: rngOf(3) }).skip(), rngOf(3));
  assert.equal(t.phase, "ready"); assert.equal(t.players[0].right, false); assert.equal(t.players[0].rescued, true); assert.equal(t.players[0].covered, null);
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
  for (const bad of [null, "", "{", "[]", JSON.stringify({ ...t, version: 2 }), JSON.stringify({ ...t, turn: 9 }), JSON.stringify({ ...t, phase: "quiz" }), JSON.stringify({ ...t, week: 3 }),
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

test("Torre: jugar, aunque se esté aprendiendo, rinde más que saltar los retos", () => {
  const total = (skip) => { let sum = 0; for (let s = 1; s <= 30; s++) { let vault = 0; ["rain", "tunnel", "boss"].forEach((kind, i) => { vault = skip ? new Play(kind, { vault, cost: 16, mode: "kids", rng: rngOf(s) }).skip().vault : run(kind, "novato", { vault, seed: s * 17 + i }).result.vault; }); sum += vault; } return sum / 30; };
  assert.ok(total(false) > total(true) * 1.5, `jugando ${total(false)}, saltando ${total(true)}`);
});
