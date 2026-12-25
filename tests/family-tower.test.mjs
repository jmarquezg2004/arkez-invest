import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import * as data from "../app/prototipos/arkez-integrado/family-tower-data.ts";
import * as game from "../app/prototipos/arkez-integrado/family-tower-logic.ts";
import { Play, playTime } from "../app/prototipos/arkez-integrado/family-tower-play.ts";
import { steps as climbSteps, magic, makePlay, market, MarketPlay } from "../app/prototipos/arkez-integrado/family-tower-market.ts";
import { jars, lineGap, lineZ, shop as shopRules, stampZ, WorkPlay } from "../app/prototipos/arkez-integrado/family-tower-workshop.ts";
import { bank, BankPlay, hall, rope } from "../app/prototipos/arkez-integrado/family-tower-bank.ts";
import { LookoutPlay, nests, plank, sea, wave } from "../app/prototipos/arkez-integrado/family-tower-lookout.ts";
import { field, GardenPlay, makePlay as makeAny, pots, span } from "../app/prototipos/arkez-integrado/family-tower-garden.ts";
import { audiences, countries, goalPlans, guide, routeFor, routeNotice } from "../app/prototipos/arkez-integrado/family-routes-data.ts";
import { climbAt, earnedAt, launch, signTimes } from "../app/prototipos/arkez-integrado/family-tower-lift.ts";
import { Rail, stop } from "../app/prototipos/arkez-integrado/family-tower-rail.ts";
import { PerspectiveCamera, Vector3 } from "three";
import { flightFrom, layItems, Ride, rideShot, wing } from "../app/prototipos/arkez-integrado/family-tower-ride.ts";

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
  const play = makePlay(kind, { vault, cost, mode, rng: rngOf(seed) }), events = [];
  let steps = 0;
  while (!play.done) { assert.ok(++steps * dt < 45, `${kind} no termina`); bots[bot](play); events.push(...play.step(dt)); assert.ok(play.vault >= 0 && Math.abs(play.x) <= play.half + 1e-6); }
  return { play, events, seconds: steps * dt, result: play.result() };
}
/** Un piso termina abierto o, en jóvenes y adultos con menos de tres estrellas por jugador, en el tubo; la segunda vez siempre se abre. */
function settle(t) { const low = t.mode !== "kids" && t.floor > 0 && game.starsHere(t) < data.holdStars * t.players.length; assert.equal(t.phase, low ? "fall" : "ready"); return low ? { ...t, phase: "ready" } : t; }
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
  for (const bot of Object.keys(bots)) for (const mode of ["kids", "teens", "adults"]) for (const n of [1, 4]) {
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
  for (const leg of [0, 1, 2, 3, 4]) {
  const drops = [0, 0.25, 0.5, 0.75, 1].map((calm) => {
    const rail = new Rail(calm, leg), c = rail.check();
    assert.ok(c.street > 0.5 && c.plaza > 0.5 && c.insideTower === 0, `${calm}: ${JSON.stringify(c)}`);
    assert.ok(c.radius > 2.6, `${calm}: curva de ${c.radius}`);
    // Dos tramos que se cruzan dejan sitio para el vagón y quien va en él.
    const points = Array.from({ length: Math.floor(rail.length / 1.5) }, (_, i) => rail.at(i * 1.5).p);
    points.forEach((a, i) => { for (let j = i + 11; j < points.length; j++) assert.ok(a.distanceTo(points[j]) > 3.2, `subida ${leg}, ${calm}: cruce en ${i * 1.5} y ${j * 1.5}`); });
    let seconds = 0, low = 99;
    for (let s = 1; s < rail.length - 1.3; seconds += 0.02) { s += rail.speed(s) * 0.02; if (s > rail.crest && s < rail.crest + 45) low = Math.min(low, rail.at(s).p.y); }
    assert.ok(seconds > 20 && seconds < 34, `${calm}: ${seconds} s`);
    return rail.crestY - low;
  });
  for (let i = 1; i < drops.length; i++) assert.ok(drops[i] < drops[i - 1], "con más calma, menos caída");
  }
});

test("Torre: jugar, aunque se esté aprendiendo, rinde más que saltar los retos", () => {
  const total = (skip) => { let sum = 0; for (let s = 1; s <= 30; s++) { let vault = 0; ["rain", "tunnel", "boss"].forEach((kind, i) => { vault = skip ? new Play(kind, { vault, cost: 16, mode: "kids", rng: rngOf(s) }).skip().vault : run(kind, "novato", { vault, seed: s * 17 + i }).result.vault; }); sum += vault; } return sum / 30; };
  assert.ok(total(false) > total(true) * 1.5, `jugando ${total(false)}, saltando ${total(true)}`);
});

// ---------- Piso 1: El Mercado ----------
const shoppers = {
  quieto: () => {},
  habil: (p) => {
    if (p.kind === "climb") { const each = (t) => t.price / (t.units ?? 1), [a, b] = [...p.options].sort((x, y) => each(x) - each(y)); if (a && b && p.waited > 0.8) p.nudge(a.x); return; }
    if (p.kind === "magic") { p.aim = magic.spots[p.boxes.find((b) => b.best).spot]; if (p.act3 === "pick" && Math.abs(p.x - p.aim) < 0.1) p.act(); return; }
    const next = p.things.filter((t) => (t.kind === "coin" || t.kind === "big" || t.urgent) && t.z - p.s > -0.5 && t.z - p.s < 28).sort((a, b) => a.z - b.z)[0], box = p.things.find((t) => t.kind === "block" && t.z - p.s > 0 && t.z - p.s < 4 && Math.abs(t.x - p.x) < 1.6);
    if (next) p.aim = next.x; if (box) p.act();
  },
  novato: (p) => { if (p.kind === "climb") { if (p.waited > 1.4) p.nudge(p.options.find((o) => o.urgent === (p.level % 4 !== 2)).x); return; } if (p.kind === "magic") { const b = p.boxes[p.round % 3 === 1 ? 0 : p.boxes.findIndex((o) => o.best)]; p.aim = magic.spots[b.spot]; if (p.act3 === "pick" && p.left < 6) p.act(); return; } if (Math.floor(p.time * 60) % 40 === 0) { shoppers.habil(p); if (Math.floor(p.time) % 4 === 0) p.aim = -p.aim; } },
  antojado: (p) => { if (p.kind === "climb") { const o = p.options.find((i) => !i.urgent); if (o) p.nudge(o.x); return; } const t = p.things.find((i) => i.kind === "item" && !i.urgent && i.z > p.s); if (t) p.aim = t.to ?? t.x; if (p.kind === "magic") p.act(); },
};
const marketKinds = ["carts", "climb", "magic"];
function shop(kind, bot, { vault = data.purseStart, mode = "kids", seed = 5, dt = 1 / 60 } = {}) {
  const play = new MarketPlay(kind, { vault, cost: 0, mode, rng: rngOf(seed) }), events = [];
  let steps = 0;
  while (!play.done) { assert.ok(++steps * dt < 90, `${kind} no termina`); shoppers[bot](play); events.push(...play.step(dt)); assert.ok(play.vault >= 0 && Math.abs(play.x) <= play.half + 1e-6); }
  return { play, events, seconds: steps * dt, result: play.result() };
}
function atMarket(n = 1, mode = "kids") { const t = floor("habil", n, 5, mode); return game.nextFloor(game.finishRide(game.startRide(t), t.players.map(() => ({ coins: 4, treats: 0 })))); }
function buy(bot, n = 1, seed = 5, mode = "kids") {
  let t = atMarket(n, mode), plays = 0;
  while (t.phase === "play") { assert.ok(++plays <= 3 * n, "la partida da vueltas"); t = game.finishPlay(t, shop(game.kindOf(t), bot, { vault: game.moneyOf(t, t.players[t.turn]), mode, seed: seed + plays * 97 }).result, rngOf(seed)); }
  return t;
}

test("Mercado: se entra solo después del tren, con billetera aparte y la bóveda intacta", () => {
  const start = game.newTower("kids", picks(2));
  assert.equal(game.nextFloor(start), start);
  const t = atMarket(2);
  assert.equal(t.floor, 1); assert.equal(t.phase, "play"); assert.equal(game.kindOf(t), "carts");
  assert.ok(t.players.every((p) => p.vault >= data.vaultTarget && p.purse === data.purseStart));
  const vaults = t.players.map((p) => p.vault), end = buy("antojado", 2);
  assert.ok(end.players.every((p) => p.vault >= data.vaultTarget)); assert.equal(vaults.length, 2);
});

test("Mercado: el piso SIEMPRE se abre y sigue El Taller", () => {
  for (const bot of Object.keys(shoppers)) for (const mode of ["kids", "teens", "adults"]) for (const n of [1, 4]) {
    const t = settle(buy(bot, n, 11, mode));
    assert.equal(t.phase, "ready"); assert.ok(t.players.every((p) => p.purse >= data.purseGoal));
    const end = game.finishRide(game.startRide(t), t.players.map(() => ({ coins: 1, treats: 0 })));
    assert.equal(end.phase, "arrived"); assert.equal(game.canClimb(end), true); assert.equal(end.players[0].railCoins, 5);
  }
});

test("Mercado: comprar bien deja dinero; quedarse quieto, los antojos o saltar los retos no", () => {
  const left = (bot) => { let ok = 0, sum = 0; for (let seed = 1; seed <= 20; seed++) { let vault = data.purseStart; marketKinds.forEach((kind, i) => { vault = bot === "salta" ? new MarketPlay(kind, { vault, cost: 0, mode: "kids", rng: rngOf(seed) }).skip().vault : shop(kind, bot, { vault, seed: seed * 17 + i }).result.vault; }); sum += vault; ok += vault >= data.purseGoal ? 1 : 0; } return { ok: ok / 20, mean: sum / 20 }; };
  const good = left("habil"), fresh = left("novato"), still = left("quieto"), skip = left("salta");
  if (process.env.BALANCE) console.log({ good, fresh, still, skip, antojado: left("antojado") });
  assert.ok(good.ok >= 0.95, JSON.stringify(good));
  assert.ok(fresh.mean > skip.mean * 1.5 && fresh.mean > still.mean * 1.3, JSON.stringify({ fresh, skip, still }));
  assert.ok(left("antojado").ok <= 0.1 && still.ok <= 0.1);
});

test("Mercado: cada reto dura menos de 40 s y se puede ganar limpio, también en un equipo lento", () => {
  for (const mode of ["kids", "teens", "adults"]) for (const kind of marketKinds) for (const dt of [1 / 60, 1 / 20]) {
    const { seconds, result, play } = shop(kind, "habil", { dt, mode });
    assert.ok(seconds > 8 && seconds < playTime[kind] + (mode === "adults" ? 24 : 8), `${kind} ${mode}: ${seconds}`);
    if (kind === "carts") assert.deepEqual([result.missed.length, play.got.length], [0, 6]); else assert.equal(result.won, true, `${kind} ${mode} ${dt}`);
  }
});

test("Mercado: en cada estante de la montaña un solo precio es el más bajo y los dos se alcanzan", () => {
  for (const mode of ["kids", "teens", "adults"]) for (let seed = 1; seed < 40; seed++) {
    const steps = Map.groupBy(new MarketPlay("climb", { vault: 60, cost: 0, mode, rng: rngOf(seed * 7) }).things, (t) => t.level);
    assert.equal(steps.size, climbSteps.count);
    for (const pair of steps.values()) { const each = (t) => t.price / (t.units ?? 1), [a, b] = pair.sort((x, y) => each(x) - each(y)); assert.ok(a.urgent && !b.urgent && each(a) < each(b) && Number.isInteger(each(a)) && (mode === "adults") === !!a.units && a.item === b.item && Math.abs(a.x - b.x) > 2.9 && Math.abs(b.x) < 4); }
  }
});

