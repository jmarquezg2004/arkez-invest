// Lo que se ve en El Banco: sala, torre de intereses sobre las nubes, cuerdas de las cuotas y cruce nocturno.
import { AdditiveBlending, Color, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PointLight, RingGeometry, Vector3 } from "three";
import { BankPlay, hall, rope, slab } from "./family-tower-bank";
import { glowMaterial, Kit, metalMaterial, type Doll, type Obj } from "./family-tower-kit";
import { room } from "./family-tower-world";

const ink = "#1d1410", gold = "#f2b632", green = "#1f6b57", cream = "#f7f0df", mint = "#8dffcf", V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const clamp = (v: number) => Math.max(0, Math.min(1, v)), mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Objetos del piso 3. Devuelve false si el objeto es de otro piso. */
export function drawBank(k: Kit, id: string): boolean {
  if (id === "saco") k.soft(0.95, 0.9, 0.8, 0, -0.1, 0, "#d9a465", 0.28).soft(0.5, 0.24, 0.44, 0, 0.42, 0, "#c98a4b", 0.08).soft(0.62, 0.12, 0.56, 0, 0.32, 0, "#e8604c", 0.05).soft(0.44, 0.44, 0.1, 0, -0.1, 0.4, gold, 0.14).soft(0.1, 0.28, 0.12, 0, -0.1, 0.43, "#8a5a18", 0.02);
  else return false;
  return true;
}

/** Sala del banco: mismas medidas que las demás, así comparte cámara y luces. */
export function makeBank(): { group: Obj; lights: Obj[]; gears: Obj[] } {
  const group = new Group(), F = room.floor, k = new Kit(), m = new Kit(), lamp = new Kit(), wall = "#f1e3c2";
  for (let x = 0; x < 10; x++) for (let z = 0; z < 7; z++) k.box(1.5, 0.2, 1.54, -6.75 + x * 1.5, F - 0.1, -4.7 + z * 1.54, (x + z) % 2 ? "#f7f0df" : "#7fb8a4", [0, 0, 0], 0);
  k.box(15, 5, 0.4, 0, F + 2.5, -5.6, wall).box(15, 1, 0.46, 0, F + 0.5, -5.58, green).box(15, 0.14, 0.5, 0, F + 1.05, -5.56, gold);
  for (const x of [-7.4, 7.4]) k.box(0.4, 5, 10.6, x, F + 2.5, 0.1, wall).box(0.46, 1, 10.6, x, F + 0.5, 0.1, green).box(0.5, 0.14, 10.6, x, F + 1.05, 0.1, gold);
  k.box(15.8, 0.5, 11.2, 0, -0.27, 0, "#50616e").box(14.8, 0.08, 10.2, 0, -0.56, 0, "#f7f0df");
  for (let i = 0; i < 4; i++) k.box(14.6, 0.3, 0.3, 0, -0.72, -4 + i * 2.6, gold);
  // Columnas pegadas a la pared.
  for (const x of [-6.7, -0.2, 2.7, 6.7]) { k.tube(0.32, 0.36, 3.7, x, F + 2.2, -5.1, cream, [0, 0, 0], 16).soft(0.95, 0.3, 0.8, x, F + 0.2, -5.1, gold, 0.06).soft(0.95, 0.34, 0.8, x, F + 4.15, -5.1, gold, 0.06); }
  // Bóveda redonda.
  m.tube(1.95, 1.95, 0.4, -3.4, F + 2.2, -5.2, "#7f97a3", [Math.PI / 2, 0, 0], 36).tube(1.6, 1.6, 0.3, -3.4, F + 2.2, -4.92, "#c3d0d6", [Math.PI / 2, 0, 0], 36);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; m.tube(0.11, 0.11, 0.16, -3.4 + Math.cos(a) * 1.76, F + 2.2 + Math.sin(a) * 1.76, -4.95, gold, [Math.PI / 2, 0, 0], 10); }
  // Ventanillas de atención y sus rejas doradas.
  k.soft(3.4, 1.15, 0.9, 4.75, F + 0.58, -4.5, green, 0.08).soft(3.6, 0.16, 1.1, 4.75, F + 1.22, -4.45, "#c98a4b", 0.05);
  for (const x of [3.9, 5.6]) { k.soft(1.4, 0.16, 0.2, x, F + 2.85, -4.6, gold, 0.05); for (let i = 0; i < 5; i++) m.tube(0.035, 0.035, 1.5, x - 0.56 + i * 0.28, F + 2.05, -4.6, "#ffd766", [0, 0, 0], 8); }
  for (let i = 0; i < 4; i++) for (let n = 0; n <= i; n++) m.tube(0.17, 0.17, 0.1, 3.45 + i * 0.44, F + 1.36 + n * 0.11, -4.2, "#ffd766", [0, 0, 0], 14);
  // Cajitas de seguridad a la izquierda y plantas.
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) k.soft(0.14, 0.62, 0.72, -7.1, F + 1.55 + r * 0.7, -2.6 + c * 0.8, (r + c) % 3 ? "#7fb8a4" : gold, 0.05).soft(0.1, 0.08, 0.2, -7, F + 1.5 + r * 0.7, -2.6 + c * 0.8, ink, 0.02);
  for (const [x, z] of [[-6.5, 2.6], [6.5, 2.6]]) { k.tube(0.42, 0.3, 0.6, x, F + 0.32, z, "#e8604c", [0, 0, 0], 14); for (let i = 0; i < 6; i++) k.soft(0.26, 0.9, 0.12, x + Math.cos(i) * 0.24, F + 1, z + Math.sin(i) * 0.24, i % 2 ? "#4c9a67" : "#5fb26d", 0.05, [Math.sin(i) * 0.4, i, Math.cos(i) * -0.4]); }
  // Gráfica del ahorro que sube, en la pared derecha.
  k.box(0.1, 2, 2.8, 7.12, F + 2.9, 0.6, green); for (let i = 0; i < 6; i++) { const h = 0.22 + i * i * 0.055; k.soft(0.14, h, 0.3, 7.05, F + 2.1 + h / 2, 1.6 - i * 0.4, i > 3 ? gold : "#8dd9b8", 0.03); }
  for (const x of [-4.6, 0, 4.6]) { k.box(0.05, 0.7, 0.05, x, -0.95, 1.2, ink).tube(0.5, 0.5, 0.1, x, -1.3, 1.2, gold, [0, 0, 0], 20); for (let i = 0; i < 5; i++) lamp.tube(0.09, 0.07, 0.22, x + Math.cos(i * 1.257) * 0.42, -1.16, 1.2 + Math.sin(i * 1.257) * 0.42, "#fff1c4", [0, 0, 0], 10); }
  k.soft(4.2, 0.05, 2.5, 0, F + 0.03, 2.3, green, 0.02).soft(3.7, 0.07, 2, 0, F + 0.035, 2.3, gold, 0.02).soft(3.4, 0.09, 1.7, 0, F + 0.035, 2.3, "#2f8f6b", 0.02);
  // Reloj: el tiempo es el que hace crecer el ahorro.
  k.tube(0.62, 0.62, 0.12, 1.25, F + 3.5, -5.32, gold, [Math.PI / 2, 0, 0], 28).tube(0.52, 0.52, 0.16, 1.25, F + 3.5, -5.31, "#fffaf0", [Math.PI / 2, 0, 0], 28);
  group.add(k.build(), m.build({ material: metalMaterial }), lamp.build({ material: glowMaterial, cast: false }));
  const spin = (x: number, y: number, z: number, kit: Kit) => { const g = new Group(); g.position.set(x, F + y, z); g.add(kit.build({ cast: false })); group.add(g); return g; };
  const wheel = new Kit().tube(0.24, 0.24, 0.3, 0, 0, 0, gold, [Math.PI / 2, 0, 0], 16); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; wheel.box(0.9, 0.12, 0.12, Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0, gold, [0, 0, a]).tube(0.12, 0.12, 0.2, Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0, "#e8604c", [Math.PI / 2, 0, 0], 12); }
  const gears = [spin(-3.4, 2.2, -4.7, wheel), spin(1.25, 3.5, -5.2, new Kit().box(0.07, 0.42, 0.04, 0, 0.18, 0, ink))];
  const lights = [[-3.4, -1.9, 1.6, 34, 16], [3.8, -1.9, 1.6, 30, 16], [0, F + 2.8, -2.6, 9, 7]].map(([x, y, z, power, far]) => { const light = new PointLight("#ffd9a0", power, far, 1.7); light.position.set(x, y, z); group.add(light); return light; });
  return { group, lights, gears };
}

