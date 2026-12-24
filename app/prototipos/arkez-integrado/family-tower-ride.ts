// Lo que pasa sobre la montaña rusa: qué se recoge, saltos, choques y el vuelo de la moneda verde. Sin pantalla.
import { type Frame, Rail, Track } from "./family-tower-rail.ts";

export type Loot = "coin" | "ice" | "game";
export type RideItem = { s: number; lane: number; high: number; kind: Loot | "block" | "green"; taken?: boolean };
export type RideScore = { coins: number; treats: number; games: number; flew?: boolean };
export type RideEvent = { type: Loot | "crash" | "shield" | "green" | "land" | "jump" | "roll"; s: number };
export const carGap = 1.95;
const lanes = [-1, 0, 1];

/** Filas de tres para escoger una (monedas, helado o juego), obstáculos para saltar y dos oportunidades de volar. Hay al menos un segundo entre filas. */
export function layItems(track: Track, speed: (s: number) => number, rng: () => number, flying = false): RideItem[] {
  const list: RideItem[] = [], { length } = track, greens = flying ? [] : [0.2, 0.47].map((k) => k * length);
  let last = 0;
  for (let s = flying ? 14 : 17, n = 0; s < length - 20; s += Math.max(9, speed(s) * 1.05), n++) {
    if (greens.length && s > greens[0]) { greens.shift(); list.push({ s, lane: lanes[Math.floor(rng() * 3)], high: 0, kind: "green" }); continue; }
    if (!flying && n % 3 === 2) {
      // Una barrera deja un carril libre; la otra ocupa los tres y solo se pasa saltando.
      const open = n % 6 === 2 ? lanes[Math.floor(rng() * 3)] : 9, coin = lanes[Math.floor(rng() * 3)];
      for (const lane of lanes) if (lane !== open) list.push({ s, lane, high: 0, kind: "block" });
      list.push({ s, lane: coin, high: coin === open ? 0 : 1.5, kind: "coin" }); continue;
    }
    // El dinero cambia siempre de carril: hay que escoger, no quedarse quieto.
    const coin = lanes.filter((l) => l !== last)[Math.floor(rng() * 2)], [a, b] = lanes.filter((l) => l !== coin), flip = rng() < 0.5; last = coin;
    for (let i = 0; i < 3; i++) list.push({ s: s + (i - 1) * 1.3, lane: coin, high: 0, kind: "coin" });
    list.push({ s, lane: flip ? a : b, high: 0, kind: "ice" }, { s, lane: flip ? b : a, high: 0, kind: "game" });
  }
  return list;
}

/** Vuelo: despega de la vía, da cerca de dos vueltas al edificio por encima de la azotea y aterriza en el balcón del piso siguiente. */
export function flightFrom(rail: Rail, s: number): Track {
  const { p, t } = rail.at(s), end = rail.at(rail.length).p, turn = Math.sign(p.x * t.z - p.z * t.x) || 1;
  const from = Math.atan2(p.z, p.x), r0 = Math.hypot(p.x, p.z), tau = Math.PI * 2, wide = 16, soft = (k: number) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };
  let sweep = (Math.PI / 2 - turn * 0.66 - from) * turn; while (sweep < tau * 1.6) sweep += tau;
  const n = Math.ceil(sweep / 0.4), top = Math.max(rail.crestY, end.y + 9) + 3, points: [number, number, number][] = [[p.x, p.y, p.z], [p.x + t.x * 3, p.y + t.y * 2.7, p.z + t.z * 3], [p.x + t.x * 7, p.y + t.y * 4 + 0.7, p.z + t.z * 7]];
  for (let i = 1; i <= n; i++) {
    const a = (i / n) * sweep, left = sweep - a;
    if (a < 0.85) continue;
    const r = (r0 + (wide - r0) * soft(a / 2)) - (wide - 11.4) * soft(1 - left / 0.75), y = p.y + (top - p.y) * soft(a / (sweep * 0.55)) - (top - end.y - 1.2) * soft(1 - left / (sweep * 0.42));
    points.push([Math.cos(from + turn * a) * r, y, Math.sin(from + turn * a) * r]);
  }
  points.push([turn * 3.4, end.y + 0.3, 8.9], [-turn * 0.6, end.y, 8.6], [-turn * 4, end.y, 8.6]);
  return new Track(points, 0.8);
}