test("Mercado: en la magia de precios solo una caja es la más barata, nunca se tapan entre sí y al final siempre se puede acertar", () => {
  for (const mode of ["kids", "teens", "adults"]) for (let seed = 1; seed < 20; seed++) {
    const play = new MarketPlay("magic", { vault: 60, cost: 0, mode, rng: rngOf(seed * 7) }), rounds = new Set();
    while (!play.done) {
      play.step(1 / 30); rounds.add(play.round); const [low, next] = [...play.boxes].sort((a, b) => a.price - b.price); assert.ok(low.best && low.price < next.price && !next.best);
      for (const a of play.boxes) { assert.ok(a.z < -1.2, "la caja no llega al avatar"); for (const b of play.boxes) if (a !== b) assert.ok(Math.abs(a.x - b.x) > 1.78 || Math.abs(a.z - b.z) > 1.15, `${a.x} ${a.z} ${b.x} ${b.z}`); }
      if (play.act3 === "pick") assert.deepEqual(play.boxes.map((b) => b.spot).sort(), [0, 1, 2]);
    }
    assert.equal(rounds.size, magic.rounds);
  }
  const good = shop("magic", "habil"), still = shop("magic", "quieto"); assert.equal(good.result.vault, data.purseStart + magic.rounds * market.saves); assert.equal(still.result.won, false); assert.equal(still.result.vault, data.purseStart);
});

test("Mercado: los niños no ven cuotas ni premios falsos; una partida del sótano anterior se conserva", () => {
  const teens = new Set(data.marketWants.filter((w) => w.teens).map((w) => w.id));
  for (let seed = 1; seed < 25; seed++) for (const kind of ["carts", "magic"]) { const play = new MarketPlay(kind, { vault: 60, cost: 0, mode: "kids", rng: rngOf(seed) }); while (!play.done) { for (const t of play.things) assert.ok(!teens.has(t.item), t.item); play.step(1 / 30); } }
  const { floor: _floor, ...old } = game.newTower("kids", picks(2)), v3 = { ...old, version: 3, week: 2, players: old.players.map(({ purse, cravings, listed, compared, firm, returned, ...p }) => ({ ...p, vault: 21 })) };
  const back = game.restore(JSON.stringify(v3));
  assert.equal(back.floor, 0); assert.equal(back.week, 2); assert.equal(back.players[1].vault, 21); assert.equal(back.players[1].purse, 0);
  const t = atMarket(2); assert.deepEqual(game.restore(JSON.stringify(t)), t); assert.equal(game.restore(JSON.stringify({ ...t, floor: 7 })), null);
});

// ---------- Piso 2: El Taller ----------
const workers = {
  quieto: () => {},
  habil: (p) => {
    if (p.kind === "belt") {
      const t = p.things.filter((b) => b.kind === "bottle" && !b.paid && b.item !== "rota" && b.z < stampZ + 0.6).sort((a, b) => b.z - a.z)[0];
      if (t) { p.aim = t.x; if (Math.abs(t.z - stampZ) < 0.25 && Math.abs(t.x - p.x) < 1.2) p.act(); }
    } else if (p.kind === "serve") {
      const busy = (g) => p.things.some((d) => d.kind === "drink" && d.x === g.x), t = p.things.filter((g) => g.kind === "guest" && !g.paid && !g.trick && !busy(g) && !p.things.some((o) => o.trick && !o.paid && o.x === g.x && o.z > g.z)).sort((a, b) => b.z - a.z)[0];
      if (t) { p.aim = t.x; if (Math.abs(t.x - p.x) < 0.5) p.act(); }
    } else if (p.stage === 0) {
      const i = p.level[0] < jars[0].top ? 0 : p.level[1] < jars[1].top ? 1 : 2; p.aim = jars[i].x;
    } else { p.aim = 0; if (Math.abs(p.x) < 0.5 && p.level[0] < 10) p.act(); }
  },
  novato: (p) => { if (Math.floor(p.time * 60) % 26 === 0) { workers.habil(p); if (Math.floor(p.time) % 4 === 0) p.aim = -p.aim; if (Math.floor(p.time * 60) % 78 === 0) p.act(); } },
  machacon: (p) => { p.act(); },
  tapatodo: (p) => { if (p.kind !== "belt") return workers.habil(p); const t = p.things.filter((b) => b.kind === "bottle" && !b.paid && b.z < stampZ + 0.6).sort((a, b) => b.z - a.z)[0]; if (t) { p.aim = t.x; if (Math.abs(t.z - stampZ) < 0.25 && Math.abs(t.x - p.x) < 1.2) p.act(); } },
};
const shopKinds = ["belt", "serve", "plan"];
function work(kind, bot, { vault = data.shopStart, mode = "kids", seed = 5, dt = 1 / 60 } = {}) {
  const play = new WorkPlay(kind, { vault, cost: 0, mode, rng: rngOf(seed) }), events = [];
  let steps = 0;
  while (!play.done) { assert.ok(++steps * dt < 45, `${kind} no termina`); workers[bot](play); events.push(...play.step(dt)); assert.ok(play.vault >= 0 && Math.abs(play.x) <= play.half + 1e-6); }
  return { play, events, seconds: steps * dt, result: play.result() };
}
function atShop(n = 1, mode = "kids") { const t = buy("habil", n, 5, mode); return game.nextFloor(game.finishRide(game.startRide(t), t.players.map(() => ({ coins: 4, treats: 1, games: 2, flew: true })))); }
function run2(bot, n = 1, seed = 5, mode = "kids") {
  let t = atShop(n, mode), plays = 0;
  while (t.phase === "play") { assert.ok(++plays <= 3 * n, "la partida da vueltas"); t = game.finishPlay(t, work(game.kindOf(t), bot, { vault: game.moneyOf(t, t.players[t.turn]), mode, seed: seed + plays * 97 }).result, rngOf(seed)); }
  return t;
}

test("Taller: el piso SIEMPRE se abre, con caja aparte, y sigue El Banco", () => {
  for (const bot of Object.keys(workers)) for (const mode of ["kids", "teens", "adults"]) for (const n of [1, 4]) {
    const start = atShop(n, mode), t = settle(run2(bot, n, 11, mode));
    assert.equal(start.floor, 2); assert.ok(start.players.every((p) => p.till === data.shopStart && p.railGames === 2 && p.flights === 1));
    assert.equal(t.phase, "ready"); assert.ok(t.players.every((p, i) => p.till >= data.shopGoal && p.vault === start.players[i].vault && p.purse === start.players[i].purse));
    assert.equal(game.canClimb(game.finishRide(game.startRide(t), [])), true); assert.ok(game.badgesOf(t.players[0], 2).length);
  }
  assert.ok(game.badgesOf(run2("habil").players[0], 2).includes("emprendedor")); assert.ok(game.badgesOf(run2("quieto").players[0], 2).includes("liquidar"));
});

test("Taller: trabajar bien deja la caja sana; quedarse quieto, tocar sin mirar o saltar los retos no", () => {
  const left = (bot) => { let ok = 0, sum = 0; const each = [0, 0, 0]; for (let seed = 1; seed <= 30; seed++) { let vault = data.shopStart; shopKinds.forEach((kind, i) => { vault = bot === "salta" ? new WorkPlay(kind, { vault, cost: 0, mode: "kids", rng: rngOf(seed) }).skip().vault : work(kind, bot, { vault, seed: seed * 17 + i }).result.vault; each[i] += vault / 30; }); sum += vault; ok += vault >= data.shopGoal ? 1 : 0; } return { ok: ok / 30, mean: sum / 30, each: each.map(Math.round).join() }; };
  const good = left("habil"), fresh = left("novato"), still = left("quieto"), mash = left("machacon"), skip = left("salta");
  if (process.env.BALANCE) { console.log({ good, fresh, still, mash, skip }); for (const mode of ["kids", "teens", "adults"]) for (const kind of bankKinds) { let won = 0; for (let seed = 1; seed < 31; seed++) { const { result: r, play } = deposit(kind, "habil", { mode, seed }); won += kind === "stack" ? !r.wrong.length && r.sold >= r.missed.length * 2 && r.fixed > 7 : kind === "swing" ? r.sold >= 8 && r.wrong.length + r.missed.length < 3 : r.won; if (seed < 4) console.log(mode, kind, r.sold, r.fixed, r.wrong.length, r.missed.length, play.trips, play.caught); } console.log(mode, kind, "won", won); } }
  assert.ok(good.ok >= 0.95, JSON.stringify(good)); assert.ok(fresh.ok >= 0.6, JSON.stringify(fresh));
  assert.ok(fresh.mean > skip.mean * 1.5, JSON.stringify({ fresh, skip })); assert.ok(still.ok <= 0.05 && mash.ok <= 0.1, JSON.stringify({ still, mash }));
});

test("Taller: cada reto dura menos de 40 s y sale igual en un equipo lento", () => {
  for (const mode of ["kids", "teens", "adults"]) for (const kind of shopKinds) for (const dt of [1 / 60, 1 / 20]) {
    const { seconds, result, events } = work(kind, "habil", { dt, mode, vault: 40 });
    assert.ok(seconds > 8 && seconds < playTime[kind] + 2, `${kind}: ${seconds}`);
    if (kind === "belt") assert.ok(result.fixed > 12 && !result.wrong.length && events.some((e) => e.type === "seal" && e.item === "perfect"), `${mode} ${dt}`);
    if (kind === "serve") assert.ok(result.sold > 8 && result.wrong.length < 3, `${mode} ${dt} ${result.sold}`);
    if (kind === "plan") assert.ok(result.won && !result.missed.length && ["paid", "pump", "grow", "gloom", "sun"].every((k) => events.some((e) => e.type === k)), `${mode} ${dt} ${result.missed}`);
  }
});

test("Taller: pagar tarde cuesta más, vender da ganancia real y los niños no ven trampas de jóvenes", () => {
  assert.ok(shopRules.late > 0 && shopRules.price > shopRules.drink);
  const late = work("plan", "quieto", { vault: 90 }); assert.ok(late.events.some((e) => e.type === "late" && e.amount === -shopRules.late)); assert.ok(late.events.some((e) => e.type === "waste"));
  const { events, result } = work("serve", "habil"), sum = events.reduce((n, e) => n + (["sold", "unpaid", "waste"].includes(e.type) ? e.amount : 0), 0); assert.equal(result.vault, data.shopStart + sum); assert.ok(events.filter((e) => e.type === "sold").every((e) => e.amount === shopRules.price - shopRules.drink));
  const teens = new Set([...data.tricks, ...data.bills].filter((w) => w.teens).map((w) => w.id));
  for (let seed = 1; seed < 25; seed++) for (const kind of ["serve", "plan"]) { const play = new WorkPlay(kind, { vault: 60, cost: 0, mode: "kids", rng: rngOf(seed) }); while (!play.done) { for (const t of play.things) assert.ok(!teens.has(t.item) && !teens.has(t.trick)); play.step(1 / 30); } }
});

test("Taller: los clientes hacen fila sin tocar el mostrador y el avatar queda justo enfrente de cada banda", () => {
  for (const mode of ["kids", "teens", "adults"]) for (let seed = 1; seed < 20; seed++) {
    const play = new WorkPlay("serve", { vault: 20, cost: 0, mode, rng: rngOf(seed) });
    while (!play.done) { play.step(1 / 30); const line = play.things.filter((t) => t.kind === "guest" && !t.paid); for (const t of line) { assert.ok(t.z <= lineZ + 1e-6); for (const o of line) if (o !== t && o.x === t.x) assert.ok(Math.abs(o.z - t.z) > lineGap - 0.2, `${o.z} ${t.z}`); } }
  }
  for (const [aim, at] of [[-3, -2.6], [-1, 0], [0.9, 0], [1.6, 2.6]]) { const play = new WorkPlay("belt", { vault: 20, cost: 0, mode: "kids", rng: rngOf(2) }); play.aim = aim; for (let i = 0; i < 60; i++) play.step(1 / 60); assert.ok(Math.abs(play.x - at) < 0.02, `${aim} ${play.x}`); }
});

