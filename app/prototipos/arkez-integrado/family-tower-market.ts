// Simulación de los tres retos de El Mercado. Pura, igual que family-tower-play.ts: sin 3D ni pantalla.
// Aquí «vault» es lo que se va ahorrando en la compra.
import { groceries, marketWants, pace, type Mode } from "./family-tower-data.ts";
import { Play, prices, type PlayKind, type Thing } from "./family-tower-play.ts";

export const market = { list: 6, food: 2, want: 3, jar: 1, corner: 2, gap: 3.9, saves: 6, fooled: 3 };
/** Montaña de precios: escalones, separación a los lados, segundos para escoger en cada uno (iguales en todos los niveles) y lo que dura el salto. */
export const steps = { count: 8, wide: 2.3, think: 2, hop: 0.75, helped: 2 };
/** Magia de precios: puestos de las cajas, rondas y qué tan atrás están. */
export const magic = { spots: [-2.7, 0, 2.7], rounds: 4, z: -3, arc: 1.5, think: 8 };
export type Box = { spot: number; x: number; z: number; from: number; to: number; item: string; price: number; best: boolean; lid: number; open: boolean; /** Nivel adulto: precio antes del descuento y el descuento. */ full?: number; off?: number };

export class MarketPlay extends Play {
  /** Carritos: lo que hay que comprar y lo que ya está en el carro. */
  readonly need: string[] = []; readonly got: string[] = [];
  /** Escalada: pisos ya comprados y total. */
  level = 0; readonly levels: number = 0;
  private row = 0; private rowAt = 42; private slowed = 0;
  /** Escalada: escalón al que va saltando, y segundos que quedan para pensar el siguiente. */
  hop: Thing | null = null; private k = 0; private from = { x: 0, y: 0 }; private rest = 0; waited = 0;
  /** Magia de precios: cajas, ronda y momento (mirar, tapar, mezclar, escoger, abrir). */
  readonly boxes: Box[] = []; round = 0; act3: "peek" | "lids" | "mix" | "pick" | "open" = "peek"; right = 0; left = 0; private until = 0; private swaps = 0; private span = 1; private food: string[] = [];

  constructor(kind: PlayKind, opts: { vault: number; cost: number; mode: Mode; calm?: boolean; rng: () => number }) {
    super(kind, opts);
    const food = this.shuffle(groceries.map((g) => g.id));
    if (kind === "carts") this.need = food.slice(0, market.list);
    if (kind === "climb") { this.levels = steps.count; this.shelves(food); }
    if (kind === "magic") { this.food = food; this.deal(); }
  }
  private shuffle<A>(list: A[]) { const deck = [...list]; for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(this.opts.rng() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; } return deck; }

