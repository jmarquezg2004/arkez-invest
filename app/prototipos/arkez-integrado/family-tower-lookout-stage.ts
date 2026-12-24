// Lo que se ve en El Mirador: terraza, canastas en globos sobre la ciudad, la ola del mercado y el faro contra estafas.
import { AdditiveBlending, Color, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PointLight, RingGeometry, Vector3 } from "three";
import { coinAt, LookoutPlay, nests, sea, plank } from "./family-tower-lookout";
import { glowMaterial, Kit, metalMaterial, type Doll, type Obj } from "./family-tower-kit";
import type { Pen } from "./family-tower-bank-stage";
import { room } from "./family-tower-world";

const ink = "#1d1410", gold = "#f2b632", cream = "#f7f0df", mint = "#8dffcf", red = "#e8604c", wood = "#c98a4b", V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const mix = (a: number, b: number, k: number) => a + (b - a) * k, clamp = (v: number) => Math.max(0, Math.min(1, v));
/** Alto con que se dibuja la línea del mercado: más empinada que en los números, para que la caída se sienta. */
const tall = 1.55, lamp = { y: 3.5, z: 2.6 };

/** Sala del mirador: mismas medidas que las demás, así comparte cámara y luces. Ventanal al cielo, telescopio y mapa de vientos. */
export function makeLookout(): { group: Obj; lights: Obj[]; gears: Obj[] } {
  const group = new Group(), F = room.floor, k = new Kit(), m = new Kit(), glow = new Kit(), wall = "#3c6f8f", trim = "#f4ead2";
  for (let x = 0; x < 15; x++) k.box(0.97, 0.2, 10.8, -7 + x, F - 0.1, -0.1, x % 2 ? "#c98f58" : "#b97f4b", [0, 0, 0], 0);
  // Pared del fondo con tres ventanales redondeados: cielo, ciudad y nubes.
  k.box(15, 5, 0.4, 0, F + 2.5, -5.8, wall).box(15, 0.9, 0.5, 0, F + 0.45, -5.6, trim).box(15, 0.14, 0.56, 0, F + 0.95, -5.56, gold);
  for (const [x, w] of [[-4.9, 3.6], [0.2, 4.6], [5.2, 3.4]]) {
    k.soft(w + 0.4, 3, 0.2, x, F + 2.7, -5.6, trim, 0.12); glow.soft(w, 2.6, 0.12, x, F + 2.7, -5.46, "#8fd6ee", 0.1);
    for (let i = 0; i < Math.round(w / 0.6); i++) { const h = 0.5 + ((i * 7 + Math.round(x * 3) + 30) % 5) * 0.24; k.box(0.5, h, 0.06, x - w / 2 + 0.4 + i * 0.6, F + 1.42 + h / 2, -5.36, ["#f2a65a", "#e8604c", "#ffd98a", "#5b87a8"][i % 4]); }
    k.soft(0.9, 0.26, 0.08, x - w * 0.2, F + 3.4, -5.36, "#ffffff", 0.1).soft(0.7, 0.22, 0.08, x + w * 0.24, F + 3.7, -5.36, "#ffffff", 0.1).box(0.1, 2.6, 0.1, x, F + 2.7, -5.34, trim);
  }
  for (const x of [-7.4, 7.4]) k.box(0.4, 5, 10.6, x, F + 2.5, 0.1, wall).box(0.5, 0.9, 10.6, x, F + 0.45, 0.1, trim).box(0.56, 0.14, 10.6, x, F + 0.95, 0.1, gold);
  k.box(15.8, 0.5, 11.2, 0, -0.27, 0, "#50616e").box(14.8, 0.08, 10.2, 0, -0.56, 0, trim); for (let i = 0; i < 4; i++) k.box(14.6, 0.3, 0.3, 0, -0.72, -4 + i * 2.6, wood);
  // Telescopio sobre trípode.
  for (let i = 0; i < 3; i++) { const a = i * 2.1; k.tube(0.06, 0.07, 1.9, -5.6 + Math.cos(a) * 0.36, F + 0.95, -3 + Math.sin(a) * 0.36, ink, [Math.sin(a) * -0.36, 0, Math.cos(a) * 0.36], 8); }
  m.tube(0.24, 0.34, 2, -5.6, F + 2.2, -3.1, "#ffcf5a", [-1.15, 0.2, 0], 18).tube(0.4, 0.4, 0.2, -5.42, F + 2.6, -4, "#e8a92c", [-1.15, 0.2, 0], 18);
  // Mesa con el mapa de vientos y maquetas de globos.
  k.soft(2.6, 0.2, 1.5, 5.2, F + 1, -3.2, wood, 0.06); for (const x of [4.1, 6.3]) for (const z of [-3.7, -2.7]) k.box(0.16, 1, 0.16, x, F + 0.5, z, "#8a5a34"); k.soft(2.1, 0.06, 1.1, 5.2, F + 1.13, -3.2, "#cfeee6", 0.02);
  for (let i = 0; i < 6; i++) k.box(0.36, 0.03, 0.07, 4.4 + i * 0.3, F + 1.18, -3.3 + Math.sin(i * 1.3) * 0.24, red, [0, Math.cos(i * 1.3) * -0.7, 0]);
  for (const [x, z, hue] of [[-3, 3.4, red], [6.2, 2.6, "#2f8f6b"], [-6.3, 1.4, gold]] as const) { for (const [r, y] of [[0.42, 0], [0.56, 0.26], [0.42, 0.52]]) k.tube(r * 0.9, r, 0.28, x, -1.75 + y, z, hue, [0, 0, 0], 16); k.soft(0.36, 0.28, 0.36, x, -2.45, z, wood, 0.05); for (const s of [-0.13, 0.13]) k.box(0.02, 0.5, 0.02, x + s, -2.15, z, ink); k.box(0.02, 0.6, 0.02, x, -0.9, z, ink); }
  for (const [x, z] of [[-6.5, 3], [6.6, 0]]) { k.tube(0.42, 0.3, 0.6, x, F + 0.32, z, red, [0, 0, 0], 14); for (let i = 0; i < 6; i++) k.soft(0.26, 0.9, 0.12, x + Math.cos(i) * 0.24, F + 1, z + Math.sin(i) * 0.24, i % 2 ? "#4c9a67" : "#5fb26d", 0.05, [Math.sin(i) * 0.4, i, Math.cos(i) * -0.4]); }
  k.soft(4.2, 0.05, 2.5, 0, F + 0.03, 2.3, "#2b6f87", 0.02).soft(3.7, 0.07, 2, 0, F + 0.035, 2.3, gold, 0.02).soft(3.4, 0.09, 1.7, 0, F + 0.035, 2.3, "#3f93ae", 0.02);
  group.add(k.build(), m.build({ material: metalMaterial }), glow.build({ material: glowMaterial, cast: false }));
  const vane = new Group(); vane.position.set(2.95, F + 3.2, -5.2); const w = new Kit().tube(0.6, 0.6, 0.1, 0, 0, 0, trim, [Math.PI / 2, 0, 0], 24).tube(0.14, 0.14, 0.24, 0, 0, 0, gold, [Math.PI / 2, 0, 0], 12); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; w.box(0.46, 0.14, 0.14, Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.06, i ? "#5b87a8" : red, [0, 0, a]); } vane.add(w.build({ cast: false })); group.add(vane);
  const lights = [[-3.4, -1.9, 1.6, 32, 16], [3.8, -1.9, 1.6, 30, 16], [0, F + 2.8, -2.6, 11, 8]].map(([x, y, z, power, far]) => { const light = new PointLight("#ffdfae", power, far, 1.7); light.position.set(x, y, z); group.add(light); return light; });
  return { group, lights, gears: [vane] };
}

