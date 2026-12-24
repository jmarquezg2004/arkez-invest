// Escenario de El Taller y piezas de la montaña rusa: sala, bandas, mostrador, frascos del plan, clientes, barreras y avión.
import { BoxGeometry, CanvasTexture, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, SRGBColorSpace } from "three";
import { glowMaterial, Kit, metalMaterial, type Obj } from "./family-tower-kit";
import { stop } from "./family-tower-rail";
import { belts, jars, stampZ } from "./family-tower-workshop";
import { room } from "./family-tower-world";

const ink = "#1d1410", wood = "#c98a4b", teal = "#2f8f93", red = "#e8604c", gold = "#ffcc33", cream = "#fff3d6";

/** Cara sencilla mirando a +z, para los clientes. */
function face(k: Kit, y: number, z: number, wide = 0.2) { for (const x of [-wide, wide]) k.soft(0.15, 0.2, 0.06, x, y, z, ink, 0.03).soft(0.06, 0.06, 0.04, x + 0.03, y + 0.05, z + 0.03, "#ffffff", 0.01); }
export function drawShop(k: Kit, id: string): boolean {
  if (id === "limonada") k.tube(0.4, 0.44, 0.9, 0, -0.15, 0, "#ffe14d", [0, 0, 0], 14).tube(0.17, 0.38, 0.34, 0, 0.46, 0, "#fff0a3", [0, 0, 0], 14).tube(0.17, 0.17, 0.2, 0, 0.72, 0, "#fff8d8", [0, 0, 0], 12).tube(0.455, 0.455, 0.4, 0, -0.15, 0, "#ffffff", [0, 0, 0], 14).soft(0.36, 0.26, 0.08, 0, -0.15, 0.44, "#f2b632", 0.1);
  else if (id === "rota") { k.tube(0.42, 0.44, 0.7, 0, -0.25, 0, "#8b97a3", [0, 0, 0.12], 12); for (const [x, y, a] of [[-0.24, 0.24, 0.5], [0.02, 0.36, -0.1], [0.26, 0.2, -0.6]]) k.soft(0.2, 0.44, 0.3, x, y, 0, "#b9c4cc", 0.04, [0, 0, a]); for (const a of [0.78, -0.78]) k.soft(0.14, 0.8, 0.1, 0, -0.2, 0.46, "#ff3f4f", 0.03, [0, 0, a]); k.soft(1.2, 0.08, 0.8, 0.1, -0.6, 0, "#a8c46a", 0.03); }
  else if (id === "tapa") k.tube(0.26, 0.3, 0.2, 0, 0.88, 0, "#2fb7b0", [0, 0, 0], 12).soft(0.16, 0.12, 0.16, 0, 1.02, 0, gold, 0.05);
  else if (id === "vaso") k.tube(0.42, 0.3, 0.86, 0, 0, 0, "#ffe14d", [0, 0, 0], 14).tube(0.44, 0.42, 0.14, 0, 0.44, 0, "#ffffff", [0, 0, 0], 14).soft(0.09, 0.7, 0.09, 0.12, 0.72, 0, red, 0.03, [0, 0, -0.2]).tube(0.26, 0.26, 0.08, -0.34, 0.5, 0.1, "#b6e04a", [1.2, 0, 0], 12);
  else if (id === "arriendo") k.soft(1.2, 0.8, 1, 0, -0.2, 0, cream, 0.06).soft(1, 0.24, 1.14, 0, 0.62, 0, red, 0.05).soft(1.4, 0.26, 1.2, 0, 0.34, 0, red, 0.06).soft(0.34, 0.54, 0.08, 0, -0.32, 0.5, teal, 0.04).soft(0.24, 0.24, 0.08, -0.38, -0.08, 0.5, gold, 0.03).soft(0.24, 0.24, 0.08, 0.38, -0.08, 0.5, gold, 0.03);
  else if (id === "luz") k.soft(0.9, 0.9, 0.9, 0, 0.3, 0, "#ffe14d", 0.4).tube(0.3, 0.26, 0.44, 0, -0.34, 0, "#8b97a3", [0, 0, 0], 12).tube(0.32, 0.32, 0.08, 0, -0.26, 0, ink, [0, 0, 0], 12).soft(0.2, 0.4, 0.08, 0.06, 0.42, 0.44, red, 0.03, [0, 0, -0.5]).soft(0.2, 0.36, 0.08, -0.05, 0.16, 0.45, red, 0.03, [0, 0, -0.5]);
  else if (id === "repuesto") { k.tube(0.5, 0.5, 0.36, 0, 0.05, 0, "#9aa6ba", [Math.PI / 2, 0, 0], 16).tube(0.2, 0.2, 0.4, 0, 0.05, 0, ink, [Math.PI / 2, 0, 0], 12); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.soft(0.26, 0.26, 0.34, Math.cos(a) * 0.56, 0.05 + Math.sin(a) * 0.56, 0, "#7d8aa0", 0.04, [0, 0, a]); } }
  else if (id === "limones") { k.soft(1.3, 0.6, 0.9, 0, -0.3, 0, wood, 0.05).soft(1.34, 0.12, 0.94, 0, -0.3, 0, "#8a5a34", 0.03); for (const [x, z] of [[-0.36, 0.1], [0, -0.14], [0.36, 0.1], [-0.16, 0.24], [0.2, 0.26]]) k.soft(0.4, 0.34, 0.34, x, 0.14, z, "#ffe14d", 0.15); k.soft(0.2, 0.08, 0.14, 0.1, 0.36, 0, "#62c457", 0.03); }
  else if (id === "comision") k.soft(1.3, 0.84, 0.12, 0, 0, 0, "#8a6ff0", 0.05).box(1.3, 0.18, 0.14, 0, 0.2, 0, ink).soft(0.26, 0.2, 0.16, -0.4, -0.12, 0, gold, 0.03).soft(0.4, 0.1, 0.16, 0.34, -0.26, 0, cream, 0.02);
  else if (id === "impuesto") { k.soft(1, 1.3, 0.12, 0, 0, 0, "#fffaf0", 0.05); for (const y of [0.4, 0.22, 0.04]) k.soft(0.7, 0.08, 0.14, 0, y, 0, "#8b97a3", 0.02); k.tube(0.24, 0.24, 0.16, 0.2, -0.34, 0.02, red, [Math.PI / 2, 0, 0], 14); }
  else if (id === "pollito") { k.soft(1, 1, 0.9, 0, 0.5, 0, "#ffd83d", 0.34).soft(0.3, 0.16, 0.24, 0, 0.6, 0.5, "#ff8a3c", 0.05).soft(0.12, 0.3, 0.12, 0, 1.1, 0, "#ff8a3c", 0.05); for (const x of [-0.56, 0.56]) k.soft(0.16, 0.44, 0.4, x, 0.46, 0, "#f5bd1f", 0.07); for (const x of [-0.2, 0.2]) k.soft(0.2, 0.12, 0.32, x, 0.02, 0.08, "#ff8a3c", 0.04); face(k, 0.8, 0.45); }
  else if (id === "oso") { k.soft(1, 1.2, 0.8, 0, 0.56, 0, "#a9683a", 0.24).soft(0.6, 0.5, 0.1, 0, 0.3, 0.4, "#e4bb8c", 0.04).soft(0.44, 0.28, 0.2, 0, 0.78, 0.42, "#e4bb8c", 0.08).soft(0.16, 0.1, 0.1, 0, 0.86, 0.53, ink, 0.03); for (const x of [-0.36, 0.36]) k.soft(0.3, 0.3, 0.2, x, 1.2, 0, "#a9683a", 0.09); face(k, 0.98, 0.4, 0.24); }
  else if (id === "cerdito") { k.soft(1.05, 1.05, 0.9, 0, 0.52, 0, "#ff9ab5", 0.32).soft(0.44, 0.3, 0.2, 0, 0.6, 0.46, "#ff7a9c", 0.08); for (const x of [-0.09, 0.09]) k.soft(0.07, 0.12, 0.05, x, 0.6, 0.57, "#a8365c", 0.02); for (const x of [-0.32, 0.32]) k.soft(0.28, 0.28, 0.14, x, 1.08, 0.1, "#ff7a9c", 0.05, [0, 0, x]); face(k, 0.86, 0.45, 0.25); }
  else if (id === "hipo") { k.soft(1.15, 1.1, 0.9, 0, 0.54, 0, "#8a7fd6", 0.28).soft(0.96, 0.46, 0.3, 0, 0.5, 0.46, "#a79df0", 0.13); for (const x of [-0.22, 0.22]) k.soft(0.1, 0.08, 0.06, x, 0.6, 0.62, ink, 0.02).soft(0.14, 0.16, 0.08, x, 0.24, 0.56, "#ffffff", 0.03); for (const x of [-0.38, 0.38]) k.soft(0.22, 0.22, 0.16, x, 1.14, 0, "#8a7fd6", 0.07); face(k, 0.9, 0.45, 0.27); }
  else return false;
  return true;
}

