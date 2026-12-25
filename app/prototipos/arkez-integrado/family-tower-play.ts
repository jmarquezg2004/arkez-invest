// Simulación de los tres retos jugables. Pura: sin 3D ni pantalla, para poder probarla con jugadores automáticos.
import { dangers, wants, type Mode } from "./family-tower-data.ts";

export type PlayKind = "rain" | "tunnel" | "boss" | "carts" | "climb" | "magic" | "belt" | "serve" | "plan" | "stack" | "swing" | "guard" | "spread" | "surf" | "beam" | "water" | "bridge" | "field";
export type Thing = {
  id: number; kind: "coin" | "big" | "item" | "bolt" | "shot" | "block" | "step" | "bottle" | "guest" | "drink" | "bill" | "chip" | "egg" | "boat"; item?: string; urgent?: boolean;
  x: number; y: number; z: number; age: number; gone?: boolean;
  /** Vuelo: de dónde sale, dónde cae y cuánto tarda. */
  from?: [number, number, number]; to?: number; fly?: number; arc?: number;
  /** Escalones de precios: lo que cuesta y cartel de oferta. */
  price?: number; /** Nivel adulto: cuántas unidades trae. */ units?: number; sale?: boolean; level?: number; paid?: boolean;
  /** Cliente que no va a pagar. */
  trick?: string;
  /** Cliente que se va sin comprar. */
  away?: boolean;
  /** Diferencia con el otro precio del mismo estante. */
  save?: number;
  /** Segundos que lleva esperando en el mostrador. */
  wait?: number;
  /** Ancho del pedazo que se cae de la torre de intereses. */
  wide?: number;
};
export type PlayEvent = { type: "coin" | "treat" | "fixed" | "missed" | "ouch" | "jump" | "land" | "throw" | "empty" | "hit" | "wave" | "win" | "away" | "spawn"
  | "list" | "stumble" | "bargain" | "dear" | "timeup" | "peek" | "lids" | "swap" | "pickit" | "found" | "fooled"
  | "seal" | "spoil" | "whiff" | "slip" | "sold" | "unpaid" | "dodge" | "angry" | "waste" | "paid" | "late" | "sun" | "gloom" | "pump" | "rush" | "grow"
  | "release" | "stack" | "slice" | "topple" | "year" | "ontime" | "tardy" | "fallen" | "grab" | "fee" | "debtfree" | "bag" | "deposit" | "interest" | "seen" | "dawn"
  | "toss" | "nest" | "cloud" | "strike" | "hatch" | "refill" | "wipeout" | "news" | "held" | "turn" | "horn" | "dock" | "lost" | "repel" | "shoo" | "scammed"
  | "splash" | "sprout" | "ripe" | "wither" | "dial" | "plank" | "meet" | "over" | "short" | "plant" | "goat"; x: number; y: number; z: number; amount?: number; item?: string };
export type PlayResult = { vault: number; treats: number; missed: string[]; wrong: string[]; fixed: number; won: boolean; skipped?: boolean; sold?: number; interest?: number; earned?: number; lost?: number };

export const prices = { big: 5, want: 3, fix: 2, late: 3, bolt: 2, shot: 1 };
export const playTime: Record<PlayKind, number> = { rain: 22, tunnel: 25, boss: 30, carts: 26, climb: 30, magic: 36, belt: 26, serve: 28, plan: 28, stack: 26, swing: 28, guard: 28, spread: 44, surf: 28, beam: 38, water: 28, bridge: 46, field: 34 };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));

export class Play {
  readonly things: Thing[] = [];
  readonly half: number;
  x = 0; y = 0; vx = 0; vy = 0;
  /** Hacia dónde quiere ir: dedo o ratón (aim) o flechas (dir). */
  aim = 0; dir = 0; firing = false;
  time = 0; s = 0; speed = 0; combo = 0; done = false; stage = 0;
  vault: number; hp: number; bossX = 0;
  treats = 0; fixed = 0; missed: string[] = []; wrong: string[] = []; won = false;
  /** Cuentas del reto: lo ganado y lo perdido. Siempre cuadran con el dinero final. */
  earned = 0; lost = 0;
  private ids = 0; protected next = 0.3; private nextBolt = 1.6; private cool = 0; private gate = 0; protected over = 0; private out: PlayEvent[] = [];

