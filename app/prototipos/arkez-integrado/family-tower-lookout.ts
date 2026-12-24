// Simulación de los tres retos de El Mirador. Pura, igual que family-tower-play.ts: sin 3D ni pantalla.
// Aquí «vault» es la cartera del jugador: ahorro que ya se puede invertir.
import { boatsBad, boatsGood } from "./family-tower-data.ts";
import { makePlay as makeBankPlay } from "./family-tower-bank.ts";
import { clamp, Play, type PlayKind, type PlayResult, type Thing } from "./family-tower-play.ts";

/** Canastas en globos: puestos, huevos por ronda, lo que paga cada huevo a salvo y segundos para repartir. */
export const nests = { spots: [-2.7, 0, 2.7], rounds: 3, eggs: 6, pay: 2, first: 12, think: 9.5, high: 3.3 };
/** Ola del mercado: segundos, monedas del camino, premio por aguantar la caída y lo que cuesta soltarse. */
export const wave = { time: 28, coin: 1, held: 2, fall: 2, need: 0.12, slow: 4.4, pace: 6.3 };
/** Tabla: media tabla, medio centro verde, empuje al comienzo y después, vaivén, ráfaga, empuje máximo y velocidad del avatar. */
export const plank = { half: 2.7, green: 0.9, soft: 1.3, hard: 2, sway: 1.5, gust: 3, most: 4.1, walk: 5.7 };
/** Tormenta de las canastas: cuándo sale el rayo, cuándo cae el globo y cuánto dura todo. */
export const bolt = { strike: 1.5, fall: 1.95, end: 2.9 };
/** Noticias que sacuden la tabla: primera, cada cuánto, aviso y duración. */
export const news = { first: 6, every: 3.7, warn: 0.75, last: 1.05 };
/** Faro: carriles del mar, dónde aparecen y dónde atracan los barcos, y lo que vale cada decisión. */
export const sea = { lanes: [-4, 0, 4], from: -22, dock: -3.4, boats: 10, good: 3, bad: 2, scam: 3, shoo: 1, read: 0.35 };

type Knot = { s: number; y: number };

export class LookoutPlay extends Play {
  // Canastas.
  round = 0; load = [0, 0, 0]; hand = nests.eggs; act4: "fill" | "storm" | "hatch" = "fill"; hit = -1; left = nests.first; private until = 0; private struck = false; private fell = false; private since = 0; lostEggs = 0; tidy = 0;
  // Ola.
  readonly knots: Knot[] = []; far = 0; wobble = 0; stun = 0; held = 0; falls = 0; private clean = true; private dropping = false; private coins = 0;
  // Faro.
  lane = 1; light = 0; repelled = 0; docked = 0; private sent = 0; private when = 0.4; private order: boolean[] = []; private words: [string[], string[]] = [[], []];