test("Embotelladora: tapar todas las buenas da un puntaje claro; cada una suma $2 y nada se descuenta sin haber tapado una rota", () => {
  for (const mode of ["kids", "teens", "adults"]) for (let seed = 1; seed < 30; seed++) {
    const { result: r, play, events } = work("belt", "habil", { mode, seed, vault: 20 }); assert.equal(r.lost, 0); assert.equal(r.earned, r.fixed * shopRules.seal); assert.ok(r.earned >= 26, `${mode} ${seed} ${r.earned}`); assert.equal(game.starsOf("belt", r) >= 2, true); assert.equal(events.filter((e) => e.type === "seal").length, play.fixed);
    // Aunque se tapen también todas las rotas, el puntaje sigue siendo bueno.
    assert.ok(work("belt", "tapatodo", { mode, seed }).result.earned - work("belt", "tapatodo", { mode, seed }).result.lost > 10, `${mode} ${seed}`);
  }
});
test("Montaña de precios: 2 segundos reales por escalón en todos los niveles, un toque basta y quien no escoge paga el caro", () => {
  assert.equal(climbSteps.think, 2); let p;
  for (const mode of ["kids", "teens", "adults"]) {
    p = new MarketPlay("climb", { vault: 0, cost: 0, mode, rng: rngOf(4) }); const step = data.pace[mode] / 60; for (let i = 0; i < (climbSteps.think - 0.2) * 60; i++) p.step(step); assert.equal(p.level, 0, `${mode}: da el tiempo prometido`);
    const cheap = p.options.find((t) => t.urgent); p.nudge(cheap.x); for (let i = 0; i < 70; i++) p.step(step); assert.equal(p.level, 1); assert.equal(p.vault, cheap.save);
  }
  // Primero gana y luego se queda quieto: el tiempo agotado le quita justo la diferencia y nunca baja de lo que traía.
  for (const mode of ["kids", "teens", "adults"]) {
    p = new MarketPlay("climb", { vault: 10, cost: 0, mode, rng: rngOf(9) }); const step = data.pace[mode] / 60; while (p.level < 3) { const o = p.options.find((t) => t.urgent); if (p.waited > 0.3 && o) p.nudge(o.x); p.step(step); }
    const had = p.vault, cut = p.options.find((t) => t.urgent)?.save ?? p.things.find((t) => t.level === 4).save, seen = []; while (p.level < 4) seen.push(...p.step(step)); assert.equal(p.vault, had - cut, mode); assert.ok(seen.some((e) => e.type === "timeup" && e.amount < 0)); while (!p.done) p.step(step); assert.ok(p.vault >= 0 && p.vault < 10, "el tiempo agotado se cobra del saldo, sin deudas");
  }
  const still = shop("climb", "quieto"); assert.equal(still.result.vault, 0); assert.equal(still.play.level, climbSteps.count); assert.equal(still.result.lost, 0);
  for (const t of p.things) assert.ok(!("pack" in t));
});
test("Taller: vender la inversión con afán pierde", () => {
  const play = new WorkPlay("plan", { vault: 20, cost: 0, mode: "kids", rng: rngOf(4) }); play.aim = 2.9; while (play.stage === 0) play.step(1 / 60); const [bills, , grown] = play.level, vault = play.vault; play.act(); assert.deepEqual([play.level[0], play.level[2], play.vault], [bills + 1, grown - 2, vault - 1]);
});

test("Torre: una partida del mercado ya empezada se conserva al crecer la torre", () => {
  const t = atMarket(2), v4 = { ...t, version: 4, players: t.players.map(({ till, steady, served, paid, reopened, railGames, flights, ...p }) => p) }, back = game.restore(JSON.stringify(v4));
  assert.equal(back.floor, 1); assert.equal(back.players[1].purse, data.purseStart); assert.equal(back.players[1].railGames, 0);
  const s = atShop(2); assert.deepEqual(game.restore(JSON.stringify(s)), s);
});

// ---------- Piso 3: El Banco ----------
const tellers = {
  quieto: () => {}, machacon: (p) => p.act(),
  // Hace lo que dice el rótulo, y nada más.
  habil: (p) => {
    if (p.kind === "guard") { p.aim = p.cue === "corre" ? hall.to : p.cue === "espera" ? p.x : hall.from; return; }
    if (p.cue === "suelta" ? Math.abs(p.x - p.topX) < 0.4 : p.cue === "salta") p.act();
  },
  // Reacciona tarde y a veces se adelanta.
  novato: (p) => {
    const n = Math.floor(p.time * 60), rash = Math.floor(p.time) % 3 === 0;
    if (p.kind === "guard") { if (n % 25 === 0) p.aim = p.cue === "corre" || rash && p.carrying ? hall.to : p.cue === "espera" ? p.x : hall.from; return; }
    if (n % 23 === 0 && (rash || p.cue === "suelta" || p.cue === "salta")) p.act();
  },
};
const bankKinds = ["stack", "swing", "guard"];
function deposit(kind, bot, { vault = data.bankStart, mode = "kids", seed = 5, dt = 1 / 60 } = {}) {
  const play = new BankPlay(kind, { vault, cost: 0, mode, rng: rngOf(seed) }), events = []; let steps = 0, late = (seed * 7) % 40;
  while (!play.done) { assert.ok(++steps * dt < 45, `${kind} no termina`); if (late-- <= 0) tellers[bot](play); events.push(...play.step(dt)); assert.ok(play.vault >= 0 && Math.abs(play.x) <= play.half + 1e-6); }
  return { play, events, seconds: steps * dt, result: play.result() };
}
function atBank(n = 1, mode = "kids") { const t = run2("habil", n, 5, mode); return game.nextFloor(game.finishRide(game.startRide(t), t.players.map(() => ({ coins: 4, treats: 1, games: 2 })))); }
function run3(bot, n = 1, seed = 5, mode = "kids") {
  let t = atBank(n, mode), plays = 0;
  while (t.phase === "play") { assert.ok(++plays <= 3 * n, "la partida da vueltas"); t = game.finishPlay(t, deposit(game.kindOf(t), bot, { vault: game.moneyOf(t, t.players[t.turn]), mode, seed: seed + plays * 97 }).result, rngOf(seed)); }
  return t;
}

test("Banco: el piso SIEMPRE se abre, con cuenta aparte, y sigue El Mirador", () => {
  for (const bot of Object.keys(tellers)) for (const mode of ["kids", "teens", "adults"]) for (const n of [1, 4]) {
    const start = atBank(n, mode), t = settle(run3(bot, n, 11, mode));
    assert.equal(start.floor, 3); assert.ok(start.players.every((p) => p.account === data.bankStart));
    assert.equal(t.phase, "ready"); assert.ok(t.players.every((p, i) => p.account >= data.bankGoal && p.till === start.players[i].till && p.vault === start.players[i].vault));
    assert.equal(game.canClimb(game.finishRide(game.startRide(t), [])), true); assert.ok(game.badgesOf(t.players[0], 3).length);
  }
  const won = [1, 2, 3, 4, 5, 6].map((seed) => game.badgesOf(run3("habil", 1, seed).players[0], 3)); assert.ok(won.every((b) => b.includes("paciencia") && b.includes("puntual")) && won.filter((b) => b.includes("clave")).length >= 3);
  assert.deepEqual(game.badgesOf(run3("quieto").players[0], 3), ["plazo"]);
});

test("Banco: cuidar el ahorro llega a la meta; quedarse quieto, tocar sin mirar o saltar los retos no", () => {
  const left = (bot) => { let ok = 0, sum = 0; const each = [0, 0, 0]; for (let seed = 1; seed <= 30; seed++) { let vault = data.bankStart; bankKinds.forEach((kind, i) => { const was = vault; vault = bot === "salta" ? new BankPlay(kind, { vault, cost: 0, mode: "kids", rng: rngOf(seed) }).skip().vault : deposit(kind, bot, { vault, seed: seed * 17 + i }).result.vault; each[i] += (vault - was) / 30; }); sum += vault; ok += vault >= data.bankGoal ? 1 : 0; } return { ok: ok / 30, mean: sum / 30, each: each.map(Math.round) }; };
  const good = left("habil"), fresh = left("novato"), still = left("quieto"), mash = left("machacon"), skip = left("salta");
  if (process.env.BALANCE) console.log({ good, fresh, still, mash, skip });
  assert.ok(good.ok >= 0.95, JSON.stringify(good)); assert.ok(fresh.ok >= 0.8, JSON.stringify(fresh));
  assert.ok(fresh.mean > skip.mean * 1.5, JSON.stringify({ fresh, skip })); assert.ok(still.ok <= 0.05 && mash.ok <= 0.05, JSON.stringify({ still, mash }));
});

test("Banco: cada reto dura menos de 40 s y sale igual en un equipo lento", () => {
  for (const mode of ["kids", "teens", "adults"]) for (const kind of bankKinds) for (const dt of [1 / 60, 1 / 20]) {
    const { seconds, result, play } = deposit(kind, "habil", { dt, mode });
    assert.ok(seconds > 8 && seconds < playTime[kind] + 2, `${kind}: ${seconds}`);
    if (kind === "stack") assert.ok(play.years >= 3 && result.fixed > 8 && !result.wrong.length, `${mode} ${dt} ${result.fixed}`);
    if (kind === "swing") assert.ok(result.sold >= 10 && !result.wrong.length && !result.missed.length, `${mode} ${dt} ${result.sold}`);
    if (kind === "guard") assert.ok(play.trips >= 4, `${mode} ${dt} ${play.trips}`);
  }
});

test("Banco: el interés crece con lo guardado y ningún error resta dinero", () => {
  const paid = deposit("stack", "habil").events.filter((e) => e.type === "year").map((e) => e.amount); for (let i = 1; i < paid.length; i++) assert.ok(paid[i] >= paid[i - 1]); assert.ok(paid.at(-1) > paid[0], `${paid}`);
  for (const kind of bankKinds) for (const bot of Object.keys(tellers)) for (const mode of ["kids", "teens", "adults"]) for (let seed = 1; seed < 12; seed++) {
    const { result, events } = deposit(kind, bot, { mode, seed, vault: 60 }); assert.ok(result.vault >= 60, `${kind} ${bot} ${result.vault}`); assert.ok(events.every((e) => !(e.amount < 0)), kind);
  }
  const teens = new Set(data.spies.filter((w) => w.teens).map((w) => w.id));
  for (let seed = 1; seed < 25; seed++) { const p = new BankPlay("guard", { vault: 60, cost: 0, mode: "kids", rng: rngOf(seed) }); while (!p.done) { for (const l of p.lamps) assert.ok(!teens.has(l.phrase)); p.step(1 / 30); } }
});

test("Banco: el rótulo dice la verdad: quien pasa cuando dice «Pasa» nunca es visto, y al comienzo todo espera la tecla", () => {
  for (const mode of ["kids", "teens", "adults"]) for (const dt of [1 / 60, 1 / 20]) for (let seed = 1; seed < 20; seed++) {
    const { events, result } = deposit("guard", "habil", { mode, seed, dt }); assert.ok(!events.some((e) => e.type === "seen"), `${mode} ${dt}`); assert.ok(result.fixed >= 4);
  }
  for (const kind of ["stack", "swing"]) { const p = new BankPlay(kind, { vault: 30, cost: 0, mode: "kids", rng: rngOf(2) }); let shown = 0; for (let i = 0; i < 400; i++) { p.step(1 / 60); if (p.shown) { shown++; assert.ok(["suelta", "salta"].includes(p.cue)); } } assert.ok(shown > 60, `${kind} ${shown}`); }
});