  readonly kind: PlayKind;
  protected opts: { vault: number; cost: number; mode: Mode; calm?: boolean; rng: () => number };
  constructor(kind: PlayKind, opts: { vault: number; cost: number; mode: Mode; calm?: boolean; rng: () => number }) {
    this.kind = kind; this.opts = opts;
    this.vault = opts.vault; this.hp = opts.cost;
    this.half = kind === "tunnel" || kind === "carts" ? 3.2 : kind === "climb" ? 4 : kind === "belt" ? 3.4 : kind === "plan" ? 3.6 : kind === "guard" ? 4.1 : kind === "water" ? 3.9 : kind === "field" ? 6.2 : kind === "magic" || kind === "spread" ? 3.2 : 4.8;
    if (kind === "tunnel") this.layTunnel();
  }

  protected say(type: PlayEvent["type"], at: { x: number; y: number; z: number }, amount?: number, item?: string) { this.out.push({ type, x: at.x, y: at.y, z: at.z, amount, item }); }
  protected add(thing: Omit<Thing, "id" | "age">) { const t: Thing = { ...thing, id: ++this.ids, age: 0 }; this.things.push(t); return t; }
  protected pick<A>(list: readonly A[]) { return list[Math.min(list.length - 1, Math.floor(this.opts.rng() * list.length))]; }
  protected deck(list: readonly { id: string; teens?: boolean; adults?: boolean }[]) { return list.filter((i) => (this.opts.mode !== "kids" || !i.teens) && (this.opts.mode === "adults" || !i.adults)).map((i) => i.id); }

  /** Puertas con una urgencia y uno o dos antojos; entre puertas, hileras de monedas. */
  private layTunnel() {
    const { rng } = this.opts, urgent = this.deck(dangers), nice = this.deck(wants);
    let bag: string[] = [], treats: string[] = [];
    for (let g = 0, s = 46; s < 560; g++, s += 40) {
      const lanes = [-2.6, 0, 2.6].sort(() => rng() - 0.5);
      if (!bag.length) bag = [...urgent].sort(() => rng() - 0.5);
      if (!treats.length) treats = [...nice].sort(() => rng() - 0.5);
      this.add({ kind: "item", item: bag.pop()!, urgent: true, x: lanes[0], y: 1, z: s });
      for (let i = 0; i < (g < 2 ? 1 : 1 + Math.round(rng())); i++) this.add({ kind: "item", item: treats.pop() ?? this.pick(nice), x: lanes[1 + i], y: 1, z: s });
      const start = lanes[1] * 0.9, end = (rng() - 0.5) * 5;
      for (let i = 0; i < 5; i++) this.add({ kind: "coin", x: lerp(start, end, i / 4), y: 0.9 + (g % 3 === 2 ? Math.sin((i / 4) * Math.PI) * 1.7 : 0), z: s + 11 + i * 3.2 });
      if (g % 4 === 3) this.add({ kind: "big", x: end, y: 1.1, z: s + 28 });
    }
  }

  /** Lanza algo desde el fondo para que caiga cerca del plano del jugador. */
  protected lob(kind: "coin" | "big" | "item", x: number, from: [number, number, number], fly: number, arc: number, item?: string) {
    this.say("spawn", { x: from[0], y: from[1], z: from[2] });
    return this.add({ kind, item, x: from[0], y: from[1], z: from[2], from, to: clamp(x, -this.half, this.half), fly, arc });
  }
  private pour(golden: number, wait: number) {
    const { rng } = this.opts, side = rng(), from: [number, number, number] = side < 0.34 ? [-5.6, 4.1, -1.5] : side < 0.67 ? [5.6, 4.1, -1.5] : [-1.7, 1.6, -5];
    const x = (rng() * 2 - 1) * this.half;
    if (rng() < golden) this.lob("coin", x, from, 1.15 + rng() * 0.4, 1.4 + rng());
    else this.lob("item", x, from, 1.35 + rng() * 0.4, 1.6 + rng(), this.pick(this.deck(wants)));
    this.next += wait;
  }

  act() {
    if (this.done) return;
    if (this.kind === "boss" && this.stage === 0) { this.shoot(); return; }
    if (this.y > 0.02) return;
    this.vy = 8.4; this.y = 0.03; this.say("jump", { x: this.x, y: 0, z: 0 });
  }
  private shoot() {
    if (this.cool > 0) return;
    this.cool = 0.36;
    if (this.vault < prices.shot) { this.say("empty", { x: this.x, y: 1.6, z: 0 }); return; }
    this.add({ kind: "shot", x: this.x, y: 1.5, z: -0.4 });
    this.say("throw", { x: this.x, y: 1.5, z: 0 });
  }

