// Simulación de los tres retos de El Mercado. Pura, igual que family-tower-play.ts: sin 3D ni pantalla.
// Aquí «vault» es la billetera: lo que queda del dinero del mercado.
import { groceries, marketWants } from "./family-tower-data.ts";
import { clamp, Play, prices, type PlayKind, type PlayResult, type Thing } from "./family-tower-play.ts";

export const market = { list: 6, food: 2, want: 3, jar: 1, corner: 4, gap: 2.9, rush: 3, saves: 1 };
export const levelsOf = (mode: "kids" | "teens") => mode === "teens" ? 12 : 10;
const hits = { kids: 8, teens: 10 };

export class MarketPlay extends Play {
  /** Carritos: lo que hay que comprar y lo que ya está en el carro. */
  readonly need: string[] = []; readonly got: string[] = [];
  /** Escalada: pisos ya comprados y total. */
  level = 0; readonly levels: number = 0;
  private row = 0; private rowAt = 42; private slowed = 0; private last = { x: 0, y: 0 }; private spare = true; private pulse = 0;

  constructor(kind: PlayKind, opts: { vault: number; cost: number; mode: "kids" | "teens"; calm?: boolean; rng: () => number }) {
    super(kind, opts);
    const food = this.shuffle(groceries.map((g) => g.id));
    if (kind === "carts") this.need = food.slice(0, market.list);
    if (kind === "climb") { this.levels = levelsOf(opts.mode); this.vy = 13.4; this.shelves(food); }
    if (kind === "seller") { this.hp = hits[opts.mode]; this.next = 1; }
  }
  private shuffle<A>(list: A[]) { const deck = [...list]; for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(this.opts.rng() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; } return deck; }