test("Puntajes: las estrellas salen del dinero ganado y nunca lo contradicen", () => {
  [[run, bots], [shop, shoppers], [work, workers], [deposit, tellers], [watch, lookouts], [tend, gardeners]].forEach(([play, all], at) => { for (const { kind } of data.plans[at]) for (const bot of Object.keys(all)) for (let seed = 1; seed < 7; seed++) {
    const { result: r } = play(kind, bot, { vault: 40, seed: seed * 17 }), n = game.starsOf(kind, r), net = r.vault - 40, [two, three] = data.starAt[kind];
    assert.equal(n, net >= three ? 3 : net >= two ? 2 : net > 0 ? 1 : 0); if (bot === "habil") assert.ok(n >= 2, `${kind} ${net}`);
  } });
  assert.equal(game.starsOf("stack", new BankPlay("stack", { vault: 30, cost: 0, mode: "kids", rng: rngOf(1) }).skip()), 0);
});

test("Rótulos: ningún nombre se repite entre listas, para que cada letrero diga lo suyo", () => {
  const ids = [data.dangers, data.wants, data.groceries, data.marketWants, data.bills, data.tricks, data.slips, data.planWords, data.spies, data.stumbles, data.bankWords, data.priceWords, data.boatsGood, data.boatsBad, data.viewWords, data.bridges, data.weeds, data.gardenWords].flat(), twice = ids.filter((a) => ids.some((b) => b.id === a.id && b.name.es !== a.name.es)).map((i) => i.id); assert.deepEqual(twice, []);
});
test("Controles: solo flechas; ninguna instrucción habla de la barra espaciadora", () => {
  for (const plan of data.plans.flat()) { const text = JSON.stringify(plan); assert.doesNotMatch(text, /espacio|space\b|toca |tap /i, plan.kind); assert.ok(plan.keys.length && plan.keys.every(([k]) => /^[◀▶▲▼ ]+$/.test(k))); }
});

test("Torre: una partida del taller ya empezada se conserva al crecer la torre", () => {
  const t = atShop(2), v5 = { ...t, version: 5, players: t.players.map(({ account, tall, punctual, safe, waited, ...p }) => p) }, back = game.restore(JSON.stringify(v5));
  assert.equal(back.floor, 2); assert.equal(back.version, 11); assert.equal(back.players[1].till, data.shopStart); assert.equal(back.players[1].account, 0);
  const s = atBank(2); assert.deepEqual(game.restore(JSON.stringify(s)), s);
});

// ---------- Piso 4: El Mirador ----------
const lookouts = {
  quieto: () => {}, machacon: (p) => p.act(),
  habil: (p) => {
    if (p.kind === "spread") { const i = p.load.indexOf(Math.min(...p.load)); p.aim = nests.spots[i]; if (Math.abs(p.x - p.aim) < 0.1 && p.act4 === "fill" && Math.floor(p.time * 60) % 12 === 0) p.act(); return; }
    if (p.kind === "surf") { p.dir = p.x > 0.4 ? -1 : p.x < -0.4 ? 1 : 0; return; }
    const t = p.target; if (t && p.read(t)) { if (t.urgent) p.act(); } const next = p.things.filter((b) => !b.paid && !p.read(b) && b.z > sea.from + 2).sort((a, b) => b.z - a.z)[0];
    if (next) { const to = sea.lanes.indexOf(next.x); if (to !== p.lane) p.nudge(to - p.lane); }
  },
  // Tarda en reaccionar y a veces hace lo contrario.
  novato: (p) => { const n = Math.floor(p.time * 60); if (p.kind === "surf") { if (n % 24 === 0) p.dir = Math.floor(p.time) % 5 === 0 ? 0 : p.x > 0.7 ? -1 : p.x < -0.7 ? 1 : 0; return; } if (p.kind === "spread") { if (n % 40 === 0) { p.aim = nests.spots[Math.floor(p.time * 1.7) % 3]; } if (n % 40 === 30) p.act(); return; } if (n % 45 === 0) lookouts.habil(p); if (n % 700 === 0) p.act(); },
  todoenuna: (p) => { p.aim = nests.spots[0]; if (Math.abs(p.x - p.aim) < 0.1) p.act(); p.dir = 1; },
};
const viewKinds = ["spread", "surf", "beam"];
function watch(kind, bot, { vault = data.folioStart, mode = "kids", seed = 5, dt = 1 / 60 } = {}) {
  const play = new LookoutPlay(kind, { vault, cost: 0, mode, rng: rngOf(seed) }), events = []; let steps = 0;
  while (!play.done) { assert.ok(++steps * dt < 46, `${kind} no termina`); lookouts[bot](play); events.push(...play.step(dt)); assert.ok(play.vault >= 0 && Math.abs(play.x) <= play.half + 1e-6); }
  return { play, events, seconds: steps * dt, result: play.result() };
}
function atView(n = 1, mode = "kids") { const t = run3("habil", n, 5, mode); return game.nextFloor(game.finishRide(game.startRide(t), [])); }
function run4(bot, n = 1, seed = 5, mode = "kids") {
  let t = atView(n, mode), plays = 0;
  while (t.phase === "play") { assert.ok(++plays <= 3 * n, "la partida da vueltas"); t = game.finishPlay(t, watch(game.kindOf(t), bot, { vault: game.moneyOf(t, t.players[t.turn]), mode, seed: seed + plays * 97 }).result, rngOf(seed)); }
  return t;
}
test("Mirador: el piso SIEMPRE se abre, con cartera aparte, y de ahí se sube a la azotea", () => {
  for (const bot of Object.keys(lookouts)) for (const mode of ["kids", "teens", "adults"]) for (const n of [1, 4]) {
    const start = atView(n, mode), t = settle(run4(bot, n, 11, mode)); assert.equal(start.floor, 4); assert.ok(start.players.every((p) => p.folio === data.folioStart));
    assert.equal(t.phase, "ready"); assert.ok(t.players.every((p, i) => p.folio >= data.folioGoal && p.account === start.players[i].account)); assert.equal(game.canClimb(game.finishRide(game.startRide(t), [])), true);
  }
  assert.deepEqual(game.badgesOf(run4("habil").players[0], 4), ["cosecha", "canastas", "sangrefria", "vigia"]); assert.deepEqual(game.badgesOf(run4("quieto").players[0], 4), ["repone"]);
  const s = atView(2); assert.deepEqual(game.restore(JSON.stringify(s)), s); const b = atBank(2), v8 = { ...b, version: 8, players: b.players.map(({ folio, spread, cool, alert, regrown, ...p }) => p) }; assert.deepEqual(game.restore(JSON.stringify(v8)), b);
});
test("Mirador: repartir, aguantar y leer llega a la meta; quedarse quieto o tocar sin mirar no", () => {
  const left = (bot) => { let ok = 0, sum = 0; const each = [0, 0, 0]; for (let seed = 1; seed <= 30; seed++) { let vault = data.folioStart; viewKinds.forEach((kind, i) => { const was = vault; vault = watch(kind, bot, { vault, seed: seed * 17 + i }).result.vault; each[i] += (vault - was) / 30; }); sum += vault; ok += vault >= data.folioGoal ? 1 : 0; } return { ok: ok / 30, mean: sum / 30, each: each.map(Math.round) }; };
  const good = left("habil"), fresh = left("novato"), still = left("quieto"), mash = left("machacon"); if (process.env.BALANCE) console.log({ good, fresh, still, mash });
  assert.ok(good.ok >= 0.95, JSON.stringify(good)); assert.ok(fresh.ok >= 0.6, JSON.stringify(fresh)); assert.ok(still.ok <= 0.05 && mash.ok <= 0.05, JSON.stringify({ still, mash }));
});
test("Mirador: cada reto dura lo previsto y sale igual en un equipo lento", () => {
  for (const mode of ["kids", "teens", "adults"]) for (const kind of viewKinds) for (const dt of [1 / 60, 1 / 20]) { const { seconds, result } = watch(kind, "habil", { dt, mode }); assert.ok(seconds > 8 && seconds < playTime[kind] + 2, `${kind}: ${seconds}`); assert.equal(result.won, true, `${kind} ${mode} ${dt}`); }
});
test("Mirador: todo en una canasta se pierde, repartido se salva la mayoría; los niños no ven estafas de jóvenes", () => {
  assert.equal(watch("spread", "todoenuna").result.earned, 0); assert.ok(watch("spread", "habil").result.earned >= 24);
  const teens = new Set(data.boatsBad.filter((w) => w.teens).map((w) => w.id));
  for (let seed = 1; seed < 25; seed++) { const p = new LookoutPlay("beam", { vault: 60, cost: 0, mode: "kids", rng: rngOf(seed) }), seen = new Map(); while (!p.done) { for (const t of p.things) { assert.ok(!teens.has(t.item)); seen.set(t.id, t.urgent); } p.step(1 / 30); } assert.equal([...seen.values()].filter(Boolean).length, 5); assert.equal(seen.size, sea.boats); }
});
test("Enlaces: se entra directo a cada piso, a cada reto y a cada viaje con una partida válida", () => {
  for (const mode of ["kids", "teens", "adults"]) for (let floor = 0; floor < data.plans.length; floor++) for (let week = 1; week <= 3; week++) {
    const t = game.towerAt(mode, picks(1), floor, week); assert.deepEqual([t.floor, t.week, t.phase], [floor, week, "play"]); assert.deepEqual(game.restore(JSON.stringify(t)), t);
    const r = game.towerAt(mode, picks(1), floor, 1, true); assert.equal(game.startRide(r).phase, "ride"); assert.deepEqual(game.restore(JSON.stringify(r)), r);
  }
  assert.equal(game.towerAt("kids", picks(1), 99).floor, data.plans.length - 1); assert.equal(game.towerAt("kids", picks(1), NaN, NaN).week, 1);
});
test("Tren: llega recto y a nivel a la estación, dentro del andén", () => {
  for (const leg of [0, 1, 2, 3, 4]) for (const calm of [0, 1]) { const rail = new Rail(calm, leg); for (const back of [0, 2, 4, 6]) { const f = rail.at(rail.length - back); assert.ok(Math.abs(f.p.z - stop.z) < 0.25 && Math.abs(f.p.y - (0.75 + leg * 4.6)) < 0.12 && Math.abs(f.t.x) > 0.97, `${leg} ${back} ${f.p.toArray()}`); } }
});