  step(dt: number): PlayEvent[] {
    if (this.done) return [];
    this.time += dt; this.cool = Math.max(0, this.cool - dt);
    if (this.dir) this.aim = clamp(this.x + this.dir * 1.6, -this.half, this.half);
    const before = this.x, reach = (this.half < 4 ? 12 : 11) * dt;
    this.x += clamp((clamp(this.goal(this.aim), -this.half, this.half) - this.x) * Math.min(1, dt * 14), -reach, reach);
    this.vx = (this.x - before) / Math.max(dt, 1e-4);
    this.fall(dt); this.run(dt);
    for (const t of this.things) if (!t.gone) { t.age += dt; if (t.from) this.flight(t); this.touch(t); }
    for (let i = this.things.length - 1; i >= 0; i--) if (this.things[i].gone) this.things.splice(i, 1);
    // Incluye lo que pasó entre cuadros, al tocar la pantalla: por ejemplo un salto.
    const out = this.out; this.out = [];
    return out;
  }

  /** Una pulsación de ◀ o ▶, para los retos en los que cada toque es una decisión. */
  nudge(_side: number) {}
  /** Algunos retos ajustan al jugador a un carril, para que quede justo enfrente. */
  protected goal(x: number) { return x; }
  protected fall(dt: number) {
    if (this.y > 0) { this.vy -= 22 * dt; this.y = Math.max(0, this.y + this.vy * dt); if (this.y === 0) this.say("land", { x: this.x, y: 0, z: 0 }); }
  }
  protected run(dt: number) { if (this.kind === "rain") this.rain(); else if (this.kind === "tunnel") this.tunnel(dt); else this.boss(dt); }

  private flight(t: Thing) {
    const k = Math.min(1, t.age / t.fly!), [x, y, z] = t.from!, rest = t.age - t.fly!;
    t.x = lerp(x, t.to!, k); t.z = lerp(z, 0, k);
    t.y = lerp(y, 0.45, k) + Math.sin(k * Math.PI) * t.arc!;
    if (rest > 0) t.y = 0.45 + Math.abs(Math.sin(rest * 4.4)) * 1.1 * Math.exp(-rest * 1.7);
    if (rest > 2.1) t.gone = true;
  }

  protected touch(t: Thing) {
    if (t.gone || t.kind === "shot" || t.kind === "bolt") return;
    const z = this.kind === "tunnel" ? t.z - this.s : t.z, wide = t.urgent ? 1.5 : t.kind === "coin" ? 1.1 : 1;
    if (this.kind === "tunnel" && t.urgent && z < -1.2) {
      t.gone = true; this.missed.push(t.item!); this.combo = 0; this.say("missed", { x: t.x, y: 1.4, z: t.z }, this.lose(prices.late), t.item); return;
    }
    if (z < -6) { t.gone = true; return; }
    if (Math.abs(z) > (this.kind === "tunnel" ? 0.9 : 0.7) || Math.abs(t.x - this.x) > wide || t.y > this.y + 2.5 || t.y < this.y - 0.75) return;
    t.gone = true;
    const at = { x: t.x, y: t.y, z: t.z };
    if (t.kind !== "item") { const amount = t.kind === "big" ? prices.big : 1; this.combo += 1; this.say("coin", at, this.gain(amount)); return; }
    if (t.urgent) { this.fixed += 1; this.combo += 1; this.say("fixed", at, this.gain(prices.fix), t.item); return; }
    this.treats += 1; this.combo = 0; this.wrong.push(t.item!); this.say("treat", at, this.lose(prices.want), t.item);
  }
  /** Regla de toda la torre: hacerlo bien suma. */
  protected gain(amount: number) { this.vault += amount; this.earned += amount; return amount; }
  /** Hacerlo mal resta, pero solo de lo ganado en este reto: lo que ya se traía no se toca. Devuelve lo que restó de verdad. */
  protected lose(amount: number) { const cut = Math.max(0, Math.min(amount, this.vault - this.opts.vault)); this.vault -= cut; this.lost += cut; return -cut; }
  /** Lo que se cobra del saldo entero, no solo de lo ganado en el reto. Nunca lo deja por debajo de cero. */
  protected charge(amount: number) { const cut = Math.max(0, Math.min(amount, this.vault)); this.vault -= cut; this.lost += cut; return -cut; }
  private wave(stage: number) { if (this.stage === stage) return; this.stage = stage; this.say("wave", { x: 0, y: 2, z: 0 }, stage); }