  protected override run(dt: number) { if (this.kind === "carts") this.carts(dt); else if (this.kind === "climb") this.climb(); else this.seller(dt); }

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
    const base = this.opts.calm ? 12 : this.opts.mode === "teens" ? 17 : 14;
    this.slowed = Math.max(0, this.slowed - dt);
    this.speed += ((base + Math.min(5, this.time * 0.25)) * (this.slowed ? 0.45 : 1) - this.speed) * Math.min(1, dt * (this.slowed ? 8 : 2));
    this.s += this.speed * dt;
    while (this.rowAt < this.s + 100) this.layRow();
    if (this.time < 26) return;
    // Lo que no alcanzó a comprar sale más caro en la tienda de la esquina.
    for (const n of this.need) if (!this.got.includes(n)) { this.missed.push(n); this.lose(market.corner); }
    this.done = true;
  }

  // ---------- Montaña de precios ----------
  /** El mismo producto en cada piso, con dos precios. En jóvenes hay que mirar el precio por unidad. */
  private shelves(food: string[]) {
    const { rng, mode } = this.opts;
    for (let l = 1; l <= this.levels; l++) {
      const item = food[l % food.length], low = 1 + Math.round(rng()), high = low + 2 + Math.round(rng()), side = rng() < 0.5 ? -1 : 1, drift = (rng() - 0.5) * 0.8;
      for (const cheap of [true, false]) {
        const unit = cheap ? low : high, pack = mode === "teens" && l > 2 ? (cheap ? 4 : 2) + Math.floor(rng() * 3) : 1;
        this.add({ kind: "step", item, urgent: cheap, x: (cheap ? side : -side) * 2.1 + drift, y: l * market.gap, z: 0, price: unit, pack, sale: !cheap && rng() < 0.5, level: l });
      }
    }
  }
  protected override fall(dt: number) {
    if (this.kind !== "climb") { super.fall(dt); return; }
    const before = this.y;
    this.vy -= 24 * dt; this.y += this.vy * dt;
    if (this.vy > 0) return;
    const under = this.things.filter((t) => t.kind === "step" && before >= t.y && this.y <= t.y && Math.abs(t.x - this.x) < 1.45).sort((a, b) => Math.abs(a.x - this.x) - Math.abs(b.x - this.x))[0];
    if (under) { this.stand(under); return; }
    if (this.y <= 0) { this.y = 0; this.vy = 13.4; this.spare = true; this.say("land", { x: this.x, y: 0, z: 0 }); return; }
    // Si se cae de los estantes, un resorte lo devuelve: cuesta tiempo, nunca la partida.
    if (this.y < this.last.y - 4) { this.vy = 20; this.spare = true; this.say("spring", { x: this.x, y: this.y, z: 0 }); }
  }
  private stand(t: Thing) {
    this.y = t.y; this.vy = 13.4; this.spare = true; this.last = { x: t.x, y: t.y };
    if (t.paid) { this.say("land", { x: this.x, y: t.y, z: 0 }); return; }
    t.paid = true; this.level = Math.max(this.level, t.level!);
    for (const o of this.things) if (o.kind === "step" && !o.paid && o.level! <= t.level!) o.gone = true;
    this.lose(t.price!); this.fixed += 1; this.combo = t.urgent ? this.combo + 1 : 0;
    if (!t.urgent) { this.wrong.push(t.item!); }
    this.say(t.urgent ? "bargain" : "dear", { x: t.x, y: t.y, z: 0 }, -t.price!, t.item);
    if (this.level === this.levels) { this.won = true; this.stage = 1; this.over = this.time + 1.7; this.say("win", { x: this.x, y: this.y + 1.5, z: 0 }); }
  }
  private climb() {
    if (this.stage === 1) { if (this.time >= this.over) this.done = true; return; }
    if (this.time < 30) return;
    this.lose((this.levels - this.level) * market.rush); this.done = true;
  }

  // ---------- Don Ofertón ----------
  private seller(dt: number) {
    const { rng, mode } = this.opts;
    if (this.stage === 1) {
      while (this.won && this.next <= this.time && this.time < this.over - 2) { this.lob("coin", (rng() * 2 - 1) * this.half, [this.bossX, 2.4, -4], 1 + rng() * 0.5, 2 + rng()); this.next += 0.55; }
      if (this.time >= this.over) this.done = true;
      return;
    }
    this.pulse = Math.max(0, this.pulse - dt);
    this.bossX = Math.sin(this.time * 0.8) * 3 + Math.sin(this.time * 2.1) * 0.5;
    if (this.time > this.next) {
      this.next = this.time + (mode === "teens" ? 0.95 : 1.25) - Math.min(0.25, this.time * 0.01);
      const real = this.row++ % 4 === 2, from: [number, number, number] = [this.bossX, 3, -4.4];
      if (real) this.lob("item", this.x + (rng() - 0.5) * 5, from, 1.5, 1.4, this.pick(groceries).id).urgent = true;
      else { this.add({ kind: "ad", item: this.pick(this.deck(marketWants)), x: from[0], y: from[1], z: from[2], from, to: clamp(this.x, -this.half, this.half), fly: 1.5, arc: 0.9 }); this.say("spawn", { x: from[0], y: from[1], z: from[2] }); }
    }
    for (const t of this.things) if (t.kind === "back") {
      t.z -= 15 * dt; t.x += (this.bossX - t.x) * Math.min(1, dt * 6); t.y += dt * 3;
      if (t.z > -4.2) continue;
      t.gone = true; this.hp = Math.max(0, this.hp - 1); this.say("hit", { x: t.x, y: t.y, z: -4 }, this.hp);
    }
    if (this.hp <= 0) this.close(true); else if (this.time >= 30) this.close(false);
  }
  private close(won: boolean) {
    this.won = won; this.stage = 1;
    for (const t of this.things) t.gone = true;
    this.next = this.time + 0.6; this.over = this.time + (won ? 5.4 : 1.4);
    this.say(won ? "win" : "away", { x: this.bossX, y: 2.4, z: -4 });
  }

  /** Saltar en el pasillo, impulso extra en la escalada y «No, gracias» frente al vendedor. */
  override act() {
    if (this.done) return;
    if (this.kind === "carts") { super.act(); return; }
    if (this.kind === "climb") {
      if (!this.spare) return;
      this.spare = false; this.vy = Math.max(this.vy, 8); this.say("jump", { x: this.x, y: this.y, z: 0 }); return;
    }
    if (this.pulse > 0 || this.stage) return;
    this.pulse = 0.5; this.say("pulse", { x: this.x, y: 1.2, z: -0.4 });
    for (const t of this.things) {
      if (t.gone || t.z < -3 || Math.abs(t.x - this.x) > 1.9) continue;
      if (t.kind === "ad") { t.kind = "back"; t.from = undefined; this.combo += 1; this.say("deflect", { x: t.x, y: t.y, z: t.z }); }
      else if (t.urgent && t.age < t.fly!) { t.gone = true; this.combo = 0; this.say("lost", { x: t.x, y: t.y, z: t.z }); }
    }
  }

  protected override touch(t: Thing) {
    if (t.gone || t.kind === "back" || t.kind === "step") return;
    const z = this.kind === "carts" ? t.z - this.s : t.z, at = { x: t.x, y: t.y, z: t.z }, off = Math.abs(t.x - this.x);
    if (z < -6) { t.gone = true; return; }
    if (t.kind === "ad") {
      if (t.age < t.fly! - 0.06) return;
      t.gone = true;
      if (off < 1) this.want(t, at); else this.say("land", { x: t.to!, y: 0, z: 0 });
      return;
    }
    if (Math.abs(z) > (this.kind === "carts" ? 0.9 : 0.7)) return;
    if (t.kind === "block") {
      if (off > 1.2 || this.y > 0.85) return;
      t.gone = true; this.slowed = 0.8; this.combo = 0; this.lose(market.jar); this.say("stumble", at, -market.jar); return;
    }
    if (off > (t.urgent ? 1.45 : t.kind === "item" ? 1 : 1.15) || t.y > this.y + 2.5 || t.y < this.y - 0.75) return;
    t.gone = true;
    if (t.kind === "coin" || t.kind === "big") { const amount = t.kind === "big" ? prices.big : 1; this.vault += amount; this.combo += 1; this.say("coin", at, amount); return; }
    if (!t.urgent) { this.want(t, at); return; }
    this.combo += 1;
    if (this.kind === "seller") { this.vault += market.saves; this.fixed += 1; this.say("fixed", at, market.saves, t.item); return; }
    if (this.got.includes(t.item!)) return;
    this.got.push(t.item!); this.fixed += 1; this.lose(market.food); this.say("fixed", at, -market.food, t.item);
    if (this.got.length === this.need.length) this.say("list", at);
  }
  private want(t: Thing, at: { x: number; y: number; z: number }) { this.treats += 1; this.combo = 0; this.wrong.push(t.item!); this.lose(market.want); this.say("treat", at, -market.want, t.item); }

  override skip(): PlayResult {
    const cost = this.kind === "carts" ? market.list * market.corner : this.kind === "climb" ? this.levels * market.rush : 6;
    return { vault: Math.max(0, this.opts.vault - cost), treats: 0, missed: [], wrong: [], fixed: 0, won: false, skipped: true };
  }
}
/** Un reto del sótano o del mercado. */
export const makePlay = (kind: PlayKind, opts: ConstructorParameters<typeof Play>[1]): Play | MarketPlay => ["carts", "climb", "seller"].includes(kind) ? new MarketPlay(kind, opts) : new Play(kind, opts);