type Balloon = { root: Obj; eggs: Obj[]; drop: number; spin: number };
type Boat = { root: Obj; flag: Obj; id: number };

export class LookoutShow {
  readonly root: Obj = new Group();
  private deck: Obj = new Group(); private balloons: Balloon[] = []; private cloud: Obj = new Group(); private bolt: Obj; private pile: Obj[] = []; private flights: Obj[] = []; private flash = 0; private cloudX = 0;
  private board: Obj = new Group(); private base = 0;
  private port: Obj = new Group(); private boats: Boat[] = []; private beam: Obj; private disc: Obj; private head: Obj = new Group(); private honk = 0; private hue = new Color();

  constructor() {
    const egg = () => { const g = new Group(); g.add(new Kit(2).soft(0.52, 0.64, 0.52, 0, 0, 0, "#fff6e0", 0.25).soft(0.54, 0.12, 0.54, 0, 0.02, 0, gold, 0.06).build({ ink: true })); return g; };
    // Terraza desde donde se lanzan los huevos.
    const d = new Kit(2); for (let i = 0; i < 9; i++) d.box(0.98, 0.26, 3, -4 + i, -0.14, 0.4, i % 2 ? "#c98f58" : "#b97f4b"); d.soft(9.4, 0.3, 0.3, 0, -0.1, -1.1, "#2f8f6b", 0.08);
    for (let i = 0; i < 9; i++) d.soft(0.14, 0.62, 0.14, -4.4 + i * 1.1, 0.3, -1.05, cream, 0.04); d.soft(9.2, 0.14, 0.2, 0, 0.64, -1.05, cream, 0.05); d.box(8.4, 3.4, 2, 0, -2, 0.4, "#e8a868").box(8.8, 0.3, 2.3, 0, -0.5, 0.4, cream);
    this.deck.add(d.build({ ink: true })); for (let i = 0; i < nests.eggs + 1; i++) { const e = egg(); this.pile.push(e); this.deck.add(e); } for (let i = 0; i < 4; i++) { const e = egg(); e.visible = false; this.flights.push(e); this.deck.add(e); }
    [red, "#2f8f6b", gold].forEach((hue, i) => {
      const root = new Group(), k = new Kit(2);
      [[0.45, 0.8, 0.4, 1.7], [0.8, 1.15, 0.5, 2.15], [1.15, 1.15, 0.55, 2.68], [1.15, 0.85, 0.5, 3.2], [0.85, 0.3, 0.4, 3.65]].forEach(([low, high, h, y], n) => k.tube(high, low, h, 0, y, 0, n % 2 ? cream : hue, [0, 0, 0], 20));
      for (const x of [-0.6, 0.6]) k.box(0.05, 1.3, 0.05, x * 0.85, 0.95, 0, ink, [0, 0, x * 0.2]);
      k.soft(1.7, 0.16, 1.3, 0, -0.3, 0, "#a86c3a", 0.05); for (const z of [-0.6, 0.6]) k.soft(1.7, 0.5, 0.12, 0, -0.02, z, wood, 0.05).soft(1.8, 0.12, 0.18, 0, 0.24, z, "#8a5a34", 0.05); for (const x of [-0.82, 0.82]) k.soft(0.12, 0.5, 1.3, x, -0.02, 0, wood, 0.05).soft(0.18, 0.12, 1.3, x, 0.24, 0, "#8a5a34", 0.05);
      root.add(k.build({ ink: true })); const eggs = Array.from({ length: nests.eggs + 1 }, (_, n) => { const e = egg(); e.position.set(-0.5 + (n % 3) * 0.5, 0.26 + Math.floor(n / 3) * 0.34, 0.16 - Math.floor(n / 3) * 0.08); e.visible = false; root.add(e); return e; });
      root.position.set(nests.spots[i], nests.high, -1.6); this.balloons.push({ root, eggs, drop: 0, spin: 0 }); this.deck.add(root);
    });
    const c = new Kit(2); for (const [x, y, w, h] of [[0, 0, 2.4, 0.9], [-1, 0.2, 1.4, 0.9], [1, 0.24, 1.5, 1], [0.1, 0.6, 1.5, 0.9]]) c.soft(w, h, 1.3, x, y, 0, y > 0.5 ? "#7d879b" : "#5c667a", 0.4); this.cloud.add(c.build({ ink: true }));
    this.bolt = new Kit().box(0.3, 1.1, 0.12, 0.16, -0.9, 0.1, "#ffe14d", [0, 0, -0.4]).box(0.7, 0.24, 0.12, 0, -1.4, 0.1, "#ffe14d").box(0.26, 1.2, 0.12, -0.16, -2, 0.1, "#ffe14d", [0, 0, -0.4]).build({ material: glowMaterial, cast: false }); this.cloud.add(this.bolt); this.deck.add(this.cloud);

    // Tabla de surf.
    const s = new Kit(2).soft(plank.half * 2 + 0.9, 0.2, 1.3, 0, 0, 0, "#fff3d6", 0.09); for (const e of [-1, 1]) s.soft(0.8, 0.24, 1.14, e * plank.half, 0.01, 0, red, 0.08).soft(0.5, 0.22, 1.2, e * (plank.half - 0.8), 0.01, 0, gold, 0.07); s.soft(plank.green * 2, 0.26, 1.34, 0, 0.01, 0, "#3fd07f", 0.08); this.board.add(s.build({ ink: true }));

    // Puerto: faro con balcón y tres muelles.
    const p = new Kit(2); [0, 1, 2, 3].forEach((i) => p.tube(1.5 - i * 0.12, 1.62 - i * 0.12, 1.5, 0, -4.7 + i * 1.5, 3.4, i % 2 ? cream : red, [0, 0, 0], 24)); p.tube(1.95, 1.7, 0.3, 0, 1.36, 3.4, "#27424f", [0, 0, 0], 28);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; p.tube(0.05, 0.05, 0.6, Math.cos(a) * 1.8, 1.8, 3.4 + Math.sin(a) * 1.8, cream, [0, 0, 0], 8); }
    for (const x of sea.lanes) { for (let i = 0; i < 4; i++) p.box(1.9, 0.18, 0.7, x, 0.36, -1.9 + i * 0.76, i % 2 ? "#b97f4b" : wood); for (const s of [-0.9, 0.9]) p.tube(0.12, 0.12, 1.4, x + s, 0.1, -2, "#8a5a34", [0, 0, 0], 10); }
    this.port.add(p.build({ ink: true })); const g = new Kit(); for (const x of sea.lanes) for (const s of [-0.9, 0.9]) g.soft(0.26, 0.3, 0.26, x + s, 0.95, -2, "#ffe39a", 0.08); g.tube(4.4, 4.4, 0.1, 13, 13, -38, "#fff3c9", [Math.PI / 2, 0, 0], 32); this.port.add(g.build({ material: glowMaterial, cast: false }));
    const l = new Kit(2).tube(0.42, 0.42, 0.5, 0, 0, 0, "#27424f", [Math.PI / 2, 0, 0], 18).tube(0.52, 0.42, 0.3, 0, 0, -0.36, gold, [-Math.PI / 2, 0, 0], 18); this.head.add(l.build({ ink: true }), new Kit().tube(0.4, 0.4, 0.06, 0, 0, -0.52, "#fff6cf", [Math.PI / 2, 0, 0], 18).build({ material: glowMaterial, cast: false })); this.head.position.set(-1.35, lamp.y - 0.7, lamp.z); this.port.add(this.head);
    for (let i = 0; i < 6; i++) {
      const root = new Group(), b = new Kit(2); b.soft(1.7, 0.6, 2.6, 0, 0.1, 0, "#8a5a34", 0.24).soft(1.9, 0.18, 2.8, 0, 0.42, 0, cream, 0.08).tube(0.08, 0.08, 3.2, 0, 1.9, 0, ink, [0, 0, 0], 10).soft(2.3, 2, 0.12, 0, 2.2, 0.1, "#fffaf0", 0.1).box(2.3, 0.2, 0.16, 0, 1.4, 0.1, "#5b87a8").box(2.3, 0.2, 0.16, 0, 3, 0.1, "#5b87a8");
      root.add(b.build({ ink: true })); const flag = new Mesh(new CylinderGeometry(0.3, 0.3, 0.1, 16), new MeshBasicMaterial({ toneMapped: false })); flag.rotation.x = Math.PI / 2; flag.position.set(0, 3.75, 0.1); root.add(flag); root.visible = false; this.port.add(root); this.boats.push({ root, flag, id: 0 });
    }
    const light = (opacity: number) => new MeshBasicMaterial({ color: "#ffe9a0", transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, toneMapped: false, fog: false });
    const shape = new CylinderGeometry(0.3, 1.5, 1, 24, 1, true); shape.translate(0, -0.5, 0); shape.rotateX(Math.PI / 2); this.beam = new Mesh(shape, light(0.3)); this.disc = new Mesh(new RingGeometry(0.02, 1.9, 32), light(0.42)); this.disc.rotation.x = -Math.PI / 2; this.port.add(this.beam, this.disc);
    this.root.add(this.deck, this.board, this.port);
  }

  start(play: LookoutPlay) {
    this.root.visible = true; this.deck.visible = play.kind === "spread"; this.board.visible = play.kind === "surf"; this.port.visible = play.kind === "beam";
    this.balloons.forEach((b) => { b.drop = b.spin = 0; }); this.cloudX = 9; this.flash = 0; this.base = play.kind === "surf" ? play.height(0) * tall : 0; this.boats.forEach((b) => { b.root.visible = false; });
  }
  /** Altura del avatar en la ola, medida desde la cámara. */
  rise(play: LookoutPlay) { return play.height(play.far) * tall - this.base; }
  /** La tabla flota sobre la ola: apoya las dos puntas y nunca se hunde en la cresta. */
  private float(play: LookoutPlay) {
    const at = (x: number) => play.height(play.far + x) * tall, w = plank.half, g = Math.atan((at(w) - at(-w)) / (2 * w)); let y = -99;
    for (let x = -w; x <= w; x += 0.45) y = Math.max(y, at(x) - x * Math.tan(g));
    // La tabla se inclina hacia donde empuja: lo que se ve es lo que se siente. Salta en cada cresta.
    const lift = Math.abs(this.lean) * w * 0.55 + this.hop; return { g: g + this.lean, y: y - this.base + lift };
  }
  private lean = 0; private hop = 0; private yaw = 0;
  horn() { this.honk = 1; }
  strike() { this.flash = 1; }

  pose(play: LookoutPlay, hero: Doll, pen: Pen, punch: number) {
    const c = pen.clock, r = hero.root, Y = pen.sky, still = pen.still; hero.body.rotation.set(0, 0, 0); hero.body.position.y = 0; hero.head.rotation.set(0, 0, 0); hero.legL.rotation.x = hero.legR.rotation.x = 0; r.scale.setScalar(1);
    if (play.kind === "spread") {
      const run = Math.min(1, Math.abs(play.vx) / 4), step = Math.sin(c * 15) * run * 0.8; r.position.set(play.x, Y + Math.abs(step) * 0.08, 0.5); r.rotation.set(0, Math.sign(play.vx) * run * 0.8, 0);
      hero.legL.rotation.x = step; hero.legR.rotation.x = -step; const hide = play.act4 === "storm"; hero.armL.rotation.set(punch > 0.2 ? -2.9 : hide ? -2.4 : play.hand ? -1.2 : -step, 0, hide ? -0.6 : 0.2); hero.armR.rotation.set(punch > 0.2 ? -2.9 : hide ? -2.4 : play.hand ? -1.2 : step, 0, hide ? 0.6 : -0.2); if (hide && !still) hero.body.rotation.z = Math.sin(c * 24) * 0.04;
    } else if (play.kind === "surf") {
      const { g, y } = this.float(play), wet = play.stun > 0, lean = wet ? 0 : -Math.sign(play.x) * play.wobble * 0.5 + (still ? 0 : Math.sin(c * 17) * play.wobble * 0.3), run = play.dir ? Math.sin(c * 16) * 0.8 : 0, jump = play.stage ? Math.abs(Math.sin(c * 5)) * 0.9 : 0;
      this.board.position.set(0, Y + y + 0.16 + (wet ? 0.1 : 0), 0); this.board.rotation.set(wet && !still ? Math.sin(c * 4) * 0.5 : this.yaw * 0.7, wet ? 0 : this.yaw, g);
      r.position.set(play.x * Math.cos(g) - Math.sin(g) * 0.12, Y + y + play.x * Math.sin(g) + (wet ? -0.55 + Math.sin(c * 6) * 0.12 : 0.27) + jump, wet ? 1.5 : 0); r.rotation.set(0, wet ? 0 : play.dir * 1.2 || 0.2, 0); hero.body.rotation.z = lean;
      hero.legL.rotation.x = wet ? 0 : run; hero.legR.rotation.x = wet ? 0 : -run; hero.armL.rotation.set(wet || play.stage ? -2.9 : -1.5, 0, -0.5 - play.wobble); hero.armR.rotation.set(wet || play.stage ? -2.9 : -1.2 + play.wobble, 0, 0.6 + play.wobble);
    } else {
      r.position.set(0.35, Y + 1.5, 3.3); r.rotation.set(0, Math.PI - Math.atan2(play.light, 14) * 1.6 - 0.35, 0); hero.armL.rotation.set(-1.35, 0, 0.2); hero.armR.rotation.set(this.honk > 0.1 ? -2.9 : -1.35, 0, -0.2); hero.body.position.y = this.honk * 0.12;
    }
  }

  draw(play: LookoutPlay, pen: Pen, dt: number) { this.honk = Math.max(0, this.honk - dt * 2); if (play.kind === "spread") this.baskets(play, pen, dt); else if (play.kind === "surf") this.ride(play, pen, dt); else this.harbor(play, pen, dt); }

  private brush(pen: Pen) {
    const { one, blocks, tint, sky } = pen; let n = 0;
    return {
      put: (x: number, y: number, z: number, w: number, h: number, d: number, hue: string, roll = 0) => { if (n >= 420) return; one.position.set(x, sky + y, z); one.rotation.set(0, 0, roll); one.scale.set(w / 2.7, h / 0.9, d / 3.7); one.updateMatrix(); blocks.setColorAt(n, tint.set(hue)); blocks.setMatrixAt(n++, one.matrix); },
      end: () => { blocks.count = n; blocks.instanceMatrix.needsUpdate = true; blocks.instanceColor.needsUpdate = true; one.scale.setScalar(1); one.rotation.set(0, 0, 0); },
    };
  }
  /** Ciudad de bloques al fondo, abajo de la terraza. */
  private city(put: ReturnType<LookoutShow["brush"]>["put"], low: number, z: number, shift = 0) {
    const hues = ["#f2a65a", "#e8806a", "#ffd98a", "#7fa8c4", "#c98fb8"];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 18; i++) { const h = 3 + ((i * 7 + r * 5) % 6) * 1.1 + r * 1.6, x = (((i * 3.6 - shift * (0.5 - r * 0.12)) % 64.8) + 64.8) % 64.8 - 32.4; put(x, low + h / 2, z - r * 6, 2.7, h, 2.7, hues[(i + r * 2) % 5]); put(x, low + h * 0.66, z - r * 6 + 0.05, 1.5, h * 0.4, 2.7, "#fff1c4"); }
  }

  // ---------- Canastas en globos ----------
  private baskets(play: LookoutPlay, pen: Pen, dt: number) {
    const c = pen.clock, still = pen.still, { put, end } = this.brush(pen), storm = play.act4 === "storm"; this.deck.position.y = pen.sky; this.flash = Math.max(0, this.flash - dt * 2.4);
    this.city(put, -9, -17); for (let i = 0; i < 12; i++) { const x = (((i * 6.1 + c * (still ? 0 : 0.6)) % 48) + 48) % 48 - 24, y = 3 + (i % 4) * 2.4; put(x, y, -20 - (i % 3) * 3, 3.6, 0.9, 2, "#ffffff"); put(x + 0.5, y + 0.6, -20 - (i % 3) * 3, 2, 0.8, 1.8, "#fff3e6"); } end(); pen.goods.count = 0; pen.goods.instanceMatrix.needsUpdate = true;
    const top = Math.max(...play.load);
    this.balloons.forEach((b, i) => {
      const n = play.load[i], hit = play.hit === i && play.dropped, sag = n * 0.07;
      if (hit) { b.drop += dt * (4 + b.drop * 1.4); b.spin += dt * 2.6; } else { b.drop = b.drop < 0.02 ? 0 : Math.min(b.drop, 9) * (1 - Math.min(1, dt * 4.5)); b.spin *= 1 - Math.min(1, dt * 4); }
      // La más pesada cuelga más abajo y se mece: se ve cuál está en peligro.
      const danger = play.act4 === "fill" && n === top && n > 2 && !play.bolting && play.load.some((o) => o < n - 1);
      b.root.position.y = nests.high - sag - Math.min(b.drop, 14) + (still ? 0 : Math.sin(c * 1.6 + i * 2) * 0.09); b.root.rotation.z = b.spin * 0.5 + (still ? 0 : Math.sin(c * (danger ? 9 : 1.3) + i) * (danger ? 0.08 : 0.03));
      const flying = play.things.filter((t) => t.kind === "egg" && t.x === nests.spots[i]).length; b.eggs.forEach((e, k) => { e.visible = k < n - flying; });
      pen.sign(i, hit ? "" : play.act4 === "hatch" && n ? `+$${n * nests.pay}` : `${n}`, play.act4 === "hatch" && n ? mint : danger || storm && play.hit === i ? "#ff9a8a" : "#fffaf0", nests.spots[i], nests.high - 0.86 - sag, -0.7, 0.78);
    });
    let f = 0; for (const t of play.things) if (t.kind === "egg" && f < 4) { const e = this.flights[f++]; e.visible = true; e.position.set(t.x, t.y, t.z + 0.4); e.rotation.z = c * 9; } for (; f < 4; f++) this.flights[f].visible = false;
    // Los huevos que faltan: uno en las manos, el resto en fila detrás de la baranda.
    this.pile.forEach((e, i) => { e.visible = i < play.hand && play.act4 === "fill"; if (i === 0) e.position.set(play.x, 1.05, 0.95); else e.position.set(-1.5 + i * 0.5, 0.25, 1.55); });
    const to = play.hit >= 0 && play.act4 !== "fill" ? nests.spots[play.hit] : 9; this.cloudX += (to - this.cloudX) * Math.min(1, dt * 3.4); this.cloud.position.set(this.cloudX, 7.6 + (still ? 0 : Math.sin(c * 2) * 0.1), -1.5); this.cloud.visible = this.cloudX < 8.6; this.bolt.visible = play.bolting && (still || Math.sin(c * 50) > -0.8); this.bolt.position.set(0, 0.2, 1.7); this.bolt.scale.set(2, 1.5, 1.5);
    pen.sign(3, play.cue ? pen.label(play.cue) : "", play.cue === "tormenta" ? "#ff9a8a" : play.cue === "reparte" ? "#ffd08a" : "#ffe58a", play.cue === "tormenta" ? 0 : Math.max(-1.7, Math.min(1.7, play.x)), play.cue === "tormenta" ? 1.95 : -0.5, 1.6, 0.52);
    pen.scene.background.copy(this.hue.set("#ffc48a")).lerp(new Color("#6f7f9c"), storm ? 0.65 : 0); pen.scene.fog.color.copy(pen.scene.background);
  }

  // ---------- La ola del mercado: barras de una gráfica que forman el mar ----------
  private ride(play: LookoutPlay, pen: Pen, dt: number) {
    const { clock: c, one, still, sky } = pen, { put, end } = this.brush(pen), far = play.far, live = !play.stage && !play.stun;
    this.lean += ((live ? -play.force * 0.085 : 0) * (still ? 0.4 : 1) - this.lean) * Math.min(1, dt * 9); this.yaw += ((live && !still ? Math.sin(c * 2.1) * 0.16 + (play.blowing ? Math.sin(c * 26) * 0.07 : 0) : 0) - this.yaw) * Math.min(1, dt * 10); this.hop = still || !live ? 0 : Math.max(0, Math.sin(c * 3.4)) * 0.34 + (play.blowing ? Math.abs(Math.sin(c * 17)) * 0.14 : 0); this.base += (play.height(far) * tall - this.base) * Math.min(1, dt * 1.5); const at = (s: number) => play.height(s) * tall - this.base;
    const w = 0.9, first = Math.floor((far - 15) / w); // Cada barra es un día: verde si sube, coral si cae.
    for (let i = 0; i < 44; i++) { const s = (first + i) * w, x = s - far, y = at(s), up = play.slope(s) > 0.03, down = play.slope(s) < -0.03, g = Math.atan(play.slope(s) * tall); put(x, y - 7.1, 0, w * 0.86, 14, 3, up ? "#2f9fb0" : down ? "#e8806a" : "#5fb9c4"); put(x, y - 0.02, 0, w * 1.12, 0.2, 3.1, up ? "#a6ffd9" : down ? "#ffd0b8" : "#ffffff", g); if (i % 2) put(x, y - 0.35 - (i % 3) * 0.5, 1.52, 0.3, 0.12, 0.06, "#ffffff", g); }
    this.city(put, -9 - this.base * 0.12, -16, far); for (let i = 0; i < 10; i++) { const x = (((i * 6.9 - far * 0.3) % 56) + 56) % 56 - 28, y = 5 + (i % 4) * 2; put(x, y, -24, 3.8, 0.9, 2, "#ffffff"); put(x + 0.5, y + 0.6, -24, 2.2, 0.8, 1.8, "#fff3e6"); } end();
    let n = pen.coins.count; for (let i = play.coin; coinAt(i) < far + 24 && n < 140; i++) { const s = coinAt(i); one.position.set(s - far, sky + at(s) + 1.15 + (still ? 0 : Math.sin(c * 3 + i) * 0.08), 0); one.rotation.set(0, c * 2.4 + i, 0); one.scale.setScalar(1.7); one.updateMatrix(); pen.coins.setMatrixAt(n++, one.matrix); } one.scale.setScalar(1); one.rotation.set(0, 0, 0); pen.coins.count = n; pen.coins.instanceMatrix.needsUpdate = true; pen.goods.count = 0; pen.goods.instanceMatrix.needsUpdate = true;
    const { y, g: tilt } = this.float(play); if (!play.stage && !still) pen.burst(V(-plank.half, sky + y - plank.half * Math.sin(tilt) + 0.1, (Math.random() - 0.5) * 0.8), play.stun > 0 ? 3 : 1, ["#ffffff", "#bff3ff"], play.stun > 0 ? 4 : 2.4, 0.18, 0.5);
    // La noticia sopla: rayas de viento que cruzan hacia donde empujan.
    if (play.blowing && !still) for (let i = 0; i < 2; i++) pen.burst(V(-play.gust * (3 + Math.random() * 3), sky + y + 0.6 + Math.random() * 2.6, 1 + Math.random()), 1, ["#ffffff", "#ffe14d"], 5, 0.16, 0.45);
    const news = play.cue.startsWith("noticia"), off = news || play.cue === "caida" || play.cue === "subida"; pen.sign(0, play.cue ? pen.label(play.cue) : "", news ? "#ff9a8a" : off ? "#ffe14d" : mint, 0, y + 3.6, 0.6, off ? 0.74 + (still ? 0 : Math.abs(Math.sin(c * 7)) * 0.08) : 0.56);
    // Barra de equilibrio en la punta: si se llena, al agua.
    let b = 0; for (let i = 0; i < 8; i++) { if (i / 8 >= play.wobble) break; one.position.set(play.x - 0.84 + i * 0.24, sky + y + play.x * Math.sin(tilt) - 0.45, 1.75); one.rotation.set(0, 0, 0); one.scale.set(2.6, 2.6, 0.06); one.updateMatrix(); pen.bright.setMatrixAt(b, one.matrix); pen.bright.setColorAt(b++, pen.tint.set(i < 4 ? "#ffe14d" : "#ff5a4a")); } pen.bright.count = b; pen.bright.instanceMatrix.needsUpdate = true; if (pen.bright.instanceColor) pen.bright.instanceColor.needsUpdate = true; one.scale.setScalar(1);
    pen.scene.background.copy(this.hue.set("#9fe3ee")); pen.scene.fog.color.copy(pen.scene.background);
  }

  // ---------- Faro contra estafas ----------
  private harbor(play: LookoutPlay, pen: Pen, dt: number) {
    const { clock: c, still, sky, one } = pen, { put, end } = this.brush(pen); this.port.position.y = sky;
    for (let r = 0; r < 17; r++) for (let i = 0; i < 15; i++) { const wave = still ? 0 : Math.sin(c * 1.5 + i * 0.7 + r * 0.9) * 0.1; put(-19.6 + i * 2.8, -0.75 + wave, 5 - r * 2.6, 2.78, 1, 2.58, (r + i) % 2 ? "#1f4f86" : "#24599a"); if ((i * 5 + r * 3) % 11 === 0) put(-19.6 + i * 2.8 + Math.sin(c + i) * 0.5, -0.2 + wave, 5 - r * 2.6, 0.8, 0.06, 0.12, "#a9d8ff"); } end();
    let g = 0; for (let i = 0; i < 60; i++) { one.position.set(((i * 9.1) % 64) - 32, sky + 5 + ((i * 5.7) % 17), -40); one.rotation.set(0, 0, i); one.scale.setScalar(0.24 * (0.7 + Math.sin(c * 2 + i) * 0.3)); one.updateMatrix(); pen.goods.setMatrixAt(g++, one.matrix); } one.scale.setScalar(1); one.rotation.set(0, 0, 0); pen.goods.count = g; pen.goods.instanceMatrix.needsUpdate = true;
    const live = play.things.filter((t) => t.kind === "boat"), target = play.target; let s = 0;
    for (const b of this.boats) if (b.id && !live.some((t) => t.id === b.id)) { b.id = 0; b.root.visible = false; }
    for (const t of live) {
      const b = this.boats.find((o) => o.id === t.id) ?? this.boats.find((o) => !o.id); if (!b) continue; b.id = t.id; b.root.visible = true;
      const run = t.paid && t.away; b.root.position.set(t.x, 0.08 + (still ? 0 : Math.sin(c * 2 + t.id) * 0.1), t.z); b.root.rotation.set(still ? 0 : Math.sin(c * 1.7 + t.id) * 0.04, run ? Math.PI : 0, still ? 0 : Math.sin(c * 1.4 + t.id) * 0.06); b.root.scale.setScalar(clamp((t.z - sea.from) / 2 + 0.2));
      const read = play.read(t) || t.paid, known = t.paid || read && t.level! < 5; b.flag.visible = known; b.flag.material.color.set(t.urgent ? "#ff4f3f" : "#5dff9a");
      if (!t.paid && s < 3) pen.sign(s++, read ? pen.label(t.item!) : "?", known ? t.urgent ? "#ffb0a4" : "#b6ffd9" : "#fffaf0", t.x * (read ? 0.86 : 1), 2.25 + (read ? 0.9 : 0), t.z + 0.6, read ? mix(1.15, 0.7, clamp((t.z - sea.from) / 19)) : 1.2);
    }
    for (; s < 3; s++) pen.sign(s, "", "", 0, 0, 0, 0);
    pen.sign(3, play.cue ? pen.label(play.cue) : "", play.cue === "fuera" ? "#ff9a8a" : play.cue === "bueno" ? mint : "#ffe58a", 0, 4.35, 3, 0.36);
    // El rayo sale del foco y llega al barco alumbrado, o al fondo del carril.
    const reach = target ? target.z : -13, from = this.head.position, to = V(play.light, 0.4, reach), len = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z); this.head.lookAt(V(2 * from.x - to.x, sky + 2 * from.y - to.y, 2 * from.z - to.z)); this.beam.position.copy(from); this.beam.lookAt(V(2 * from.x - to.x, sky + 2 * from.y - to.y, 2 * from.z - to.z)); this.beam.scale.set(1, 1, len); this.disc.position.set(play.light, 0.02, reach);
    const warn = this.honk > 0.1 ? "#ff8a5a" : "#ffe9a0"; this.beam.material.color.set(warn); this.disc.material.color.set(warn);
    pen.scene.background.copy(this.hue.set("#16234a")); pen.scene.fog.color.copy(pen.scene.background);
  }

  /** Cámara de cada reto; k va de 0 a 1 durante la entrada. */
  shot(play: LookoutPlay, narrow: boolean, k: number, sky: number) {
    if (play.kind === "spread") return { eye: V((1 - k) * 9 + play.x * 0.12, sky + mix(9, 4.4, k), mix(6, narrow ? 16.6 : 12, k)), look: V(play.x * 0.12, sky + (narrow ? 3.6 : 3.9), -0.8), up: V(0, 1, 0), fov: 54, speed: 5 };
    if (play.kind === "surf") { const y = sky + this.rise(play) * 0.45; return { eye: V(mix(-6, narrow ? 0 : 1.2, k), y + mix(7, 3.1, k), mix(5, narrow ? 16 : 10.6, k)), look: V(narrow ? 0 : 1, y + 1.1, 0), up: V(0, 1, 0), fov: 56, speed: 5 }; }
    return { eye: V((1 - k) * 8, sky + mix(11, narrow ? 8.6 : 6.9, k), mix(8, narrow ? 14.5 : 10.4, k)), look: V(0, sky + 0.9, -5), up: V(0, 1, 0), fov: narrow ? 58 : 54, speed: 5 };
  }
  /** El faro trabaja de noche; la tormenta oscurece un poco. */
  day(play: LookoutPlay) { return play.kind === "beam" ? 0.62 : play.kind === "spread" && play.act4 === "storm" ? 0.7 : 1; }
}
