// Lo que pasa en el viaje: qué se recoge, saltos, choques y el vuelo libre de la moneda verde. Sin pantalla.
import { type Frame, laneWidth, Rail, Track } from "./family-tower-rail.ts";

export type Loot = "coin" | "ice" | "game";
export type RideItem = { s: number; lane: number; high: number; kind: Loot | "block" | "green" | "ring" | "key"; taken?: boolean };
export type RideScore = { coins: number; treats: number; games: number; flew?: boolean; key?: boolean };
export type RideEvent = { type: Loot | "key" | "ring" | "loop" | "crash" | "shield" | "green" | "land" | "jump" | "touch" | "park"; s: number; amount?: number };
export const carGap = 1.95;
const lanes = [-1, 0, 1];

/** Hasta dónde se puede mover el avión, en metros: arriba o abajo, hacia el edificio y hacia afuera (más lejos cuando ya va por encima de la ciudad). */
export const sky = { y: 3.2, near: 1.6, over: 5, out: 5, far: 12 };
/** Media envergadura: ninguna ala puede tocar la torre. */
export const wing = 3.3;
export const loopSize = 3;
/** Lo que dura bajarse en el piso. */
export const parkTime = 2.6;

/** En la vía: filas de tres para escoger una, barreras para saltar y dos oportunidades de volar, con segundo y medio entre filas. */
/** Cambia dos monedas por la llave: una al principio y otra pasada la mitad. */
function hide(list: RideItem[], length: number, fits: (i: RideItem) => boolean) {
  const spots = list.filter((i) => i.kind === "coin" && fits(i));
  for (const [from, to] of [[0.08, 0.45], [0.5, 0.92]]) { const at = spots.find((i) => i.kind === "coin" && i.s > length * from && i.s < length * to); if (at) at.kind = "key"; }
}
export function layItems(rail: Rail, rng: () => number, key = false): RideItem[] {
  const list: RideItem[] = [], { length } = rail, greens = [0.2, 0.47].map((k) => k * length);
  let last = 0;
  for (let s = 18, n = 0; s < length - 20; s += Math.max(15, rail.speed(s) * 1.5), n++) {
    if (greens.length && s > greens[0] - 6) { greens.shift(); list.push({ s, lane: lanes[Math.floor(rng() * 3)], high: 0, kind: "green" }); continue; }
    if (n % 3 === 2) {
      // Casi siempre queda un carril libre; de vez en cuando la barrera ocupa los tres y se pasa saltando.
      const open = n % 9 === 5 ? 9 : lanes[Math.floor(rng() * 3)], coin = open === 9 ? 0 : open;
      for (const lane of lanes) if (lane !== open) list.push({ s, lane, high: 0, kind: "block" });
      list.push({ s, lane: coin, high: open === 9 ? 1.5 : 0, kind: "coin" }); continue;
    }
    // El dinero cambia siempre de carril: hay que escoger, no quedarse quieto.
    const coin = lanes.filter((l) => l !== last)[Math.floor(rng() * 2)], [a, b] = lanes.filter((l) => l !== coin), flip = rng() < 0.5; last = coin;
    for (let i = 0; i < 3; i++) list.push({ s: s + (i - 1) * 1.5, lane: coin, high: 0, kind: "coin" });
    list.push({ s, lane: flip ? a : b, high: 0, kind: "ice" }, { s, lane: flip ? b : a, high: 0, kind: "game" });
  }
  // Comodín: va en el lugar de una moneda, en medio de su fila y sin saltar. Pasa dos veces, por si se escapa la primera.
  if (key) hide(list, length, (i) => i.high === 0 && list.some((o) => o.kind === "coin" && o.lane === i.lane && o.s === i.s - 1.5) && list.some((o) => o.kind === "coin" && o.lane === i.lane && o.s === i.s + 1.5));
  return list;
}
/** En el aire: estelas de monedas que suben y bajan, aros de interés y artículos repartidos por el cielo. Aquí lane y high son metros; «out» dice hacia qué lado queda el cielo abierto. */
export function laySky(length: number, rng: () => number, out = 1, reach: (s: number) => number = () => 5, key = false): RideItem[] {
  const list: RideItem[] = [];
  let x = 0, y = 0;
  for (let s = 20, n = 0; s < length - 60; n++) {
    // Un tramo lleva lejos de la torre y el siguiente devuelve.
    const nx = out * (n % 2 ? 0.3 + rng() * 0.3 : rng() * 0.12) * reach(s + 21), ny = (y > 0 ? -1 : 1) * (0.6 + rng() * 1.6);
    for (let i = 0; i < 5; i++) { const k = i / 4; list.push({ s: s + i * 3.4, lane: x + (nx - x) * k, high: y + (ny - y) * k, kind: "coin" }); }
    s += 21;
    // El aro queda al final de la estela: al cruzarlo, el avión da la voltereta solo. El premio espera a la salida.
    if (s < length - 66) { list.push({ s, lane: nx, high: ny, kind: "ring" }, { s: s + 17, lane: nx, high: ny * 0.6, kind: n % 2 ? "ice" : "game" }); s += 22; }
    x = nx; y = ny * 0.6;
  }
  // Comodín: en medio de la estela de monedas. Quien sigue el camino lo toma.
  if (key) hide(list, length, (i) => list.filter((o) => o.kind === "coin" && Math.abs(o.s - i.s) < 7).length === 5);
  return list;
}