// ---------- Azotea: La Huerta ----------
const gardeners = {
  quieto: () => {}, machacon: (p) => p.act(),
  habil: (p) => {
    if (p.kind === "water") { const dry = p.pots.reduce((a, b) => b.wet < a.wet ? b : a); if (dry.wet < 0.6) p.aim = dry.x; if (Math.abs(p.x - p.aim) < 0.1 && p.mine.wet < 0.6) p.act(); return; }
    if (p.kind === "bridge") { if (p.act5 !== "choose") return; if (p.total < p.price) p.nudge(1); else p.act(); return; }
    const want = p.plots.filter((o) => p.seeds && !o.tree || o.fruit).sort((a, b) => (Math.hypot(a.x - p.x, a.z - p.pz) - (a.tree ? 0 : 3)) - (Math.hypot(b.x - p.x, b.z - p.pz) - (b.tree ? 0 : 3)))[0], goat = p.goats.find((g) => Math.hypot(g.x - p.x, g.z - p.pz) < 2.4);
    let dx = want ? want.x - p.x : 0, dz = want ? want.z - p.pz : 0; if (goat && !p.stun) { dx = p.x - goat.x; dz = p.pz - goat.z; } p.dir = Math.abs(dx) < 0.4 ? 0 : Math.sign(dx); p.tilt = Math.abs(dz) < 0.4 ? 0 : -Math.sign(dz);
  },
  // Reacciona tarde y se equivoca de árbol, de cuenta o de camino.
  novato: (p) => { const n = Math.floor(p.time * 60); if (p.kind === "bridge") { if (p.act5 !== "choose" || n % 40) return; if (p.round === 1 ? p.plank < 2 : p.total < p.price + (p.round === 2 ? p.months : 0)) p.nudge(1); else p.act(); return; } if (n % 34 === 0) { gardeners.habil(p); if (n % 170 === 0) { p.aim = -p.aim; p.dir = -p.dir; } } },
};
const gardenKinds = ["water", "bridge", "field"];
function tend(kind, bot, { vault = data.gardenStart, mode = "kids", seed = 5, dt = 1 / 60 } = {}) {
  const play = new GardenPlay(kind, { vault, cost: 0, mode, rng: rngOf(seed) }), events = []; let steps = 0;
  while (!play.done) { assert.ok(++steps * dt < 60, `${kind} no termina`); gardeners[bot](play); events.push(...play.step(dt)); assert.ok(play.vault >= 0 && Math.abs(play.x) <= play.half + 1e-6); }
  return { play, events, seconds: steps * dt, result: play.result() };
}
function atGarden(n = 1, mode = "kids") { const t = run4("habil", n, 5, mode); return game.nextFloor(game.finishRide(game.startRide(t), t.players.map(() => ({ coins: 7, treats: 1, games: 0, flew: true })))); }
function run5(bot, n = 1, seed = 5, mode = "kids") {
  let t = atGarden(n, mode), plays = 0;
  while (t.phase === "play") { assert.ok(++plays <= 3 * n, "la partida da vueltas"); t = game.finishPlay(t, tend(game.kindOf(t), bot, { vault: game.moneyOf(t, t.players[t.turn]), mode, seed: seed + plays * 97 }).result, rngOf(seed)); }
  return t;
}
test("Huerta: la torre SIEMPRE se completa y ahí termina, con todo lo ganado a la vista", () => {
  for (const bot of Object.keys(gardeners)) for (const mode of ["kids", "teens", "adults"]) for (const n of [1, 4]) {
    const start = atGarden(n, mode), t = settle(run5(bot, n, 11, mode)), end = game.finishRide(game.startRide(t), []); assert.equal(start.floor, 5); assert.ok(start.players.every((p) => p.crop === data.gardenStart));
    assert.equal(t.phase, "ready"); assert.ok(t.players.every((p, i) => p.crop >= data.gardenGoal && p.folio === start.players[i].folio)); assert.equal(end.phase, "arrived"); assert.equal(game.canClimb(end), false);
    for (const p of end.players) { assert.equal(game.wealthOf(p), p.vault + p.purse + p.till + p.account + p.folio + p.crop + p.railCoins); assert.ok(game.badgesOf(p, 5).includes("constructor")); }
  }
  assert.deepEqual(game.badgesOf(run5("habil").players[0], 5), ["constructor", "abundancia", "riego", "puente", "semilla"]); assert.deepEqual(game.badgesOf(run5("quieto").players[0], 5), ["constructor"]);
  const s = atGarden(2); assert.deepEqual(game.restore(JSON.stringify(s)), s); const v = atView(2), v9 = { ...v, version: 9, players: v.players.map(({ crop, watered, planned, sown, helped, trip, ...p }) => p) }; assert.deepEqual(game.restore(JSON.stringify(v9)), v);
});
test("Huerta: regar seguido, planear y resembrar llega a la meta; quedarse quieto u oprimir sin mirar no", () => {
  const left = (bot) => { let ok = 0, sum = 0; const each = [0, 0, 0]; for (let seed = 1; seed <= 30; seed++) { let vault = data.gardenStart; gardenKinds.forEach((kind, i) => { const was = vault; vault = tend(kind, bot, { vault, seed: seed * 17 + i }).result.vault; each[i] += (vault - was) / 30; }); sum += vault; ok += vault >= data.gardenGoal ? 1 : 0; } return { ok: ok / 30, mean: sum / 30, each: each.map(Math.round) }; };
  const good = left("habil"), fresh = left("novato"), still = left("quieto"), mash = left("machacon"); if (process.env.BALANCE) console.log({ good, fresh, still, mash });
  assert.ok(good.ok >= 0.95, JSON.stringify(good)); assert.ok(fresh.ok >= 0.6, JSON.stringify(fresh)); assert.ok(still.ok <= 0.05 && mash.ok <= 0.05, JSON.stringify({ still, mash }));
});
test("Huerta: cada reto dura lo previsto, sale igual en un equipo lento y el puente siempre tiene respuesta exacta", () => {
  for (const mode of ["kids", "teens", "adults"]) for (const kind of gardenKinds) for (const dt of [1 / 60, 1 / 20]) { const { seconds, result } = tend(kind, "habil", { dt, mode }); assert.ok(seconds > 8 && seconds < playTime[kind] + 14, `${kind}: ${seconds}`); assert.equal(result.won, true, `${kind} ${mode} ${dt}`); }
  for (const mode of ["kids", "teens", "adults"]) for (let seed = 1; seed < 40; seed++) { const { result, events } = tend("bridge", "habil", { mode, seed }); assert.equal(result.sold, span.rounds, `${mode} ${seed}`); assert.equal(events.filter((e) => e.type === "meet").length, span.rounds); }
});
test("Huerta: el tractor rodea los árboles y nunca pasa por encima", () => {
  for (const mode of ["kids", "teens", "adults"]) for (const bot of ["habil", "novato"]) for (let seed = 1; seed < 12; seed++) { const p = new GardenPlay("field", { vault: 40, cost: 0, mode, rng: rngOf(seed) }); while (!p.done) { gardeners[bot](p); p.step(1 / 30); for (const t of p.plots) assert.ok(Math.hypot(t.x - p.x, t.z - p.pz) >= field.body - 0.03); } }
});
test("Ola: ◀ y ▶ mueven al avatar de inmediato, le ganan a la corriente y solo se cae quien se deja llevar", () => {
  for (const mode of ["kids", "teens", "adults"]) for (const side of [-1, 1]) for (let seed = 1; seed < 12; seed++) {
    const p = new LookoutPlay("surf", { vault: 40, cost: 0, mode, rng: rngOf(seed) });
    while (!p.done) { const was = p.x; p.dir = 0; if (p.stage || p.stun || Math.abs(p.x) > 1.6) { p.step(1 / 60); if (!p.stun && Math.abs(p.x) > 1.6) { p.x = 0; p.wobble = 0; } continue; } p.dir = side; p.step(1 / 60); if (!p.stun) assert.ok((p.x - was) * side > 0.02, `${mode} ${side} ${p.x - was}`); }
  }
  const p = new LookoutPlay("surf", { vault: 40, cost: 0, mode: "kids", rng: rngOf(3) }); p.nudge(1); for (let i = 0; i < 8; i++) p.step(1 / 60); assert.ok(p.x > 0.3, "un toque corto también mueve");
  for (let seed = 1; seed < 20; seed++) { const { result, play } = watch("surf", "habil", { seed }); assert.equal(play.falls, 0); assert.equal(result.lost, 0); } assert.ok(watch("surf", "quieto").play.falls > 0); assert.ok(plank.green < plank.half);
});
test("Embotelladora: la tecla es ▼ y se dice al empezar", () => {
  const plan = data.shopPlan.find((p) => p.kind === "belt"); assert.equal(plan.keys.at(-1)[0], "▼"); for (const l of ["es", "en"]) { assert.match(plan.how[l], /▼/); assert.match(data.priceWords.concat(data.planWords).find((w) => w.id === "tapa").name[l], /▼/); }
});

// ---------- Puntajes ----------
const everyone = [["rain", "tunnel", "boss"], marketKinds, shopKinds, bankKinds, viewKinds, gardenKinds], players = [[run, bots], [shop, shoppers], [work, workers], [deposit, tellers], [watch, lookouts], [tend, gardeners]];
test("Puntajes: en los 18 retos bien suma, mal resta, saltar vale 0 y la cuenta siempre cuadra", () => {
  everyone.forEach((kinds, at) => { const [play, all] = players[at]; for (const kind of kinds) for (const mode of ["kids", "teens", "adults"]) {
    const mean = {};
    for (const bot of Object.keys(all)) { let sum = 0; for (let seed = 1; seed <= 8; seed++) {
      const { result: r, events } = play(kind, bot, { vault: 40, mode, seed: seed * 13 }), who = `${kind} ${bot} ${seed}`;
      assert.equal(r.vault, 40 + r.earned - r.lost, who); // Solo el tiempo agotado de la montaña de precios se cobra del saldo que ya se traía.
      assert.ok(r.vault >= (kind === "climb" && r.missed.length ? 0 : 40), `${who}: ${r.vault}`);
      // Lo que se lee en pantalla suma exactamente lo que cambió.
      const shown = events.reduce((n, e) => n + (["hit", "wave", "land", "spawn", "pump"].includes(e.type) ? 0 : e.amount ?? 0), 0); assert.equal(shown, r.vault - 40, who);
      sum += r.vault - 40;
    } mean[bot] = sum / 8; }
    assert.ok(mean.habil >= 10 && mean.habil > mean.quieto * 1.5, `${kind} ${mode} ${JSON.stringify(mean)}`);
    if (process.env.BALANCE) console.log(kind, mode, JSON.stringify(mean));
    const none = makeAny(kind, { vault: 40, cost: 14, mode, rng: rngOf(3) }).skip(); assert.equal(none.vault, 40); assert.equal(none.earned, 0);
  } });
});
test("Puntajes: acertar nunca resta y equivocarse nunca suma", () => {
  const good = ["coin", "fixed", "bargain", "found", "seal", "sold", "grow", "paid", "stack", "slice", "year", "ontime", "tardy", "debtfree", "deposit", "interest", "hatch", "held", "dock", "repel", "ripe", "meet", "over"], bad = ["treat", "missed", "ouch", "away", "stumble", "dear", "fooled", "spoil", "unpaid", "waste", "late", "rush", "wipeout", "shoo", "scammed", "strike", "lost", "wither", "short", "goat"];
  everyone.forEach((kinds, at) => { const [play, all] = players[at]; for (const kind of kinds) for (const bot of Object.keys(all)) for (let seed = 1; seed < 6; seed++) for (const e of play(kind, bot, { vault: 40, seed: seed * 31 }).events) {
    if (good.includes(e.type)) assert.ok(e.amount > 0, `${kind} ${e.type}`); if (bad.includes(e.type)) assert.ok(!(e.amount > 0), `${kind} ${e.type}`);
  } });
});
test("Taller: ningún cliente se queda pegado al mostrador: paga y se va, o se cansa y se va", () => {
  for (const bot of Object.keys(workers)) for (const mode of ["kids", "teens", "adults"]) for (let seed = 1; seed < 8; seed++) {
    const play = new WorkPlay("serve", { vault: 20, cost: 0, mode, rng: rngOf(seed) }), since = new Map();
    while (!play.done) { workers[bot](play); play.step(1 / 60); for (const g of play.things) if (g.kind === "guest" && g.z >= lineZ - 0.01) { since.set(g.id, since.get(g.id) ?? play.time); assert.ok(play.time - since.get(g.id) < 3.2, `${bot} ${g.id}`); } }
  }
});
test("Mercado: una partida de la versión anterior a mitad de piso empieza el mercado de nuevo, con lo demás intacto", () => {
  const t = atMarket(2), v7 = { ...t, version: 7, week: 2, turn: 1, players: t.players.map((p) => ({ ...p, purse: 38, listed: true })) }, back = game.restore(JSON.stringify(v7));
  assert.deepEqual([back.version, back.week, back.turn], [11, 1, 0]); assert.ok(back.players.every((p, i) => p.purse === 0 && !p.listed && p.vault === t.players[i].vault));
});

