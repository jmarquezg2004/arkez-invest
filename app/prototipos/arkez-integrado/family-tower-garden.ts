// Simulación de los tres retos de La Huerta, en la azotea. Pura, igual que family-tower-play.ts: sin 3D ni pantalla.
// Aquí «vault» es la cosecha: lo que la meta ya puso a la mano, más lo que sigue sembrado.
import { bridges } from "./family-tower-data.ts";
import { makePlay as makeViewPlay } from "./family-tower-lookout.ts";
import { clamp, Play, type PlayKind, type PlayResult } from "./family-tower-play.ts";

/** Riego: materas, segundos, lo que dura el agua, lo que suma cada riego y lo que tarda cada etapa del árbol. */
export const pots = { spots: [-3.6, -1.2, 1.2, 3.6], time: 28, dry: 9, sip: 0.5, grow: 4.4, top: 3, pay: 2, wilt: 3, cut: 1 };
/** Puente: rondas, ancho del vacío, segundos para escoger y lo que paga cada resultado. */
export const span = { rounds: 4, wide: 8, think: 10, first: 18, exact: 6, over: 3, short: 2, most: 6 };
/** Cosecha: medio terreno, puestos para sembrar, ritmo de los frutos y lo que cuesta chocar con la cabra. */
export const field = { time: 34, x: 6.2, z: 4.5, speed: 5.4, spots: [-3, 0, 3].flatMap((z) => [-4.4, 0, 4.4].map((x) => ({ x, z }))), start: [0, 4, 8], near: 1.95, body: 1.36, grow: 4.5, ripe: 5, fruit: 2, seed: 3, goat: 2 };

export type Pot = { x: number; wet: number; level: number; grow: number; parched: number };
export type Plot = { x: number; z: number; tree: boolean; age: number; fruit: number; next: number };

export class GardenPlay extends Play {
  // Riego.
  readonly pots: Pot[] = []; ripe = 0; private rest = 0;
  // Puente.
  round = 0; act5: "choose" | "lay" | "run" | "end" = "choose"; plank = 1; months = 3; price = 6; place: string = bridges[0].id; left: number = span.first; laid = 0; reach = 0; result5: "exact" | "over" | "short" | "" = ""; exact = 0; private until = 0; private bag: string[] = [];
  // Cosecha.
  readonly plots: Plot[] = []; pz = 1.5; tilt = 0; facing = 0; vz = 0; seeds = 1; planted = 0; picked = 0; stun = 0;
  readonly goats: { x: number; z: number; from: number; way: number }[] = [];

