// Lo que se ve en La Huerta: invernadero, terraza de riego, islas con puente y campo con tractor.
import { Color, Group, PointLight, Vector3 } from "three";
import { field, GardenPlay, pots, span } from "./family-tower-garden";
import { glowMaterial, Kit, metalMaterial, type Doll, type Obj } from "./family-tower-kit";
import type { Pen } from "./family-tower-bank-stage";
import { room } from "./family-tower-world";

const ink = "#1d1410", gold = "#f2b632", cream = "#f7f0df", mint = "#8dffcf", red = "#e8604c", wood = "#c98a4b", soil = "#7a4a2c", leaf = "#4c9a67", lime = "#86c66b", V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Árbol frutal en tres tamaños; la base queda en 0. */
function tree(level: number, fruit = red): Obj {
  const k = new Kit(2);
  if (level === 1) { k.soft(0.14, 0.7, 0.14, 0, 0.35, 0, "#6f9a3f", 0.05).soft(0.5, 0.2, 0.3, -0.24, 0.62, 0, lime, 0.08, [0, 0, 0.5]).soft(0.5, 0.2, 0.3, 0.24, 0.78, 0, leaf, 0.08, [0, 0, -0.5]); return k.build({ ink: true }); }
  const s = level === 2 ? 0.72 : 1; k.soft(0.3 * s, 1.1 * s, 0.3 * s, 0, 0.55 * s, 0, "#8a5a34", 0.08).soft(1.6 * s, 1.1 * s, 1.4 * s, 0, 1.45 * s, 0, leaf, 0.3).soft(1.1 * s, 0.9 * s, 1 * s, 0.1 * s, 2.15 * s, 0, lime, 0.26);
  if (level > 2) for (const [x, y, z] of [[-0.55, 1.4, 0.68], [0.1, 1.15, 0.74], [0.58, 1.62, 0.66], [0.2, 2.05, 0.52]]) k.soft(0.3, 0.32, 0.26, x, y, z, fruit, 0.12);
  return k.build({ ink: true });
}