  constructor(kind: PlayKind, opts: ConstructorParameters<typeof Play>[1]) {
    super(kind, opts);
    const { rng } = opts;
    if (kind === "surf") {
      // La línea sube, cae y vuelve a subir: cada ola termina más arriba que la anterior.
      let s = 0, y = 0; this.knots.push({ s, y }); s += 6; this.knots.push({ s, y });
      while (s < 260) { s += 15 + rng() * 3; y += 3.4 + rng(); this.knots.push({ s, y }); s += 10.5 + rng() * 2; y -= 2.2 + rng() * 0.9; this.knots.push({ s, y }); }
    }
    if (kind === "beam") this.order = [false, true, ...[false, false, false, false, true, true, true, true].sort(() => rng() - 0.5)];
  }
  protected override fall() {}
  protected override touch() {}
  protected override goal(x: number) { return this.kind === "spread" ? nests.spots.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a) : this.x; }
  protected override run(dt: number) { if (this.kind === "spread") this.spread(dt); else if (this.kind === "surf") this.surf(dt); else this.beam(dt); }

  // ---------- No todo en una canasta ----------
  private get eggs() { return nests.eggs + (this.opts.mode === "teens" ? 1 : 0); }
  private spread(dt: number) {
    for (const t of this.things) if (t.kind === "egg") { const k = Math.min(1, t.age / 0.5); t.y = 1.5 + (nests.high - 1.5) * k + Math.sin(k * Math.PI) * 1.1; t.z = -1.6 * k; if (k >= 1) { t.gone = true; this.say("nest", { x: t.x, y: nests.high, z: -1.6 }); } }
    if (this.act4 === "fill") {
      this.left = Math.max(0, this.left - dt);
      if (this.round === 0 && this.time < 0.05) this.hand = this.eggs;
      if (!this.hand && this.left > 0.7) this.left = 0.7;
      if (this.left > 0) return;
      // La tormenta tumba la canasta que más pesa. Si nada pesa más, cualquiera.
      const top = Math.max(...this.load); this.hit = this.pick([0, 1, 2].filter((i) => this.load[i] === top)); this.act4 = "storm"; this.since = this.time; this.struck = this.fell = false;
      this.say("cloud", { x: nests.spots[this.hit], y: 6, z: -1.6 });
    } else if (this.act4 === "storm") {
      // Primero el rayo; el globo cae después y nunca antes.
      const t = this.time - this.since;
      if (t >= bolt.strike && !this.struck) { this.struck = true; this.say("strike", { x: nests.spots[this.hit], y: nests.high + 2, z: -1.6 }, undefined, String(this.load[this.hit])); }
      if (t >= bolt.fall && !this.fell) {
        this.fell = true; const gone = this.load[this.hit], all = this.load.reduce((a, b) => a + b, 0); this.lostEggs += gone; this.load[this.hit] = 0;
        if (gone > all / 2) { this.wrong.push("canasta"); this.combo = 0; } else if (all) { this.tidy += 1; this.combo += 1; }
      }
      if (t < bolt.end) return;
      this.act4 = "hatch"; this.until = this.time + 1.7;
      this.load.forEach((n, i) => { if (n) { this.fixed += n; this.say("hatch", { x: nests.spots[i], y: nests.high + 0.6, z: -1.6 }, this.gain(n * nests.pay)); } });
    } else if (this.time >= this.until) {
      this.round += 1;
      if (this.round === nests.rounds) { this.won = this.tidy === nests.rounds; this.done = true; return; }
      this.load = [0, 0, 0]; this.hand = this.eggs; this.hit = -1; this.left = nests.think; this.act4 = "fill"; this.say("refill", { x: this.x, y: 1.4, z: 0 });
    }
  }
  /** El rayo está cayendo / el globo ya se soltó. */
  get bolting() { return this.act4 === "storm" && this.struck && !this.fell; }
  get dropped() { return this.fell && this.act4 !== "fill"; }
  private toss() {
    const i = nests.spots.findIndex((s) => Math.abs(s - this.x) < 0.7);
    if (this.act4 !== "fill" || !this.hand || i < 0) return;
    this.hand -= 1; this.load[i] += 1; this.add({ kind: "egg", x: nests.spots[i], y: 1.5, z: 0 }); this.say("toss", { x: this.x, y: 1.5, z: 0 });
  }

  // ---------- La ola del mercado ----------
  private part(s: number) { let i = 1; while (i < this.knots.length - 1 && this.knots[i].s < s) i++; return [this.knots[i - 1], this.knots[i]] as const; }
  height(s: number) { const [a, b] = this.part(Math.max(0, s)), k = clamp((s - a.s) / (b.s - a.s), 0, 1); return a.y + (b.y - a.y) * (1 - Math.cos(k * Math.PI)) / 2; }
  slope(s: number) { return (this.height(s + 0.2) - this.height(s - 0.2)) / 0.4; }
  /** Hacia dónde va el mercado: 1 en la subida, −1 en la caída. */
  get need() { const g = this.slope(this.far); return g > wave.need ? 1 : g < -wave.need ? -1 : 0; }
  private side = 0; private kick = 0; private nextNews = news.first; private newsAt = -9;
  /** Hacia dónde sopla la noticia (−1 izquierda, 1 derecha) y si ya sopla o solo avisa. */
  gust = 0; blowing = false;
  /** Fuerza que lleva al avatar: es la misma que inclina la tabla en pantalla. */
  force = 0;
  private shove() {
    const teens = this.opts.mode === "teens", calm = this.far < 34, { soft, hard, sway, gust, most } = plank;
    if (this.time >= this.nextNews && this.time < wave.time - 3.2) { this.newsAt = this.time; this.nextNews = this.time + news.every * (teens ? 0.85 : 1); this.gust = this.opts.rng() < 0.5 ? -1 : 1; this.say("news", { x: 0, y: 2, z: 0 }); }
    const t = this.time - this.newsAt; this.blowing = t >= news.warn && t < news.warn + news.last; if (t >= news.warn + news.last) this.gust = 0;
    const slope = -clamp(this.slope(this.far) / 0.28, -1, 1) * (calm ? soft : hard), rock = Math.sin(this.time * 2.6) * sway * (calm ? 0.5 : 1);
    return clamp((slope + rock + (this.blowing ? this.gust * gust : 0)) * (teens ? 1.15 : 1), -most, most);
  }
  private surf(dt: number) {
    if (this.stage === 1) { this.far += dt * 3; if (this.time >= this.over) this.done = true; return; }
    const { need } = this, teens = this.opts.mode === "teens", was = this.far, { half, walk } = plank;
    this.far += dt * (this.far < 34 ? wave.slow : wave.pace) * (teens && this.far > 34 ? 1.08 : 1);
    this.stun = Math.max(0, this.stun - dt); this.kick = Math.max(0, this.kick - dt);
    if (this.stun > 0) { this.wobble = 0; this.x = this.vx = 0; }
    else {
      // La ola empuja hacia la punta de abajo; las flechas mueven al avatar al instante y siempre le ganan.
      const push = this.force = this.shove(), go = this.dir || (this.kick ? this.side : 0);
      this.vx = go * walk + push; const to = this.x + this.vx * dt; this.x = clamp(to, -half, half);
      // Solo se cae quien se deja llevar hasta la punta: primero se tambalea y todavía puede volver.
      this.wobble = clamp(this.wobble + (Math.abs(to) >= half && Math.sign(push) === Math.sign(to) && go !== -Math.sign(to) ? 1.6 : -3) * dt, 0, 1);
      if (this.wobble >= 1) {
        this.wobble = 0; this.stun = 1.2; this.falls += 1; this.combo = 0; this.clean = false; this.wrong.push(need < 0 ? "panico" : "ola");
        this.say("wipeout", { x: this.x, y: 0, z: 0 }, this.lose(wave.fall)); this.x = 0;
      }
    }
    // Quien aguanta toda la caída recibe el premio al empezar la subida.
    if (need < 0 && !this.dropping) { this.dropping = true; this.clean = this.stun === 0; }
    // Aguantar es no dejarse arrastrar hasta la punta.
    if (Math.abs(this.x) >= plank.half - 0.05) this.clean = false;
    if (need > 0 && this.dropping) { this.dropping = false; if (this.clean && Math.abs(this.x) < plank.half * 0.75) { this.held += 1; this.combo += 1; this.say("held", { x: 0, y: 1.6, z: 0 }, this.gain(wave.held)); } }
    for (let c = this.coins; coinAt(c) <= this.far; c++) { this.coins = c + 1; if (coinAt(c) > was - 1 && !this.stun && Math.abs(this.x) <= plank.green) { this.combo += 1; this.fixed += 1; this.say("coin", { x: 0, y: 1, z: 0 }, this.gain(wave.coin)); } }
    if (this.time >= wave.time - 1.6) { this.stage = 1; this.over = this.time + 1.6; this.won = this.held >= 3 && this.falls < 2; this.say("win", { x: 0, y: 1.6, z: 0 }); }
  }
  /** Primera moneda que todavía no pasa. */
  get coin() { return this.coins; }

  // ---------- Faro contra estafas ----------
  private phrase(bad: boolean) { const i = bad ? 1 : 0; if (!this.words[i].length) this.words[i] = this.deck(bad ? boatsBad : boatsGood).sort(() => this.opts.rng() - 0.5); return this.words[i].pop()!; }
  private last = -1;
  private beam(dt: number) {
    const teens = this.opts.mode === "teens", { rng } = this.opts;
    this.light += (sea.lanes[this.lane] - this.light) * Math.min(1, dt * 11);
    if (this.sent < sea.boats && this.time >= this.when) {
      const bad = this.order[this.sent], lanes = this.sent ? [0, 1, 2].filter((l) => l !== this.last) : [1], lane = this.pick(lanes); this.last = lane; this.sent += 1;
      this.when = this.time + (this.sent < 3 ? 3.6 : teens ? 2.3 : 2.7); this.add({ kind: "boat", urgent: bad, item: this.phrase(bad), x: sea.lanes[lane], y: 0, z: sea.from, wait: 0, level: this.sent, price: (rng() - 0.5) * 2 });
    }
    const lit = this.target;
    for (const t of this.things) {
      if (t.paid) { t.z += (t.away ? -8 : 0) * dt; t.wait! += dt; if (t.wait! > 101.6) t.gone = true; continue; }
      t.z += (teens ? 2.85 : 2.5) * dt; if (t === lit && Math.abs(this.light - t.x) < 0.8) t.wait! += dt;
      if (t.z < sea.dock) continue;
      const at = { x: t.x, y: 1.6, z: t.z }, seen = t.wait! >= sea.read;
      if (t.urgent) { this.close(t, true); this.combo = 0; this.wrong.push(t.item!); this.say("scammed", at, this.lose(sea.scam), t.item); }
      else if (seen) { this.close(t, false); this.combo += 1; this.docked += 1; this.fixed += 1; this.say("dock", at, this.gain(sea.good)); }
      else { this.close(t, true); this.combo = 0; this.missed.push("barco"); this.say("lost", at); }
    }
    if (this.sent === sea.boats && !this.things.length) { this.won = this.repelled >= 4 && this.wrong.length < 2; this.done = true; }
  }
  private close(t: Thing, away: boolean) { t.paid = true; t.away = away; t.wait = 100; }
  /** El barco más cercano del carril alumbrado. */
  get target() { return this.things.filter((t) => t.kind === "boat" && !t.paid && t.x === sea.lanes[this.lane] && t.z > sea.from + 2).sort((a, b) => b.z - a.z)[0]; }
  read(t: Thing) { return t.wait! >= sea.read; }
  private horn() {
    const t = this.target; this.say("horn", { x: 0, y: 3, z: 0 }); if (!t || !this.read(t)) return;
    const at = { x: t.x, y: 1.6, z: t.z }; this.close(t, true);
    if (t.urgent) { this.repelled += 1; this.fixed += 1; this.combo += 1; this.say("repel", at, this.gain(sea.bad), t.item); }
    else { this.combo = 0; this.wrong.push("honesto"); this.say("shoo", at, this.lose(sea.shoo)); }
  }

  /** Rótulo que dice qué hacer en este instante. */
  get cue(): "reparte" | "lanza" | "tormenta" | "caida" | "subida" | "centro" | "noticiaizq" | "noticiader" | "fuera" | "bueno" | "alumbra" | "" {
    if (this.done || this.stage) return "";
    if (this.kind === "spread") return this.act4 === "storm" ? "tormenta" : this.act4 === "fill" && this.hand ? this.load.some((n) => n > 1) && this.load.some((n) => !n) ? "reparte" : "lanza" : "";
    if (this.kind === "surf") return this.stun ? "" : this.gust ? this.gust > 0 ? "noticiaizq" : "noticiader" : this.x > plank.green * 0.8 ? "caida" : this.x < -plank.green * 0.8 ? "subida" : "centro";
    const t = this.target; if (t && this.read(t)) return t.level! > 4 ? "" : t.urgent ? "fuera" : "bueno";
    return this.things.some((b) => !b.paid && b.level! < 5 && !this.read(b) && b !== t) ? "alumbra" : "";
  }
  override nudge(side: number) { if (this.kind === "surf") { this.side = Math.sign(side); this.kick = 0.16; } if (this.kind === "beam" && !this.done) { const to = clamp(this.lane + Math.sign(side), 0, 2); if (to !== this.lane) { this.lane = to; this.say("turn", { x: sea.lanes[to], y: 1, z: 0 }); } } }
  override act() { if (this.done) return; if (this.kind === "spread") this.toss(); else if (this.kind === "beam") this.horn(); }
  override result(): PlayResult { return { ...super.result(), sold: this.kind === "spread" ? this.tidy : this.kind === "surf" ? this.held : this.repelled }; }
}
/** Lugar de cada moneda sobre la línea. */
export const coinAt = (i: number) => 10 + i * 9;
/** Un reto de cualquier piso. */
export const makePlay = (kind: PlayKind, opts: ConstructorParameters<typeof Play>[1]): Play => ["spread", "surf", "beam"].includes(kind) ? new LookoutPlay(kind, opts) : makeBankPlay(kind, opts);