  constructor(kind: PlayKind, opts: ConstructorParameters<typeof Play>[1]) {
    super(kind, opts);
    if (kind === "water") pots.spots.forEach((x, i) => this.pots.push({ x, wet: 0.35 + i * 0.12, level: 1, grow: 0, parched: 0 }));
    if (kind === "bridge") { this.bag = bridges.map((b) => b.id).sort(() => opts.rng() - 0.5); this.deal(); }
    if (kind === "field") { field.spots.forEach((s, i) => { const on = field.start.includes(i); this.plots.push({ ...s, tree: on, age: on ? 9 : 0, fruit: on ? field.fruit : 0, next: field.ripe }); }); this.x = 2.2; }
  }
  protected override fall() {}
  protected override touch() {}
  protected override goal(x: number) { return this.kind === "water" ? pots.spots.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a) : this.x; }
  protected override run(dt: number) { if (this.kind === "water") this.water(dt); else if (this.kind === "bridge") this.bridge(dt); else this.harvest(dt); }
  private get teens() { return this.opts.mode !== "kids"; }

  // ---------- Riego: poco a poco, pero seguido ----------
  private water(dt: number) {
    this.rest = Math.max(0, this.rest - dt);
    for (const p of this.pots) {
      p.wet = Math.max(0, p.wet - dt / (this.teens ? pots.dry * 0.95 : pots.dry)); const at = { x: p.x, y: 1.6, z: -1.6 };
      if (p.wet > 0) {
        p.parched = 0; p.grow += dt / pots.grow; if (p.grow < 1) continue;
        p.grow = 0;
        if (p.level < pots.top) { p.level += 1; this.say("sprout", at); }
        else { this.ripe += 1; this.fixed += 1; this.combo += 1; this.say("ripe", { ...at, y: 2.4 }, this.gain(pots.pay)); }
      } else {
        // Sin agua el árbol se encoge: hay que volver a empezar esa etapa.
        p.grow = 0; p.parched += dt; if (p.parched < pots.wilt || p.level < 2) continue;
        p.parched = 0; p.level -= 1; this.combo = 0; this.wrong.push("sequia"); this.say("wither", at, this.lose(pots.cut));
      }
    }
    if (this.time >= pots.time) { this.won = this.pots.filter((p) => p.level === pots.top).length >= 3; this.done = true; }
  }
  get mine() { return this.pots.reduce((a, b) => Math.abs(b.x - this.x) < Math.abs(a.x - this.x) ? b : a); }
  private drench() {
    if (this.rest > 0) return; this.rest = 0.3; const p = this.mine; if (Math.abs(p.x - this.x) > 0.7) return;
    const full = p.wet > 0.85; p.wet = Math.min(1, p.wet + pots.sip); this.say(full ? "whiff" : "splash", { x: p.x, y: 1, z: -1.6 });
  }

  // ---------- Puente: la meta se alcanza con aportes iguales, mes a mes ----------
  private deal() {
    const { rng, mode } = this.opts, top = mode === "adults" ? 9 : this.teens ? span.most : 5, was = this.price / this.months;
    this.months = (mode === "adults" ? 4 : 2) + Math.min(this.teens ? 3 : 2, Math.floor(rng() * 2) + (this.round > 1 ? 1 : 0)); let each = 2 + Math.floor(rng() * (top - 1)); if (each === was) each = each === top ? 2 : each + 1;
    this.price = each * this.months; this.place = this.bag[this.round % this.bag.length]; this.plank = 1; this.left = this.think; this.laid = 0; this.reach = 0; this.result5 = ""; this.act5 = "choose";
  }
  /** La primera meta da más tiempo: es para entender el juego. */
  get think() { return this.round ? span.think : span.first; }
  /** Con ayuda se ve la cuenta completa y todos los tablones: siempre en niños, y en la primera meta de los demás. */
  get help() { return !this.teens || !this.round; }
  /** Lo que suman los aportes de todos los meses. */
  get total() { return this.plank * this.months; }
  private bridge(dt: number) {
    if (this.act5 === "choose") {
      this.left = Math.max(0, this.left - dt); if (this.left > 0) return;
      // Quien no escoge no pierde: la isla se aleja y llega la siguiente.
      this.missed.push("sinplan"); this.combo = 0; this.act5 = "end"; this.until = this.time + 0.8; this.say("lost", { x: 0, y: 1, z: 0 });
    } else if (this.act5 === "lay") {
      if (this.time < this.until) return;
      this.laid += 1; this.until = this.time + 0.36; this.say("plank", { x: -span.wide / 2 + (this.laid - 0.5) * this.plank * span.wide / this.price, y: 0.2, z: 0 });
      if (this.laid === this.months) { this.act5 = "run"; this.until = this.time + 0.4; }
    } else if (this.act5 === "run") {
      if (this.time < this.until) return;
      const stop = Math.min(1, this.total / this.price); this.reach = Math.min(stop, this.reach + dt / 1.1); if (this.reach < stop) return;
      const at = { x: -span.wide / 2 + stop * span.wide, y: 1.6, z: 0 }; this.act5 = "end"; this.until = this.time + 1.7;
      if (this.total === this.price) { this.result5 = "exact"; this.exact += 1; this.fixed += 1; this.combo += 1; this.say("meet", at, this.gain(span.exact)); }
      else if (this.total > this.price) { this.result5 = "over"; this.fixed += 1; this.combo += 1; this.say("over", at, this.gain(span.over)); }
      else { this.result5 = "short"; this.combo = 0; this.wrong.push("corto"); this.say("short", at, this.lose(span.short)); }
    } else if (this.time >= this.until) {
      this.round += 1; if (this.round === span.rounds) { this.won = this.fixed >= 3; this.done = true; } else this.deal();
    }
  }

  // ---------- Cosecha: recoger frutos y volver a sembrar ----------
  private harvest(dt: number) {
    this.stun = Math.max(0, this.stun - dt);
    const norm = this.dir && this.tilt ? Math.SQRT1_2 : 1, k = Math.min(1, dt * 12), go = field.speed * norm * (this.stun > 0.9 ? 0.2 : 1);
    this.vx += (this.dir * go - this.vx) * k; this.vz += (-this.tilt * go - this.vz) * k; if (this.dir || this.tilt) this.facing = Math.atan2(this.dir, -this.tilt);
    let x = clamp(this.x + this.vx * dt, -field.x, field.x), z = clamp(this.pz + this.vz * dt, -field.z, field.z);
    // Los árboles y los huecos se rodean: el tractor resbala por el borde y nunca pasa por encima.
    for (const p of this.plots) {
      const dx = x - p.x, dz = z - p.z; if (Math.hypot(dx, dz) >= field.body) continue;
      // De frente contra un árbol se desliza hacia un lado, para no quedarse trabado.
      const slide = this.dir || this.tilt ? (Math.sign(this.vz * dx - this.vx * dz) || 1) * field.speed * 0.5 * dt / field.body : 0, a = Math.atan2(dz, dx) + slide;
      x = p.x + Math.cos(a) * field.body; z = p.z + Math.sin(a) * field.body;
    }
    this.x = this.aim = x; this.pz = z;
    for (const p of this.plots) {
      const close = Math.hypot(this.x - p.x, this.pz - p.z) < field.near, at = { x: p.x, y: 1.4, z: p.z };
      if (!p.tree) { if (close && this.seeds) { this.seeds -= 1; this.planted += 1; p.tree = true; p.age = 0; p.next = field.grow; this.say("plant", at); } continue; }
      p.age += dt; p.next -= dt; if (p.next <= 0) { p.next = field.ripe; if (p.fruit < field.fruit) { p.fruit = field.fruit; this.say("sprout", at); } }
      if (!close || !p.fruit || this.stun > 0.9) continue;
      const n = p.fruit; p.fruit = 0; p.next = field.ripe; this.fixed += n; this.combo += n; this.say("ripe", at, this.gain(n));
      // De cada tres frutos, uno se guarda como semilla.
      const was = Math.floor(this.picked / field.seed); this.picked += n; const more = Math.floor(this.picked / field.seed) - was; if (more && this.plots.some((o) => !o.tree)) this.seeds += more;
    }
    if (this.goats.length < (this.teens ? 2 : 1) && this.time > (this.goats.length ? 18 : 9)) this.goats.push({ x: this.goats.length ? field.x + 1 : -field.x - 1, z: this.goats.length ? -1.5 : 1.5, from: 0, way: this.goats.length ? -1 : 1 });
    for (const g of this.goats) {
      g.x += g.way * (this.teens ? 2.7 : 2.1) * dt; if (Math.abs(g.x) > field.x + 1.2) { g.way *= -1; g.x = Math.sign(g.x) * (field.x + 1.2); g.z = this.pick([-1.5, 1.5]); }
      if (this.stun || Math.hypot(g.x - this.x, g.z - this.pz) > 1.15) continue;
      this.stun = 1.8; this.combo = 0; this.wrong.push("cabra"); this.say("goat", { x: this.x, y: 1.4, z: this.pz }, this.lose(field.goat));
    }
    if (this.time >= field.time) { this.won = this.planted >= 4; this.done = true; }
  }

  /** Rótulo que dice qué hacer en este instante. */
  get cue(): "divide" | "riega" | "izquierda" | "derecha" | "bienregado" | "aporta" | "quita" | "pon" | "siembra" | "cosecha" | "" {
    if (this.done) return "";
    if (this.kind === "water") {
      const p = this.mine, dry = this.pots.reduce((a, b) => b.wet < a.wet ? b : a);
      return p.wet < 0.5 ? "riega" : dry.wet < 0.5 ? dry.x < p.x ? "izquierda" : "derecha" : "bienregado";
    }
    if (this.kind === "bridge") return this.act5 !== "choose" ? "" : !this.help ? "divide" : this.total < this.price ? "aporta" : this.total > this.price ? "quita" : "pon";
    return this.seeds && this.plots.some((p) => !p.tree) ? "siembra" : this.plots.some((p) => p.fruit) ? "cosecha" : "";
  }
  override nudge(side: number) { if (this.kind === "bridge" && this.act5 === "choose") { const to = clamp(this.plank + Math.sign(side), 1, this.opts.mode === "adults" ? 11 : this.teens ? 8 : span.most); if (to !== this.plank) { this.plank = to; this.say("dial", { x: -span.wide / 2, y: 1.4, z: 0 }); } } }
  override act() {
    if (this.done) return;
    if (this.kind === "water") this.drench();
    else if (this.kind === "bridge" && this.act5 === "choose" && this.think - this.left > 0.3) { this.act5 = "lay"; this.until = this.time + 0.1; }
  }
  override result(): PlayResult { return { ...super.result(), sold: this.kind === "water" ? this.pots.filter((p) => p.level === pots.top).length : this.kind === "bridge" ? this.exact : this.planted }; }
}
/** Un reto de cualquier piso. */
export const makePlay = (kind: PlayKind, opts: ConstructorParameters<typeof Play>[1]): Play => ["water", "bridge", "field"].includes(kind) ? new GardenPlay(kind, opts) : makeViewPlay(kind, opts);
