// Simulación de los tres retos de El Taller. Pura, igual que family-tower-play.ts: sin 3D ni pantalla.
// Aquí «vault» es la caja del negocio.
import { bills, guests, tricks } from "./family-tower-data.ts";
import { makePlay as makeMarketPlay } from "./family-tower-market.ts";
import { clamp, Play, type PlayKind, type PlayResult, type Thing } from "./family-tower-play.ts";

export const shop = { spoil: 2, price: 3, drink: 1, bill: 3, late: 2, spill: 1 };
export const belts = [-2.6, 0, 2.6];
export const lanes = [-3.9, -1.3, 1.3, 3.9];
/** Dónde golpea el sello, delante del jugador. */
export const stampZ = -1.5;
const near = (list: readonly number[], x: number) => list.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a);

export class WorkPlay extends Play {
  /** Inclinación del taller en la tormenta: -1 a 1. */
  tilt = 0; clear = false; sold = 0;
  private row = 0; private rest = 0; private swing = 0; private spillAt = 0; private lastX = 0; private bag: string[] = [];

  constructor(kind: PlayKind, opts: ConstructorParameters<typeof Play>[1]) { super(kind, opts); this.next = kind === "storm" ? 1.2 : 0.4; }

  protected override run(dt: number) {
    this.rest = Math.max(0, this.rest - dt);
    if (this.kind === "belt") this.belt(dt); else if (this.kind === "serve") this.serve(dt); else this.storm(dt);
  }

  // ---------- Fábrica de limonada: sellar a tiempo ----------
  private belt(dt: number) {
    const { rng, mode, calm } = this.opts, teens = mode === "teens";
    this.speed = (calm ? 2.6 : teens ? 3.7 : 3) + Math.min(1.2, this.time * 0.05);
    while (this.next <= this.time && this.time < 23) {
      // Nunca dos veces seguidas en la misma banda, ni dos bandas lejanas de golpe.
      const options = belts.filter((b) => b !== this.lastX && Math.abs(b - this.lastX) < 3), x = this.pick(options.length ? options : belts); this.lastX = x;
      this.add({ kind: "bottle", item: this.row > 2 && rng() < (teens ? 0.32 : 0.25) ? "rota" : "limonada", x, y: 0.95, z: -5.9 }); this.row += 1;
      this.next += Math.max(teens ? 0.62 : 0.8, (teens ? 0.95 : 1.2) - this.time * 0.02);
    }
    for (const t of this.things) if (t.kind === "bottle") {
      t.z += this.speed * dt;
      if (t.z > 0.5) { t.gone = true; if (t.item === "limonada" && !t.paid) { this.missed.push(t.item); this.combo = 0; this.say("slip", t); } }
    }
    if (this.time >= 26) this.done = true;
  }
  private stamp() {
    if (this.rest > 0) return; this.rest = 0.22;
    const x = near(belts, this.x), at = { x, y: 1, z: stampZ }, t = this.things.filter((b) => b.kind === "bottle" && !b.paid && !b.gone && b.x === x && Math.abs(b.z - stampZ) < 1).sort((a, b) => Math.abs(a.z - stampZ) - Math.abs(b.z - stampZ))[0];
    if (!t) { this.combo = 0; this.say("whiff", at); return; }
    if (t.item === "rota") { t.gone = true; this.combo = 0; this.wrong.push("rota"); this.lose(shop.spoil); this.say("spoil", at, -shop.spoil); return; }
    t.paid = true; this.fixed += 1; this.combo += 1; this.vault += 1;
    this.say("seal", at, 1, Math.abs(t.z - stampZ) < 0.42 ? "perfect" : "ok");
  }

  // ---------- Hora pico: despachar a quien sí paga ----------
  private serve(dt: number) {
    const { rng, mode, calm } = this.opts, teens = mode === "teens";
    this.speed = (calm ? 2 : teens ? 3 : 2.4) + Math.min(1.4, this.time * 0.06);
    while (this.next <= this.time && this.time < 21) {
      const free = lanes.filter((l) => !this.things.some((t) => t.kind === "guest" && t.x === l && t.z < -12)), trick = this.row > 2 && rng() < (teens ? 0.34 : 0.26) ? this.pick(tricks.filter((k) => teens || !k.teens)).id : undefined;
      this.add({ kind: "guest", item: this.pick(guests), trick, x: this.pick(free.length ? free : lanes), y: 0, z: -17 }); this.row += 1;
      this.next += Math.max(teens ? 0.75 : 0.95, (teens ? 1.15 : 1.4) - this.time * 0.025);
    }
    for (const t of this.things) {
      if (t.kind === "guest") {
        if (t.paid) { t.y = Math.abs(Math.sin(t.age * 9)) * 0.5; t.z -= 9 * dt; if (t.z < -19) t.gone = true; continue; }
        t.z += this.speed * dt;
        if (t.z < -1.4) continue;
        t.gone = true;
        if (t.trick) this.say("dodge", t, 0, t.trick); else { this.missed.push("cliente"); this.combo = 0; this.say("angry", t); }
      } else if (t.kind === "drink") {
        t.z -= 17 * dt;
        const guest = this.things.filter((g) => g.kind === "guest" && !g.paid && !g.gone && g.x === t.x && g.z >= t.z - 0.5 && g.z < -1.4).sort((a, b) => b.z - a.z)[0];
        if (guest) {
          t.gone = true; guest.paid = true; guest.age = 0;
          if (guest.trick) { this.combo = 0; this.wrong.push(guest.trick); this.say("unpaid", guest, 0, guest.trick); }
          else { this.sold += 1; this.fixed += 1; this.combo += 1; this.vault += shop.price; this.say("sold", guest, shop.price); }
        } else if (t.z < -17) { t.gone = true; this.combo = 0; this.say("waste", t, -shop.drink); }
      }
    }
    if (this.time >= 28) this.done = true;
  }
  private pour2() {
    if (this.rest > 0) return; this.rest = 0.3;
    const x = near(lanes, this.x);
    if (this.vault < shop.drink) { this.say("empty", { x, y: 1.6, z: 0 }); return; }
    this.vault -= shop.drink; this.add({ kind: "drink", item: "vaso", x, y: 1, z: -0.9 }); this.say("throw", { x, y: 1.2, z: -0.9 }, -shop.drink);
  }

