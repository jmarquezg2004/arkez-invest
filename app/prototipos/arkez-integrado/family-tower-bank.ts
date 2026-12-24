// Simulación de los tres retos de El Banco. Pura, igual que family-tower-play.ts: sin 3D ni pantalla.
// Aquí «vault» es la cuenta del jugador.
import { spies } from "./family-tower-data.ts";
import { clamp, Play, type PlayKind, type PlayResult } from "./family-tower-play.ts";
import { makePlay as makeShopPlay } from "./family-tower-workshop.ts";

export const bank = { block: 2, chip: 1, fall: 2, blocksPerYear: 3, rate: 0.15, earn: 3, slip: 3, late: 1, last: 5, bag: 5, seen: 1 };
/** Torre de intereses: alto de cada bloque, ancho inicial y cuánto cuelga el globo por encima de la torre. */
export const slab = { high: 0.62, wide: 3, lift: 2.7, hang: 1 };
/** Cuerdas de las cuotas. La zona verde empieza en «green» y termina en el punto más alto del vaivén. */
export const rope = { count: 12, gap: 8.2, long: 4.2, top: 7.4, swing: 0.95, green: 0.5, net: 1.05 };
/** Cruce nocturno: dónde se recoge el ahorro, dónde se guarda y qué tan ancha es cada luz. */
export const hall = { from: -3.9, to: 3.9, near: 0.45, wide: 0.6, lamps: [-1.9, 0, 1.9] };

export type Slab = { x: number; y: number; w: number; gold: boolean };

export class BankPlay extends Play {
  // Torre de intereses.
  readonly tower: Slab[] = []; top = 0; topX = 0; wide = slab.wide; lift = slab.lift; loaded = true; falling: { x: number; y: number; v: number } | null = null;
  placed = 0; years = 0; saved = 0; perfect = 0;
  // Cuotas a tiempo.
  at = 0; angle = -rope.swing; laps = 0; px = 0; py = 0; flip = 0; move: "swing" | "fly" | "slip" = "swing"; onTime = 0;
  // Guarda tu clave.
  carrying = false; cover = 0; trips = 0; caught = 0; readonly lamps = hall.lamps.map((x) => ({ x, on: true, phrase: "" }));
  private phase = -Math.PI / 2; private rest = 0; private clock = 0; private was = false; private k = 0; private from: [number, number] = [0, 0]; private last = 0; private bagOf: string[] = []; private pay = 5;

  constructor(kind: PlayKind, opts: ConstructorParameters<typeof Play>[1]) {
    super(kind, opts);
    this.last = this.x; this.hang();
    if (kind === "guard") for (const l of this.lamps) l.phrase = this.phrase();
  }
  protected override fall() {}
  protected override run(dt: number) {
    this.rest = Math.max(0, this.rest - dt);
    if (this.kind === "stack") this.stack(dt); else if (this.kind === "swing") this.swing(dt); else this.guard(dt);
  }

  // ---------- Torre de intereses: cada bloque es ahorro; cada año el banco paga sobre todo lo que ya hay ----------
  private stack(dt: number) {
    const teens = this.opts.mode === "teens", pace = Math.min(teens ? 2.9 : 2.5, (teens ? 2.1 : 1.7) + this.placed * 0.06);
    this.clock += dt * pace; this.x = Math.sin(this.clock) * 3.4; this.aim = this.x;
    this.lift += (this.top + slab.lift - this.lift) * Math.min(1, dt * 5);
    const f = this.falling;
    if (f) { f.v += 26 * dt; f.y -= f.v * dt; if (f.y <= this.top) this.settle(f.x); }
    else if (!this.loaded && this.rest === 0) this.loaded = this.time < 24.5;
    for (const t of this.things) if (t.kind === "chip") { t.y -= (3 + t.age * 16) * dt; t.x += (t.price ?? 0) * dt; if (t.age > 1.3) t.gone = true; }
    if (this.time >= 26 && !this.falling) this.done = true;
  }
  private settle(x: number) {
    const off = x - this.topX, over = this.wide - Math.abs(off), at = { x, y: this.top + 0.4, z: 0 };
    this.falling = null; this.rest = 0.2;
    if (over < 0.3) {
      this.add({ kind: "chip", x, y: this.top, z: 0, wide: this.wide, price: Math.sign(off) * 2 }); this.wrong.push("retiro"); this.combo = 0;
      this.lose(bank.fall); this.saved = Math.max(0, this.saved - bank.fall); this.wide = Math.max(1.7, this.wide); this.say("topple", at, -bank.fall); return;
    }
    const clean = Math.abs(off) < 0.3;
    if (clean) { this.perfect += 1; this.combo += 1; this.wide = Math.min(slab.wide, this.wide + 0.12); }
    else {
      const side = Math.sign(off); this.combo = 0; this.missed.push("retiro");
      this.add({ kind: "chip", x: x + side * (over / 2), y: this.top, z: 0, wide: Math.abs(off), price: side * 2.4 });
      this.topX += off / 2; this.wide = over;
    }
    const gain = clean ? bank.block : bank.chip;
    this.layer(false); this.placed += 1; this.fixed += 1; this.saved += gain; this.vault += gain; this.say(clean ? "stack" : "slice", { ...at, x: this.topX }, gain);
    if (this.placed % bank.blocksPerYear === 0) {
      const interest = Math.max(1, Math.round(this.saved * bank.rate)); this.years += 1; this.layer(true); this.saved += interest; this.vault += interest;
      this.say("year", { x: this.topX, y: this.top, z: 0 }, interest);
    }
  }
  private layer(gold: boolean) { this.tower.push({ x: this.topX, y: this.top, w: this.wide, gold }); this.top += slab.high; }
  private release() {
    if (!this.loaded || this.falling) return;
    this.loaded = false; this.falling = { x: this.x, y: this.lift - slab.hang - slab.high, v: 1 }; this.say("release", { x: this.x, y: this.lift - slab.hang, z: 0 });
  }