/** Bandas de la fábrica: van delante del jugador y salen de la máquina del fondo. */
export function makeBelts(): { group: Obj; heads: Obj[] } {
  const group = new Group(), k = new Kit(), glow = new Kit();
  for (const x of belts) {
    k.soft(1.7, 0.5, 5.6, x, 0.28, -3.2, teal, 0.08).box(1.36, 0.08, 5.6, x, 0.56, -3.2, "#27323a", [0, 0, 0], 0);
    for (const s of [-0.76, 0.76]) k.soft(0.14, 0.2, 5.6, x + s, 0.62, -3.2, gold, 0.05).soft(0.16, 2.3, 0.2, x + s, 1.7, stampZ - 0.2, "#f7f0df", 0.04);
    k.soft(1.8, 0.24, 0.4, x, 2.9, stampZ - 0.2, red, 0.08);
    glow.box(1.3, 0.05, 0.62, x, 0.6, stampZ, "#7dffd0", [0, 0, 0], 0);
  }
  group.add(k.build(), glow.build({ material: glowMaterial, cast: false }));
  const heads = belts.map((x) => { const head = new Group(); head.position.set(x, 2.4, stampZ); head.add(new Kit(2).tube(0.1, 0.1, 0.8, 0, 0.5, 0, "#d5dde2", [0, 0, 0], 10).tube(0.4, 0.46, 0.26, 0, 0, 0, red, [0, 0, 0], 16).tube(0.34, 0.34, 0.1, 0, -0.16, 0, gold, [0, 0, 0], 16).build({ ink: true, receive: false })); group.add(head); return head; });
  return { group, heads };
}
/** Mostrador del puesto, entre el jugador y la fila. */
export function makeCounter(): Obj {
  const k = new Kit(2).soft(11, 0.7, 0.8, 0, 0.35, -1.05, red, 0.08).soft(11.4, 0.16, 1.1, 0, 0.76, -1.05, cream, 0.05);
  for (let i = 0; i < 11; i++) k.soft(0.5, 0.5, 0.06, -5 + i, 0.36, -0.63, i % 2 ? gold : cream, 0.05);
  for (const x of [-5.3, 5.3]) { k.soft(0.8, 0.9, 0.5, x, 1.3, -1.05, "#ffe14d", 0.14).soft(0.84, 0.14, 0.54, x, 1.8, -1.05, teal, 0.05); for (const y of [1.15, 1.45]) k.soft(0.3, 0.26, 0.1, x, y, -0.76, "#fff0a3", 0.1); }
  return k.build({ ink: true });
}
/** Los tres frascos del plan, la canaleta que sigue al jugador y su tarima. El dinero se apila adentro. */
export function makeJars(): { group: Obj; spout: Obj; arrow: Obj } {
  const group = new Group(), k = new Kit(2), glass = new MeshStandardMaterial({ color: "#dff7ff", transparent: true, opacity: 0.24, roughness: 0.1, depthWrite: false }), tint = [red, "#2fb7b0", "#62c457"];
  k.soft(10.4, 0.5, 6.4, 0, -0.25, 0, wood, 0.12).soft(5.6, 0.06, 1.5, 0, 0.03, 2.3, teal, 0.02).soft(10.8, 0.18, 6.8, 0, -0.44, 0, "#8a5a34", 0.06);
  jars.forEach((j, i) => {
    k.tube(1.22, 1.32, 0.3, j.x, 0.15, -1.6, tint[i], [0, 0, 0], 24).tube(1.2, 1.2, 0.16, j.x, 3.2, -1.6, tint[i], [0, 0, 0], 24).tube(0.98, 0.98, 0.2, j.x, 3.22, -1.6, ink, [0, 0, 0], 24);
    const body = new Mesh(new CylinderGeometry(1.1, 1.1, 2.9, 24, 1, true), glass); body.position.set(j.x, 1.7, -1.6); body.renderOrder = 3; group.add(body);
  });
  // Tubos que llevan el ahorro y la inversión al frasco de las cuentas.
  for (const [x, y] of [[-1.45, 0.46], [1.45, 0.46]]) k.tube(0.16, 0.16, 1.1, x, y, -0.9, gold, [0, 0, Math.PI / 2], 12);
  // Riel de la canaleta.
  k.soft(8.4, 0.16, 0.16, 0, 6.2, -1.6, "#f7f0df", 0.05); for (const x of [-4.2, 4.2]) k.soft(0.22, 6.8, 0.22, x, 2.9, -1.9, "#f7f0df", 0.06);
  group.add(k.build({ ink: true }));
  const spout = new Group(); spout.add(new Kit(2).tube(0.62, 0.34, 0.8, 0, 5.9, -1.6, gold, [0, 0, 0], 16).tube(0.7, 0.7, 0.16, 0, 6.36, -1.6, red, [0, 0, 0], 16).build({ ink: true, receive: false }));
  const arrow = new Group(); arrow.add(new Kit(2).soft(0.34, 0.6, 0.24, 0, 0.5, 0, "#8dffcf", 0.05).tube(0.55, 0.02, 0.6, 0, 0, 0, "#8dffcf", [0, 0, 0], 4).build({ ink: true, receive: false }));
  group.add(spout, arrow);
  return { group, spout, arrow };
}