export class Ride {
  s: number; v = 0; lane = 0; aim = 0; y = 0; vy = 0; done = false; turbo = 0; shield = false; streak = 0; roll = 0; flight: Track | null = null;
  items: RideItem[]; readonly score: RideScore[];
  readonly rail: Rail; private readonly rng: () => number; private takeoff = 0; private share = 0; private out: RideEvent[] = [];
  constructor(rail: Rail, players: number, rng: () => number) {
    this.rail = rail; this.rng = rng; this.s = 1 + (players - 1) * carGap; this.items = layItems(rail, (at) => rail.speed(at), rng);
    this.score = Array.from({ length: players }, () => ({ coins: 0, treats: 0, games: 0 }));
  }
  get track(): Track { return this.flight ?? this.rail; }
  /** 0 a 1 en todo el recorrido, también si terminan volando. */
  get progress() { return Math.min(1, this.flight ? this.share + (1 - this.share) * (this.s / this.flight.length) : this.s / this.rail.length); }
  get driver() { return Math.min(this.score.length - 1, Math.floor(this.progress * this.score.length)); }
  /** Punto del recorrido; los vagones de atrás siguen en la vía mientras el primero ya vuela. */
  at(s: number): Frame { return this.flight && s >= 0 ? this.flight.at(s) : this.rail.at(this.flight ? this.takeoff + s : s); }
  place(object: unknown, s: number, lane = 0, lift = 0) { return this.flight && s >= 0 ? this.flight.place(object, s, lane, lift) : this.rail.place(object, this.flight ? this.takeoff + s : s, lane, lift); }

  steer(direction: number) { this.aim = Math.max(-1, Math.min(1, this.aim + direction)); }
  /** En la vía salta; en el aire da una voltereta. */
  jump() {
    if (this.done) return;
    if (this.flight) { if (this.roll <= 0) { this.roll = 1; this.out.push({ type: "roll", s: this.s }); } return; }
    if (this.y > 0) return;
    this.vy = 7.6; this.y = 0.01; this.out.push({ type: "jump", s: this.s });
  }
  step(dt: number): RideEvent[] {
    if (this.done) return [];
    const { track } = this, calm = this.s > track.length - 34, wish = this.flight ? this.cruise(this.s) : this.rail.speed(this.s);
    this.turbo = Math.max(0, this.turbo - dt); this.roll = Math.max(0, this.roll - dt * 1.3);
    this.v += (wish * (this.turbo && !calm ? 1.3 : 1) - this.v) * Math.min(1, dt * 3);
    const before = this.s; this.s = Math.min(track.length, this.s + this.v * dt);
    this.lane += (this.aim - this.lane) * Math.min(1, dt * 9);
    if (this.y > 0) { this.vy -= 18 * dt; this.y += this.vy * dt; if (this.y <= 0) { this.y = 0; this.vy = 0; this.out.push({ type: "land", s: this.s }); } }
    const mine = this.score[this.driver];
    for (const item of this.items) {
      if (item.taken || item.s < before - 0.7 || item.s > this.s + 0.7 || Math.abs(item.lane - this.lane) > 0.5) continue;
      if (item.kind === "block") {
        if (this.y > 0.55) continue;
        for (const other of this.items) if (other.kind === "block" && other.s === item.s) other.taken = true;
        if (this.shield) { this.shield = false; this.out.push({ type: "shield", s: item.s }); continue; }
        this.v *= 0.4; this.turbo = 0; this.streak = 0; mine.coins = Math.max(0, mine.coins - 2); this.out.push({ type: "crash", s: item.s }); continue;
      }
      if (Math.abs(item.high - this.y) > 1.1) continue;
      item.taken = true; this.out.push({ type: item.kind, s: item.s });
      if (item.kind === "coin") { mine.coins += 1; this.streak = Math.min(12, this.streak + 1); }
      else if (item.kind === "ice") { mine.treats += 1; this.turbo = 1.8; this.streak = 0; }
      else if (item.kind === "game") { mine.games += 1; this.shield = true; this.streak = 0; }
      else { this.fly(mine); break; }
    }
    if (this.s >= this.track.length - 1.3) this.done = true;
    const out = this.out; this.out = [];
    return out;
  }
  private cruise(s: number) { return Math.min(14, Math.sqrt(11 * Math.max(0, this.flight!.length - 1 - s)) + 0.8); }
  private fly(mine: RideScore) {
    mine.flew = true; this.share = this.progress; this.takeoff = this.s; this.flight = flightFrom(this.rail, this.s);
    this.s = 0; this.y = 0; this.vy = 0; this.shield = false; this.items = layItems(this.flight, (at) => this.cruise(at), this.rng, true);
  }
}
