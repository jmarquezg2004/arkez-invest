// Montaña rusa de La Torre del Ahorro: trazado, física sencilla y cosas que se recogen.
import { CatmullRomCurve3, Group, Matrix4, Mesh, TubeGeometry, Vector3 } from "three";
import { Kit, metalMaterial, type Obj } from "./family-tower-kit.ts";

export const laneWidth = 1.05;
const SAMPLES = 640;
const g = 9.8;

export type Pickup = { s: number; lane: number; kind: "coin" | "treat"; taken?: boolean };
export type Frame = { p: Obj; t: Obj; up: Obj; right: Obj };

/** Trazado de cada subida: del sótano al piso 1 y del piso 1 al 2. low = altura al final de la caída. */
const routes = [
  (low: number) => [[4.5, -4.3, 12], [10, -4.3, 12.2], [15.6, -3.4, 13], [19.8, -0.9, 11.2], [21, 2, 6], [19.8, 5.4, -1.5], [15.8, 9.8, -10], [8, 13.4, -14.6], [-1, 16.6, -15.2], [-9.5, 18.2, -13.4],
    [-15, 17.6, -7], [-16.8, (17.6 + low) / 2 + 0.5, 0], [-16.2, low, 8.6], [-12, low + 0.5, 14], [-5, low * 0.35 + 5.6, 17.2], [2.5, 8.4, 18.6], [9.5, 8, 18.4], [14.8, 6.9, 15.6], [15.6, 5.3, 11.4], [11.6, 3.1, 8.7], [5.5, 1.2, 8.6], [-1.5, 0.75, 8.6]],
  // Sale hacia el otro lado, sube por encima de la azotea, cae y da una vuelta en espiral sobre la plaza.
  (low: number) => [[-3.5, 0.8, 9.4], [-9, 1, 9.8], [-14.6, 2.2, 10], [-18.8, 4.6, 6.4], [-19.8, 8, -0.5], [-18, 12.6, -8.5], [-12, 17.4, -14], [-3, 21.8, -15.6], [6, 25, -14.4], [13.4, 26.6, -9.6],
    [17.8, 25.2, -2.6], [19.4, (25.2 + low) / 2, 4.4], [18.6, low, 12.6], [13, low + 0.5, 19.6], [5, low * 0.6 + 3, 22], [-2.2, low * 0.4 + 5.2, 19], [-3.8, low * 0.25 + 7, 13.6], [0.6, low * 0.1 + 9.2, 10], [6.8, 11, 11], [9.2, 12.2, 16.6], [4.6, 13, 21.8], [-4, 12.8, 23.2], [-12.4, 11, 19], [-15.4, 8.8, 13], [-11.4, 6.8, 9.2], [-5, 5.6, 8.6], [1.5, 5.35, 8.6]],
];

/** calm = 1 da una caída corta; calm = 0, una honda. */
export class Rail {
  length: number; crest: number; crestY: number;
  private pts: Obj[]; private tan: Obj[] = []; private ups: Obj[] = []; private rights: Obj[] = [];
  constructor(calm: number, leg = 0) {
    const low = leg ? -0.6 + calm * 8.6 : -1.2 + calm * 7.8;
    const curve = new CatmullRomCurve3(routes[leg](low).map(([x, y, z]) => new Vector3(x, y, z)), false, "centripetal");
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
      const ends = Math.min(1, i / 60, (SAMPLES - i) / 50), bank = Math.max(-0.55, Math.min(0.55, (sum / n) * 4.4)) * ends;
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
  speed(s: number) {
    const lift = 3 + Math.min(1, s / 10) * 6;
    let v = s < this.crest ? lift : Math.sqrt(64 + 2 * g * 0.6 * Math.max(0, this.crestY - this.at(s).p.y));
    v = Math.min(v, 16.5, Math.sqrt(2 * 6.5 * Math.max(0, this.length - 1.2 - s)) + 0.5);
    return v;
  }
  pickups(rng: () => number): Pickup[] {
    const list: Pickup[] = [];
    let lane = 0;
    for (let s = 16; s < this.length - 22; s += 7.5) {
      const next = Math.max(-1, Math.min(1, lane + (rng() < 0.5 ? -1 : 1)));
      lane = next === lane ? -lane || 1 : next;
      for (let i = 0; i < 3; i++) list.push({ s: s + i * 1.35, lane, kind: "coin" });
      if (rng() < 0.6) list.push({ s: s + 1.35, lane: lane === 0 ? (rng() < 0.5 ? -1 : 1) : 0, kind: "treat" });
    }
    return list;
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