/** Sala del taller: mismas medidas que el sótano y el mercado, así comparte cámara y luces. */
export function makeWorkshop(): { group: Obj; lights: Obj[]; gears: Obj[]; roof: Obj } {
  const group = new Group(), F = room.floor, k = new Kit(), m = new Kit(), top = new Kit(), lamp = new Kit(), roof = new Group(), wall = "#8fcfd0", low = "#4b3f8f";
  for (let z = 0; z < 11; z++) k.box(15, 0.2, 0.96, 0, F - 0.1, -5 + z, z % 2 ? "#d9a465" : "#cf9554", [0, 0, 0], 0);
  k.box(15, 5, 0.4, 0, F + 2.5, -5.6, wall).box(15, 0.9, 0.46, 0, F + 0.45, -5.58, low);
  for (const x of [-7.4, 7.4]) k.box(0.4, 5, 10.6, x, F + 2.5, 0.1, wall).box(0.46, 0.9, 10.6, x, F + 0.45, 0.1, low);
  top.box(15.8, 0.5, 11.2, 0, -0.27, 0, "#50616e").box(14.8, 0.08, 10.2, 0, -0.56, 0, "#f0dfbd");
  for (let i = 0; i < 6; i++) top.box(0.3, 0.36, 10.4, -6 + i * 2.4, -0.76, 0, low);
  // Máquina de limonada con tres salidas, tubos y tanque.
  k.soft(8.2, 2.1, 1.3, 0, F + 1.05, -4.7, red, 0.14).soft(8.4, 0.26, 1.5, 0, F + 2.2, -4.7, gold, 0.08);
  for (const x of belts) k.soft(1.7, 1.2, 0.2, x, F + 1, -4.04, "#f7f0df", 0.08).soft(1.4, 0.95, 0.24, x, F + 1, -4.02, ink, 0.06);
  for (const x of [-1.3, 1.3]) k.tube(0.3, 0.3, 0.12, x, F + 1.5, -4.02, "#fffaf0", [Math.PI / 2, 0, 0], 16).soft(0.06, 0.24, 0.08, x + 0.04, F + 1.56, -3.95, red, 0.01, [0, 0, -0.6]);
  k.tube(0.9, 0.9, 1.7, 2.4, F + 3.15, -4.7, "#ffe14d", [0, 0, 0], 20).tube(0.96, 0.96, 0.2, 2.4, F + 4.05, -4.7, teal, [0, 0, 0], 20).tube(0.94, 0.94, 0.16, 2.4, F + 3.1, -4.7, "#fff8d8", [0, 0, 0], 20);
  m.tube(0.14, 0.14, 2.6, 0.5, F + 3.6, -4.8, "#d5dde2", [0, 0, Math.PI / 2], 12).tube(0.14, 0.14, 1.3, -0.7, F + 2.95, -4.8, "#d5dde2", [0, 0, 0], 12);
  // Alcancía sobre la máquina: ahí llegan las monedas.
  k.soft(1.5, 1.1, 1, -2.4, F + 2.95, -4.6, "#ff9ab5", 0.3).soft(0.5, 0.4, 0.26, -2.4, F + 2.88, -4.02, "#ffc2d2", 0.1); for (const x of [-0.36, 0.36]) k.soft(0.14, 0.2, 0.08, -2.4 + x, F + 3.2, -4.08, ink, 0.03).soft(0.3, 0.3, 0.14, -2.4 + x * 1.1, F + 3.54, -4.5, "#ff7a9c", 0.07);
  // Tablero de herramientas a la izquierda y mesas de trabajo.
  k.box(0.12, 2.2, 4.4, -7.12, F + 2.7, 0.6, "#f2d9a4");
  for (let i = 0; i < 5; i++) { const z = -1 + i * 0.8; k.soft(0.1, 0.9, 0.16, -7, F + 2.6, z, "#8a5a34", 0.03); if (i % 2) k.soft(0.12, 0.3, 0.5, -6.98, F + 3.15, z, "#9aa6ba", 0.05); else k.soft(0.12, 0.46, 0.34, -6.98, F + 3.2, z, [red, teal, gold][i / 2], 0.08); }
  for (const [x, z] of [[-6.4, 0.5], [6.4, -1.4]]) { k.soft(1.4, 0.2, 3, x, F + 1, z, wood, 0.05); for (const dz of [-1.2, 1.2]) k.soft(1.1, 0.95, 0.2, x, F + 0.48, z + dz, "#8a5a34", 0.03); for (let i = 0; i < 4; i++) k.soft(0.44, 0.3 + (i % 3) * 0.16, 0.44, x, F + 1.3, z - 1 + i * 0.66, [gold, "#8a6ff0", "#62c457", "#ff8fc0"][i], 0.08); }
  // Plano de la idea en la pared derecha.
  k.box(0.1, 1.9, 2.6, 7.12, F + 2.9, 1.6, "#2f64a8").soft(0.14, 0.7, 0.7, 7.05, F + 3.1, 1.6, "#ffe14d", 0.2).soft(0.14, 0.26, 0.36, 7.05, F + 2.6, 1.6, "#d5dde2", 0.04); for (const z of [0.75, 2.45]) k.box(0.13, 0.08, 0.6, 7.05, F + 3.2, z, "#ffffff").box(0.13, 0.08, 0.4, 7.05, F + 2.9, z, "#ffffff");
  for (const x of [-4.6, 0, 4.6]) { top.box(0.05, 0.7, 0.05, x, -0.85, 1.2, ink).tube(0.18, 0.6, 0.34, x, -1.3, 1.2, low, [0, 0, 0], 20); lamp.tube(0.2, 0.2, 0.12, x, -1.48, 1.2, "#fff1c4", [0, 0, 0], 16); }
  k.soft(4.2, 0.05, 2.5, 0, F + 0.03, 2.3, low, 0.02).soft(3.7, 0.07, 2, 0, F + 0.035, 2.3, gold, 0.02).soft(3.4, 0.09, 1.7, 0, F + 0.035, 2.3, "#5a4da8", 0.02);
  // El techo va aparte: se quita en la fábrica para que la cámara vea bien las bandas.
  roof.add(top.build(), lamp.build({ material: glowMaterial, cast: false }));
  group.add(k.build(), m.build({ material: metalMaterial }), roof);
  const gears = ([[-5.6, 3.3, 1, gold], [-4.35, 2.55, 0.62, red], [4.9, 3.5, 0.8, "#5a4da8"], [6, 2.7, 0.62, gold]] as const).map(([x, y, r, c]) => {
    const gear = new Group(), g = new Kit().tube(r, r, 0.2, 0, 0, 0, c, [Math.PI / 2, 0, 0], 20).tube(r * 0.36, r * 0.36, 0.26, 0, 0, 0, "#f7f0df", [Math.PI / 2, 0, 0], 14); gear.position.set(x, F + y, -5.24);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; g.box(r * 0.3, r * 0.34, 0.18, Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08, 0, c, [0, 0, a]); }
    gear.add(g.build()); group.add(gear); return gear;
  });
  const lights = [[-3.4, -1.9, 1.6, 34, 16], [3.8, -1.9, 1.6, 30, 16], [0, F + 2.8, -2.6, 9, 7]].map(([x, y, z, power, far]) => { const light = new PointLight("#ffd9a0", power, far, 1.7); light.position.set(x, y, z); group.add(light); return light; });
  return { group, lights, gears, roof };
}

