// Montaña rusa de La Torre del Ahorro: trazado, física sencilla y cosas que se recogen.
import { CatmullRomCurve3, Group, Matrix4, Mesh, TubeGeometry, Vector3 } from "three";
import { Kit, metalMaterial, type Obj } from "./family-tower-kit.ts";

export const laneWidth = 1.45;
const SAMPLES = 640;
const g = 9.8, grip = 15;

export type Frame = { p: Obj; t: Obj; up: Obj; right: Obj };
type Point = readonly [number, number, number];

/** Espiral que se cierra al bajar: cada vuelta queda por dentro y por debajo de la anterior. Entra por delante (z mayor) y sale por detrás. */
function spiral(cx: number, cz: number, dir: number, y0: number, y1: number, turns = 2.5): Point[] {
  const n = Math.round(turns * 8);
  return Array.from({ length: n + 1 }, (_, i) => { const k = i / n, r = 5.7 + 4.8 * (1 - k) ** 1.4, a = Math.PI / 2 + dir * k * turns * Math.PI * 2; return [cx + Math.cos(a) * r, y0 + (y1 - y0) * k, cz + Math.sin(a) * r] as const; });
}
/** Recta de la estación: paralela al balcón y a la altura del andén, para que se vea dónde frena. */
export const stop = { z: 10.5, end: 7.4 };
const halt = (dir: number, y: number): Point[] => [[-dir * 1.5, y + 0.3, stop.z + 1], [dir * 2.2, y, stop.z], [dir * stop.end, y, stop.z]];
/** Sale hacia un lado, sube por encima de la azotea, cae y remata con una espiral sobre la plaza. */
const highRoute = (low: number, swirl = 17.4, turns = 2.5): Point[] => [[-3.5, 0.8, 9.4], [-9, 1, 9.8], [-14.6, 2.2, 10], [-18.8, 4.6, 6.4], [-19.8, 8, -0.5], [-18, 12.6, -8.5], [-12, 17.4, -14], [-3, 21.8, -15.6], [6, 25, -14.4], [13.4, 26.6, -9.6],
  [17.8, 25.2, -2.6], [20, (25.2 + low) / 2, 4.4], [20.4, low, 13], [18.4, low * 0.7 + 3.4, 21.5], [12.6, low * 0.35 + 10, swirl + 10.6], [5, low * 0.1 + 15, swirl + 13.2], ...spiral(-5.6, 20, 1, swirl, 6.7, turns), ...halt(1, 5.35)];
/** Trazado de cada subida. low = altura al final de la caída. */
const routes = [
  (low: number): Point[] => [[4.5, -4.3, 12], [10, -4.3, 12.2], [15.6, -3.4, 13], [19.8, -0.9, 11.2], [21, 2, 6], [19.8, 5.4, -1.5], [15.8, 9.8, -10], [8, 13.4, -14.6], [-1, 16.6, -15.2], [-9.5, 18.2, -13.4],
    [-15, 17.6, -7], [-18, (17.6 + low) / 2 + 0.5, 0], [-19, low + 0.2, 9], [-17.4, low * 0.7 + 3, 18], [-12, low * 0.35 + 8, 26], [-4.4, low * 0.1 + 12, 30.2], ...spiral(5.8, 20, -1, 14, 2.1), ...halt(-1, 0.75)],
  highRoute,
  (low: number): Point[] => highRoute(low - 4.6).map(([x, y, z]) => [-x, y + 4.6, z] as const),
  // Las dos últimas son las más altas y rematan con una vuelta más.
  (low: number): Point[] => highRoute(low - 2, 21, 3.5).map(([x, y, z]) => [x, y + 9.2, z] as const),
  (low: number): Point[] => highRoute(low - 2, 21, 3.5).map(([x, y, z]) => [-x, y + 13.8, z] as const),
];