  // ---------- Cuotas a tiempo: el préstamo compró una bici que gana; soltarse en lo verde es pagar en la fecha ----------
  /** Dónde va la mano según la cuerda y el ángulo. */
  private hand(at: number, a: number): [number, number] { return [at * rope.gap + Math.sin(a) * rope.long, rope.top - Math.cos(a) * rope.long]; }
  private hang() { [this.px, this.py] = this.hand(this.at, this.angle); }
  /** Vueltas que se pueden esperar sin recargo. */
  get grace() { return this.opts.mode === "teens" ? 1 : 2; }
  get overdue() { return this.laps >= this.grace; }
  get green() { return this.move === "swing" && this.angle >= rope.green; }
  private swing(dt: number) {
    const teens = this.opts.mode === "teens";
    if (this.stage === 1) {
      // Última cuota: cae de pie junto a la bici, que ya es suya.
      this.k = Math.min(1, this.k + dt / 0.8); const k = this.k, [x, y] = this.from; this.flip = k;
      this.px = x + (this.at * rope.gap - x) * k; this.py = y + (rope.net + 1.75 - y) * k + Math.sin(k * Math.PI) * 1.6;
      if (this.time >= this.over) this.done = true; return;
    }
    if (this.move === "swing") {
      this.phase += dt * Math.PI * 2 / (teens ? 1.85 : 2.15); this.angle = Math.sin(this.phase) * rope.swing; this.hang();
      const inside = this.angle >= rope.green;
      if (this.was && !inside) {
        this.laps += 1;
        if (this.laps > this.grace) { this.missed.push("recargo"); this.combo = 0; this.lose(bank.late); this.say("fee", { x: this.px, y: this.py, z: 0 }, -bank.late); }
      }
      this.was = inside;
    } else {
      this.k += dt / (this.move === "fly" ? 0.62 : 1.15); const k = Math.min(1, this.k), to = this.hand(this.at, -rope.swing), [x, y] = this.from;
      this.flip = k; this.px = x + (to[0] - x) * k;
      this.py = this.move === "fly" ? y + (to[1] - y) * k + Math.sin(k * Math.PI) * 1.5
        // Cae a la red y rebota de vuelta a la misma cuerda.
        : k < 0.45 ? y + (1.2 - y) * (k / 0.45) ** 2 : 1.2 + (to[1] - 1.2) * (1 - (1 - (k - 0.45) / 0.55) ** 2);
      if (k >= 1) { this.move = "swing"; this.phase = -Math.PI / 2; this.angle = -rope.swing; this.was = false; this.flip = 0; this.hang(); this.say("grab", { x: this.px, y: this.py, z: 0 }); }
    }
    if (this.time >= 28) this.done = true;
  }
  private letGo() {
    if (this.stage || this.move !== "swing" || this.rest > 0) return;
    const at = { x: this.px, y: this.py, z: 0 }; this.from = [this.px, this.py]; this.k = 0; this.rest = 0.25;
    if (this.angle < rope.green) { this.move = "slip"; this.wrong.push("impago"); this.combo = 0; this.lose(bank.slip); this.say("fallen", at, -bank.slip); return; }
    const good = !this.overdue, gain = good ? bank.earn : bank.earn - 2;
    this.vault += gain; this.fixed += 1; if (good) { this.onTime += 1; this.combo += 1; } else this.combo = 0;
    this.say(good ? "ontime" : "tardy", at, gain); this.at += 1; this.laps = 0; this.move = "fly";
    if (this.at >= rope.count) { this.stage = 1; this.won = true; this.vault += bank.last; this.over = this.time + 2.8; this.say("debtfree", at, bank.last); }
  }