/** Vuelo: despega de la vía, da cerca de dos vueltas al edificio por encima de la azotea y aterriza en el balcón del piso siguiente. */
export function flightFrom(rail: Rail, s: number): Track {
  const { p, t } = rail.at(s), end = rail.at(rail.length).p, turn = Math.sign(p.x * t.z - p.z * t.x) || 1;
  const from = Math.atan2(p.z, p.x), r0 = Math.hypot(p.x, p.z), tau = Math.PI * 2, wide = 18, soft = (k: number) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };
  let sweep = (Math.PI / 2 - turn * 0.66 - from) * turn; while (sweep < tau * 1.6) sweep += tau;
  const n = Math.ceil(sweep / 0.4), top = Math.max(rail.crestY + 3, end.y + 12, 30), points: [number, number, number][] = [[p.x, p.y, p.z], [p.x + t.x * 3, p.y + t.y * 2.7, p.z + t.z * 3], [p.x + t.x * 7, p.y + t.y * 4 + 0.7, p.z + t.z * 7]];
  for (let i = 1; i <= n; i++) {
    const a = (i / n) * sweep, left = sweep - a;
    if (a < 0.85) continue;
    const r = (r0 + (wide - r0) * soft(a / 2)) - (wide - 16) * soft(1 - left / 0.75), y = p.y + (top - p.y) * soft(a / (sweep * 0.55)) - (top - end.y - 1.2) * soft(1 - left / (sweep * 0.42));
    points.push([Math.cos(from + turn * a) * r, y, Math.sin(from + turn * a) * r]);
  }
  // Aterriza paralelo al balcón, con sitio de sobra para las alas.
  points.push([turn * 5.6, end.y + 0.3, 12.3], [turn * 1.6, end.y, 12.1], [-turn * 2.4, end.y, 12.1], [-turn * 6.6, end.y, 12.1]);
  return new Track(points, 0.8);
}