/** Camino suave con peralte: sirve para la vía y para el vuelo. */
export class Track {
  length: number; crest: number; crestY: number;
  protected pts: Obj[]; private tan: Obj[] = []; protected ups: Obj[] = []; protected rights: Obj[] = [];
  constructor(points: readonly Point[], tilt = 0.55) {
    const curve = new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z)), false, "centripetal");
    curve.arcLengthDivisions = 1200;
    this.length = curve.getLength();
    this.pts = curve.getSpacedPoints(SAMPLES);
    const Y = new Vector3(0, 1, 0), step = this.length / SAMPLES;
    for (let i = 0; i <= SAMPLES; i++) this.tan.push(this.pts[Math.min(SAMPLES, i + 1)].clone().sub(this.pts[Math.max(0, i - 1)]).normalize());
    const bends = this.tan.map((t, i) => {
      const right = t.clone().cross(Y).normalize();
      return this.tan[Math.min(SAMPLES, i + 1)].clone().sub(this.tan[Math.max(0, i - 1)]).dot(right) / (2 * step);
    });
    this.crest = 0; this.crestY = -99;
    this.pts.forEach((p, i) => { if (p.y > this.crestY) { this.crestY = p.y; this.crest = i * step; } });
    for (let i = 0; i <= SAMPLES; i++) {
      let sum = 0, n = 0;
      for (let j = Math.max(0, i - 16); j <= Math.min(SAMPLES, i + 16); j++) { sum += bends[j]; n++; }
      // Peralte suave; plano en la salida y la llegada.
      const ends = Math.min(1, i / 60, (SAMPLES - i) / 50), bank = Math.max(-tilt, Math.min(tilt, (sum / n) * 4.4)) * ends;
      const t = this.tan[i], right = t.clone().cross(Y).normalize(), up = right.clone().cross(t).normalize();
      const u = up.clone().multiplyScalar(Math.cos(bank)).addScaledVector(right, Math.sin(bank));
      this.ups.push(u); this.rights.push(t.clone().cross(u).normalize());
    }
  }
  /** Medidas para comprobar que la vía no choca con nada ni se quiebra. */
  check() {
    const step = this.length / SAMPLES;
    let street = 99, plaza = 99, insideTower = 0, radius = 99;
    this.pts.forEach((p, i) => {
      if (p.z < 6.4 && (Math.abs(p.x) > 7 || p.z < -5)) street = Math.min(street, p.y); else plaza = Math.min(plaza, p.y + 5.2);
      if (Math.abs(p.x) < 9.4 && Math.abs(p.z) < 7) insideTower += 1;
      if (i > 2) radius = Math.min(radius, (step * 2) / Math.max(1e-6, this.tan[i].angleTo(this.tan[i - 2])));
    });
    return { street, plaza, insideTower, radius };
  }
  at(s: number): Frame {
    const x = Math.max(0, Math.min(SAMPLES - 1e-4, (s / this.length) * SAMPLES)), i = Math.floor(x), f = x - i;
    const mix = (list: Obj[]) => list[i].clone().lerp(list[i + 1], f);
    return { p: mix(this.pts), t: mix(this.tan).normalize(), up: mix(this.ups).normalize(), right: mix(this.rights).normalize() };
  }
  /** Coloca un objeto (que mira hacia +z) sobre la vía. */
  place(object: Obj, s: number, lane = 0, lift = 0) {
    const f = this.at(s);
    object.position.copy(f.p).addScaledVector(f.right, lane * laneWidth).addScaledVector(f.up, lift);
    object.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(f.right.clone().negate(), f.up, f.t));
    return f;
  }
}