  // ---------- Guarda tu clave: llevar el ahorro a la cuenta sin que nadie vea la clave ----------
  private phrase() { if (!this.bagOf.length) this.bagOf = this.deck(spies).sort(() => this.opts.rng() - 0.5); return this.bagOf.pop()!; }
  private guard(dt: number) {
    const teens = this.opts.mode === "teens", fast = this.cover > 0 ? 3 : 5.4;
    this.x = this.last + clamp(this.x - this.last, -fast * dt, fast * dt); this.vx = (this.x - this.last) / Math.max(dt, 1e-4); this.last = this.x;
    this.cover = Math.max(0, this.cover - dt); this.clock += dt * (teens ? 1.35 : 1.05) * (1 + this.time * 0.012);
    if (this.stage === 1) { if (this.time >= 28) this.done = true; return; }
    this.lamps.forEach((l, i) => {
      const on = (this.clock * 0.42 + i * 0.37) % 1 < 0.5; if (on && !l.on) l.phrase = this.phrase();
      l.on = on; l.x = hall.lamps[i] + Math.sin(this.clock * (1.5 + i * 0.22) + i * 2.1) * 0.6;
      if (on && this.carrying && this.cover === 0 && Math.abs(this.x - l.x) < hall.wide) {
        this.carrying = false; this.caught += 1; this.combo = 0; this.wrong.push(l.phrase); this.lose(bank.seen); this.say("seen", { x: this.x, y: 1.6, z: 0 }, -bank.seen, l.phrase);
      }
    });
    if (!this.carrying && this.x < hall.from + hall.near) { this.carrying = true; this.say("bag", { x: hall.from, y: 1.2, z: 0 }); }
    if (this.carrying && this.x > hall.to - hall.near) { this.carrying = false; this.trips += 1; this.fixed += 1; this.combo += 1; this.saved += bank.bag; this.vault += bank.bag; this.say("deposit", { x: hall.to, y: 1.6, z: -0.6 }, bank.bag); }
    // La cuenta paga sola sobre lo que ya está guardado: lo primero que se guarda es lo que más rinde.
    if (this.time >= this.pay) { this.pay += 5; const n = Math.round(this.saved * bank.rate); if (n > 0) { this.saved += n; this.vault += n; this.say("interest", { x: hall.to, y: 2.6, z: -1 }, n); } }
    if (this.time >= 25.4) { this.stage = 1; this.won = this.trips >= 4 && this.caught <= 4; this.cover = 0; for (const l of this.lamps) l.on = false; this.say("dawn", { x: hall.to, y: 2, z: -1 }); }
  }
  private hide() {
    if (this.stage || this.rest > 0) return;
    this.cover = 1.4; this.rest = 1.9; this.say("cover", { x: this.x, y: 1.4, z: 0 });
  }

  /** Soltar el bloque, soltarse de la cuerda o tapar la clave. */
  override act() { if (this.done) return; if (this.kind === "stack") this.release(); else if (this.kind === "swing") this.letGo(); else this.hide(); }
  /** Cuánto falta para poder volver a taparse, de 0 a 1. */
  get ready() { return 1 - Math.min(1, this.rest / 1.9); }
  protected override touch() {}

  override result(): PlayResult { return { ...super.result(), sold: this.kind === "stack" ? this.perfect : this.kind === "swing" ? this.onTime : this.trips }; }
  override skip(): PlayResult { return { vault: this.opts.vault + 4, treats: 0, missed: [], wrong: [], fixed: 0, won: false, skipped: true }; }
}
/** Un reto de cualquier piso. */
export const makePlay = (kind: PlayKind, opts: ConstructorParameters<typeof Play>[1]): Play => ["stack", "swing", "guard"].includes(kind) ? new BankPlay(kind, opts) : makeShopPlay(kind, opts);