export class Ride {
  s: number; v = 0; lane = 0; aim = 0; y = 0; vy = 0; done = false; turbo = 0; shield = false; streak = 0; flight: Track | null = null;
  /** Palanca del avión: -1 a 1 a los lados y arriba o abajo. */
  readonly stick = { x: 0, y: 0 };
  x = 0; vx = 0; loop = 0;
  /** Segundos desde que se detuvo en el balcón o en la pista: da tiempo a que todos se bajen. */
  park = 0; private touched = false;
  /** Hacia dónde queda afuera: 1 si es a la derecha del avión. */
  out = 1;
  items: RideItem[]; readonly score: RideScore[];
  readonly rail: Rail; private readonly rng: () => number; private readonly key: boolean; private takeoff = 0; private share = 0; private log: RideEvent[] = [];
  constructor(rail: Rail, players: number, rng: () => number, key = false) {
    this.rail = rail; this.rng = rng; this.key = key; this.s = 1 + (players - 1) * carGap; this.items = layItems(rail, rng, key);
    this.score = Array.from({ length: players }, () => ({ coins: 0, treats: 0, games: 0 }));
  }
  get track(): Track { return this.flight ?? this.rail; }
  /** 0 a 1 en todo el recorrido, también si terminan volando. */
  get progress() { return Math.min(1, this.flight ? this.share + (1 - this.share) * (this.s / this.flight.length) : this.s / this.rail.length); }
  get driver() { return Math.min(this.score.length - 1, Math.floor(this.progress * this.score.length)); }
  /** Punto del recorrido; los vagones de atrás siguen en la vía mientras el primero ya vuela. */
  at(s: number): Frame { return this.flight && s >= 0 ? this.flight.at(s) : this.rail.at(this.flight ? this.takeoff + s : s); }
  /** Coloca algo mirando hacia adelante, a tantos metros al lado y hacia arriba de la ruta. */
  place(o: unknown, s: number, side: number, lift: number) { (this.flight && s >= 0 ? this.flight : this.rail).place(o, this.flight && s < 0 ? this.takeoff + s : s, side / laneWidth, lift); }
  /** Cuánto se puede mover el avión: poco al despegar y al aterrizar. */
  room(s: number) { return this.flight ? Math.max(0, Math.min(1, s / 14, (this.flight.length - 30 - s) / 24)) : 0; }