test("Viaje: lo ganado en el trayecto se guarda, se muestra aparte y se suma al total", () => {
  for (const at of [floor, (b, n) => buy(b, n), (b, n) => run2(b, n), (b, n) => run3(b, n), (b, n) => run4(b, n)]) { const t = at("habil", 2), was = t.players.map((p) => p.railCoins), end = game.finishRide(game.startRide(t), [{ coins: 9, treats: 1, games: 0, flew: true }, { coins: 0, treats: 0, games: 0, flew: false }]); assert.deepEqual(end.players.map((p) => p.trip), [9, 0]); assert.deepEqual(end.players.map((p, i) => p.railCoins - was[i]), [9, 0]); }
});

// ---------- Montaña rusa ----------
const drivers = {
  salta: (r) => { const b = r.items.find((i) => !i.taken && i.kind === "block" && i.s > r.s && i.s < r.s + r.v * 0.3 + 0.5); if (b) r.jump(); const g = r.items.find((i) => i.kind === "green" && !i.taken && i.s > r.s && i.s < r.s + 12); if (g) r.aim = g.lane === 0 ? 1 : 0; },
  vuela: (r) => {
    if (r.flight) { const n = r.items.find((i) => !i.taken && ["coin", "ring"].includes(i.kind) && i.s > r.s); r.stick.x = n ? Math.max(-1, Math.min(1, n.lane - r.x)) : 0; r.stick.y = n ? Math.max(-1, Math.min(1, n.high - r.y)) : 0; return; }
    drivers.salta(r); const g = r.items.find((i) => i.kind === "green" && !i.taken && i.s > r.s && i.s < r.s + 12); if (g) r.aim = g.lane; },
  quieto: () => {},
};
function ride(bot, { leg = 0, calm = 0.5, players = 1, seed = 5, dt = 1 / 60 } = {}) {
  const r = new Ride(new Rail(calm, leg), players, rngOf(seed)), events = []; let t = 0, last = 0;
  while (!r.done) { t += dt; assert.ok(t < 45, "el tren no llega"); drivers[bot](r); events.push(...r.step(dt)); assert.ok(r.progress >= last - 1e-9); last = r.progress; }
  return { r, events, t, count: (type) => events.filter((e) => e.type === type).length };
}

test("Tren: tres artículos por fila en carriles distintos, con tiempo para escoger", () => {
  for (let seed = 1; seed < 30; seed++) {
    const { items } = new Ride(new Rail(0.5, seed % 5), 2, rngOf(seed * 7)), rows = [...Map.groupBy(items.filter((i) => i.kind !== "coin"), (i) => i.s)].sort((a, b) => a[0] - b[0]);
    for (const [s, row] of rows) if (row.some((i) => i.kind === "ice")) { const coin = items.find((i) => i.kind === "coin" && i.s === s); assert.deepEqual([...row.map((i) => i.lane), coin.lane].sort(), [-1, 0, 1]); assert.ok(row.some((i) => i.kind === "game")); }
    for (let i = 1; i < rows.length; i++) assert.ok(rows[i][0] - rows[i - 1][0] >= 15);
    assert.equal(items.filter((i) => i.kind === "green").length, 2);
  }
});

test("Tren: saltar evita todos los obstáculos; no saltar cuesta, pero siempre se llega", () => {
  for (const leg of [0, 1, 2, 3, 4]) for (const dt of [1 / 60, 1 / 20]) for (const calm of [0, 1]) {
    const good = ride("salta", { leg, dt, calm }), still = ride("quieto", { leg, dt, calm });
    assert.equal(good.count("crash"), 0, `${leg} ${dt}`); assert.equal(good.r.flight, null); assert.ok(good.t > 20 && good.t < 36, `${good.t}`);
    assert.ok(still.t < 40 && (still.r.flight || still.count("crash") + still.count("shield") > 0));
  }
});

test("Tren: lo que viene se ve con tiempo de moverse, también en las curvas y en un teléfono de pie, y los botones no tapan el vagón", () => {
  for (const aspect of [0.46, 1.7]) for (const fly of [false, true]) for (const players of [1, 4]) {
    const leads = [];
    for (const leg of [0, 1, 2, 3, 4]) {
      const r = new Ride(new Rail(0.5, leg), players, rngOf(5 + leg)), cam = new PerspectiveCamera(60, aspect, 0.1, 300), look = new Vector3(), seen = new Map(), dt = 1 / 30; let t = 0, first = true, { items } = r;
      const on = (s, side, lift) => { const f = r.at(s); return f.p.clone().addScaledVector(f.right, side).addScaledVector(f.up, lift).project(cam); };
      while (!r.done && r.s < r.track.length - 26) {
        t += dt; drivers[fly ? "vuela" : "salta"](r); r.step(dt); if (r.items !== items) { items = r.items; seen.clear(); }
        const shot = rideShot(r, players, aspect), k = first ? 1 : 1 - Math.exp(-dt * 9); cam.position.lerp(shot.eye, k); look.lerp(shot.look, k); cam.up.lerp(shot.up, first ? 1 : dt * 4).normalize(); cam.fov += (shot.fov - cam.fov) * (first ? 1 : dt * 4); first = false;
        cam.updateProjectionMatrix(); cam.lookAt(look); cam.updateMatrixWorld();
        assert.ok(!(Math.abs(cam.position.x) < 7.4 && Math.abs(cam.position.z) < 6 && cam.position.y < 23), `cámara dentro de la torre ${leg}`);
        if (!r.flight && r.s > 12) { const car = on(r.s, r.lane * 1.45, 0.8 + r.y); assert.ok(Math.abs(car.x) < 0.8 && car.y > (aspect < 1 ? -0.55 : -0.75) && car.y < 0.6, `vagón ${leg} ${aspect} ${car.x.toFixed(2)},${car.y.toFixed(2)}`); }
        for (const i of r.items) {
          if (i.s < r.s || i.s > r.s + 62 || i.told) continue; const p = on(i.s, r.flight ? i.lane : i.lane * 1.45, 0.85 + i.high), out = Math.abs(p.x) > 0.95 || Math.abs(p.y) > 0.9 || p.z > 1;
          if (out && i.s - r.s > r.v * 0.3) seen.delete(i); else if (!out && !seen.has(i)) seen.set(i, t);
          if (i.s - r.s <= r.v * dt + 0.01) { i.told = true; if (!!r.flight === fly) leads.push(seen.has(i) ? t - seen.get(i) : 0); }
        }
      }
    }
    leads.sort((a, b) => a - b); const at = (k) => leads[Math.floor(leads.length * k)];
    assert.ok(at(0.08) >= 1.2 && at(0.5) >= 1.9, `${aspect} ${fly ? "vuelo" : "vía"} ${players}: ${at(0.08).toFixed(2)} ${at(0.5).toFixed(2)}`);
  }
});

test("Tren: en la espiral final ninguna vuelta va encima de otra hasta la recta de llegada, así la vía se dibuja entera hasta la meta", () => {
  for (const leg of [0, 1, 2, 3, 4]) for (const calm of [0, 0.5, 1]) {
    const rail = new Rail(calm, leg), dots = Array.from({ length: Math.floor(rail.length) }, (_, s) => rail.at(s).p);
    for (let i = Math.floor(rail.length * 0.62); i < dots.length - 26; i++) for (let j = 0; j < dots.length - 26; j++) { if (Math.abs(i - j) < 12 || j < rail.length * 0.4) continue; const far = Math.hypot(dots[i].x - dots[j].x, dots[i].z - dots[j].z); assert.ok(far > 2.4, `subida ${leg}, ${calm}: ${i} y ${j} a ${far.toFixed(1)}`); }
  }
});

test("Tren: la moneda verde hace volar alrededor de la torre, sin chocar, hasta el piso siguiente", () => {
  for (const leg of [0, 1, 2, 3, 4]) for (const calm of [0, 0.5, 1]) {
    const { r, count, t } = ride("vuela", { leg, calm, players: 4 });
    assert.equal(count("green"), 1); assert.ok(count("ring") >= 2 && count("coin") > 12, `${count("ring")} ${count("coin")}`); assert.ok(r.flight && r.score.filter((p) => p.flew).length === 1); assert.ok(t > 18 && t < 38, `${t}`);
    const rail = new Rail(calm, leg), end = rail.at(rail.length).p;
    for (const { s: from } of new Ride(rail, 1, rngOf(3)).items.filter((i) => i.kind === "green")) {
      const f = flightFrom(rail, from + 0.5), c = f.check(), land = f.at(f.length).p; let turn = 0;
      assert.equal(c.insideTower, 0); assert.ok(c.street > 0.5 && c.plaza > 0.5 && c.radius > 1.7, `${leg} ${calm} ${from / rail.length} ${JSON.stringify(c)}`);
      for (let s = 1; s < f.length; s++) { const a = f.at(s - 1).p, b = f.at(s).p; turn += Math.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z); }
      assert.ok(Math.abs(turn) > Math.PI * 2, "da al menos una vuelta"); assert.ok(Math.abs(land.y - end.y) < 0.1 && Math.abs(land.x) < 7);
    }
  }
});

test("Tren: en el aire el avión se aleja de la torre, da piruetas solo en los aros y sus alas nunca tocan el edificio", () => {
  for (const leg of [0, 1, 2, 3, 4]) for (const [x, y] of [[1, 1], [-1, -1], [1, -1], [-1, 1], [0, 0]]) for (const at of [0, 1]) {
    const r = new Ride(new Rail(0.5, leg), 4, rngOf(8 + at)), seen = new Set(); let t = 0, far = 0;
    while (!r.done) {
      assert.ok((t += 1 / 60) < 45); if (!r.flight) drivers.vuela(r); else { r.stick.x = x; r.stick.y = y; }
      for (const e of r.step(1 / 60)) seen.add(e.type);
      if (!r.flight) continue;
      far = Math.max(far, r.x * r.out); const f = r.at(r.s), p = f.p.clone().addScaledVector(f.right, r.x).addScaledVector(f.up, r.y); assert.ok(p.y > 0.3 - (p.z > 6 ? 5.2 : 0));
      if (r.s < 14) continue;
      // Puntas de las dos alas y centro, contra la torre con cornisas y balcones.
      for (const side of [-wing, 0, wing]) { const w = p.clone().addScaledVector(f.right, side); assert.ok(!(Math.abs(w.x) < 8.4 && w.z > -6.4 && w.z < (Math.abs(w.x) < 5 ? 7.8 : 6.4) && w.y < 24.5), `${leg} ${x},${y} ala ${side} en ${w.toArray().map((n) => n.toFixed(1))} s=${r.s.toFixed(0)}/${r.flight.length.toFixed(0)}`); }
    }
    assert.ok(Math.abs(r.x) < 0.3 && Math.abs(r.y) < 0.3); if (x * r.out > 0) assert.ok(far > 9, `${far}`);
  }
  const { count } = ride("vuela"); assert.ok(count("ring") >= 2); assert.equal(count("ring"), count("loop"));
});

