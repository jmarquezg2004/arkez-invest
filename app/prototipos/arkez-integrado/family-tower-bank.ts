// Simulación de los tres retos de El Banco. Pura, igual que family-tower-play.ts: sin 3D ni pantalla.
// Aquí «vault» es la cuenta del jugador.
import { payments, spies } from "./family-tower-data.ts";
import { clamp, Play, type PlayKind, type PlayResult } from "./family-tower-play.ts";
import { makePlay as makeShopPlay } from "./family-tower-workshop.ts";

export const bank = { block: 2, chip: 1, blocksPerYear: 3, rate: 0.15, earn: 3, late: 1, last: 5, bag: 5 };
/** Torre de intereses: alto de cada bloque, ancho inicial y cuánto cuelga el globo por encima de la torre. */
export const slab = { high: 0.62, wide: 3, lift: 2.7, hang: 1, good: 0.6 };
/** Cuerdas de las cuotas. La zona verde empieza en «green» y termina en el punto más alto del vaivén. */
export const rope = { count: payments, gap: 8.2, long: 4.2, top: 7.4, swing: 0.95, green: 0.3, net: 1.05 };
/** Cruce nocturno: dónde se recoge el ahorro, dónde se guarda, qué tan ancha es cada luz y dónde se espera sin peligro. */
export const hall = { from: -3.9, to: 3.9, near: 0.5, wide: 0.75, lamps: [-1.5, 1.5], pads: [-3, 0], pace: 5.4 };
/** Veces que el reto se detiene y muestra qué tecla usar. Si nadie la oprime, lo hace solo como ejemplo. */
const lessons = 2, patience = 6;

export type Slab = { x: number; y: number; w: number; gold: boolean };

export class BankPlay extends Play {
  // Torre de intereses.
  readonly tower: Slab[] = []; top = 0; topX = 0; wide = slab.wide; lift = slab.lift; loaded = true; falling: { x: number; y: number; v: number } | null = null;
  placed = 0; years = 0; saved = 0; perfect = 0; interest = 0;
  /** Detenido mostrando la tecla, y cuántas veces ya se mostró. */
  shown = false; private taught = 0; private held = 0;
  // Cuotas a tiempo.
  at = 0; angle = -rope.swing; laps = 0; px = 0; py = 0; flip = 0; move: "swing" | "fly" | "slip" = "swing"; onTime = 0;
  // Guarda tu clave.
  carrying = false; trips = 0; caught = 0; stun = 0; readonly lamps = hall.lamps.map((x) => ({ x, on: false, left: 0, phrase: "" })); private pad = 0;
  private phase = -Math.PI / 2; private rest = 0; private clock = -1.2; private was = false; private k = 0; private from: [number, number] = [0, 0]; private last = 0; private phrases: string[] = []; private pay = 5;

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

  /** Las primeras veces todo se detiene en el momento justo hasta que se oprime la tecla. */
  private teach(now: boolean, dt: number) {
    if (this.taught >= lessons || !now) return false;
    this.shown = true; this.time -= dt; this.held += dt; if (this.held > patience) this.act();
    return this.shown;
  }
  private learned() { this.taught += this.shown ? 1 : 0; this.shown = false; this.held = 0; }
  /** Rótulo que dice qué hacer en este instante. */
  get cue(): "suelta" | "salta" | "espera" | "corre" | "toma" | "vuelve" | "" {
    if (this.stage || this.done) return "";
    if (this.kind === "stack") return this.ready ? "suelta" : "";
    if (this.kind === "swing") return this.move === "swing" ? this.green ? "salta" : "espera" : "";
    if (this.stun > 0) return "espera";
    if (!this.carrying) return this.trips ? "vuelve" : "toma";
    const l = this.lamps.find((m) => m.x + hall.wide > this.x);
    return !l || !l.on && l.left > (l.x + hall.wide - this.x) / hall.pace + 0.1 ? "corre" : "espera";
  }
  /** El bloque está justo encima de la torre. */
  get ready() { return this.loaded && !this.falling && Math.abs(this.x - this.topX) < slab.good; }