  steer(direction: number) { if (!this.flight) this.aim = Math.max(-1, Math.min(1, this.aim + direction)); }
  /** Límites a los lados en este punto: hacia la torre poco; hacia afuera, mucho más cuando ya va alto. */
  sides(s: number): [number, number] {
    if (!this.flight) return [0, 0];
    const free = this.room(s), high = Math.max(0, Math.min(1, (this.flight.at(s).p.y - 22) / 6)), above = Math.max(0, Math.min(1, (this.flight.at(s).p.y - 28) / 2)), near = (sky.near + (sky.over - sky.near) * above) * free * Math.max(0, Math.min(1, (s - 14) / 22)), far = (sky.out + (sky.far - sky.out) * high) * free;
    return this.out > 0 ? [-near, far] : [-far, near];
  }
  /** Todos los aros dan una vuelta completa. */
  private stunt() { this.loop = 1; this.log.push({ type: "loop", s: this.s }); }
  /** Salta en la vía. En el aire no hace falta: las vueltas salen solas en los aros. */
  jump() {
    if (this.done || this.flight) return;
    if (this.y > 0) return;
    this.vy = 7.6; this.y = 0.01; this.log.push({ type: "jump", s: this.s });
  }
  step(dt: number): RideEvent[] {
    if (this.done) return [];
    if (this.park) { this.park += dt; this.v = 0; if (this.park > parkTime) this.done = true; return []; }
    const { track } = this, calm = this.s > track.length - 34, wish = this.flight ? this.cruise(this.s) : this.rail.speed(this.s);
    this.turbo = Math.max(0, this.turbo - dt); this.loop = Math.max(0, this.loop - dt / 1.5);
    this.v += (wish * (this.turbo && !calm ? 1.3 : 1) - this.v) * Math.min(1, dt * 3);
    const before = this.s; this.s = Math.min(track.length, this.s + this.v * dt);
    if (this.flight) this.pilot(dt); else {
      this.lane += (this.aim - this.lane) * Math.min(1, dt * 9);
      if (this.y > 0) { this.vy -= 18 * dt; this.y += this.vy * dt; if (this.y <= 0) { this.y = 0; this.vy = 0; this.log.push({ type: "land", s: this.s }); } }
    }
    const mine = this.score[this.driver];
    for (const item of this.items) {
      if (item.taken || item.s < before - 0.7 || item.s > this.s + 0.7) continue;
      if (this.flight ? Math.hypot(item.lane - this.x, item.high - this.y) > (item.kind === "ring" ? 2 : 1.5) : Math.abs(item.lane - this.lane) > 0.5) continue;
      if (item.kind === "block") {
        if (this.y > 0.55) continue;
        for (const other of this.items) if (other.kind === "block" && other.s === item.s) other.taken = true;
        if (this.shield) { this.shield = false; this.log.push({ type: "shield", s: item.s }); continue; }
        this.v *= 0.4; this.turbo = 0; this.streak = 0; { const amount = Math.min(2, mine.coins); mine.coins -= amount; this.log.push({ type: "crash", s: item.s, amount }); } continue;
      }
      if (!this.flight && Math.abs(item.high - this.y) > 1.1) continue;
      item.taken = true; this.log.push({ type: item.kind, s: item.s });
      if (item.kind === "coin") { mine.coins += 1; this.streak = Math.min(12, this.streak + 1); }
      else if (item.kind === "key") { mine.key = true; for (const other of this.items) if (other.kind === "key") other.taken = true; }
      else if (item.kind === "ring") { mine.coins += 3; this.streak = Math.min(12, this.streak + 3); this.stunt(); }
      else if (item.kind === "ice") { mine.treats += 1; this.turbo = 1.8; this.streak = 0; }
      else if (item.kind === "game") { mine.games += 1; this.shield = !this.flight; this.streak = 0; }
      else { this.fly(mine); break; }
    }
    // Las ruedas tocan la pista y todavía ruedan hasta frenar.
    if (this.flight && !this.touched && this.s > this.track.length - 11) { this.touched = true; this.log.push({ type: "touch", s: this.s }); }
    if (this.s >= this.track.length - 1.3) { this.park = dt; this.x = this.y = this.vx = this.vy = 0; this.log.push({ type: "park", s: this.s }); }
    const out = this.log; this.log = [];
    return out;
  }
  /** Vuelo libre: la palanca da velocidad y el avión se inclina; cerca del aterrizaje vuelve solo al centro. */
  private pilot(dt: number) {
    // Cerca de un aro, el avión se alinea solo: nadie tiene que torcer el rumbo para entrar.
    const ring = this.items.find((i) => i.kind === "ring" && !i.taken && i.s > this.s - 0.5), near = ring ? Math.max(0, Math.min(1, (34 - ring.s + this.s) / 24)) : 0, pull = Math.min(1, dt * 5 * near), mine = 1 - near;
    if (ring && near) { this.x += (ring.lane - this.x) * pull; this.y += (ring.high - this.y) * pull; }
    const free = this.room(this.s), [left, right] = this.sides(this.s), high = sky.y * free, k = Math.min(1, dt * 4.5), wasX = this.x, wasY = this.y;
    this.vx += (this.stick.x * 11 * mine - this.vx) * k; this.vy += (this.stick.y * 6.5 * mine - this.vy) * k;
    this.x = Math.max(left, Math.min(right, this.x + this.vx * dt)); this.y = Math.max(-high, Math.min(high, this.y + this.vy * dt));
    if (this.x <= left || this.x >= right) this.vx = (this.x - wasX) / Math.max(dt, 1e-3) * 0.5;
    if (Math.abs(this.y) >= high) this.vy = (this.y - wasY) / Math.max(dt, 1e-3) * 0.5;
  }
  private cruise(s: number) { return Math.min(this.loop ? 8 : 15, Math.sqrt(11 * Math.max(0, this.flight!.length - 1 - s)) + 0.8); }
  private fly(mine: RideScore) {
    const { s } = this;
    mine.flew = true; this.share = this.progress; this.takeoff = s; this.flight = flightFrom(this.rail, s);
    this.s = 0; this.x = this.lane * laneWidth; this.y = Math.max(0, this.y); this.vx = this.vy = 0; this.shield = false;
    const mid = this.flight.at(this.flight.length / 2); this.out = mid.right.x * mid.p.x + mid.right.z * mid.p.z > 0 ? 1 : -1;
    this.items = laySky(this.flight.length, this.rng, this.out, (at) => Math.max(...this.sides(at).map(Math.abs)), this.key && !this.score.some((r) => r.key));
  }
}