test("Tren: sin tocar nada el avión entra a todos los aros, da la vuelta en cada uno y aterriza despacio antes de bajar a todos", () => {
  for (const leg of [0, 1, 2, 3, 4]) for (const calm of [0, 0.5, 1]) for (const dt of [1 / 60, 1 / 20]) for (let seed = 1; seed < 6; seed++) for (const hold of [0, 1, -1]) {
    const r = new Ride(new Rail(calm, leg), 2, rngOf(seed)), seen = []; let t = 0, rings = 0, parked = 0;
    while (!r.done) { assert.ok((t += dt) < 50); if (!r.flight) drivers.vuela(r); else { r.stick.x = hold; rings ||= r.items.filter((i) => i.kind === "ring").length; } if (r.park) parked += dt; seen.push(...r.step(dt).map((e) => e.type)); }
    const n = (type) => seen.filter((e) => e === type).length;
    assert.ok(rings >= 2 && n("ring") === rings && n("loop") === rings, `${leg} ${calm} ${dt} ${hold}: ${n("ring")}/${rings} aros, ${n("loop")} vueltas`);
    assert.ok(n("touch") === 1 && n("park") === 1 && seen.indexOf("touch") < seen.indexOf("park") && parked > 2);
  }
});
test("Canastas: el globo nunca cae antes del rayo, en ninguna ronda ni a cualquier velocidad", () => {
  for (const mode of ["kids", "teens", "adults"]) for (const dt of [1 / 60, 1 / 20]) for (let seed = 1; seed < 20; seed++) {
    const p = new LookoutPlay("spread", { vault: 40, cost: 0, mode, rng: rngOf(seed) }); let round = -1, ray = 0, falls = 0;
    while (!p.done) {
      lookouts.habil(p); const load = [...p.load], hit = p.hit; p.step(dt);
      if (p.round !== round) { round = p.round; ray = 0; }
      if (p.act4 === "storm" && p.bolting) { ray += dt; assert.equal(p.dropped, false); assert.deepEqual(p.load, load, "los huevos siguen hasta que cae"); }
      if (p.act4 === "storm" && p.dropped && hit >= 0) { assert.ok(ray > 0.3, `rayo visible: ${ray}`); falls += 1; }
      if (p.act4 === "fill") assert.equal(p.dropped, false);
    }
    assert.ok(falls > 0);
  }
});
test("Ola: hay noticias a los dos lados, avisan antes de empujar y la tabla se mece siempre", () => {
  const sides = new Set();
  for (let seed = 1; seed < 12; seed++) {
    const p = new LookoutPlay("surf", { vault: 40, cost: 0, mode: "kids", rng: rngOf(seed) }); let warned = 0, count = 0, low = 0, high = 0;
    while (!p.done) { lookouts.habil(p); p.step(1 / 60); if (p.gust && !p.blowing) warned += 1 / 60; if (p.blowing) { if (warned) { assert.ok(warned > 0.6); count += 1; warned = 0; sides.add(p.gust); } assert.match(p.cue, /^noticia/); } low = Math.min(low, p.force); high = Math.max(high, p.force); }
    assert.ok(count >= 4, `${count} noticias`); assert.ok(low < -2.5 && high > 2.5, `${low} ${high}`);
  }
  assert.equal(sides.size, 2);
});
test("Ruta del adulto: cada dato tiene fuente oficial y fecha, y nada nombra bancos ni montos", () => {
  assert.deepEqual(countries.map((c) => c.id), ["co", "mx", "pe", "cl", "ar", "br", "us", "ca", "es"]);
  const official = /(\.gov|\.gob|\.gov\.br|\.gob\.[a-z]{2}|\.gov\.[a-z]{2}|bcn\.cl|cmfchile\.cl|canada\.ca|cdic\.ca|ciro\.ca|osc\.ca|bde\.es|boe\.es|cnmv\.es|tesoro\.es|fsd\.org\.pe|finra\.org|tesourodireto\.com\.br)$/;
  for (const c of countries) {
    assert.ok(c.regulators.length && c.products.length >= 2, c.id);
    for (const url of [...c.regulators.map((r) => r.url), ...c.products.flatMap((p) => [p.source.url, ...(p.rule?.source ? [p.rule.source.url] : [])]), c.cover.source.url]) { const u = new URL(url); assert.equal(u.protocol, "https:"); assert.match(u.hostname, official, url); }
    assert.ok(c.cover.text.es && c.cover.text.en && /^\d{4}-\d{2}-\d{2}$/.test(c.cover.source.date)); assert.ok(c.products.length >= 5, `${c.id}: pocas opciones`);
    for (const p of c.products) { if (p.rule?.source) assert.match(p.rule.source.date, /^\d{4}-\d{2}-\d{2}$/); assert.match(p.source.date, /^\d{4}-\d{2}-\d{2}$/); assert.ok(p.source.title && ["page", "search"].includes(p.source.check)); assert.ok("who" in p && "age" in p && "docs" in p); for (const x of [p.name, p.who, p.age, p.docs, p.note, p.rule?.text, c.cover.text]) if (x) { assert.ok(x.es && x.en); assert.doesNotMatch(x.es + x.en, /\$|€|US ?D|Bancolombia|Santander|BBVA|Banamex|Itaú|Caixa|Nubank|Fidelity|Schwab/); } }
    for (const a of audiences) { const own = c.products.filter((p) => !p.for || p.for.includes(a.id)); assert.equal(new Set(own.map((p) => p.kind)).size, own.length, `${c.id} ${a.id} repite`); assert.ok(own.length >= 4); }
  }
  assert.match(routeNotice.es, /no asesoría financiera, legal ni tributaria/);
});
const { goals, badges } = data;
test("Ruta del adulto: cambia con la meta y la persona, sin repetir ni inventar opciones", () => {
  for (const c of countries) {
    const seen = new Set();
    for (const g of goals) for (const a of audiences) { const r = routeFor(c.id, g.id, a.id, Object.keys(badges)), kinds = r.steps.map((p) => p.kind); seen.add(kinds.join(">"));
      assert.equal(kinds[0], "save", "primero el colchón"); assert.ok(kinds.length >= 2 && kinds.length <= 4); assert.equal(new Set(kinds).size, kinds.length);
      // Ninguna opción del país se pierde: o es un paso, o está en «otras», salvo las que no son para esa persona.
      for (const p of c.products) assert.equal([...r.steps, ...r.others].filter((x) => x.name.es === p.name.es).length, !p.for || p.for.includes(a.id) ? 1 : 0, `${c.id} ${p.kind}`);
      for (const k of r.missing) assert.ok(!c.products.some((p) => p.kind === k && (!p.for || p.for.includes(a.id))));
      for (const k of kinds) assert.ok(guide[k].risk <= goalPlans[g.id].top, `${c.id} ${g.id}: ${k} arriesga demasiado para esa meta`); }
    assert.ok(seen.size >= 5, `${c.id}: solo ${seen.size} rutas`);
  }
  for (const g of goals) for (const l of ["es", "en"]) assert.ok(goalPlans[g.id].say[l] && goalPlans[g.id].when[l]);
  assert.equal(new Set(goals.map((g) => goalPlans[g.id].say.es)).size, goals.length); assert.deepEqual(routeFor("xx", "futuro").steps, []);
});