/** Invernadero: mismas medidas que las demás salas, así comparte cámara y luces. */
export function makeGarden(): { group: Obj; lights: Obj[]; gears: Obj[] } {
  const group = new Group(), F = room.floor, k = new Kit(), m = new Kit(), glow = new Kit(), frame = "#f4ead2";
  for (let x = 0; x < 15; x++) for (let z = 0; z < 11; z++) k.box(0.98, 0.2, 0.98, -7 + x, F - 0.1, -5.2 + z, (x + z) % 2 ? "#e6c99a" : "#d9b98a", [0, 0, 0], 0);
  // Vidrieras: cielo claro, marcos blancos y techo a dos aguas.
  k.box(15, 0.9, 0.5, 0, F + 0.45, -5.6, "#2f8f6b"); glow.box(14.6, 3.6, 0.1, 0, F + 2.7, -5.7, "#a9e4ee"); for (let i = 0; i < 4; i++) glow.soft(1.6 + (i % 2) * 0.6, 0.4, 0.06, -5.4 + i * 3.6, F + 3.4 + (i % 2) * 0.5, -5.62, "#ffffff", 0.15);
  for (let i = 0; i < 6; i++) k.box(0.18, 3.9, 0.24, -7.2 + i * 2.88, F + 2.8, -5.5, frame); for (const y of [1, 2.8, 4.6]) k.box(14.8, 0.16, 0.24, 0, F + y, -5.5, frame);
  for (const x of [-7.4, 7.4]) { k.box(0.4, 0.9, 10.6, x, F + 0.45, 0.1, "#2f8f6b"); glow.box(0.1, 3.6, 10.4, x, F + 2.7, 0.1, "#a9e4ee"); for (let i = 0; i < 5; i++) k.box(0.3, 3.9, 0.18, x, F + 2.8, -4.9 + i * 2.5, frame); k.box(0.3, 0.16, 10.6, x, F + 2.8, 0.1, frame); }
  k.box(15.8, 0.3, 11.2, 0, -0.27, 0, "#50616e").box(14.8, 0.08, 10.2, 0, -0.46, 0, "#cfeee6"); for (let i = 0; i < 6; i++) k.box(0.2, 0.3, 10.4, -6 + i * 2.4, -0.62, 0, frame);
  // Mesones con cultivos atrás y herramientas a los lados.
  for (const x of [-0.3, 4.7]) { k.soft(4.2, 0.9, 1.3, x, F + 0.45, -4.4, wood, 0.08).soft(3.9, 0.2, 1.05, x, F + 0.95, -4.4, soil, 0.05); for (let i = 0; i < 6; i++) k.soft(0.46, 0.5 + (i % 3) * 0.2, 0.46, x - 1.6 + i * 0.64, F + 1.3, -4.4, i % 2 ? leaf : lime, 0.12).soft(0.2, 0.2, 0.2, x - 1.5 + i * 0.64, F + 1.62 + (i % 3) * 0.1, -4.12, [red, gold, "#ff8fc0"][i % 3], 0.07); }
  for (const [x, z] of [[-6.4, 0.6], [6.4, -1], [-6.4, 3.4]]) { k.tube(0.52, 0.38, 0.7, x, F + 0.36, z, "#d9774b", [0, 0, 0], 16).soft(1, 1, 1, x, F + 1.2, z, leaf, 0.28).soft(0.7, 0.6, 0.7, x + 0.1, F + 1.85, z, lime, 0.2); for (let i = 0; i < 3; i++) k.soft(0.2, 0.2, 0.2, x + Math.cos(i * 2) * 0.45, F + 1.2 + i * 0.2, z + 0.48, gold, 0.08); }
  // Árbol de la familia a la izquierda, dentro de su matera: así no queda detrás de la cabeza de nadie.
  const X = -4.8; k.soft(2.4, 0.8, 1.4, X, F + 0.4, -4.4, "#4b3f8f", 0.1).soft(2.1, 0.16, 1.1, X, F + 0.82, -4.4, soil, 0.04).soft(0.4, 1.5, 0.4, X, F + 1.6, -4.4, "#8a5a34", 0.1).soft(2.2, 1.2, 1.3, X, F + 2.8, -4.4, leaf, 0.34).soft(1.5, 0.8, 1.1, X + 0.1, F + 3.65, -4.4, lime, 0.26); for (let i = 0; i < 6; i++) k.soft(0.26, 0.26, 0.2, X - 0.9 + i * 0.36, F + 2.5 + (i % 3) * 0.32, -3.7, gold, 0.1);
  for (const x of [-3.4, 3.4]) { m.box(0.04, 0.7, 0.04, x, -0.85, 1.2, ink); k.tube(0.5, 0.34, 0.4, x, -1.4, 1.2, "#d9774b", [0, 0, 0], 16); for (let i = 0; i < 5; i++) k.soft(0.16, 0.6 + (i % 2) * 0.3, 0.16, x - 0.4 + i * 0.2, -1.65 - (i % 2) * 0.15, 1.5, i % 2 ? leaf : lime, 0.06); }
  k.soft(4.2, 0.05, 2.5, 0, F + 0.03, 2.3, "#2f8f6b", 0.02).soft(3.7, 0.07, 2, 0, F + 0.035, 2.3, gold, 0.02).soft(3.4, 0.09, 1.7, 0, F + 0.035, 2.3, "#5fb26d", 0.02);
  group.add(k.build(), m.build({ material: metalMaterial }), glow.build({ material: glowMaterial, cast: false }));
  const fan = new Group(), w = new Kit().tube(0.2, 0.2, 0.2, 0, 0, 0, gold, [Math.PI / 2, 0, 0], 14); fan.position.set(4.7, F + 3.7, -5.3); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; w.box(0.7, 0.24, 0.08, Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0, i % 2 ? "#ffffff" : red, [0, 0, a]); } fan.add(w.build({ cast: false })); group.add(fan);
  const lights = [[-3.4, -1.9, 1.6, 30, 16], [3.8, -1.9, 1.6, 30, 16], [0, F + 2.8, -2.6, 9, 8]].map(([x, y, z, power, far]) => { const light = new PointLight("#ffe6bd", power, far, 1.7); light.position.set(x, y, z); group.add(light); return light; });
  return { group, lights, gears: [fan] };
}

export class GardenShow {
  readonly root: Obj = new Group();
  private deck: Obj = new Group(); private grown: Obj[][] = []; private size: number[] = []; private can: Obj = new Group(); private tip = 0; private drop = 0;
  private isles: Obj = new Group(); private far: Obj = new Group(); private bikes: Record<string, Obj> = {}; private fall = 0;
  private farm: Obj = new Group(); private plants: { young: Obj; full: Obj; bare: Obj; sprout: Obj; size: number }[] = []; private tractor: Obj = new Group(); private wheels: Obj[] = []; private goats: Obj[] = []; private hue = new Color(); private face = 0;