  // ---------- Torre de intereses: cada bloque es ahorro; cada año el banco paga sobre todo lo que ya hay ----------
  private stack(dt: number) {
    const teens = this.opts.mode === "teens", pace = Math.min(teens ? 2.3 : 1.8, (teens ? 1.5 : 1.15) + this.placed * 0.05);
    this.x = Math.sin(this.clock) * 3; this.aim = this.x;
    if (this.teach(this.ready && Math.abs(this.x - this.topX) < 0.2, dt)) return;
    this.clock += dt * pace;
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
      // Fallar cuesta tiempo, no dinero.
      this.rest = 2; this.say("topple", at); return;
    }
    const clean = Math.abs(off) < slab.good;
    if (clean) { this.perfect += 1; this.combo += 1; this.wide = Math.min(slab.wide, this.wide + 0.12); }
    else {
      this.rest = 1.1;
      const side = Math.sign(off); this.combo = 0; this.missed.push("retiro");
      this.add({ kind: "chip", x: x + side * (over / 2), y: this.top, z: 0, wide: Math.abs(off), price: side * 2.4 });
      this.topX += off / 2; this.wide = Math.max(1.8, over);
    }
    const gain = clean ? bank.block : bank.chip;
    this.layer(false); this.placed += 1; this.fixed += 1; this.saved += gain; this.vault += gain; this.say(clean ? "stack" : "slice", { ...at, x: this.topX }, gain);
    if (this.placed % bank.blocksPerYear === 0) {
      const interest = Math.max(1, Math.round(this.saved * bank.rate)); this.years += 1; this.interest += interest; this.layer(true); this.saved += interest; this.vault += interest;
      this.say("year", { x: this.topX, y: this.top, z: 0 }, interest);
    }
  }
  private layer(gold: boolean) { this.tower.push({ x: this.topX, y: this.top, w: this.wide, gold }); this.top += slab.high; }
  private release() {
    if (!this.loaded || this.falling) return;
    this.learned();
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
      if (this.teach(this.green && this.angle > 0.6, dt)) return;
      this.phase += dt * Math.PI * 2 / (teens ? 2 : 2.5); this.angle = Math.sin(this.phase) * rope.swing; this.hang();
      const inside = this.angle >= rope.green;
      if (this.was && !inside) {
        this.laps += 1;
        if (this.laps > this.grace) { this.missed.push("recargo"); this.combo = 0; this.say("fee", { x: this.px, y: this.py, z: 0 }); }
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
    const at = { x: this.px, y: this.py, z: 0 }; this.from = [this.px, this.py]; this.k = 0; this.rest = 0.25; this.learned();
    if (this.angle < rope.green) { this.move = "slip"; this.wrong.push("impago"); this.combo = 0; this.say("fallen", at); return; }
    const good = !this.overdue, gain = good ? bank.earn : bank.late;
    this.vault += gain; this.fixed += 1; if (good) { this.onTime += 1; this.combo += 1; } else this.combo = 0;
    this.say(good ? "ontime" : "tardy", at, gain); this.at += 1; this.laps = 0; this.move = "fly";
    if (this.at >= rope.count) { this.stage = 1; this.won = true; this.vault += bank.last; this.over = this.time + 2.8; this.say("debtfree", at, bank.last); }
  }

  // ---------- Ahorro a salvo: llevar el ahorro a la cuenta y pasar solo con la luz apagada ----------
  private phrase() { if (!this.phrases.length) this.phrases = this.deck(spies).sort(() => this.opts.rng() - 0.5); return this.phrases.pop()!; }
  private guard(dt: number) {
    const teens = this.opts.mode === "teens", off = teens ? 1.9 : 2.5, cycle = off + (teens ? 1.5 : 1.6);
    // Si la luz lo ve, vuelve a la última zona segura y no pierde el ahorro.
    this.stun = Math.max(0, this.stun - dt); if (this.stun) this.aim = this.x = this.last + (this.pad - this.last) * Math.min(1, dt * 9);
    this.x = this.last + clamp(this.x - this.last, -hall.pace * dt * 1.6, hall.pace * dt * (this.stun ? 1.6 : 1)); this.vx = (this.x - this.last) / Math.max(dt, 1e-4); this.last = this.x;
    if (this.stage === 1) { if (this.time >= 28) this.done = true; return; }
    this.lamps.forEach((l, i) => {
      // La segunda se apaga un poco después: quien pasa la primera casi siempre alcanza la segunda.
      const at = (this.time + cycle - 1.4 - i * 0.7) % cycle, on = at >= off; if (on && !l.on) l.phrase = this.phrase();
      l.on = on; l.left = on ? cycle - at : off - at;
      if (on && this.carrying && !this.stun && Math.abs(this.x - l.x) < hall.wide - 0.1) {
        this.stun = 1.4; this.pad = hall.pads[i]; this.caught += 1; this.combo = 0; this.wrong.push(l.phrase); this.say("seen", { x: this.x, y: 1.6, z: 0 }, undefined, l.phrase);
      }
    });
    if (!this.carrying && this.x < hall.from + hall.near) { this.carrying = true; this.say("bag", { x: hall.from, y: 1.2, z: 0 }); }
    if (this.carrying && this.x > hall.to - hall.near) { this.carrying = false; this.trips += 1; this.fixed += 1; this.combo += 1; this.saved += bank.bag; this.vault += bank.bag; this.say("deposit", { x: hall.to, y: 1.6, z: -0.6 }, bank.bag); }
    // La cuenta paga sola sobre lo que ya está guardado: lo primero que se guarda es lo que más rinde.
    if (this.time >= this.pay) { this.pay += 5; const n = Math.round(this.saved * bank.rate); if (n > 0) { this.saved += n; this.vault += n; this.interest += n; this.say("interest", { x: hall.to, y: 2.6, z: -1 }, n); } }
    if (this.time >= 25.4) { this.stage = 1; this.won = this.trips >= 3; for (const l of this.lamps) l.on = false; this.say("dawn", { x: hall.to, y: 2, z: -1 }); }
  }

  /** Soltar el bloque o saltar a la otra cuerda. En el cruce no hace falta: solo se camina. */
  override act() { if (this.done) return; if (this.kind === "stack") this.release(); else if (this.kind === "swing") this.letGo(); }
  protected override touch() {}

  override result(): PlayResult { return { ...super.result(), interest: this.interest, sold: this.kind === "stack" ? this.perfect : this.kind === "swing" ? this.onTime : this.trips }; }
  override skip(): PlayResult { return { vault: this.opts.vault + 4, treats: 0, missed: [], wrong: [], fixed: 0, won: false, skipped: true }; }
}
/** Un reto de cualquier piso. */
export const makePlay = (kind: PlayKind, opts: ConstructorParameters<typeof Play>[1]): Play => ["stack", "swing", "guard"].includes(kind) ? new BankPlay(kind, opts) : makeShopPlay(kind, opts);