  // ---------- El mal mes: equilibrio y cuentas ----------
  private storm(dt: number) {
    const { rng, mode, calm } = this.opts, teens = mode === "teens", raining = this.time < 22.5;
    if (!raining && !this.clear) { this.clear = true; this.stage = 1; this.settle(); this.say("sun", { x: 0, y: 3, z: 0 }); this.next = this.time + 0.3; }
    while (this.next <= this.time && this.time < 26.4) {
      if (!raining) { this.lob("coin", (rng() * 2 - 1) * this.half, [(rng() * 2 - 1) * 5, 8, 0], 1, 0.4); this.next += 0.62; continue; }
      const bill = this.row++ % 3 !== 2, x = (rng() < 0.5 ? -1 : 1) * (1.2 + rng() * 3);
      if (bill) {
        if (!this.bag.length) this.bag = this.deck(bills).sort(() => rng() - 0.5);
        this.add({ kind: "bill", item: this.bag.pop()!, price: shop.bill, x, y: 8, z: 0, from: [x, 8, 0], to: x, fly: 1.1, arc: 0 });
      } else this.lob("coin", (rng() * 2 - 1) * this.half, [(rng() * 2 - 1) * 4, 8, 0], 1.3, 0.4);
      this.next += Math.max(teens ? 0.9 : 1.05, (teens ? 1.25 : 1.45) - this.time * 0.01);
    }
    // Una cuenta que ya cayó se queda ahí hasta que alguien la pague.
    for (const t of this.things) if (t.kind === "bill" && t.from && t.age >= t.fly!) { t.from = undefined; t.y = 0.45; this.say("land", { x: t.x, y: 0, z: 0 }, 1); }
    // Cada cuenta sin pagar pesa; el jugador hace contrapeso con su cuerpo.
    const load = this.things.reduce((sum, t) => sum + (t.kind === "bill" && t.age >= t.fly! ? t.x * 0.09 : 0), 0) + this.x * 0.07 + (raining && !calm ? Math.sin(this.time * 0.9) * 0.16 : 0);
    this.swing += ((clamp(load, -1, 1) - this.tilt) * 7 - this.swing * 2.6) * dt;
    this.tilt = clamp(this.tilt + this.swing * dt, -1, 1);
    this.x = clamp(this.x + this.tilt * 2.2 * dt, -this.half, this.half);
    if (raining && Math.abs(this.tilt) > 0.55 && this.time > this.spillAt) {
      this.spillAt = this.time + 0.7; this.combo = 0;
      if (this.vault > 0) { this.lose(shop.spill); this.say("spill", { x: Math.sign(this.tilt) * 4, y: 0.6, z: 0 }, -shop.spill); }
    }
    if (this.time >= 28) { this.won = this.vault > 0; this.done = true; }
  }
  /** Al salir el sol se paga lo atrasado, con recargo. */
  private settle() {
    for (const t of this.things) if (t.kind === "bill" && !t.gone) { t.gone = true; this.missed.push(t.item!); this.lose(shop.bill + shop.late); this.say("late", t, -(shop.bill + shop.late), t.item); }
  }
  private pay() {
    if (this.rest > 0) return; this.rest = 0.25;
    const t = this.things.filter((b) => b.kind === "bill" && !b.gone && b.age >= b.fly! - 0.1 && Math.abs(b.x - this.x) < 1.7).sort((a, b) => Math.abs(a.x - this.x) - Math.abs(b.x - this.x))[0];
    if (!t) { this.say("whiff", { x: this.x, y: 1, z: 0 }); return; }
    if (this.vault < shop.bill) { this.say("empty", { x: this.x, y: 1.6, z: 0 }); return; }
    t.gone = true; this.lose(shop.bill); this.fixed += 1; this.combo += 1; this.say("paid", t, -shop.bill, t.item);
  }

  /** Sellar, despachar o pagar. */
  override act() {
    if (this.done) return;
    if (this.kind === "belt") this.stamp(); else if (this.kind === "serve") this.pour2(); else if (!this.clear) this.pay();
  }
  protected override touch(t: Thing) {
    if (t.kind !== "coin" || t.gone || Math.abs(t.x - this.x) > 1.15 || t.y > this.y + 2.5) return;
    t.gone = true; this.vault += 1; this.combo += 1; this.say("coin", t, 1);
  }

  override result(): PlayResult { return { ...super.result(), sold: this.sold }; }
  override skip(): PlayResult {
    const change = this.kind === "storm" ? -22 : 5;
    return { vault: Math.max(0, this.opts.vault + change), treats: 0, missed: [], wrong: [], fixed: 0, won: false, skipped: true };
  }
}
/** Un reto de cualquier piso. */
export const makePlay = (kind: PlayKind, opts: ConstructorParameters<typeof Play>[1]): Play => ["belt", "serve", "storm"].includes(kind) ? new WorkPlay(kind, opts) : makeMarketPlay(kind, opts);