  private rain() {
    const t = this.time, end = playTime.rain;
    if (t > 14.5) this.wave(2); else if (t > 7) this.wave(1);
    while (this.next <= t && t < end - 1.6) {
      if (this.stage === 0) this.pour(0.86, 0.55); else if (this.stage === 1) this.pour(0.45, 0.42); else this.pour(0.88, 0.25);
      if (this.stage === 2 && this.gate === 0) { this.gate = 1; this.lob("big", (this.opts.rng() * 2 - 1) * 3, [0, 4.4, -3], 1.7, 1.6); }
    }
    if (t >= end) this.done = true;
  }

  private tunnel(dt: number) {
    const base = this.opts.calm ? 13 : this.opts.mode !== "kids" ? 18 : 14;
    this.speed += (base + Math.min(6, this.time * 0.3) - this.speed) * Math.min(1, dt * 2);
    this.s += this.speed * dt;
    if (this.time >= playTime.tunnel) this.done = true;
  }

  private boss(dt: number) {
    const { rng } = this.opts;
    if (this.stage === 0) {
      this.bossX = Math.sin(this.time * 0.9) * 2.9 + Math.sin(this.time * 2.3) * 0.6;
      if (this.firing) this.shoot();
      while (this.next <= this.time) { this.lob("coin", (rng() * 2 - 1) * this.half, [(rng() * 2 - 1) * 5, 4.4, -1.5], 1.1, 0.8); this.next += 0.72; }
      if (this.time > this.nextBolt) {
        this.nextBolt = this.time + (this.opts.mode !== "kids" ? 1.05 : 1.45);
        this.add({ kind: "bolt", x: this.bossX, y: 3, z: -4.6, from: [this.bossX, 3, -4.6], to: clamp(this.x, -this.half, this.half), fly: 1.25, arc: 0.6 });
        this.say("spawn", { x: this.bossX, y: 3, z: -4.6 }, 1);
      }
      for (const t of this.things) {
        if (t.kind === "shot") {
          t.z -= 15 * dt; t.x += (this.bossX - t.x) * Math.min(1, dt * 1.8); t.y += dt * 2.4;
          if (t.z < -4.2) { t.gone = true;
            // Fallar cuesta tiempo: ni suma ni resta.
            if (Math.abs(this.bossX - t.x) > 1.6) continue;
            this.hp = Math.max(0, this.hp - prices.shot); this.combo += 1; this.say("hit", { x: t.x, y: t.y, z: -4 }, this.hp); }
        } else if (t.kind === "bolt" && t.age >= t.fly! - 0.06) {
          t.gone = true;
          if (Math.abs(t.to! - this.x) < 1 && this.y < 0.9) { this.combo = 0; this.say("ouch", { x: this.x, y: 1.2, z: 0 }, this.lose(prices.bolt)); }
          else this.say("land", { x: t.to!, y: 0, z: 0 });
        }
      }
      if (this.hp <= 0) this.finish(true); else if (this.time >= playTime.boss) this.finish(false);
    } else {
      // Al vencerlo suelta un botín; si se escapa, se lleva parte de lo ganado.
      while (this.won && this.next <= this.time && this.time < this.over - 2) { this.lob(this.gate++ === 8 ? "big" : "coin", (rng() * 2 - 1) * this.half, [this.bossX, 2.4, -4], 1 + rng() * 0.5, 2 + rng()); this.next += 0.17; }
      if (this.time >= this.over) this.done = true;
    }
  }
  private finish(won: boolean) {
    this.won = won; this.firing = false;
    for (const t of this.things) if (t.kind === "bolt" || t.kind === "shot") t.gone = true;
    const at = { x: this.bossX, y: 2.4, z: -4 };
    if (won) { this.say("win", at); this.next = this.time + 0.7; this.over = this.time + 6.6; }
    else { this.say("away", at, this.lose(this.hp)); this.over = this.time + 1.4; }
    this.stage = 1;
  }

  result(): PlayResult { return { vault: this.vault, treats: this.treats, missed: this.missed, wrong: this.wrong, fixed: this.fixed, won: this.won, earned: this.earned, lost: this.lost }; }
  /** Saltar un reto no suma ni resta. El piso igual se abre, así que nadie se queda atascado. */
  skip(): PlayResult { return { vault: this.opts.vault, treats: 0, missed: [], wrong: [], fixed: 0, won: false, skipped: true, earned: 0, lost: 0 }; }
}
