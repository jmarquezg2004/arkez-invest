// Lo que pasa en el viaje: qué se recoge, saltos, choques y el vuelo libre de la moneda verde. Sin pantalla.
import { Vector3 } from "three";
import type { Obj } from "./family-tower-kit.ts";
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
  const list: RideItem[] = [], { length } = rail, greens = [0.2, 0.535].map((k) => k * length);
  let last = 0;
  for (let s = 24, n = 0; s < length - 36; s += Math.max(17, rail.speed(s) * 1.7), n++) {
    // La gran caída va limpia: desde la cima no se alcanza a ver qué espera abajo.
    if (s > rail.crest + 12 && s < rail.crest + 44) { n--; continue; }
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

/** Puntos de la vía cada dos metros, guardados: la cámara los consulta en cada cuadro. */
const strings = new WeakMap<Track, Obj[]>();
function beads(track: Track): Obj[] {
  let list = strings.get(track); if (!list) { list = Array.from({ length: Math.floor(track.length / 2) + 1 }, (_, i) => track.at(i * 2).p); strings.set(track, list); }
  return list;
}
/** Ajustes de la cámara del viaje, para pantalla ancha y para teléfono de pie. Salieron de medir con cuánto tiempo se ve cada objeto. */
export const lens = {
  wide: { reach: 16.4, track: 0.22, back: 6.2, high: 7.3, look: 9.4, swing: 1.1, tuck: -2, hill: 16, fov: 60 },
  tall: { reach: 17.1, track: 0.17, back: 5.1, high: 4.5, look: 4, swing: -0.1, tuck: -1.35, hill: 12.6, fov: 76 },
};
/** Cámara del viaje. No sigue la vía por detrás: mira hacia donde va a girar, para que la fila siguiente se vea con tiempo de moverse. */
export function rideShot(run: Ride, cars: number, aspect: number): { eye: Obj; look: Obj; up: Obj; fov: number } {
  const tall = aspect < 1, c = lens[tall ? "tall" : "wide"], fly = !!run.flight, side = fly ? run.x : run.lane * laneWidth, here = run.at(run.s), next = run.at(Math.min(run.track.length, run.s + c.reach)), turn = run.loop ? Math.sin((1 - run.loop) * Math.PI) : 0;
  // Hacia dónde va el tramo que viene: en recta es la misma vía; en curva, la cuerda que la corta por dentro.
  const way = next.p.clone().sub(here.p); if (way.length() < 1) way.copy(here.t); way.normalize().lerp(here.t, c.track).normalize();
  const bend = fly ? 0 : next.t.dot(here.right), curve = Math.min(1, Math.abs(bend) * 1.4), hump = fly ? 0 : Math.max(0, here.t.y - next.t.y);
  const up = new Vector3(0, 1, 0).lerp(here.up, fly ? 0.45 : 0.3).normalize(), back = c.back + (cars - 1) * 0.75 + 0.7 + (fly ? 2.4 : -c.tuck * curve) + (!fly && run.s < 7 ? (7 - run.s) * 0.8 : 0);
  // Cuesta arriba la cámara no se hunde: quedaría por debajo de la vía.
  const behind = way.clone().lerp(here.t, fly ? 0 : c.swing).normalize(); if (!fly && behind.y > 0) behind.y *= 0.4;
  const eye = here.p.clone().addScaledVector(behind, -back).addScaledVector(up, (fly ? 2.8 : c.high) + cars * 0.35 + run.y * (fly ? 0.62 : 0.4) + hump * c.hill).addScaledVector(here.right, side * (fly ? 0.62 : 0.5));
  // Al salir de una caída, la vía recién recorrida queda alta por detrás: la cámara pasa por encima de ella, no a través.
  if (!fly) {
    const car = here.p.clone().addScaledVector(here.up, 0.8), dx = eye.x - car.x, dz = eye.z - car.z, flat = Math.max(1, Math.hypot(dx, dz)); let lift = 0;
    for (let d = 3; d <= 22 && run.s - d > 0; d += 1) {
      const p = run.at(run.s - d).p, k = ((p.x - car.x) * dx + (p.z - car.z) * dz) / (flat * flat), off = Math.abs((p.x - car.x) * dz - (p.z - car.z) * dx) / flat;
      if (k < 0.25 || off > 3.4) continue;
      const need = (p.y + 1.1 - car.y) / Math.min(1, k) - (eye.y - car.y); lift = Math.max(lift, need * Math.min(1, (3.4 - off) / 1) * Math.max(0, Math.min(1, (1.7 - k) / 0.6)));
    }
    eye.y += Math.min(9, lift);
    // Si otro tramo pasa por encima, como la llegada sobre la salida, la cámara va por debajo de él.
    const wide = Math.max(1, Math.hypot(eye.x - car.x, eye.z - car.z)), ux = (eye.x - car.x) / wide, uz = (eye.z - car.z) / wide; let roof = 999;
    beads(run.track).forEach((p, i) => {
      if (Math.abs(i * 2 - run.s) < 26 || p.y < car.y + 2.4) return;
      const along = (p.x - car.x) * ux + (p.z - car.z) * uz, off = Math.abs((p.x - car.x) * uz - (p.z - car.z) * ux); if (along < 0.8 || along > wide + 3.4 || off > 5) return;
      roof = Math.min(roof, car.y + (p.y - 1.5 - car.y) / Math.min(1, along / wide) + Math.max(0, off - 3) * 3);
    });
    if (eye.y > roof) eye.y = Math.max(car.y + 1.5, roof);
  }
  // La cámara tampoco se mete en el edificio.
  if (!fly && Math.abs(eye.x) < 9.8 && eye.y < 25.5 && eye.z > -1 && eye.z < 9) eye.z = 9;
  const look = here.p.clone().addScaledVector(way, c.look).addScaledVector(up, 0.7 + run.y * (fly ? 0.85 : 0.5) + turn * 2.4).addScaledVector(here.right, side * (fly ? 0.85 : 0.35));
  up.addScaledVector(here.right, fly ? run.vx * 0.045 : 0).normalize();
  const fov = c.fov + run.v * 0.7 + (run.turbo ? 7 : 0) + (run.loop ? 6 : 0);
  if (!fly) {
    // Se encuadran dos cosas: la vía a segundo y medio de distancia y el vagón, que manda. Nunca queda detrás de los botones ni pegado a un borde.
    const ahead = look.clone().sub(eye).normalize(), right = ahead.clone().cross(up).normalize(), top = right.clone().cross(ahead), tan = Math.tan(fov * Math.PI / 360), hold = (v: number, a: number, b: number) => v - Math.max(a, Math.min(b, v));
    const seen = (f: Frame, lift: number, slip: number) => { const to = f.p.clone().addScaledVector(f.up, lift).addScaledVector(f.right, slip).sub(eye), deep = Math.max(0.5, to.dot(ahead)); return { x: to.dot(right) / deep, y: to.dot(top) / deep }; };
    const car = seen(here, 0.7 + run.y, side), far = seen(run.at(Math.min(run.track.length, run.s + Math.max(9, run.v * 1.5))), 0.85, 0), wide = tan * aspect, low = -tan * (tall ? 0.28 : 0.52);
    let x = hold(far.x, -wide * 0.7, wide * 0.7), y = hold(far.y, -tan * 0.6, tan * 0.62); const edge = wide * (tall ? 0.38 : 0.5);
    x += hold(car.x - x, -edge, edge); y += hold(car.y - y, low, 0.1);
    look.copy(eye).addScaledVector(ahead.addScaledVector(right, x).addScaledVector(top, y).normalize(), 10);
  }
  return { eye, look, up, fov };
}