// ---------- Montaña rusa ----------
/** Control de videojuego. */
export const padGeometry = (): Obj => new Kit(1).soft(0.84, 0.44, 0.24, 0, 0.06, 0, "#8a6ff0", 0.14).soft(0.28, 0.4, 0.24, -0.32, -0.14, 0, "#8a6ff0", 0.1, [0, 0, -0.35]).soft(0.28, 0.4, 0.24, 0.32, -0.14, 0, "#8a6ff0", 0.1, [0, 0, 0.35]).box(0.24, 0.08, 0.3, -0.22, 0.1, 0, cream).box(0.08, 0.24, 0.3, -0.22, 0.1, 0, cream).box(0.1, 0.1, 0.3, 0.16, 0.05, 0, gold).box(0.1, 0.1, 0.3, 0.3, 0.16, 0, "#ff7a6b").build().geometry;
/** Barrera de obra para saltar. */
export const barrierGeometry = (): Obj => { const k = new Kit(1).soft(1, 0.3, 0.2, 0, 0.62, 0, "#ffffff", 0.05).soft(1, 0.16, 0.18, 0, 0.3, 0, red, 0.04); for (const x of [-0.34, 0, 0.34]) k.box(0.16, 0.31, 0.22, x, 0.62, 0, red, [0, 0, 0.35]); for (const x of [-0.4, 0.4]) k.box(0.1, 0.7, 0.4, x, 0.35, 0, ink).soft(0.2, 0.2, 0.2, x, 0.9, 0, gold, 0.08); return k.build().geometry; };
/** El tren se vuelve un avión descapotable: nariz y alas adelante, cola y propulsor atrás; cada vagón es un tramo del fuselaje. */
export function makePlane(index: number, total: number, color: string, trim: string): Obj {
  const plane = new Group(), k = new Kit(2), first = index === 0, last = index === total - 1, white = "#fffaf0";
  // Fuselaje: baja y cubre las ruedas; entre vagones va un cuello que los une.
  k.soft(1.24, 0.6, 1.76, 0, 0.3, 0, white, 0.2).soft(1.3, 0.14, 1.8, 0, 0.56, 0, color, 0.05);
  if (!last) k.soft(0.86, 0.5, 0.6, 0, 0.34, -1, trim, 0.14);
  if (first) {
    k.tube(0.6, 0.4, 0.7, 0, 0.42, 1.14, color, [Math.PI / 2, 0, 0], 16).tube(0.4, 0.12, 0.5, 0, 0.42, 1.7, white, [Math.PI / 2, 0, 0], 16).soft(0.16, 0.16, 0.2, 0, 0.42, 1.98, gold, 0.06);
    k.soft(0.96, 0.44, 0.07, 0, 0.98, 0.76, "#aee9f7", 0.03, [-0.5, 0, 0]);
  }
  if (index === Math.floor((total - 1) / 2)) for (const s of [-1, 1]) {
    k.soft(2.5, 0.14, 1.1, s * 1.75, 0.34, 0, color, 0.05, [0, s * 0.2, s * 0.07]).soft(1.1, 0.16, 0.8, s * 2.6, 0.41, -0.2, white, 0.05, [0, s * 0.2, s * 0.07]).soft(0.14, 0.62, 0.8, s * 3.1, 0.68, -0.34, trim, 0.05, [0, 0, -s * 0.18]);
    k.tube(0.2, 0.2, 0.8, s * 1.7, 0.1, 0.1, "#9aa6ba", [Math.PI / 2, 0, 0], 12);
  } else for (const s of [-1, 1]) k.soft(0.6, 0.12, 0.6, s * 0.86, 0.32, 0, trim, 0.04, [0, s * 0.2, 0]);
  if (last) {
    k.soft(0.14, 1.1, 0.8, 0, 1.42, -1.02, color, 0.05, [-0.35, 0, 0]).soft(0.16, 0.3, 0.6, 0, 1.92, -1.24, white, 0.05, [-0.35, 0, 0]);
    for (const s of [-1, 1]) k.soft(1, 0.12, 0.6, s * 0.8, 0.72, -1.06, color, 0.04, [0, s * 0.24, 0]);
    k.tube(0.44, 0.5, 0.8, 0, 0.42, -1.2, "#50616e", [-Math.PI / 2, 0, 0], 18).tube(0.54, 0.54, 0.18, 0, 0.42, -1.62, gold, [Math.PI / 2, 0, 0], 18);
    const flame = new Group(); flame.name = "flame"; flame.position.set(0, 0.42, -1.7);
    flame.add(new Kit().tube(0.4, 0.04, 1.5, 0, 0, -0.75, "#3aa0ff", [-Math.PI / 2, 0, 0], 14).tube(0.25, 0.02, 0.9, 0, 0, -0.46, "#d9f6ff", [-Math.PI / 2, 0, 0], 12).build({ material: glowMaterial, cast: false })); plane.add(flame);
  }
  plane.add(k.build({ ink: true, receive: false }));
  return plane;
}
/** Pista que sale de la fachada para que el avión aterrice junto al balcón. Su origen es el borde del balcón. */
export function makeRunway(floor: string): Obj {
  const k = new Kit(2), g = new Kit(), group = new Group();
  k.soft(27, 0.4, 8.4, 0, -0.24, 4.2, "#414b55", 0.1).soft(27.4, 0.24, 0.4, 0, -0.1, 8.4, gold, 0.06).soft(27.4, 0.24, 0.4, 0, -0.1, 0.1, gold, 0.06);
  // Pista a dos bordes: raya central, umbral de rayas blancas y zona de frenado roja y blanca.
  for (let i = 0; i < 9; i++) k.box(1.5, 0.05, 0.34, -11 + i * 2.75, -0.02, 4.4, "#fffaf0");
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) k.box(2.2, 0.05, 0.62, s * 12, -0.02, 1.2 + i * 1.3, "#fffaf0");
    for (let i = 0; i < 4; i++) k.box(0.42, 0.05, 7.4, s * (7.4 + i * 0.84), -0.02, 4.25, i % 2 ? "#fffaf0" : red);
    k.tube(0.24, 0.24, 9.4, s * 6.4, -2.2, 3.4, red, [1.05, 0, 0], 12);
    // Manga de viento en cada punta.
    k.box(0.12, 2.6, 0.12, s * 13, 1.2, 0.4, "#fffaf0"); for (let i = 0; i < 4; i++) k.tube(0.3 - i * 0.05, 0.34 - i * 0.05, 0.4, s * 13 + 0.3 + i * 0.4, 2.4 - i * 0.05, 0.4, i % 2 ? "#fffaf0" : "#ff8a3c", [0, 0, 1.57], 12);
  }
  for (let i = 0; i < 14; i++) for (const z of [0.1, 8.4]) g.soft(0.34, 0.26, 0.34, -13 + i * 2, 0.12, z, "#8dffcf", 0.06);
  group.add(k.build({ ink: true }), g.build({ material: glowMaterial, cast: false })); const name = board(floor, 5.2, 1.3); name.position.set(0, 0.02, 7); name.rotation.x = -Math.PI / 2; group.add(name); return group;
}
/** Letrero con el nombre del piso. */
function board(text: string, w: number, h: number): Obj {
  const c = document.createElement("canvas"), x = c.getContext("2d")!; c.width = 512; c.height = Math.round(512 * h / w);
  x.fillStyle = "#1d1410"; x.fillRect(0, 0, c.width, c.height); x.fillStyle = "#ffe58a"; x.fillRect(8, 8, c.width - 16, c.height - 16); x.fillStyle = "#1d1410"; x.textAlign = "center"; x.textBaseline = "middle";
  let size = c.height * 0.66; do { x.font = `800 ${size}px system-ui, sans-serif`; size -= 4; } while (x.measureText(text).width > c.width - 48); x.fillText(text, c.width / 2, c.height * 0.53);
  const map: Obj = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; return new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map, toneMapped: false, side: DoubleSide }));
}
export type Station = { group: Obj; lamps: Obj[]; pad: Obj };
/** Estación de llegada: andén unido al balcón, vía recta con luces de frenado y un tope con resortes. dir = hacia dónde llega el tren; 0,0,0 es el piso del balcón. */
export function makeStation(floor: string, dir: number): Station {
  const k = new Kit(2), m = new Kit(2), g = new Kit(), group = new Group(), z = stop.z, pad = new Group(), end = dir * (stop.end + 0.85);
  // Losa bajo la vía, con soportes a la fachada.
  k.soft(17.4, 0.5, 5.2, 0, -0.27, z, "#6b7683", 0.1).soft(17.6, 0.3, 0.3, 0, -0.12, z + 2.6, red, 0.08);
  for (const x of [-7.6, -2.6, 2.6, 7.6]) k.tube(0.2, 0.2, 7.2, x, -2.3, z - 2.1, red, [1.05, 0, 0], 12);
  // Andén a la altura del balcón, con franja amarilla de seguridad.
  k.soft(17, 0.3, 0.7, 0, 0.14, z - 2.5, "#e3c08a", 0.06); for (let i = 0; i < 20; i++) k.box(0.84, 0.06, 0.3, -8.05 + i * 0.848, 0.31, z - 2.32, i % 2 ? ink : gold);
  // Durmientes y rieles propios: siguen ahí cuando la montaña rusa se guarda.
  for (let i = 0; i < 14; i++) k.box(0.36, 0.12, 4.5, -7.8 + i * 1.2, 0.14, z, i % 2 ? "#f2b632" : "#f7d98d");
  for (const [side, r, c] of [[-2.17, 0.1, red], [2.17, 0.1, red], [-0.72, 0.05, "#ffd9a0"], [0.72, 0.05, "#ffd9a0"]] as const) m.tube(r, r, 16.6, 0, 0.3, z + side, c, [0, 0, Math.PI / 2], 10);
  // Tope: muro rayado con dos resortes y almohadilla que se hunde al llegar.
  for (let i = 0; i < 6; i++) k.box(0.5, 1.7, 0.72, end + dir * 0.75, 0.95, z - 1.8 + i * 0.72, i % 2 ? "#fffaf0" : red); k.soft(0.7, 0.24, 4.6, end + dir * 0.75, 1.9, z, gold, 0.06);
  const cushion = new Kit(2).soft(0.34, 1, 3.4, 0, 0, 0, ink, 0.12); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) cushion.tube(0.24, 0.24, 0.08, dir * (0.24 + i * 0.13), 0, s, "#d5dde2", [0, 0, Math.PI / 2], 14); pad.position.set(end, 0.9, z); pad.add(cushion.build({ ink: true }));
  // Letrero sobre dos postes, en el andén del fondo: no tapa a nadie.
  for (const x of [-8.1, 8.1]) k.box(0.24, 4.6, 0.24, x, 2.3, z - 2.6, "#27424f"); k.soft(16.6, 0.24, 0.3, 0, 4.6, z - 2.6, "#27424f", 0.06); for (const x of [-2.4, 2.4]) k.box(0.1, 1.1, 0.1, x * 0.8, 4.1, z - 2.6, "#27424f");
  const name = board(floor, 4.7, 1.1); name.position.set(0, 3.15, z - 2.55);
  for (let i = 0; i < 9; i++) g.soft(0.24, 0.2, 0.2, -7.6 + i * 1.9, 4.42, z - 2.4, "#fff1c4", 0.05);
  // Luces de frenado al borde de la vía: cambian de rojo a verde al pasar el tren.
  const lamps = Array.from({ length: 9 }, (_, i) => { const lamp = new Mesh(new BoxGeometry(0.34, 0.24, 0.2), new MeshBasicMaterial({ color: "#ff4f3f", toneMapped: false })); lamp.position.set(dir * (-7.6 + i * 1.8), 0.1, z + 2.7); group.add(lamp); return lamp; });
  group.add(k.build({ ink: true }), m.build({ material: metalMaterial }), g.build({ material: glowMaterial, cast: false }), pad, name); return { group, lamps, pad };
}
/** Aro de interés: pasar por dentro suma monedas. */
export const ringGeometry = (): Obj => { const k = new Kit(1); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; k.soft(0.42, 0.9, 0.42, Math.cos(a) * 2, Math.sin(a) * 2, 0, i % 2 ? gold : "#fff3a6", 0.1, [0, 0, a]); } return k.build().geometry; };