// ---------- Niveles, comodín y gran final ----------
test("Niveles: cada uno corre más rápido y pide más dinero por estrella; hay opciones solo de adultos", () => {
  const { pace, rigor } = data; assert.ok(pace.kids < pace.teens && pace.teens < pace.adults && rigor.kids < rigor.teens && rigor.teens < rigor.adults);
  for (const kind of Object.keys(data.starAt)) { const [k, t, a] = ["kids", "teens", "adults"].map((m) => game.starsNeed(kind, m)); assert.ok(k[1] <= t[1] && t[1] <= a[1]); }
  const grown = new Set([...data.boatsBad, ...data.boatsGood].filter((w) => w.adults).map((w) => w.id)); assert.ok(grown.size >= 4);
  for (const mode of ["kids", "teens"]) for (let seed = 1; seed < 20; seed++) { const p = new LookoutPlay("beam", { vault: 60, cost: 0, mode, rng: rngOf(seed) }); while (!p.done) { for (const t of p.things) assert.ok(!grown.has(t.item), mode); p.step(1 / 30); } }
});
test("Niveles: en los tres un buen jugador puede sacar 3 estrellas en cada reto", () => {
  everyone.forEach((kinds, at) => { const [play] = players[at]; for (const kind of kinds) for (const mode of ["kids", "teens", "adults"]) { let best = 0; for (let seed = 1; seed <= 16 && best < 3; seed++) for (const bot of ["habil", "novato"]) best = Math.max(best, game.starsOf(kind, play(kind, bot, { vault: 40, mode, seed: seed * 13 }).result, mode)); assert.ok(best >= 3, `${kind} ${mode}: ${best}`); } });
});
test("Llave: pasa dos veces en medio de las monedas, se gana al atraparla o con tres estrellas, nadie la regala, sirve una vez en cualquier reto de los pisos 1 a 4 y descuenta puntos", () => {
  const rail = new Rail(0.5, 1);
  for (let seed = 1; seed < 30; seed++) { const all = layItems(rail, rngOf(seed), true), has = all.filter((i) => i.kind === "key"); assert.equal(has.length, 2); for (const k of has) { assert.equal(k.high, 0); assert.ok(!all.some((i) => i !== k && i.s === k.s && i.lane === k.lane)); assert.equal(all.filter((i) => i.kind === "coin" && i.lane === k.lane && Math.abs(i.s - k.s) === 1.5).length, 2); } assert.equal(layItems(rail, rngOf(seed)).filter((i) => i.kind === "key").length, 0); }
  for (const how of ["salta", "vuela"]) for (const leg of [0, 1, 2, 3]) {
    let got = 0; for (let seed = 1; seed < 9; seed++) { const r = new Ride(new Rail(0.5, leg), 1, rngOf(seed * 31), true); let guard = 0;
      while (!r.done && guard++ < 4000) { drivers[how](r); const key = r.items.find((i) => i.kind === "key" && !i.taken && i.s > r.s && i.s < r.s + 26); if (key) { if (r.flight) { r.stick.x = Math.max(-1, Math.min(1, key.lane - r.x)); r.stick.y = Math.max(-1, Math.min(1, key.high - r.y)); } else if (key.s < r.s + 14) r.aim = key.lane; } r.step(1 / 60); }
      if (r.score[0].key) got++; }
    assert.ok(got >= 6, `${how} ${leg}: ${got} de 8`); if (process.env.BALANCE) console.log("llave", how, leg, got);
  }
  const t = { ...floor("habil", 2), pass: "none" }, found = game.finishRide(game.startRide(t), [{ coins: 1, treats: 0, key: true }, { coins: 0, treats: 0 }]); assert.equal(found.pass, "held");
  const market = game.nextFloor(found); assert.equal(game.canPass(market), true); assert.equal(game.canPass(game.nextFloor(game.finishRide(game.startRide(t), []))), false, "si no la toma, no la tiene");
  assert.equal(game.finishRide(game.startRide({ ...t, pass: "used" }), []).pass, "used");
  for (const f of [1, 2, 3, 4]) for (const w of [1, 2, 3]) { const direct = game.towerAt("kids", picks(1), f, w); assert.equal(game.canPass(direct), false, `enlace ${f}-${w}`); assert.equal(game.restore(JSON.stringify(direct)).pass, "none"); assert.equal(game.canPass({ ...direct, pass: "held" }), true); }
  // Un reto perfecto la gana; uno saltado, no. En la última jugada del piso 4 ya no serviría.
  const great = { vault: 60, treats: 0, missed: [], wrong: [], won: true, fixed: 99, sold: 99, earned: 60, lost: 0, interest: 60 };
  for (const f of [0, 1, 2, 3, 4]) for (const w of [1, 2, 3]) { const at = game.towerAt("kids", picks(1), f, w), kind = game.kindOf(at); if (game.starsOf(kind, great, "kids") !== 3) continue; assert.equal(game.finishPlay(at, great).pass, f === 4 && w === 3 ? "none" : "held", `${f}-${w}`); assert.equal(game.finishPlay(at, { ...great, skipped: true }).pass, "none"); assert.equal(game.finishPlay({ ...at, pass: "used" }, great).pass, "used"); }
  // También a mitad de piso: lo ya jugado se conserva.
  const half = { ...structuredClone(market), week: 3, turn: 1 }; half.players[0].tally[1] = 5; assert.equal(game.canPass(half), true); const jumped = game.usePass(half); assert.equal(jumped.phase, "ready"); assert.equal(jumped.players[0].tally[1], 5); assert.equal(jumped.turn, 0);
  const lifted = game.usePass(market); assert.equal(lifted.pass, "used"); assert.equal(lifted.phase, "ready"); assert.equal(game.usePass(lifted), lifted);
  lifted.players.forEach((p, i) => { assert.equal(p.purse, data.purseGoal); assert.equal(p.tally[1], 0); assert.deepEqual(game.badgesOf(p, 1), []); assert.ok(game.badgesOf(p, 0).length); const full = game.pointsOf(market.players[i]).total; assert.equal(game.pointsOf(p).key, Math.min(full, data.keyCost)); assert.equal(game.pointsOf(p).total, Math.max(0, full - data.keyCost)); });
  const up = game.nextFloor(game.finishRide(game.startRide(lifted), [{ coins: 0, treats: 0, key: true }])); assert.equal(up.floor, 2); assert.equal(up.pass, "used"); assert.equal(game.canPass(up), false);
  for (const f of [0, 5]) assert.equal(game.canPass({ ...game.towerAt("kids", picks(1), f, 1), pass: "held" }), false, "sótano y azotea se ganan jugando");
  assert.deepEqual(game.restore(JSON.stringify(lifted)), lifted);
});
test("Tubo: jóvenes y adultos bajan un piso si quedan cortos de estrellas, una sola vez por piso, y nada se cuenta dos veces", () => {
  const zero = (t) => { const r = { vault: game.moneyOf(t, t.players[t.turn]), treats: 0, missed: [], wrong: [], won: false, fixed: 0, earned: 0, lost: 0 }; return game.finishPlay(t, r, rngOf(3)); };
  const good = (t) => { const v = game.moneyOf(t, t.players[t.turn]); return game.finishPlay(t, { vault: v + 60, treats: 0, missed: [], wrong: [], won: true, fixed: 99, sold: 99, earned: 60, lost: 0 }, rngOf(3)); };
  const play = (t, how) => { while (t.phase === "play") t = how(t); return t; }, ride = (t, coins) => game.nextFloor(game.finishRide(game.startRide(t), t.players.map(() => ({ coins, treats: 0 }))));
  // Los niños nunca caen, ni nadie desde el sótano.
  for (let f = 0; f < 6; f++) assert.equal(play(game.towerAt("kids", picks(2), f), zero).phase, "ready"); assert.equal(play(game.towerAt("adults", picks(1), 0), zero).phase, "ready");
  for (const mode of ["teens", "adults"]) for (const n of [1, 3]) for (const f of [1, 2, 3, 4, 5]) {
    const lost = play(game.towerAt(mode, picks(n), f), zero); assert.equal(lost.phase, "fall"); const down = game.fallFloor(lost); assert.equal(down.floor, f - 1); assert.equal(down.phase, "play"); assert.equal(down.week, 1); assert.deepEqual(down.falls, [f]);
    assert.equal(down.players.length, n); assert.equal(game.moneyOf(down, down.players[0]), data.wallets[f - 1]?.start ?? 0); assert.deepEqual(game.restore(JSON.stringify(lost)), down, "cerrar a mitad del tubo no lo evita"); assert.deepEqual(game.restore(JSON.stringify(down)), down);
    assert.equal(play({ ...game.towerAt(mode, picks(n), f), falls: [f] }, zero).phase, "ready", "la segunda vez se abre"); assert.equal(game.fallFloor(down), down);
  }
  // Con tres estrellas por jugador basta.
  assert.equal(play(good(game.towerAt("adults", picks(1), 2)), zero).phase, "ready");
  // Récord: caer y repetir da lo mismo que haberlo jugado bien a la primera, sin sumar dos veces dinero, estrellas ni viajes.
  const base = ride(play(game.newTower("adults", picks(1)), good), 20), once = ride(play(base, good), 25), clean = play(once, good), again = play(ride(play(game.fallFloor(play(once, zero)), good), 25), good);
  assert.deepEqual(game.pointsOf(again.players[0]), game.pointsOf(clean.players[0])); assert.equal(game.starsTotal(again.players[0]), 27); assert.equal(again.players[0].railCoins, 45);
  // La llave ya gastada en el piso repetido sigue costando, y ese piso vuelve a dar logros.
  const keyed = game.fallFloor(play(ride(game.usePass({ ...base, pass: "held" }), 0), zero)); assert.equal(keyed.pass, "used"); assert.ok(game.pointsOf(keyed.players[0]).key > 0); assert.ok(game.badgesOf(play(keyed, good).players[0], 1).length);
  // Quien pierde siempre también llega al final: a lo sumo una caída por piso.
  let t = game.newTower("adults", picks(2)), rounds = 0; while (!(t.floor === 5 && t.phase === "ready")) { assert.ok(++rounds < 40, "la torre da vueltas"); t = play(t, zero); t = t.phase === "fall" ? game.fallFloor(t) : t.floor === 5 ? t : ride(t, 0); } assert.equal(t.falls.length, 5);
});
test("Tubo: quien juega con ganas no cae; quien se queda quieto, sí", () => {
  const at = [null, [marketKinds, shop, shoppers], [shopKinds, work, workers], [bankKinds, deposit, tellers], [viewKinds, watch, lookouts], [gardenKinds, tend, gardeners]];
  for (let f = 1; f < 6; f++) for (const bot of Object.keys(at[f][2])) for (const mode of ["teens", "adults"]) {
    let falls = 0; for (let seed = 1; seed <= 6; seed++) { let t = game.towerAt(mode, picks(1), f); while (t.phase === "play") t = game.finishPlay(t, at[f][1](game.kindOf(t), bot, { vault: game.moneyOf(t, t.players[0]), mode, seed: seed * 71 + t.week }).result, rngOf(seed)); falls += t.phase === "fall" ? 1 : 0; }
    if (process.env.BALANCE) console.log("tubo", f, bot, mode, falls + "/6"); if (bot === "habil") assert.equal(falls, 0, `piso ${f} ${mode}`); if (bot === "quieto") assert.equal(falls, 6, `piso ${f} ${mode}`);
  }
});
test("Gran final: el récord suma toda la torre y cada parte cuadra", () => {
  const t = run5("habil", 2), end = game.finishRide(game.startRide(t), []);
  for (const p of end.players) { const x = game.pointsOf(p); assert.equal(x.total, x.money + x.stars + x.ride - x.key); assert.equal(x.stars, game.starsTotal(p) * 100); assert.equal(p.tally.length, 6); assert.ok(p.tally.every((n) => n >= 0 && n <= 9)); assert.ok(game.starsTotal(p) <= data.topStars); }
  const at = (n) => game.rankOf({ tally: [n, 0, 0, 0, 0, 0] }).name.es; assert.deepEqual([0, 20, 35, 54].map(at), data.ranks.map((r) => r.name.es));
  assert.deepEqual(game.weakest([{ tally: [9, 2, 9, 1, 9, 3] }]), [3, 1, 5]); assert.ok(!game.bestOf(run5("quieto").players[0]).includes("repone"));
  for (const s of data.studies) for (const x of [s.topic, s.kids, s.teens, s.adults, s.page]) assert.ok(x.es && x.en); assert.equal(data.studies.length, 6);
});
test("Puntaje: una torre casi perfecta ronda la cifra que se muestra, y el ascensor paga más que un viaje normal", () => {
  const trips = []; for (let leg = 0; leg < 5; leg++) for (let seed = 1; seed < 9; seed++) { const r = new Ride(new Rail(0.5, leg), 1, rngOf(seed * 31)); let guard = 0; while (!r.done && guard++ < 6000) { drivers.quieto(r); r.step(1 / 60); } trips.push(r.score[0].coins); }
  trips.sort((a, b) => a - b); assert.ok(data.liftPay > trips[trips.length >> 1], `viaje normal ${trips[trips.length >> 1]}`);
  for (const mode of ["kids", "teens", "adults"]) {
    let money = 0; everyone.forEach((kinds, at) => { const [play] = players[at]; for (const kind of kinds) { let best = 0; for (let seed = 1; seed <= 12; seed++) for (const bot of ["habil", "novato"]) best = Math.max(best, game.netOf(play(kind, bot, { vault: 40, mode, seed: seed * 13 }).result)); money += best; } });
    const top = money * data.pointsFor.money + data.topStars * data.pointsFor.star + 5 * data.liftPay * data.pointsFor.ride; if (process.env.BALANCE) console.log("puntaje", mode, money, top); assert.ok(Math.abs(top / data.perfect[mode] - 1) < 0.05, `${mode}: ${top}`);
  }
});
test("Clasificación: separa niveles, ordena, guarda diez y no guarda nada personal", () => {
  let list = []; for (let i = 0; i < 13; i++) { const t = game.sampleEnd(i % 2 ? "kids" : "adults", picks(1)); t.players[0].won = i * 5; list = game.addMarks(list, t); } for (let i = 0; i < 12; i++) list = game.addMarks(list, game.sampleEnd("kids", picks(1)));
  const kids = list.filter((m) => m.mode === "kids"); assert.equal(kids.length, 10); assert.ok(kids.every((m, i) => !i || kids[i - 1].points >= m.points)); assert.equal(list.filter((m) => m.mode === "adults").length, 7);
  for (const m of list) assert.deepEqual(Object.keys(m).sort(), ["avatar", "mode", "points", "stars"]);
  assert.deepEqual(game.readRanking(JSON.stringify(list)), list); for (const bad of [null, "x", "{}", '[{"avatar":"zz"}]', '[null]']) assert.deepEqual(game.readRanking(bad), []);
});

test("si el teléfono corta el 3D, el juego lo rearma y no guarda en memoria los pisos ya visitados", () => {
  const read = (f) => readFileSync(new URL("../app/prototipos/arkez-integrado/" + f, import.meta.url), "utf8"), scene = read("family-tower-scene.ts"), page = read("family-tower.tsx");
  assert.match(scene, /webglcontextlost/); assert.match(scene, /this\.drop\(hall\.group\)/); assert.match(page, /onLost: revive/); assert.match(page, /<canvas key=\{round\}/);
  // La leyenda va en la tarjeta de salida, nunca encima de la pista.
  const ride = page.slice(page.indexOf('className="tw-ride-top"'), page.indexOf('className="tw-ride-pads"')); assert.doesNotMatch(ride, /tw-legend|<li/);
});

test("Repetir: sin límite, salvo por créditos, que es una vez por reto y jugador", () => {
  const picks = [{ avatar: "zorro", goal: "cercano" }, { avatar: "panda", goal: "viaje" }], t = game.newTower("adults", picks), done = { vault: 5, treats: 0, missed: [], wrong: [], won: true, fixed: 3, earned: 5, lost: 0 };
  assert.ok(game.canRepeat(t, true)); const second = game.repeatPlay(t);
  assert.equal(second.players[0].vault, 0); assert.equal(second.again, "0-1-0-0"); assert.ok(!game.canRepeat(second, true)); assert.ok(game.canRepeat(second, false));
  const next = game.finishPlay(second, done, () => 0.5); assert.equal(next.turn, 1); assert.ok(game.canRepeat(next, true));
  // Cerrar y volver a entrar no devuelve la repetición, y caer por el tubo sí da un reto nuevo.
  assert.ok(!game.canRepeat(game.restore(JSON.stringify(second)), true)); assert.ok(game.canRepeat({ ...second, falls: [1] }, true));
});
test("Ascensor: sube sin saltos, flota arriba y paga completo antes de abrir las puertas", () => {
  let last = climbAt(0), top = 0; for (let k = 0.002; k <= 1; k += 0.002) { const y = climbAt(k); assert.ok(Math.abs(y - last) < 0.8, `salto en ${k}: ${y - last}`); last = y; top = Math.max(top, y); }
  assert.ok(top >= launch.height && climbAt(1) < launch.height); assert.equal(earnedAt(launch.fall, data.liftPay), data.liftPay); assert.equal(earnedAt(0, data.liftPay), 0);
  const seen = signTimes.map((k) => earnedAt(k, data.liftPay)); assert.ok(seen.every((v, i) => v > (seen[i - 1] ?? 0)), String(seen)); assert.ok(signTimes.every((k) => climbAt(k) + 4.4 < launch.height));
});
