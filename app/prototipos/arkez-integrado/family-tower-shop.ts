// Escenario de El Taller y piezas de la montaña rusa: sala, bandas, mostrador, tarima de la tormenta, clientes, barreras y alas.
import { Group, PointLight } from "three";
import { glowMaterial, Kit, metalMaterial, type Obj } from "./family-tower-kit";
import { belts, stampZ } from "./family-tower-workshop";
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
/** Tarima del taller en la tormenta: se inclina con el peso. El origen está en el piso. */
export function makeRaft(): Obj {
  const group = new Group(), k = new Kit(2);
  for (let i = 0; i < 11; i++) k.soft(1.02, 0.3, 3.6, -5.2 + i * 1.04, -0.16, -0.3, i % 2 ? "#d99a56" : wood, 0.05);
  k.soft(11.8, 0.3, 0.3, 0, -0.2, 1.6, teal, 0.08).soft(11.8, 0.3, 0.3, 0, -0.2, -2.2, teal, 0.08).soft(5, 0.5, 1.6, 0, -0.55, -0.3, "#8a5a34", 0.1).soft(2.4, 0.6, 1.2, 0, -1, -0.3, "#6d472f", 0.12);
  // Puesto del negocio al fondo, con toldo.
  k.soft(4.4, 1, 0.7, 0, 0.5, -1.7, teal, 0.08).soft(4.7, 0.14, 0.9, 0, 1.05, -1.7, cream, 0.05);
  for (const x of [-2.1, 2.1]) k.soft(0.16, 3, 0.16, x, 1.5, -1.9, "#f7f0df", 0.04);
  for (let i = 0; i < 8; i++) k.soft(0.62, 0.16, 1.3, -2.17 + i * 0.62, 3.05, -1.6, i % 2 ? cream : red, 0.05, [0.22, 0, 0]);
  k.soft(0.6, 0.56, 0.4, -1.3, 1.4, -1.7, gold, 0.06).tube(0.24, 0.28, 0.7, 0.6, 1.44, -1.7, "#ffe14d", [0, 0, 0], 12).tube(0.24, 0.28, 0.7, 1.2, 1.44, -1.7, "#ffe14d", [0, 0, 0], 12);
  for (const x of [-5.6, 5.6]) k.soft(0.2, 1.1, 0.2, x, 0.5, 1.3, red, 0.05).soft(0.4, 0.4, 0.4, x, 1.2, 1.3, gold, 0.14);
  group.add(k.build({ ink: true }));
  return group;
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
/** Alas y hélice que le salen a cada vagón al volar. */
export function makeWings(): Obj {
  const wings = new Group(), k = new Kit(2);
  for (const s of [-1, 1]) k.soft(1.3, 0.12, 0.8, s * 1.05, 0.62, 0, "#62c457", 0.05, [0, s * 0.2, s * 0.16]).soft(0.4, 0.14, 0.7, s * 1.6, 0.72, -0.06, "#d7ff8a", 0.05, [0, s * 0.2, s * 0.16]);
  k.soft(0.12, 0.7, 0.5, 0, 1.4, -0.7, "#62c457", 0.05); wings.add(k.build({ ink: true, receive: false }));
  const prop = new Group(); prop.name = "prop"; prop.position.set(0, 0.6, 1.02); prop.add(new Kit(2).soft(1.2, 0.14, 0.06, 0, 0, 0, cream, 0.02).soft(0.2, 0.2, 0.2, 0, 0, 0.04, gold, 0.08).build({ ink: true, receive: false })); wings.add(prop);
  return wings;
}