  protected override run(dt: number) { if (this.kind === "carts") this.carts(dt); else if (this.kind === "climb") this.climb(dt); else this.show(dt); }
  /** En la magia el avatar queda justo enfrente de una caja; en la escalada se queda en su escalón hasta escoger. */
  protected override goal(x: number) { return this.kind === "climb" ? this.x : this.kind === "magic" ? magic.spots.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a) : x; }

  // ---------- Carrera de carritos ----------
  /** Cada fila trae algo que todavía falta en la lista: si se escapa, vuelve a salir más adelante. */
  private layRow() {
    const { rng } = this.opts, z = this.rowAt, lanes = this.shuffle([-2.6, 0, 2.6]), ahead = new Set(this.things.filter((t) => t.urgent).map((t) => t.item));
    const left = this.need.filter((n) => !this.got.includes(n)), next = left.find((n) => !ahead.has(n)) ?? null, wants = this.shuffle(this.deck(marketWants));
    if (next) this.add({ kind: "item", item: next, urgent: true, x: lanes[0], y: 1, z }); else this.add({ kind: "coin", x: lanes[0], y: 1.1, z });
    for (let i = 0; i < (this.row < 2 ? 1 : 2); i++) this.add({ kind: "item", item: wants[i], x: lanes[1 + i], y: 1, z });
    // Cajas que se saltan; las monedas dibujan el salto.
    if (this.row % 2) { for (const x of this.shuffle([-2.6, 0, 2.6]).slice(0, 2)) this.add({ kind: "block", x, y: 0.4, z: z + 16 }); }
    const x = (rng() * 2 - 1) * 2.6;
    this.add({ kind: "coin", x, y: this.row % 2 ? 2.3 : 0.9, z: z + 16 });
    this.row += 1; this.rowAt += 32;
  }
  private carts(dt: number) {
    const base = this.opts.calm ? 12 : this.opts.mode !== "kids" ? 17 : 14;
    this.slowed = Math.max(0, this.slowed - dt);
    this.speed += ((base + Math.min(5, this.time * 0.25)) * (this.slowed ? 0.45 : 1) - this.speed) * Math.min(1, dt * (this.slowed ? 8 : 2));
    this.s += this.speed * dt;
    while (this.rowAt < this.s + 100) this.layRow();
    if (this.time < 26) return;
    // Lo que no alcanzó a comprar sale más caro en la tienda de la esquina.
    for (const n of this.need) if (!this.got.includes(n)) { this.missed.push(n); this.say("missed", { x: this.x, y: 1.4, z: this.s }, this.lose(market.corner), n); }
    this.done = true;
  }

  // ---------- Montaña de precios ----------
  /** El mismo producto en cada escalón, con dos precios a la vista: solo hay que ver cuál es más bajo. */
  /** Segundos para pensar cada escalón. El nivel corre más rápido, así que se compensa: en pantalla duran lo que dice la regla. */
  get think() { return steps.think * pace[this.opts.mode]; }
  private shelves(food: string[]) {
    const { rng, mode } = this.opts, teens = mode !== "kids";
    for (let l = 1; l <= this.levels; l++) {
      const item = food[l % food.length], low = (teens ? 11 : 2) + Math.floor(rng() * (teens ? 8 : 4)), high = low + 2 + Math.round(rng()), side = rng() < 0.5 ? -1 : 1, grown = mode === "adults";
      if (grown) {
        // El barato por unidad casi nunca es el que muestra el número más pequeño.
        // Cuentas de una mirada: solo hay dos segundos.
        const unit = 2 + Math.floor(rng() * 4), save = high - low, few = 2, many = 3 + Math.floor(rng() * 3), big = rng() < 0.7;
        for (const cheap of [true, false]) { const units = cheap === big ? many : few, each = cheap ? unit : unit + save; this.add({ kind: "step", item, urgent: cheap, x: (cheap ? side : -side) * steps.wide, y: l * market.gap, z: 0, price: each * units, units, level: l, save }); }
        continue;
      }
      for (const cheap of [true, false]) this.add({ kind: "step", item, urgent: cheap, x: (cheap ? side : -side) * steps.wide, y: l * market.gap, z: 0, price: cheap ? low : high, sale: teens && !cheap && l > steps.helped && rng() < 0.6, level: l, save: high - low });
    }
  }
  /** Los dos escalones entre los que se escoge ahora. */
  get options() { return this.things.filter((t) => t.kind === "step" && !t.paid && !t.gone && t.level === this.level + 1); }
  /** El avatar espera quieto hasta dos segundos. Una flecha basta para saltar a ese lado. */
  override nudge(side: number) {
    if (this.kind !== "climb" || this.done || this.stage || this.hop || this.rest > 0) return;
    const t = this.options.find((o) => Math.sign(o.x) === Math.sign(side)); if (t) this.leap(t);
  }
  private leap(t: Thing) { this.hop = t; this.k = 0; this.from = { x: this.x, y: this.y }; this.say("jump", { x: this.x, y: this.y, z: 0 }); }
  protected override fall(dt: number) { if (this.kind !== "climb") super.fall(dt); }
  private climb(dt: number) {
    if (this.stage === 1) { if (this.time >= this.over) this.done = true; return; }
    this.rest = Math.max(0, this.rest - dt);
    const t = this.hop;
    if (!t) {
      this.waited += dt; this.left = Math.max(0, this.think - this.waited);
      // Comprar sin mirar sale caro: si se acaba el tiempo, sube por el lado caro y paga la diferencia.
      if (!this.left) { this.idle = true; this.leap(this.options.find((o) => !o.urgent)!); }
      return;
    }
    this.k = Math.min(1, this.k + dt / steps.hop); const { k, from } = this, was = this.y;
    this.x = this.aim = from.x + (t.x - from.x) * k; this.y = from.y + (t.y - from.y) * k + Math.sin(k * Math.PI) * 1.3; this.vy = (this.y - was) / Math.max(dt, 1e-4);
    if (k >= 1) this.stand(t);
  }
  private idle = false;
  private stand(t: Thing) {
    const at = { x: t.x, y: t.y, z: 0 };
    this.hop = null; this.rest = 0.3; this.waited = 0; this.vy = 0; t.paid = true; this.level = t.level!;
    for (const o of this.things) if (o.kind === "step" && !o.paid && o.level! <= t.level!) o.gone = true;
    if (this.idle) { this.idle = false; this.combo = 0; this.missed.push(t.item!); this.say("timeup", at, this.charge(t.save!), t.item); }
    else {
      this.fixed += t.urgent ? 1 : 0; this.combo = t.urgent ? this.combo + 1 : 0; if (!t.urgent) this.wrong.push(t.item!);
      // El precio bajo ahorra la diferencia; el alto la cuesta.
      this.say(t.urgent ? "bargain" : "dear", at, t.urgent ? this.gain(t.save!) : this.lose(t.save!), t.item);
    }
    if (this.level === this.levels) { this.won = true; this.stage = 1; this.over = this.time + 1.7; this.say("win", { x: this.x, y: this.y + 1.5, z: 0 }); }
  }

  // ---------- Magia de precios: ver tres precios y no perder de vista el más bajo ----------
  private deal() {
    const { rng, mode } = this.opts, low = (mode !== "kids" ? 12 : 2) + Math.floor(rng() * 3), item = this.food[this.round % this.food.length], costs = this.shuffle([low, low + 1 + Math.ceil(rng() * 2), low + 4 + Math.floor(rng() * 3)]);
    this.boxes.length = 0;
    if (mode === "adults") {
      // Tres descuentos distintos: gana el precio final más bajo, no el descuento más grande.
      const base = (3 + Math.floor(rng() * 3)) * 4, ends = this.shuffle([base, base + 4, base + 8]), best = base, offs = this.shuffle([20, 50, 0]);
      ends.forEach((price, spot) => { const off = price % 4 ? 0 : offs[spot], full = off === 20 ? price * 5 / 4 : off === 50 ? price * 2 : price; this.boxes.push({ spot, x: magic.spots[spot], z: magic.z, from: spot, to: spot, item, price, best: price === best, lid: 1, open: false, full, off }); });
    } else costs.forEach((price, spot) => { this.boxes.push({ spot, x: magic.spots[spot], z: magic.z, from: spot, to: spot, item, price, best: price === low, lid: 1, open: false }); });
    this.act3 = "peek"; this.until = this.time + (mode === "adults" ? (this.round ? 5 : 7) * pace.adults : this.round ? 3 : 4); this.swaps = (mode === "adults" ? 3 : mode === "teens" ? 2 : 1) + this.round; this.say("peek", { x: 0, y: 2, z: magic.z });
  }
  private mix() {
    const [a, b] = this.shuffle([0, 1, 2]); this.swaps -= 1; this.act3 = "mix";
    this.span = Math.max(this.opts.mode !== "kids" ? 0.5 : 0.62, 0.9 - this.round * 0.1); this.until = this.time + this.span;
    for (const box of this.boxes) { box.from = box.spot; box.to = box.spot === a ? b : box.spot === b ? a : box.spot; }
    this.say("swap", { x: (magic.spots[a] + magic.spots[b]) / 2, y: 1.4, z: magic.z });
  }
  private show(dt: number) {
    const lid = this.act3 === "peek" ? 1 : 0; this.left = Math.max(0, this.until - this.time);
    for (const box of this.boxes) {
      box.lid += ((box.open ? 1 : lid) - box.lid) * Math.min(1, dt * 11);
      const k = this.act3 === "mix" ? 1 - this.left / this.span : 1, soft = k * k * (3 - 2 * k), a = magic.spots[box.from], b = magic.spots[box.to];
      // Una pasa por delante y la otra por detrás: nunca se atraviesan.
      box.x = a + (b - a) * soft; box.z = magic.z + Math.sqrt(Math.max(0, Math.sin(k * Math.PI))) * magic.arc * Math.sign(box.to - box.from);
    }
    if (this.left > 0) return;
    if (this.act3 === "peek") { this.act3 = "lids"; this.until = this.time + 0.45; this.say("lids", { x: 0, y: 2, z: magic.z }); return; }
    for (const box of this.boxes) box.spot = box.from = box.to;
    if (this.act3 === "lids" || this.act3 === "mix") { if (this.swaps > 0) { this.mix(); return; } this.act3 = "pick"; this.until = this.time + magic.think; this.say("pickit", { x: this.x, y: 1, z: 0 }); return; }
    if (this.act3 === "pick") { this.reveal(null); return; }
    this.round += 1;
    if (this.round < magic.rounds) { this.deal(); return; }
    this.round = magic.rounds - 1; this.won = this.right >= 3; this.done = true;
  }
  private reveal(box: Box | null) {
    this.act3 = "open"; this.until = this.time + 1.25; for (const b of this.boxes) b.open = true;
    const best = this.boxes.find((b) => b.best)!, at = { x: (box ?? best).x, y: 2.2, z: magic.z };
    if (box?.best) { this.right += 1; this.fixed += 1; this.combo += 1; this.say("found", at, this.gain(market.saves), box.item); return; }
    this.combo = 0; if (!box) { this.missed.push("barato"); this.say("land", at); return; }
    this.wrong.push("barato"); this.say("fooled", at, this.lose(market.fooled), best.item);
  }

  /** Saltar en el pasillo y abrir la caja en la magia. */
  override act() {
    if (this.done) return;
    if (this.kind === "carts") { super.act(); return; }
    if (this.kind === "climb") return;
    if (this.act3 === "pick") this.reveal(this.boxes.find((b) => magic.spots[b.spot] === this.goal(this.x))!);
  }

  protected override touch(t: Thing) {
    if (t.gone || t.kind === "step") return;
    const z = this.kind === "carts" ? t.z - this.s : t.z, at = { x: t.x, y: t.y, z: t.z }, off = Math.abs(t.x - this.x);
    if (z < -6) { t.gone = true; return; }
    if (Math.abs(z) > (this.kind === "carts" ? 0.9 : 0.7)) return;
    if (t.kind === "block") {
      if (off > 1.2 || this.y > 0.85) return;
      t.gone = true; this.slowed = 0.8; this.combo = 0; this.say("stumble", at, this.lose(market.jar)); return;
    }
    if (off > (t.urgent ? 1.45 : t.kind === "item" ? 1 : 1.15) || t.y > this.y + 2.5 || t.y < this.y - 0.75) return;
    t.gone = true;
    if (t.kind === "coin" || t.kind === "big") { const amount = t.kind === "big" ? prices.big : 1; this.combo += 1; this.say("coin", at, this.gain(amount)); return; }
    if (!t.urgent) { this.want(t, at); return; }
    this.combo += 1;
    if (this.got.includes(t.item!)) return;
    this.got.push(t.item!); this.fixed += 1; this.say("fixed", at, this.gain(market.food), t.item);
    if (this.got.length === this.need.length) this.say("list", at);
  }
  private want(t: Thing, at: { x: number; y: number; z: number }) { this.treats += 1; this.combo = 0; this.wrong.push(t.item!); this.say("treat", at, this.lose(market.want), t.item); }
}
/** Un reto del sótano o del mercado. */
export const makePlay = (kind: PlayKind, opts: ConstructorParameters<typeof Play>[1]): Play | MarketPlay => ["carts", "climb", "magic"].includes(kind) ? new MarketPlay(kind, opts) : new Play(kind, opts);