/** calm = 1 da una caída corta; calm = 0, una honda. */
export class Rail extends Track {
  constructor(calm: number, leg = 0) { super(routes[leg](leg ? -0.6 + calm * 8.6 : -1.2 + calm * 7.8)); }
  speed(s: number) {
    const lift = 3 + Math.min(1, s / 10) * 6;
    let v = s < this.crest ? lift : Math.sqrt(64 + 2 * g * 0.6 * Math.max(0, this.crestY - this.at(s).p.y));
    v = Math.min(v, 16, this.bend(s), Math.sqrt(2 * 6.5 * Math.max(0, this.length - 1.2 - s)) + 0.5);
    return v;
  }
  /** En las curvas cerradas el tren afloja, y empieza a hacerlo antes de entrar: así da tiempo de ver y escoger carril. */
  private limits: number[] = [];
  private bend(s: number) {
    if (!this.limits.length) for (let i = 0; i <= this.length; i++) { const a = this.at(Math.max(0, i - 3)), b = this.at(Math.min(this.length, i + 3)); this.limits.push(Math.max(9, Math.sqrt(grip * 6 / Math.max(0.05, a.t.angleTo(b.t))))); }
    let v = 16; for (let d = 0; d <= 14; d += 1) v = Math.min(v, Math.sqrt(this.limits[Math.min(this.limits.length - 1, Math.floor(s) + d)] ** 2 + 2 * 7 * d));
    return v;
  }
  private fall = -1;
  /** Altura por encima de la cual la vía ya no se dibuja: en el remate en espiral, las vueltas recorridas quedarían entre la cámara y lo que viene. */
  veil(s: number) {
    if (this.fall < 0) { let i = SAMPLES; while (i > 0 && this.pts[i - 1].y > this.pts[i].y - 0.05) i--; this.fall = (i / SAMPLES) * this.length; }
    const k = Math.min(1, (s - this.fall) / 12);
    return k <= 0 ? 99 : (this.crestY + 2) * (1 - k) + (this.at(s).p.y + 2.4) * k;
  }
  build(): { group: Obj; front: Obj } {
    const group = new Group(), front = new Group();
    const line = (side: number, down: number, radius: number, color: string) => {
      const path = [];
      for (let i = 0; i <= SAMPLES; i += 4) path.push(this.pts[i].clone().addScaledVector(this.rights[i], side).addScaledVector(this.ups[i], down));
      const geometry = new TubeGeometry(new CatmullRomCurve3(path), 320, radius, 8);
      const kit = new Kit(); kit.box(0.01, 0.01, 0.01, 0, -200, 0, color);
      const mesh = new Mesh(geometry, metalMaterial.clone());
      mesh.material.vertexColors = false; mesh.material.color.set(color);
      mesh.castShadow = true;
      group.add(mesh);
    };
    line(-laneWidth * 1.5, 0, 0.1, "#d9483b"); line(laneWidth * 1.5, 0, 0.1, "#d9483b"); line(0, -0.42, 0.19, "#8c2f45");
    line(-laneWidth * 0.5, 0, 0.05, "#ffd9a0"); line(laneWidth * 0.5, 0, 0.05, "#ffd9a0");
    const ties = new Kit(), posts = new Kit(), frontPosts = new Kit(), holder = new Group();
    const count = Math.round(this.length / 1.25);
    for (let i = 0; i <= count; i++) {
      this.place(holder, (i / count) * this.length, 0, -0.16);
      const r = holder.rotation;
      ties.box(laneWidth * 3.1, 0.12, 0.34, holder.position.x, holder.position.y, holder.position.z, i % 2 ? "#f2b632" : "#f7d98d", [r.x, r.y, r.z]);
    }
    let hasFront = false;
    for (let s = 3; s < this.length - 1; s += 6.2) {
      const { p } = this.at(s), ground = p.z > 5.4 ? -5.2 : 0;
      if (Math.abs(p.x) < 9 && Math.abs(p.z) < 9.4 && p.z > -7) { continue; }
      if (p.y - ground < 1) continue;
      const blocked = this.pts.some((q) => q.y < p.y - 2 && Math.hypot(q.x - p.x, q.z - p.z) < 4.6);
      if (blocked) continue;
      const inFront = p.z > 9 && Math.abs(p.x) < 15.5, kit = inFront && p.y > 0 ? frontPosts : posts, h = p.y - 0.5 - ground;
      if (kit === frontPosts) hasFront = true;
      kit.box(0.42, h, 0.42, p.x, ground + h / 2, p.z, "#fff3d6").box(1, 0.4, 1, p.x, ground + 0.2, p.z, "#b98d62");
      for (let y = ground + 2.4; y < p.y - 1.2; y += 3) kit.box(0.62, 0.22, 0.62, p.x, y, p.z, "#2f8f93");
    }
    group.add(ties.build(), posts.build());
    if (hasFront) front.add(frontPosts.build());
    group.add(front);
    return { group, front };
  }
}

export function makeCar(color: string, trim: string): Obj {
  const kit = new Kit().soft(1.02, 0.22, 1.5, 0, 0.24, 0, "#3a2419", 0.08).soft(1.06, 0.46, 1.52, 0, 0.5, 0, color, 0.15).soft(0.8, 0.34, 0.34, 0, 0.6, 0.72, color, 0.13)
    .soft(1.1, 0.1, 1.56, 0, 0.7, 0, trim, 0.05).soft(0.86, 0.7, 0.16, 0, 0.98, -0.66, color, 0.07).soft(0.24, 0.24, 0.1, -0.26, 0.56, 0.88, "#ffe3a0", 0.06).soft(0.24, 0.24, 0.1, 0.26, 0.56, 0.88, "#ffe3a0", 0.06);
  for (const x of [-0.48, 0.48]) for (const z of [-0.5, 0.5]) kit.tube(0.17, 0.17, 0.12, x, 0.15, z, "#1d1410", [0, 0, Math.PI / 2], 14);
  return kit.build({ ink: true });
}