  constructor() {
    // ---------- Terraza de riego ----------
    const d = new Kit(2); for (let i = 0; i < 12; i++) d.box(0.98, 0.26, 4.6, -5.4 + i * 0.98, -0.14, 0.2, i % 2 ? "#d9a86c" : "#cf9a5c"); d.box(11.4, 3, 4.2, 0, -1.8, 0.1, "#cf6049").box(12, 0.3, 4.9, 0, -0.42, 0.1, cream);
    for (const x of pots.spots) d.soft(1.7, 0.8, 1.3, x, 0.4, -1.5, "#4b3f8f", 0.1).soft(1.8, 0.16, 1.4, x, 0.78, -1.5, gold, 0.06).soft(1.5, 0.12, 1.1, x, 0.83, -1.5, soil, 0.04);
    this.deck.add(d.build({ ink: true }));
    for (const x of pots.spots) { const set = [1, 2, 3].map((n) => { const t = tree(n, [red, gold, "#ff8fc0", "#ff8a3c"][pots.spots.indexOf(x)]); t.position.set(x, 0.86, -1.5); this.deck.add(t); return t; }); this.grown.push(set); this.size.push(1); }
    this.can.add(new Kit(2).tube(0.26, 0.3, 0.5, 0, 0, 0, "#3a8fd0", [0, 0, 0], 16).tube(0.06, 0.09, 0.6, 0, 0.06, 0.42, "#3a8fd0", [1, 0, 0], 10).tube(0.16, 0.08, 0.12, 0, 0.24, 0.68, gold, [1, 0, 0], 12).soft(0.08, 0.36, 0.3, 0, 0.1, -0.34, gold, 0.03).build({ ink: true })); this.deck.add(this.can);

    // ---------- Islas y puente ----------
    const isle = (flower: string) => { const k = new Kit(2).soft(4.2, 0.7, 4, 0, -0.35, 0, "#7dbb62", 0.2).soft(3.6, 0.9, 3.4, 0, -1, 0, "#b98d62", 0.24).soft(2.4, 1, 2.2, 0, -1.8, 0, "#a07550", 0.24).soft(1.2, 0.9, 1.1, 0, -2.6, 0, "#8a6242", 0.2); for (let i = 0; i < 7; i++) k.soft(0.18, 0.3, 0.18, -1.7 + (i * 1.3) % 3.4, 0.12, -1.6 + (i % 3) * 0.4, i % 2 ? flower : "#fffaf0", 0.05); return k; };
    const home = isle(gold); home.soft(0.24, 1.5, 0.24, -1.4, 0.7, -1, "#8a5a34", 0.06).soft(1.3, 1, 1.2, -1.4, 1.8, -1, leaf, 0.28); const near = new Group(); near.add(home.build({ ink: true })); near.position.set(-span.wide / 2 - 2.1, 0, 0);
    this.far.add(isle("#ff8fc0").build({ ink: true })); this.far.position.set(span.wide / 2 + 2.1, 0, 0);
    const flag = new Kit(2).tube(0.07, 0.07, 3.4, 0.7, 1.7, -1.2, ink, [0, 0, 0], 10).soft(1.1, 0.7, 0.08, 0.16, 3, -1.2, red, 0.05); this.far.add(flag.build({ ink: true }));
    const prize = (id: string, draw: (k: Kit) => unknown) => { const k = new Kit(2); draw(k); const g = new Group(); g.add(k.build({ ink: true })); g.position.set(-0.55, 0.05, 0.1); this.far.add(g); this.bikes[id] = g; };
    prize("metabici", (k) => { for (const x of [-0.62, 0.62]) k.tube(0.46, 0.46, 0.1, x, 0.48, 0, ink, [Math.PI / 2, 0, 0], 20).tube(0.32, 0.32, 0.13, x, 0.48, 0, "#d5dde2", [Math.PI / 2, 0, 0], 20); k.soft(1.1, 0.12, 0.12, 0, 0.86, 0, red, 0.04, [0, 0, 0.16]).soft(0.8, 0.12, 0.12, -0.24, 0.62, 0, red, 0.04, [0, 0, -0.7]).soft(0.4, 0.12, 0.24, -0.4, 1.06, 0, ink, 0.05).soft(0.1, 0.6, 0.1, 0.55, 0.98, 0, red, 0.03).soft(0.14, 0.12, 0.6, 0.55, 1.28, 0, gold, 0.04); });
    prize("metaviaje", (k) => k.soft(1.3, 0.9, 0.5, 0, 0.5, 0, "#2fb7b0", 0.12).soft(0.5, 0.14, 0.14, 0, 1.04, 0, ink, 0.04).soft(0.14, 0.94, 0.54, -0.36, 0.5, 0, gold, 0.03).soft(0.14, 0.94, 0.54, 0.36, 0.5, 0, gold, 0.03));
    prize("metalibros", (k) => { [red, "#3a8fd0", gold, "#8a6ff0"].forEach((c, i) => k.soft(1.2 - i * 0.08, 0.26, 0.86, (i % 2) * 0.1, 0.16 + i * 0.28, 0, c, 0.04, [0, i * 0.12, 0]).soft(1.1 - i * 0.08, 0.16, 0.9, (i % 2) * 0.1 + 0.05, 0.16 + i * 0.28, 0, "#fffaf0", 0.02, [0, i * 0.12, 0])); });
    prize("metacompu", (k) => k.soft(1.5, 0.12, 0.95, 0, 0.1, 0.1, "#d5dde2", 0.04).soft(1.5, 1, 0.1, 0, 0.62, -0.36, "#50616e", 0.05, [-0.2, 0, 0]).soft(1.3, 0.8, 0.06, 0, 0.63, -0.3, "#8fd6ee", 0.03, [-0.2, 0, 0]));
    prize("metafiesta", (k) => { k.soft(1.3, 0.5, 1.1, 0, 0.3, 0, "#ff8fc0", 0.12).soft(0.95, 0.44, 0.8, 0, 0.74, 0, "#fffaf0", 0.12); for (const x of [-0.24, 0, 0.24]) k.soft(0.08, 0.34, 0.08, x, 1.12, 0, x ? "#2fb7b0" : gold, 0.02).soft(0.1, 0.14, 0.1, x, 1.36, 0, "#ff8a3c", 0.04); });
    this.isles.add(near, this.far);

    // ---------- Campo ----------
    const f = new Kit(1); f.box(17, 0.6, 13, 0, -0.32, 0, "#8fcf6e", [0, 0, 0], 0); for (let i = 0; i < 13; i++) f.box(1, 0.04, 10.4, -6 + i, 0, 0, i % 2 ? "#c9955c" : "#d3a269", [0, 0, 0], 0);
    for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) f.soft(0.2, 0.9, 0.2, -7.4 + i * 1.85, 0.42, s * 5.7, cream, 0.05); f.soft(15, 0.16, 0.1, 0, 0.62, s * 5.7, cream, 0.04).soft(15, 0.16, 0.1, 0, 0.32, s * 5.7, cream, 0.04); }
    // Granero al fondo.
    f.soft(4, 2.6, 2.2, -5.4, 1.2, -8, red, 0.08).soft(4.4, 0.4, 1.7, -5.4, 2.9, -7.4, "#8c2f45", 0.08, [0.5, 0, 0]).soft(4.4, 0.4, 1.7, -5.4, 2.9, -8.6, "#8c2f45", 0.08, [-0.5, 0, 0]).soft(1.4, 1.7, 0.1, -5.4, 0.8, -6.86, cream, 0.04).tube(1, 1, 3.4, 5.8, 1.6, -8, "#d5dde2", [0, 0, 0], 20).tube(0.1, 1.05, 0.8, 5.8, 3.7, -8, "#3a8fd0", [0, 0, 0], 20);
    this.farm.add(f.build({ ink: false }));
    for (const s of field.spots) {
      const bare = new Kit(2).tube(0.95, 1.05, 0.18, 0, 0.08, 0, soil, [0, 0, 0], 20).tube(0.62, 0.62, 0.2, 0, 0.09, 0, "#5a3520", [0, 0, 0], 18).build({ ink: true }), young = tree(1), full = tree(2, red), sprout = tree(3, red);
      for (const o of [bare, young, full, sprout]) { o.position.set(s.x, 0, s.z); this.farm.add(o); } sprout.scale.setScalar(0.64); this.plants.push({ bare, young, full, sprout, size: 0 });
    }
    const t = new Kit(2).soft(0.9, 0.44, 1.5, 0, 0.62, 0.1, "#2f8f6b", 0.1).soft(0.66, 0.4, 0.7, 0, 0.94, 0.48, "#37a87d", 0.1).tube(0.07, 0.07, 0.5, 0.2, 1.36, 0.6, ink, [0, 0, 0], 10).soft(0.9, 0.3, 0.16, 0, 1.08, -0.62, gold, 0.05).soft(0.16, 0.14, 0.06, -0.24, 0.96, 0.86, "#fff1c4", 0.04).soft(0.16, 0.14, 0.06, 0.24, 0.96, 0.86, "#fff1c4", 0.04); this.tractor.add(t.build({ ink: true }));
    for (const [x, r, z] of [[-0.56, 0.46, -0.3], [0.56, 0.46, -0.3], [-0.5, 0.3, 0.72], [0.5, 0.3, 0.72]]) { const w = new Group(), q = new Kit(2).tube(r, r, 0.26, 0, 0, 0, ink, [0, 0, Math.PI / 2], 16).box(0.3, r * 1.2, r * 0.3, 0, 0, 0, gold).box(0.3, r * 0.3, r * 1.2, 0, 0, 0, gold); w.position.set(x, r, z); w.add(q.build()); this.wheels.push(w); this.tractor.add(w); } this.farm.add(this.tractor);
    for (let i = 0; i < 2; i++) { const g = new Group(), q = new Kit(2).soft(0.62, 0.6, 1.1, 0, 0.72, 0, "#fffaf0", 0.18).soft(0.46, 0.5, 0.5, 0, 1.12, 0.66, "#fffaf0", 0.14).soft(0.3, 0.22, 0.2, 0, 1, 0.94, "#ffb9a6", 0.07).soft(0.12, 0.28, 0.1, 0, 0.78, 0.84, "#d9c7a2", 0.03); for (const s of [-1, 1]) q.soft(0.12, 0.42, 0.14, s * 0.14, 1.5, 0.52, gold, 0.04, [-0.5, 0, 0]).soft(0.3, 0.12, 0.16, s * 0.34, 1.2, 0.56, "#e8d9bd", 0.04).soft(0.1, 0.12, 0.05, s * 0.13, 1.2, 0.9, ink, 0.02).soft(0.16, 0.5, 0.16, s * 0.2, 0.24, 0.36, "#e8d9bd", 0.04).soft(0.16, 0.5, 0.16, s * 0.2, 0.24, -0.36, "#e8d9bd", 0.04); g.add(q.build({ ink: true })); g.visible = false; this.goats.push(g); this.farm.add(g); }
    this.root.add(this.deck, this.isles, this.farm);
  }

  start(play: GardenPlay) { this.root.visible = true; this.deck.visible = play.kind === "water"; this.isles.visible = play.kind === "bridge"; this.farm.visible = play.kind === "field"; this.tip = this.fall = 0; this.face = 0; this.size = this.size.map(() => 1); this.plants.forEach((p) => { p.size = 1; }); this.goats.forEach((g) => { g.visible = false; }); }
  pour() { this.tip = 1; }
  sink() { this.fall = 0.01; }

  pose(play: GardenPlay, hero: Doll, pen: Pen) {
    const c = pen.clock, r = hero.root, Y = pen.sky, still = pen.still, swing = (n: number) => { hero.legL.rotation.x = n; hero.legR.rotation.x = -n; }; hero.body.rotation.set(0, 0, 0); hero.body.position.y = 0; hero.head.rotation.set(0, 0, 0); swing(0); r.scale.setScalar(1);
    if (play.kind === "water") {
      const run = Math.min(1, Math.abs(play.vx) / 4), step = Math.sin(c * 15) * run * 0.8; r.position.set(play.x, Y + Math.abs(step) * 0.08, 1); r.rotation.set(0, Math.PI - Math.sign(play.vx) * run * 0.9, 0); swing(step);
      hero.armL.rotation.set(-1.3 - this.tip * 0.4, 0, 0.3); hero.armR.rotation.set(-1.3 - this.tip * 0.4, 0, -0.3);
    } else if (play.kind === "bridge") {
      const go = play.act5 === "run" && play.reach > 0 && play.reach < 1, left = -span.wide / 2, x = play.act5 === "run" || play.act5 === "end" && play.result5 ? left - 0.7 + play.reach * (span.wide + (play.result5 === "short" ? 0.7 : 1.5)) : left - 0.7, short = play.act5 === "end" && play.result5 === "short";
      if (short) this.fall += 1 / 60; else this.fall = 0;
      r.position.set(x, Y + 0.02 - (short ? Math.min(2.6, this.fall * 5) - Math.abs(Math.sin(this.fall * 6)) * 0.5 : 0) + (play.act5 === "end" && play.result5 && !short ? Math.abs(Math.sin(c * 7)) * 0.5 : 0), 0.3); r.rotation.set(0, go ? 1.4 : short ? 0 : play.act5 === "end" ? 0 : 0.6, 0); swing(go ? Math.sin(c * 17) * 0.9 : 0);
      const joy = play.act5 === "end" && !!play.result5; hero.armL.rotation.set(joy ? -2.8 : play.act5 === "lay" ? -1.6 : go ? Math.sin(c * 17) : -0.3, 0, -0.3); hero.armR.rotation.set(joy ? -2.8 : play.act5 === "lay" ? -1.6 : go ? -Math.sin(c * 17) : -0.3, 0, 0.3);
    } else {
      const turn = Math.atan2(Math.sin(play.facing - this.face), Math.cos(play.facing - this.face)); this.face += turn * 0.2; const spin = play.stun > 0.9 && !still ? (play.stun - 0.9) * 7 : 0, a = this.face + spin, bump = still ? 0 : Math.abs(Math.sin(c * 14)) * 0.03 * Math.min(1, Math.hypot(play.vx, play.vz));
      this.tractor.position.set(play.x, bump, play.pz); this.tractor.rotation.set(0, a, 0); this.tractor.scale.setScalar(0.86); r.position.set(play.x - Math.sin(a) * 0.3, Y + 0.42 + bump, play.pz - Math.cos(a) * 0.3); r.rotation.set(0, a, 0); r.scale.setScalar(0.74);
      hero.legL.rotation.x = hero.legR.rotation.x = -1.3; hero.armL.rotation.set(-1.4, 0, 0.12); hero.armR.rotation.set(-1.4, 0, -0.12);
    }
  }

  draw(play: GardenPlay, pen: Pen, dt: number) { this.tip = Math.max(0, this.tip - dt * 3); if (play.kind === "water") this.terrace(play, pen, dt); else if (play.kind === "bridge") this.islands(play, pen, dt); else this.meadow(play, pen, dt); }
  private brush(pen: Pen) {
    const { one, blocks, tint, sky } = pen; let n = 0;
    return {
      put: (x: number, y: number, z: number, w: number, h: number, d: number, hue: string, roll = 0) => { if (n >= 420) return; one.position.set(x, sky + y, z); one.rotation.set(0, 0, roll); one.scale.set(w / 2.7, h / 0.9, d / 3.7); one.updateMatrix(); blocks.setColorAt(n, tint.set(hue)); blocks.setMatrixAt(n++, one.matrix); },
      end: () => { blocks.count = n; blocks.instanceMatrix.needsUpdate = true; blocks.instanceColor.needsUpdate = true; one.scale.setScalar(1); one.rotation.set(0, 0, 0); pen.goods.count = 0; pen.goods.instanceMatrix.needsUpdate = true; },
    };
  }
  private back(pen: Pen, hue: string) { pen.scene.background.copy(this.hue.set(hue)); pen.scene.fog.color.copy(pen.scene.background); }

  // ---------- Riego ----------
  private terrace(play: GardenPlay, pen: Pen, dt: number) {
    const { clock: c, still } = pen, { put, end } = this.brush(pen), hues = ["#f2a65a", "#e8806a", "#ffd98a", "#7fa8c4", "#c98fb8"]; this.deck.position.y = pen.sky;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 18; i++) { const h = 3 + ((i * 7 + r * 5) % 6) * 1.1 + r * 1.4; put(-30.6 + i * 3.6, -9 + h / 2, -16 - r * 6, 2.7, h, 2.7, hues[(i + r * 2) % 5]); put(-30.6 + i * 3.6, -9 + h * 0.66, -15.9 - r * 6, 1.4, h * 0.4, 2.7, "#fff1c4"); }
    for (let i = 0; i < 12; i++) { const x = (((i * 6.1 + c * (still ? 0 : 0.6)) % 48) + 48) % 48 - 24; put(x, 5 + (i % 4) * 2.2, -24, 3.6, 0.9, 2, "#ffffff"); put(x + 0.5, 5.6 + (i % 4) * 2.2, -24, 2, 0.8, 1.8, "#fff3e6"); }
    // Nivel de agua de cada matera: azul con agua, rojo con sed.
    play.pots.forEach((p, i) => { put(p.x, 0.4, -0.78, 1.3, 0.34, 0.1, ink); if (p.wet > 0.01) put(p.x - 0.6 * (1 - p.wet), 0.4, -0.72, 1.2 * p.wet, 0.24, 0.12, p.wet < 0.3 ? "#ff6b5e" : "#4db6ff"); else if (Math.sin(c * 10) > 0) put(p.x, 0.4, -0.72, 1.2, 0.24, 0.12, "#ff3f3f");
      this.size[i] += ((p.wet > 0 ? 1 : 0.82) - this.size[i]) * Math.min(1, dt * 5); this.grown[i].forEach((t, n) => { t.visible = n === p.level - 1; const breath = 1 + (still ? 0 : Math.sin(c * 2 + i) * 0.015), grow = 0.86 + p.grow * 0.14; t.scale.set(breath * grow, this.size[i] * grow, breath * grow); t.rotation.z = p.wet > 0 ? still ? 0 : Math.sin(c * 1.4 + i) * 0.03 : 0.16; }); });
    end();
    this.can.position.set(play.x, 1.12, 0.36); this.can.rotation.set(this.tip * 0.9, Math.PI, 0);
    this.drop += dt; if (this.tip > 0.25 && this.drop > 0.03) { this.drop = 0; pen.burst(V(play.x + (Math.random() - 0.5) * 0.5, pen.sky + 1.35, -0.9), 3, ["#4db6ff", "#bfe9ff"], 1.8, 0.13, 1); }
    const { cue } = play, dry = play.pots.reduce((a, b) => b.wet < a.wet ? b : a);
    pen.sign(0, cue ? pen.label(cue) : "", cue === "bienregado" ? mint : "#ffe14d", Math.max(-2.2, Math.min(2.2, play.x)), -0.55, 2.3, cue === "bienregado" ? 0.46 : 0.56 + (still ? 0 : Math.abs(Math.sin(c * 7)) * 0.05));
    pen.sign(1, dry.wet < 0.4 ? "💧" : "", "#ff9a8a", dry.x, dry.level === 3 ? 4 : dry.level === 2 ? 3.2 : 2.3, -1.2, 0.7 + (still ? 0 : Math.abs(Math.sin(c * 8)) * 0.1));
    this.back(pen, "#bfe9e4");
  }

  // ---------- Puente ----------
  private islands(play: GardenPlay, pen: Pen, dt: number) {
    const { clock: c, still, sky } = pen, { put, end } = this.brush(pen), left = -span.wide / 2, wide = play.plank * span.wide / play.price, choose = play.act5 === "choose"; this.isles.position.y = sky;
    for (const id in this.bikes) { const g = this.bikes[id]; g.visible = id === play.place; g.rotation.y = -0.4 + (still ? 0 : Math.sin(c * 1.3) * 0.25); g.scale.setScalar(play.act5 === "end" && play.result5 && play.result5 !== "short" ? 1.15 + Math.abs(Math.sin(c * 6)) * 0.15 : 1); }
    const gone = play.act5 === "end" && !play.result5; this.far.position.x += ((gone ? 14 : span.wide / 2 + 2.1) - this.far.position.x) * Math.min(1, dt * 5);
    // Nubes y islotes lejanos.
    for (let i = 0; i < 26; i++) { const x = (((i * 5.3 + c * (still ? 0 : 0.5)) % 56) + 56) % 56 - 28, y = -7 + (i % 6) * 2.9, z = -12 - (i % 4) * 4; put(x, y, z, 3.8, 1, 2.4, "#ffffff"); put(x + 0.6, y + 0.7, z, 2.2, 0.9, 2, "#fff0ea"); }
    for (let i = 0; i < 12; i++) put(-16 + i * 3, -5.2 + (still ? 0 : Math.sin(c + i) * 0.2), -1 + (i % 3) * 1.6, 3.6, 1.2, 3.4, i % 2 ? "#ffffff" : "#ffeadf");
    // Tablones: puestos en firme; mientras se escoge, el plan aparece transparente en el aire.
    for (let i = 0; i < play.months; i++) {
      const on = i < play.laid, x = left + (i + 0.5) * wide, ghost = choose && (play.help || i === 0); if (!on && !ghost) continue; const over = x + wide / 2 > span.wide / 2 + 0.1;
      if (on) { put(x, -0.06, 0.3, wide * 0.97, 0.2, 1.7, i % 2 ? "#d9a05b" : wood); for (const z of [-0.5, 1.1]) put(x, 0.1, z, wide * 0.97, 0.12, 0.12, gold); }
      else { const lift = 0.02 + (still ? 0 : Math.sin(c * 4 + i) * 0.05); put(x, lift, 0.3, wide * 0.9, 0.14, 1.7, over ? "#ffb35c" : i % 2 ? "#6fe8bd" : mint); }
    }
    // Cada tablón lleva escrito lo que se guardó ese mes.
    for (let i = 0; i < 7; i++) { const x = left + (i + 0.5) * wide, seen = i < play.months && (i < play.laid || choose && (play.help || i === 0)) && x < span.wide / 2 + 3; pen.sign(4 + i, seen ? `$${play.plank}` : "", "#fffaf0", seen ? x : 0, -0.62, 1.5, Math.min(0.8, 0.44 + wide * 0.22)); }
    // Monedas del aporte: una por cada $1, apiladas en la orilla.
    end(); let n = pen.coins.count; for (let i = 0; i < play.plank && choose; i++) { pen.one.position.set(left - 2.1, sky + 0.14 + i * 0.2, 1.3); pen.one.rotation.set(Math.PI / 2, 0, i); pen.one.scale.set(1.6, 1.6, 1.5); pen.one.updateMatrix(); pen.coins.setMatrixAt(n++, pen.one.matrix); } pen.one.scale.setScalar(1); pen.one.rotation.set(0, 0, 0); pen.coins.count = n; pen.coins.instanceMatrix.needsUpdate = true;
    // La cuenta, a la vista: lo que cuesta la meta y lo que suman los meses.
    const { cue } = play, gap = Math.abs(play.price - play.total), sum = `$${play.plank} × ${play.months} ${pen.label("meses")} = `, beat = still ? 0 : Math.abs(Math.sin(c * 6)) * 0.05, shown = play.help || play.act5 !== "choose";
    pen.sign(0, `${pen.label(play.place)}: $${play.price}`, "#ffe58a", 3.2, 4.5, 0, 1);
    pen.sign(1, play.act5 === "end" && !play.result5 ? "" : sum + (shown ? `$${play.total}` : "?"), shown && play.total === play.price ? mint : cream, 0.6, 6.2, 0, 1.12); pen.sign(2, "", "", 0, 0, 0, 0);
    pen.sign(3, cue === "divide" ? `$${play.price} ÷ ${play.months} ${pen.label("meses")}` : cue === "pon" ? pen.label(cue) : cue ? `${pen.label(cue)} $${gap}` : "", cue === "pon" ? mint : cue === "quita" ? "#ffb35c" : "#ffe14d", 0, -2.4, 1.4, 1.1 + beat);
    this.back(pen, "#ffc9b8");
  }

  // ---------- Campo ----------
  private meadow(play: GardenPlay, pen: Pen, dt: number) {
    const { clock: c, still } = pen, { put, end } = this.brush(pen); this.farm.position.y = pen.sky;
    for (let i = 0; i < 60; i++) { const x = ((i * 7.1) % 46) - 23, z = -11 - ((i * 3.3) % 15), h = 1 + (i % 4) * 0.5; put(x, h / 2 - 0.5, z, 1.8, h, 1.8, i % 3 ? leaf : lime); } for (let i = 0; i < 5; i++) put(0, -0.7, -14 + i * 9, 80, 0.6, 9, i % 2 ? "#86c66b" : "#7dbb62");
    play.plots.forEach((p, i) => {
      const q = this.plants[i], young = p.tree && p.age < field.grow, ready = p.fruit > 0; q.bare.visible = true; q.young.visible = young; q.full.visible = p.tree && !young && !ready; q.sprout.visible = p.tree && !young && ready;
      const goal = young ? 0.8 + p.age / field.grow * 0.6 : 1; q.size += (goal - q.size) * Math.min(1, dt * 8); q.young.scale.setScalar(q.size); const sway = still ? 0 : Math.sin(c * 2 + i) * 0.03; q.full.rotation.z = q.sprout.rotation.z = sway; q.full.scale.setScalar(0.9); q.sprout.scale.setScalar(0.64 * (ready && !still ? 1 + Math.abs(Math.sin(c * 5 + i)) * 0.05 : 1));
      // Hueco vacío: brilla cuando hay semilla para sembrarlo.
      if (!p.tree && play.seeds) for (let s = 0; s < 4; s++) { const a = s * Math.PI / 2 + (still ? 0 : c * 1.5); put(p.x + Math.cos(a) * 1.15, 0.22, p.z + Math.sin(a) * 1.15, 0.34, 0.16, 0.34, mint); }
    });
    end(); this.wheels.forEach((w) => { w.rotation.x += dt * Math.hypot(play.vx, play.vz) * 2.6; });
    this.goats.forEach((g, i) => { const o = play.goats[i]; g.visible = !!o; if (o) { g.position.set(o.x, still ? 0 : Math.abs(Math.sin(c * 9)) * 0.16, o.z); g.rotation.set(0, o.way * Math.PI / 2, still ? 0 : Math.sin(c * 9) * 0.06); } });
    const { cue } = play; pen.sign(0, cue ? pen.label(cue) : "", cue === "siembra" ? mint : "#ffe58a", 0, 0.4, field.z + 2, 0.56); pen.sign(1, play.goats[0] && play.time < 16 ? pen.label("antojo") : "", "#ff9a8a", Math.max(-4.6, Math.min(4.6, play.goats[0]?.x ?? 0)), 2.3, play.goats[0]?.z ?? 0, 0.5);
    this.back(pen, "#aee0ef");
  }

  /** Cámara de cada reto; k va de 0 a 1 durante la entrada. */
  shot(play: GardenPlay, narrow: boolean, aspect: number, k: number, sky: number) {
    if (play.kind === "water") return { eye: V((1 - k) * 8 + play.x * 0.14, sky + mix(9, narrow ? 8 : 6, k), mix(4, narrow ? 15.4 : 7.6, k)), look: V(play.x * 0.14, sky + (narrow ? 0.9 : 0.35), -1.2), up: V(0, 1, 0), fov: narrow ? 55 : 54, speed: 5 };
    // Siempre de frente: la orilla a la izquierda, el vacío al centro y la meta a la derecha.
    if (play.kind === "bridge") return narrow ? { eye: V((1 - k) * -7, sky + mix(10, 6.8, k), mix(9, Math.max(17, 12.2 / aspect), k)), look: V(0.2, sky + 1.1, 0), up: V(0, 1, 0), fov: 56, speed: 5 } : { eye: V((1 - k) * -7, sky + mix(8, 5, k), mix(6, 13.6, k)), look: V(0, sky + 1.6, 0), up: V(0, 1, 0), fov: 54, speed: 5 };
    return { eye: V((1 - k) * 8 + play.x * 0.1, sky + mix(6, narrow ? 22.5 : 12.2, k), mix(12, narrow ? 15.5 : 8.4, k)), look: V(play.x * 0.1, sky, narrow ? 0.6 : 0.2), up: V(0, 1, 0), fov: narrow ? 56 : 54, speed: 5 };
  }
}