/** Lo que presta el motor de los retos para dibujar. */
export type Pen = {
  sky: number; still: boolean; clock: number; blocks: Obj; goods: Obj; coins: Obj; bright: Obj; one: Obj; tint: Obj; scene: Obj;
  sign(i: number, text: string, back: string, x: number, y: number, z: number, size: number): void;
  label(id: string): string; burst(at: Obj, n: number, colors: string[], power?: number, size?: number, heavy?: number): void;
};

export class BankShow {
  readonly root: Obj = new Group();
  private balloon: Obj = new Group(); private night: Obj = new Group(); private bike: Obj; private sack: Obj;
  private spies: { eye: Obj; beam: Obj; disc: Obj; glow: number }[] = []; private dawn = 0; private hue = new Color(); private open = 0; private wheel: Obj = new Group(); private door: Obj = new Group();

  constructor() {
    // Globo: la canasta suelta los bloques; el avatar va de pie adentro.
    const b = new Kit(2);
    [[0.55, 0.9, 0.6, 2.75], [0.9, 1.7, 0.7, 3.4], [1.7, 2, 0.8, 4.15], [2, 1.75, 0.8, 4.95], [1.75, 0.9, 0.7, 5.7], [0.9, 0.3, 0.3, 6.2]].forEach(([low, high, h, y], i) => b.tube(high, low, h, 0, y, 0, i % 2 ? cream : i === 2 ? "#2f8f6b" : "#e8604c", [0, 0, 0], 20));
    b.tube(0.72, 0.72, 0.14, 0, 4.5, 1.92, gold, [Math.PI / 2, 0, 0], 24).tube(0.52, 0.52, 0.2, 0, 4.5, 1.92, "#ffd766", [Math.PI / 2, 0, 0], 24).box(0.14, 0.6, 0.26, 0, 4.5, 1.92, "#c98a16");
    b.soft(1.8, 0.16, 1.4, 0, -0.1, 0, "#a86c3a", 0.05); for (const z of [-0.66, 0.66]) b.soft(1.8, 0.5, 0.12, 0, 0.2, z, "#c98a4b", 0.05).soft(1.9, 0.12, 0.18, 0, 0.48, z, "#8a5a34", 0.05); for (const x of [-0.86, 0.86]) b.soft(0.12, 0.5, 1.4, x, 0.2, 0, "#c98a4b", 0.05).soft(0.18, 0.12, 1.4, x, 0.48, 0, "#8a5a34", 0.05);
    for (const x of [-0.8, 0.8]) for (const z of [-0.6, 0.6]) b.box(0.05, 2.2, 0.05, x * 0.86, 1.5, z * 0.86, ink, [z * -0.1, 0, x * 0.12]);
    this.balloon.add(b.build({ ink: true }));
    // Bici de reparto.
    const c = new Kit(2); for (const x of [-0.8, 0.8]) { c.tube(0.46, 0.46, 0.1, x, 0.46, 0, ink, [Math.PI / 2, 0, 0], 20).tube(0.34, 0.34, 0.14, x, 0.46, 0, "#d5dde2", [Math.PI / 2, 0, 0], 20); }
    c.soft(1.1, 0.12, 0.12, 0, 0.92, 0, "#e8604c", 0.04).soft(0.12, 0.8, 0.12, 0.62, 0.9, 0, "#e8604c", 0.04, [0, 0, 0.3]).soft(0.9, 0.12, 0.12, -0.35, 0.68, 0, "#e8604c", 0.04, [0, 0, 0.5]).soft(0.12, 0.6, 0.12, -0.34, 0.9, 0, "#e8604c", 0.04).soft(0.5, 0.14, 0.3, -0.36, 1.24, 0, ink, 0.05).soft(0.14, 0.14, 0.8, 0.5, 1.34, 0, ink, 0.04).soft(0.7, 0.6, 0.7, -0.95, 1.36, 0, "#2f8f6b", 0.08).soft(0.72, 0.14, 0.72, -0.95, 1.46, 0, gold, 0.04);
    this.bike = new Group(); this.bike.add(c.build({ ink: true })); this.bike.visible = false;
    const s = new Kit(2); drawBank(s, "saco"); this.sack = new Group(); this.sack.add(s.build({ ink: true })); this.sack.scale.setScalar(0.72);
    this.makeNight(); this.root.add(this.balloon, this.bike, this.sack, this.night);
  }

  /** Banco de noche: mostrador a la izquierda, bóveda a la derecha y tres luces espías arriba. */
  private makeNight() {
    const k = new Kit(2), m = new Kit(2);
    // Fondo: pared, columnas y ventanas con luna. Todo queda detrás del camino del avatar.
    k.box(22, 9, 0.5, 0, 4, -6, "#2b3f78"); k.box(22, 1.2, 0.6, 0, 0.6, -5.9, "#1c2a57");
    for (const x of [-8, -5.6, -2, 2, 5.6, 8]) k.tube(0.42, 0.48, 7, x, 3.7, -5.3, "#5870b4", [0, 0, 0], 16).soft(1.3, 0.4, 1, x, 0.2, -5.3, "#7b92d2", 0.08);
    // Mostrador donde espera el ahorro.
    k.soft(2, 1.05, 0.9, hall.from, 0.55, -1.9, "#2f8f6b", 0.1).soft(2.2, 0.16, 1.1, hall.from, 1.14, -1.9, gold, 0.05).soft(1.4, 0.5, 0.12, hall.from, 0.55, -1.42, "#3aa57c", 0.05);
    // Marco de la bóveda.
    m.tube(1.62, 1.62, 0.5, hall.to, 1.75, -2.4, "#8fb0ba", [Math.PI / 2, 0, 0], 32).tube(1.28, 1.28, 0.3, hall.to, 1.75, -2.25, "#ffd766", [Math.PI / 2, 0, 0], 32); k.soft(3, 0.3, 1.1, hall.to, 0.12, -2.4, "#50616e", 0.06);
    this.night.add(k.build({ ink: true }), m.build({ ink: true, material: metalMaterial }));
    this.night.add(new Kit().box(1.3, 2.6, 0.1, -3.8, 4.2, -5.72, "#a9d4ff").box(1.3, 2.6, 0.1, 0, 4.2, -5.72, "#a9d4ff").box(1.3, 2.6, 0.1, 3.8, 4.2, -5.72, "#a9d4ff").build({ material: glowMaterial, cast: false }));
    // Puerta que se abre cuando llega el ahorro.
    this.door.position.set(hall.to + 1.3, 1.75, -2.05); this.door.add(new Kit(2).tube(1.24, 1.24, 0.24, -1.3, 0, 0, "#c3d0d6", [Math.PI / 2, 0, 0], 32).tube(0.9, 0.9, 0.3, -1.3, 0, 0, "#9fb4bd", [Math.PI / 2, 0, 0], 32).build({ ink: true, material: metalMaterial }));
    const w = new Kit(2).tube(0.2, 0.2, 0.2, 0, 0, 0, gold, [Math.PI / 2, 0, 0], 14); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; w.box(0.62, 0.1, 0.1, Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0, gold, [0, 0, a]); }
    this.wheel.position.set(-1.3, 0, 0.24); this.wheel.add(w.build({ ink: true })); this.door.add(this.wheel); this.night.add(this.door);
    // Luces espías: un ojo colgado, su rayo y el círculo del piso.
    for (const x of hall.lamps) {
      const eye = new Group(); eye.position.set(x, 5.6, -0.1);
      eye.add(new Kit(2).soft(1, 1.2, 0.8, 0, 0, 0, "#e8322c", 0.2).soft(0.76, 0.5, 0.86, 0, -0.42, 0, ink, 0.14).soft(0.7, 0.62, 0.2, 0, 0.1, 0.4, "#ffffff", 0.18).soft(0.28, 0.34, 0.16, 0, 0.04, 0.5, ink, 0.1).soft(0.8, 0.16, 0.24, 0, 0.44, 0.44, "#8c1f2b", 0.05).build({ ink: true }));
      const cord = new Kit().box(0.07, 4, 0.07, x, 8, -0.1, ink).build(); this.night.add(cord);
      const glow = () => new MeshBasicMaterial({ color: "#ffe06a", transparent: true, opacity: 0.4, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, toneMapped: false, fog: false });
      const shape = new CylinderGeometry(0.24, hall.wide, 1, 24, 1, true); shape.translate(0, -0.5, 0);
      const beam = new Mesh(shape, glow()), disc = new Mesh(new RingGeometry(0.02, hall.wide, 28), glow()); disc.rotation.x = -Math.PI / 2; beam.position.copy(eye.position).add(V(0, -0.6, 0));
      this.night.add(eye, beam, disc); this.spies.push({ eye, beam, disc, glow: 0 });
    }
  }

  start(play: BankPlay) {
    this.root.visible = true; this.balloon.visible = play.kind === "stack"; this.night.visible = play.kind === "guard"; this.bike.visible = this.sack.visible = false; this.dawn = this.open = 0;
    this.spies.forEach((s) => { s.glow = 0; });
  }

  /** Postura del avatar en cada reto. */
  pose(play: BankPlay, hero: Doll, pen: Pen, punch: number) {
    const c = pen.clock, r = hero.root, Y = pen.sky; hero.body.rotation.set(0, 0, 0); hero.body.position.y = 0; hero.head.rotation.set(0, 0, 0);
    if (play.kind === "stack") {
      r.position.set(play.x, Y + play.lift, 0); r.rotation.set(0, 0, 0); r.scale.setScalar(0.94); hero.head.rotation.x = 0.35;
      hero.legL.rotation.x = hero.legR.rotation.x = 0; hero.armL.rotation.set(-0.5, 0, -0.5); hero.armR.rotation.set(punch > 0.2 ? -2.8 : -0.5, 0, 0.5);
    } else if (play.kind === "swing") {
      const a = play.move === "swing" && !play.stage ? play.angle : 0, spin = play.move === "fly" || play.stage ? -play.flip * Math.PI * 2 * (pen.still ? 0 : 1) : play.move === "slip" && !pen.still ? Math.sin(play.flip * Math.PI) * 2.4 : 0, tilt = a + spin, high = 1.75;
      // Gira alrededor de su centro para que la voltereta se vea natural.
      const cx = play.px + Math.sin(a) * high / 2, cy = play.py - Math.cos(a) * high / 2; r.rotation.set(0, 0, tilt); r.rotateY(play.stage && play.flip >= 1 ? 0 : 0.75); r.position.set(cx + Math.sin(tilt) * high / 2, Y + cy - Math.cos(tilt) * high / 2, 0); r.scale.setScalar(1);
      const tuck = play.move === "swing" && !play.stage ? Math.cos(play.angle * 1.6) * 0.5 : -1.2, free = play.stage && play.flip >= 1;
      hero.armL.rotation.set(-3, 0, -0.12); hero.armR.rotation.set(-3, 0, 0.12); hero.legL.rotation.x = free ? 0 : tuck; hero.legR.rotation.x = free ? 0 : tuck * 0.6 - 0.2;
    } else {
      const run = Math.min(1, Math.abs(play.vx) / 4), step = Math.sin(c * 14) * run * 0.8, turn = Math.sign(play.vx) * run * 1.1, hold = play.carrying;
      r.position.set(play.x, Y + Math.abs(step) * 0.08, 0); r.rotation.set(0, turn, 0); r.scale.setScalar(1);
      hero.legL.rotation.x = step; hero.legR.rotation.x = -step; hero.armL.rotation.set(hold ? -1.25 : -step, 0, hold ? 0.25 : -0.2); hero.armR.rotation.set(hold ? -1.25 : step, 0, hold ? -0.25 : 0.2);
      if (play.stun > 0) { hero.body.rotation.z = Math.sin(c * 30) * 0.12 * play.stun; hero.head.rotation.x = -0.2; }
      if (play.stage) { hero.armL.rotation.set(-2.7, 0, -0.4); hero.armR.rotation.set(-2.7, 0, 0.4); }
    }
  }

  draw(play: BankPlay, pen: Pen, dt: number) { if (play.kind === "stack") this.savings(play, pen); else if (play.kind === "swing") this.ropes(play, pen); else this.crossing(play, pen, dt); }

  private brush(pen: Pen) {
    const { one, blocks, tint, sky } = pen; let n = 0;
    return {
      put: (x: number, y: number, z: number, w: number, h: number, d: number, hue: string, roll = 0) => { if (n >= 420) return; one.position.set(x, sky + y, z); one.rotation.set(0, 0, roll); one.scale.set(w / 2.7, h / 0.9, d / 3.7); one.updateMatrix(); blocks.setColorAt(n, tint.set(hue)); blocks.setMatrixAt(n++, one.matrix); },
      end: () => { blocks.count = n; blocks.instanceMatrix.needsUpdate = true; blocks.instanceColor.needsUpdate = true; one.scale.setScalar(1); one.rotation.set(0, 0, 0); },
    };
  }

  // La torre sube por las nubes; con cada año el cielo pasa de amanecer a noche estrellada.
  private savings(play: BankPlay, pen: Pen) {
    const { clock: c, one, still, sky } = pen, { put, end } = this.brush(pen), colors = ["#2f8f6b", "#f4ead2", "#3aa57c", "#ffe9b8"], view = play.lift;
    const bob = still ? 0 : Math.sin(c * 2.2) * 0.05;
    this.balloon.position.set(play.x, sky + play.lift + bob * 0, 0); this.balloon.rotation.z = -Math.cos(c) * 0.015;
    const block = (x: number, y: number, w: number, hue: string, shine = false, roll = 0) => { put(x, y + slab.high / 2, 0, w, slab.high * 0.95, 2.1, hue, roll); if (shine) put(x, y + slab.high / 2, 0.02, Math.max(0.2, w - 0.5), slab.high * 0.5, 2.14, "#fff0a8", roll); };
    for (const [i, s] of play.tower.entries()) if (s.y > view - 13) block(s.x, s.y, s.w, s.gold ? "#ffc02e" : colors[i % 4], s.gold);
    const next = colors[(play.tower.length) % 4];
    if (play.loaded) { const y = play.lift - slab.hang - slab.high; block(play.x, y, play.wide, next); for (const side of [-1, 1]) put(play.x + side * play.wide * 0.22, play.lift - slab.hang / 2 - 0.1, 0, 0.07, slab.hang - 0.1, 0.07, ink, side * 0.12); }
    if (play.falling) block(play.falling.x, play.falling.y, play.wide, next);
    for (const t of play.things) if (t.kind === "chip" && !t.gone) block(t.x, t.y, t.wide!, "#e8604c", false, -(t.price ?? 0) * t.age * 0.7);
    // Isla del banco: base firme de la torre.
    put(0, -0.35, 0, 4.4, 0.7, 3, cream); put(0, -1, 0, 5.2, 0.6, 3.6, gold); put(0, -1.6, 0, 7.4, 0.7, 5, "#6fbf7d"); put(0, -2.4, 0, 5.6, 1, 4, "#a5714a"); put(0, -3.3, 0, 3.6, 1, 2.6, "#8a5a3c"); put(0, -4.1, 0, 1.8, 0.8, 1.4, "#74492f");
    // Nubes a distintas alturas: siempre hay algunas alrededor.
    for (let i = 0; i < 40; i++) { const far = -7 - (i % 6) * 3, wide = 46, x = (((i * 7.7 + c * (still ? 0 : 0.5 + (i % 4) * 0.22)) % wide) + wide) % wide - wide / 2, band = 26, y = view + ((((i * 3.9 - view * 0.7) % band) + band) % band) - 14; put(x, y, far, 3 + (i % 3) * 1.5, 0.9, 2, "#ffffff"); put(x + 0.5, y + 0.6, far, 1.7 + (i % 2), 0.8, 1.6, "#fff3e6"); }
    end();
    // Estrellas y una luna de oro.
    let g = 0; const night = clamp(play.years / 4);
    for (let i = 0; i < 70; i++) { const y = view + ((((i * 5.3 - view * 0.4) % 30) + 30) % 30) - 13; one.position.set(((i * 9.1) % 48) - 24, sky + y, -27); one.rotation.set(0, 0, c * 0.5 + i); one.scale.setScalar(0.24 * night * (0.7 + Math.sin(c * 3 + i) * 0.3) + 0.001); one.updateMatrix(); pen.goods.setMatrixAt(g++, one.matrix); }
    pen.goods.count = g; pen.goods.instanceMatrix.needsUpdate = true;
    let coins = pen.coins.count; const coin = (x: number, y: number, z: number, size: number, spin: number) => { if (coins >= 140) return; one.position.set(x, sky + y, z); one.rotation.set(0, spin, 0); one.scale.setScalar(size); one.updateMatrix(); pen.coins.setMatrixAt(coins++, one.matrix); };
    coin(6.5, view + 4.2, -24, 11, Math.sin(c * 0.3) * 0.4);
    // Monedas que giran junto a la torre: una por cada $4 guardados.
    for (let i = 0; i < Math.min(16, Math.floor(play.saved / 4)); i++) { const a = c * 0.9 + (i / 16) * Math.PI * 2; coin(play.topX + Math.cos(a) * 2.7, play.top - 1.6 + Math.sin(c * 2 + i) * 0.15, Math.sin(a) * 2.2, 1.1, a * 2); }
    one.scale.setScalar(1); one.rotation.set(0, 0, 0); pen.coins.count = coins; pen.coins.instanceMatrix.needsUpdate = true;
    // Rayo guía: gris mientras va de paso, verde cuando ya se puede soltar.
    const ready = play.ready, y0 = play.top + 0.1, y1 = play.lift - slab.hang - slab.high; let b = 0;
    if (play.loaded) for (let i = 0; i < 14; i++) for (const side of [-1, 1]) { const k = (i + (still ? 0 : (c * 3) % 1)) / 14; one.position.set(play.x + side * play.wide * 0.46, sky + y1 + (y0 - y1) * k, 0.9); one.rotation.set(0, 0, 0); one.scale.set(1.2, ready ? 3 : 1.6, 0.12); one.updateMatrix(); pen.bright.setColorAt(b, pen.tint.set(ready ? "#2fe08a" : "#fff3d6")); pen.bright.setMatrixAt(b++, one.matrix); }
    pen.bright.count = b; pen.bright.instanceMatrix.needsUpdate = true; if (pen.bright.instanceColor) pen.bright.instanceColor.needsUpdate = true; one.scale.setScalar(1);
    pen.sign(1, ready ? pen.label("suelta") : "", "#8dffcf", play.topX, play.top + 1.05, 2.4, play.shown ? 1.15 + Math.sin(c * 7) * 0.08 : 0.8);
    pen.sign(0, `${pen.label("anio")} ${play.years + 1} · ${"●".repeat(play.placed % 3)}${"○".repeat(3 - (play.placed % 3))}`, "#fffaf0", 0, play.top - 2.4, 1.5, 0.6);
    const steps = ["#ffb27d", "#ff9aa0", "#a585de", "#4b4aa5", "#2a2a6b"], at = Math.min(3.99, play.years);
    pen.scene.background.lerp(this.hue.set(steps[Math.floor(at)]), still ? 1 : 0.03); pen.scene.fog.color.copy(pen.scene.background);
  }

  // Cañón al atardecer: cada poste es una cuota y la franja verde, la fecha de pago.
  private ropes(play: BankPlay, pen: Pen) {
    const { clock: c, one, still, sky, tint } = pen, { put, end } = this.brush(pen), px = play.px, first = Math.max(0, play.at - 1);
    for (let i = 0; i < 6; i++) put(px * 0.92 + 9, 10, -52, 15, 15, 1, "#ffe39a", (i / 6) * Math.PI / 2);
    for (let row = 0; row < 3; row++) { const gap = 6 + row * 2, base = Math.floor(px / gap); for (let i = -8; i < 9; i++) { const n = base + i, h = 5 + (((n * 7) % 5) + 5) % 5 * (1.4 + row) + row * 3; put(n * gap, h / 2 - 7, -13 - row * 11, gap * 0.82, h, 6, [["#c9573f", "#d96a48"], ["#a8434f", "#b74d55"], ["#7c3a62", "#8a4470"]][row][(n % 2 + 2) % 2]); if (row < 2) put(n * gap, h - 6.9, -13 - row * 11, gap * 0.9, 0.5, 6.4, "#ffb25e"); } }
    for (let i = -14; i < 15; i++) { const n = Math.floor(px / 4) + i; put(n * 4, -5 + (still ? 0 : Math.sin(c * 2 + n) * 0.16), -4, 3.96, 0.8, 22, n % 2 ? "#2fb7b0" : "#38c6bd"); }
    // Red de seguridad por debajo de todo el recorrido.
    for (let i = -5; i < 6; i++) { const n = Math.floor(px / 2.6) + i, dip = play.move === "slip" ? Math.max(0, 1 - Math.abs(n * 2.6 - px) / 4) * Math.max(0, 1 - Math.abs(play.flip - 0.45) * 6) * 0.7 : 0; put(n * 2.6, rope.net - 0.2 - dip, 0, 2.5, 0.16, 2.6, n % 2 ? "#ffd766" : "#fffaf0"); put(n * 2.6, rope.net - 0.12 - dip, 1.3, 2.6, 0.2, 0.18, "#e8604c"); }
    for (let n = first; n < Math.min(rope.count, play.at + 4); n++) {
      const x = n * rope.gap, mine = n === play.at;
      put(x, 1.6, -1.9, 0.5, 14, 0.5, "#6b3a2a"); put(x, rope.top + 0.25, -0.9, 0.44, 0.36, 2.6, gold); put(x, rope.top + 0.02, 0, 0.3, 0.3, 0.3, "#e8604c");
      const a = mine ? play.move === "swing" ? play.angle : -rope.swing * (play.move === "fly" ? play.flip : 1) : still ? 0 : Math.sin(c * 1.6 + n) * 0.08, hx = x + Math.sin(a) * rope.long, hy = rope.top - Math.cos(a) * rope.long;
      put((x + hx) / 2, (rope.top + hy) / 2, 0, 0.09, rope.long, 0.09, "#fff3d6", a); put(hx, hy, 0, 0.62, 0.14, 0.2, gold, a);
    }
    // Última parada.
    const goal = rope.count * rope.gap; put(goal, rope.net - 0.1, 0, 6, 0.3, 3.4, "#6fbf7d"); put(goal, -1.6, 0, 4.6, 5, 2.8, "#a5714a");
    end();
    // Franja verde en el arco de la cuerda.
    let b = 0; const show = play.at < rope.count && !play.stage, lit = play.green;
    if (show) for (let i = 0; i < 9; i++) { const a = rope.green + (i / 8) * (rope.swing - rope.green + 0.05), r = rope.long + 0.05; one.position.set(play.at * rope.gap + Math.sin(a) * r, sky + rope.top - Math.cos(a) * r, -0.5); one.rotation.set(0, 0, a); one.scale.set(2.1, 9 + (lit ? 4 : Math.sin(c * 6) * 1.2), 0.12); one.updateMatrix(); pen.bright.setColorAt(b, tint.set(lit ? "#c8ffdf" : "#2fe08a")); pen.bright.setMatrixAt(b++, one.matrix); }
    pen.bright.count = b; pen.bright.instanceMatrix.needsUpdate = true; pen.bright.instanceColor.needsUpdate = true; one.scale.setScalar(1); one.rotation.set(0, 0, 0);
    pen.sign(1, play.cue ? pen.label(play.cue) : "", play.cue === "salta" ? mint : "#ffe58a", play.px, play.py + 2.1, 1.6, play.shown ? 1.05 + Math.sin(c * 7) * 0.08 : 0.8); // Sobre el avatar, para que nunca quede fuera de cuadro.
    this.bike.visible = play.at >= rope.count - 2; this.bike.position.set(goal + 1.7, sky + rope.net + 0.06, 0); this.bike.rotation.y = -0.5 + (play.stage ? Math.sin(c * 3) * 0.12 : 0);
    if (play.stage && Math.random() < 0.4) pen.burst(V(goal + (Math.random() - 0.5) * 7, sky + 7, -1), 3, [gold, mint, "#ff8fc0", "#ffffff"], 3, 0.2);
  }

  private crossing(play: BankPlay, pen: Pen, dt: number) {
    const { clock: c, one, still, sky } = pen, { put, end } = this.brush(pen); this.night.position.y = sky;
    this.dawn += ((play.stage ? 1 : 0) - this.dawn) * Math.min(1, dt * 2.4);
    for (let r = 0; r < 7; r++) for (let i = 0; i < 12; i++) put(-9.9 + i * 1.8, -0.46, 4.4 - r * 1.8, 1.76, 0.9, 1.76, (r + i) % 2 ? "#6f86c4" : "#4d62a3");
    // Zonas seguras, en verde: ahí la luz nunca llega.
    for (const [x, w] of [[hall.pads[0] - 0.5, 2.3], [hall.pads[1], 1.35], [3.4, 2.1]]) { put(x, 0.03, 0, w, 0.08, 1.7, "#2fb76f"); put(x, 0.05, 0, w - 0.3, 0.08, 1.4, "#8de8b4"); }
    // Camino iluminado entre el mostrador y la bóveda.
    for (let i = 0; i < 9; i++) put(-3.6 + i * 0.9, 0.02, 0, 0.5, 0.06, 0.5, i / 8 < (c * 0.6) % 1.2 && i / 8 > (c * 0.6) % 1.2 - 0.25 ? "#ffe39a" : "#8ea4e0", Math.PI / 4 * 0);
    end();
    this.spies.forEach((s, i) => {
      const l = play.lamps[i]; s.glow += ((l.on ? 1 : l.left < 0.55 && !still ? 0.18 + Math.max(0, Math.sin(c * 26)) * 0.22 : l.left < 0.55 ? 0.3 : 0) - s.glow) * Math.min(1, dt * 16); // Parpadea antes de encenderse.
      const from = s.beam.position, dx = l.x - from.x, h = from.y - 0.03, len = Math.hypot(dx, h), hot = play.carrying && Math.abs(play.x - l.x) < 1.6;
      s.beam.rotation.z = Math.atan2(dx, h); s.beam.scale.set(1, len, 1); s.disc.position.set(l.x, 0.06, 0); s.eye.rotation.set(0.25, 0, Math.atan2(dx, h) * 0.8); s.eye.position.y = 5.6 + this.dawn * 7 + (still ? 0 : Math.sin(c * 3 + i) * 0.06);
      for (const m of [s.beam, s.disc]) { m.visible = s.glow > 0.02 && !play.stage; m.material.color.set(hot ? "#ff5a4a" : "#ffe06a"); } s.beam.material.opacity = 0.34 * s.glow; s.disc.material.opacity = 0.75 * s.glow;
    });
    const near = play.lamps.map((l, i) => ({ l, i })).filter(({ l }) => l.on).sort((a, b) => Math.abs(a.l.x - play.x) - Math.abs(b.l.x - play.x))[0];
    pen.sign(0, play.stage ? pen.label("amanece") : near && play.carrying ? pen.label(near.l.phrase) : "", play.stage ? mint : "#ffb3a8", play.stage ? 0 : clampX(play.x * 0.55), 4.2, 1, 0.56);
    // Sobre el avatar, siempre, qué hacer ahora: ir, esperar, pasar o volver.
    pen.sign(1, play.cue ? pen.label(play.cue) : "", play.cue === "espera" ? "#ff9a8a" : play.cue === "corre" ? mint : "#ffe58a", clampX(play.x), 2.95, 0.7, 0.62);
    pen.sign(2, play.carrying || play.x < -2 ? "" : pen.label("tuahorro"), "#fffaf0", hall.from, 2.5, -1.4, 0.44); pen.sign(3, `${pen.label("tucuenta")} $${play.saved}`, mint, hall.to, 3.75, -1.4, 0.5);
    this.sack.visible = true; const held = play.carrying; this.sack.position.set(held ? play.x + Math.sin(Math.sign(play.vx) * Math.min(1, Math.abs(play.vx) / 4) * 1.1) * 0.62 : hall.from, sky + (held ? 0.85 : 1.62), held ? 0.58 : -1.8); this.sack.rotation.y = held ? 0 : c;
    this.open += ((play.stage || play.carrying && play.x > 2 ? 1 : 0) - this.open) * Math.min(1, dt * 6); this.door.rotation.y = this.open * 1.9; this.wheel.rotation.z = c * 0.6 + this.open * 5;
    let coins = pen.coins.count; const shown = Math.min(48, play.saved);
    for (let i = 0; i < shown && coins < 140; i++) { one.position.set(1.15 + (i % 4) * 0.42, sky + 0.1 + Math.floor(i / 4) * 0.13, -2.6); one.rotation.set(Math.PI / 2, 0, i); one.scale.setScalar(0.66); one.updateMatrix(); pen.coins.setMatrixAt(coins++, one.matrix); }
    one.scale.setScalar(1); one.rotation.set(0, 0, 0); pen.coins.count = coins; pen.coins.instanceMatrix.needsUpdate = true;
    pen.scene.background.copy(this.hue.set("#141b3d")).lerp(new Color("#ffc98a"), this.dawn); pen.scene.fog.color.copy(pen.scene.background);
    if (play.stage && !still && Math.random() < 0.5) pen.burst(V((Math.random() - 0.5) * 9, sky + 6, -1.5), 3, [gold, "#ffd766", mint], 2.5, 0.22);
  }

  /** Cámara de cada reto; k va de 0 a 1 durante la entrada. */
  shot(play: BankPlay, tall: boolean, k: number, sky: number) {
    if (play.kind === "stack") { const y = sky + play.lift + (tall ? 0.1 : -0.5); return { eye: V((1 - k) * 9, y + 1.4 + (1 - k) * 6, mix(6, tall ? 20.5 : 15.6, k)), look: V(0, y, 0), up: V(0, 1, 0), fov: tall ? 56 : 50, speed: 5 }; }
    if (play.kind === "swing") { const x = play.px + (tall ? 0.6 : 2); return { eye: V(x - (1 - k) * 8, sky + mix(9, tall ? 5.6 : 5.2, k), mix(5, tall ? 17 : 11.6, k)), look: V(x, sky + (tall ? 4.4 : 4.6), 0), up: V(0, 1, 0), fov: 56, speed: 5 }; }
    return { eye: V(play.x * (tall ? 0.72 : 0.3) + (1 - k) * 6, sky + mix(6, tall ? 3.6 : 3.2, k), mix(4, tall ? 11.6 : 9.6, k)), look: V(play.x * (tall ? 0.72 : 0.3), sky + 2.3, -0.8), up: V(0, 1, 0), fov: tall ? 62 : 52, speed: 6 };
  }
  /** Cuánta luz de día queda: el cruce es de noche. */
  day(play: BankPlay) { return play.kind === "guard" ? mix(0.5, 1, this.dawn) : 1; }
}
const clampX = (x: number) => Math.max(-2.2, Math.min(2.2, x));
