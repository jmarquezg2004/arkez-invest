// Escenario y criatura de El Mercado: sala con puestos, productos en bloques, carrito y teatro de la magia.
import { Group, PointLight } from "three";
import { glowMaterial, Kit, metalMaterial, type Obj } from "./family-tower-kit";
import { room } from "./family-tower-world";

const ink = "#1d1410";
/** Productos del piso 1. Devuelve false si el objeto es de otro piso. */
export function drawProduct(k: Kit, id: string): boolean {
  if (id === "leche") k.soft(0.8, 1.1, 0.8, 0, -0.1, 0, "#ffffff", 0.05).soft(0.82, 0.42, 0.82, 0, -0.25, 0, "#4db6ff", 0.04).soft(0.8, 0.34, 0.5, 0, 0.58, 0, "#e9f3f7", 0.05).soft(0.82, 0.2, 0.12, 0, 0.8, 0, "#4db6ff", 0.03);
  else if (id === "pan") { k.soft(1.4, 0.72, 0.7, 0, -0.05, 0, "#d9924a", 0.26); for (const x of [-0.4, 0, 0.4]) k.soft(0.12, 0.1, 0.62, x, 0.32, 0, "#ffdf9c", 0.04, [0, 0.5, 0]); }
  else if (id === "huevos") { k.soft(1.4, 0.4, 0.9, 0, -0.3, 0, "#9aa6ba", 0.08); for (const x of [-0.44, 0, 0.44]) for (const z of [-0.2, 0.22]) k.soft(0.38, 0.5, 0.38, x, 0.06, z, z > 0 ? "#fff3e0" : "#f3c79a", 0.17); }
  else if (id === "fruta") k.soft(1.05, 0.95, 1, 0, -0.05, 0, "#e8322c", 0.3).soft(0.14, 0.4, 0.14, 0, 0.56, 0, "#7a4627", 0.04, [0, 0, 0.2]).soft(0.46, 0.14, 0.26, 0.28, 0.62, 0, "#62c457", 0.06, [0, 0, 0.4]).soft(0.2, 0.28, 0.1, -0.28, 0.16, 0.47, "#ff9a8a", 0.04);
  else if (id === "arroz") k.soft(1.05, 1.2, 0.6, 0, -0.05, 0, "#f7e7c4", 0.16).soft(1.07, 0.4, 0.62, 0, -0.05, 0, "#2f8f93", 0.08).soft(0.7, 0.2, 0.3, 0, 0.66, 0, "#f7e7c4", 0.08).soft(0.5, 0.1, 0.34, 0, 0.56, 0, "#e8604c", 0.03).soft(0.34, 0.2, 0.1, 0, -0.05, 0.3, "#fffdf4", 0.05);
  else if (id === "jabon") { k.soft(1.2, 0.56, 0.8, 0, -0.2, 0, "#ff8fc0", 0.2).soft(0.7, 0.1, 0.44, 0, 0.1, 0, "#ffc2dc", 0.04); for (const [x, y, w] of [[-0.4, 0.4, 0.34], [0.1, 0.56, 0.44], [0.5, 0.34, 0.26], [-0.1, 0.92, 0.2]]) k.soft(w, w, w, x, y, 0, "#d7f4ff", w / 2.2); }
  else if (id === "zanahoria") { for (let i = 0; i < 4; i++) k.soft(0.56 - i * 0.12, 0.4, 0.56 - i * 0.12, 0, 0.2 - i * 0.32, 0, i % 2 ? "#f5862a" : "#ff9c3d", 0.1); for (const x of [-0.16, 0, 0.16]) k.soft(0.14, 0.56, 0.14, x, 0.62, 0, x ? "#4c9a67" : "#62c457", 0.05, [0, 0, -x * 2]); }
  else if (id === "papas") k.soft(1.05, 1.24, 0.44, 0, 0, 0, "#ffcc33", 0.14).soft(1.1, 0.14, 0.3, 0, 0.62, 0, "#e8322c", 0.03).soft(1.1, 0.14, 0.3, 0, -0.62, 0, "#e8322c", 0.03).soft(0.6, 0.5, 0.12, 0, 0.02, 0.22, "#e8322c", 0.05).soft(0.34, 0.24, 0.12, 0, 0.02, 0.28, "#ffe9a8", 0.05);
  else if (id === "dulces") { k.soft(0.8, 0.8, 0.8, 0, 0, 0, "#ff4f8b", 0.26).soft(0.16, 0.82, 0.82, 0, 0, 0, "#ffffff", 0.06); for (const x of [-1, 1]) k.soft(0.3, 0.6, 0.34, x * 0.6, 0, 0, "#ff8fb8", 0.1).soft(0.14, 0.8, 0.44, x * 0.78, 0, 0, "#ff4f8b", 0.05); }
  else if (id === "gaseosa") k.tube(0.46, 0.46, 1.1, 0, -0.05, 0, "#8a6ff0", [0, 0, 0], 14).tube(0.38, 0.46, 0.12, 0, 0.56, 0, "#d5dde2", [0, 0, 0], 14).tube(0.47, 0.47, 0.34, 0, 0, 0, "#fff3d6", [0, 0, 0], 14).soft(0.12, 0.7, 0.12, 0.14, 0.86, 0, "#e8604c", 0.04, [0, 0, -0.2]);
  else if (id === "robot") { k.soft(0.9, 0.8, 0.6, 0, -0.35, 0, "#2fb7b0", 0.12).soft(0.8, 0.6, 0.6, 0, 0.42, 0, "#ff8a3c", 0.12).soft(0.1, 0.3, 0.1, 0, 0.84, 0, ink, 0.02).soft(0.2, 0.2, 0.2, 0, 1.02, 0, "#ffd766", 0.07).soft(0.4, 0.24, 0.1, 0, -0.34, 0.3, "#ffd766", 0.04); for (const x of [-0.18, 0.18]) k.soft(0.2, 0.2, 0.1, x, 0.46, 0.3, "#ffffff", 0.05).soft(0.09, 0.09, 0.05, x, 0.46, 0.36, ink, 0.02); for (const x of [-0.58, 0.58]) k.soft(0.22, 0.6, 0.24, x, -0.3, 0, "#ff8a3c", 0.08); }
  else if (id === "cuotas") { k.soft(1.6, 1, 0.12, 0, 0, 0, "#5a4da8", 0.1).soft(1.6, 0.2, 0.14, 0, 0.24, 0, ink, 0.02).soft(0.34, 0.26, 0.14, -0.46, -0.1, 0.02, "#ffd766", 0.05); for (let i = 0; i < 4; i++) k.soft(0.18, 0.12, 0.14, -0.1 + i * 0.24, -0.3, 0.02, "#fff3d6", 0.02); }
  else if (id === "premio") { k.soft(0.8, 0.7, 0.6, 0, 0.34, 0, "#ffcc33", 0.16).soft(0.24, 0.4, 0.24, 0, -0.18, 0, "#f2a51d", 0.05).soft(0.8, 0.26, 0.6, 0, -0.5, 0, "#e8604c", 0.06); for (const x of [-0.5, 0.5]) k.soft(0.26, 0.4, 0.2, x, 0.4, 0, "#f2a51d", 0.08); k.soft(0.14, 0.36, 0.1, 0, 0.4, 0.32, ink, 0.02); }
  else if (id === "block") { k.soft(1.7, 0.8, 0.9, 0, 0, 0, "#c98a4b", 0.06).soft(1.74, 0.16, 0.94, 0, 0.12, 0, "#ffd766", 0.03).soft(0.5, 0.36, 0.06, 0, -0.1, 0.46, "#e8322c", 0.03); k.soft(0.7, 0.5, 0.6, 0.2, 0.62, 0, "#b8763a", 0.05, [0, 0.4, 0]); }
  else return false;
  return true;
}

/** Estante flotante donde se cae en la escalada. */
export function makeShelf(): Obj {
  const k = new Kit(2).soft(2.7, 0.26, 1.7, 0, -0.13, 0, "#fff3d6", 0.08).soft(2.8, 0.2, 0.2, 0, -0.16, 0.85, "#e8604c", 0.06);
  for (const x of [-1.15, 1.15]) k.soft(0.16, 0.5, 1.3, x, -0.42, 0, "#2f8f93", 0.05, [0, 0, x > 0 ? -0.35 : 0.35]);
  return k.build({ ink: true, receive: false });
}
export function makeCart(): Obj {
  const k = new Kit(2), red = "#e8604c", steel = "#d5dde2";
  k.soft(1.5, 0.12, 1.7, 0, 0.34, 0.5, steel, 0.04);
  for (const y of [0.55, 0.8, 1.02]) { k.soft(1.6, 0.08, 0.08, 0, y, 1.36, steel, 0.03).soft(1.6, 0.08, 0.08, 0, y, -0.34, steel, 0.03); for (const x of [-0.78, 0.78]) k.soft(0.08, 0.08, 1.76, x, y, 0.5, steel, 0.03); }
  for (const x of [-0.78, -0.26, 0.26, 0.78]) k.soft(0.08, 0.76, 0.08, x, 0.68, 1.36, steel, 0.03);
  for (const z of [0, 0.5, 1]) for (const x of [-0.78, 0.78]) k.soft(0.08, 0.76, 0.08, x, 0.68, z, steel, 0.03);
  k.soft(1.76, 0.14, 0.14, 0, 1.16, -0.5, red, 0.06).soft(1.6, 0.1, 0.6, 0, 0.2, -0.62, red, 0.04);
  for (const x of [-0.66, 0.66]) for (const z of [-0.6, 1.2]) k.tube(0.17, 0.17, 0.14, x, 0.12, z, ink, [0, 0, Math.PI / 2], 12);
  return k.build({ ink: true, receive: false });
}

/** Caja de la magia: base abierta por delante, tapa aparte y sombrero de mago arriba. */
export function makeMagicBox(): { box: Obj; lid: Obj } {
  const box = new Group(), lid = new Group(), k = new Kit(2).soft(1.86, 0.2, 1.24, 0, 0.1, 0, "#ffcc33", 0.06).soft(1.66, 0.12, 1.06, 0, 0.24, 0, "#8a2fd0", 0.04);
  box.add(k.build({ ink: true }));
  const l = new Kit(2).soft(1.76, 1.5, 1.14, 0, 0.75, 0, "#8a2fd0", 0.12).soft(1.82, 0.2, 1.2, 0, 0.18, 0, "#ffcc33", 0.05).soft(1.82, 0.2, 1.2, 0, 1.36, 0, "#ffcc33", 0.05);
  // Moño arriba: las tres cajas son idénticas a propósito.
  for (const x of [-0.3, 0.3]) l.soft(0.56, 0.3, 0.3, x, 1.68, 0, "#ff5f9f", 0.1, [0, 0, x > 0 ? 0.4 : -0.4]); l.soft(0.24, 0.24, 0.32, 0, 1.6, 0, "#ff8fc0", 0.08);
  for (const [x, y] of [[-0.55, 1], [0.5, 0.55], [0.6, 1.1], [-0.6, 0.5]]) l.soft(0.2, 0.2, 0.06, x, y, 0.57, "#ffd766", 0.05, [0, 0, 0.78]);
  lid.add(l.build({ ink: true })); box.add(lid); return { box, lid };
}
/** Teatro: tarima, mesa larga, telones y luces de borde. */
export function makeTheatre(): Obj {
  const k = new Kit(2), g = new Kit(), red = "#c2263f", deep = "#8f1a31", gold = "#ffcc33";
  for (let i = 0; i < 12; i++) k.box(1.6, 0.4, 7.4, -8.8 + i * 1.6, -0.2, -1.2, i % 2 ? "#c98a4b" : "#b8763a");
  k.soft(19.4, 0.7, 0.5, 0, -0.45, 2.6, red, 0.08).soft(19.6, 0.16, 0.6, 0, -0.06, 2.6, gold, 0.05);
  k.soft(8.8, 0.7, 4.7, 0, 0.35, magicTable, "#3b2a7a", 0.1).soft(9, 0.14, 4.9, 0, 0.74, magicTable, gold, 0.05);
  // Telón de fondo en pliegues y laterales recogidos.
  for (let i = 0; i < 26; i++) k.tube(0.48, 0.48, 9, -11.2 + i * 0.9, 4, -6.6 - (i % 2) * 0.25, i % 2 ? red : deep, [0, 0, 0], 12);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.tube(0.42, 0.62, 9, s * (6.5 + i * 0.75), 4, -2.6 + i * 0.5, i % 2 ? red : "#d93a52", [0, 0, 0], 12);
  for (let i = 0; i < 15; i++) k.soft(1.4, 1.2, 0.5, -9.8 + i * 1.4, 7.6 - Math.abs(Math.sin(i * 0.9)) * 0.3, -2.2, i % 2 ? red : "#d93a52", 0.2);
  for (let i = 0; i < 15; i++) g.soft(0.34, 0.34, 0.3, -9.1 + i * 1.3, 0.08, 2.95, "#fff1c4", 0.1);
  // Platea: alfombra y filas de butacas delante de la tarima.
  k.box(24, 0.3, 16, 0, -3.2, 10.6, "#4a1636").box(2.2, 0.06, 16, 0, -3.02, 10.6, "#ffcc33");
  for (let row = 0; row < 5; row++) for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const x = s * (1.9 + i * 1.35), z = 4.6 + row * 2.1; k.soft(1.15, 1.3, 0.34, x, -2.2, z, row % 2 ? "#8a2fd0" : "#a83fe0", 0.14).soft(1.05, 0.3, 0.9, x, -2.6, z - 0.5, "#6a1fb0", 0.1).soft(0.7, 0.12, 0.38, x, -1.66, z, "#ffcc33", 0.05); }
  const group = new Group(); group.add(k.build({ ink: true }), g.build({ material: glowMaterial, cast: false })); return group;
}
const magicTable = -3;

/** Sala del mercado: mismas medidas que el sótano, así comparte cámara, luces y jefe. */
export function makeMarket(): { group: Obj; lights: Obj[] } {
  const group = new Group(), F = room.floor, k = new Kit(), m = new Kit(), glow = new Kit();
  for (let x = 0; x < 11; x++) for (let z = 0; z < 8; z++) k.box(1.4, 0.2, 1.4, -7 + x * 1.4, F - 0.1, -4.6 + z * 1.4, (x + z) % 2 ? "#f4e3bd" : "#5fb3a5", [0, 0, 0], 0);
  const wall = "#ffe2a6", low = "#e8604c";
  k.box(15, 5, 0.4, 0, F + 2.5, -5.6, wall).box(15, 0.9, 0.46, 0, F + 0.45, -5.58, low);
  for (const x of [-7.4, 7.4]) k.box(0.4, 5, 10.6, x, F + 2.5, 0.1, wall).box(0.46, 0.9, 10.6, x, F + 0.45, 0.1, low);
  k.box(15.8, 0.5, 11.2, 0, -0.27, 0, "#50616e").box(14.8, 0.08, 10.2, 0, -0.56, 0, "#d98d62");
  for (let i = 0; i < 6; i++) k.box(0.3, 0.36, 10.4, -6 + i * 2.4, -0.76, 0, "#8a5a34");
  // Estantería del fondo, llena de productos.
  const paint = ["#e8322c", "#ffcc33", "#2fb7b0", "#ff8fc0", "#8a6ff0", "#62c457", "#ff8a3c", "#4db6ff", "#fff3d6"];
  const shelf = (x0: number, n: number) => {
    const w = n * 0.62 + 0.3, cx = x0 + w / 2 - 0.3;
    k.box(w, 3.4, 0.2, cx, F + 1.9, -5.3, "#2f6f73"); for (const y of [0.3, 1.36, 2.42, 3.5]) k.box(w + 0.1, 0.12, 0.9, cx, F + y, -4.95, "#f7f0df");
    for (const y of [0.3, 1.36, 2.42]) for (let i = 0; i < n; i++) { const c = paint[(i * 5 + Math.round(y * 7)) % 9], tall = 0.5 + ((i * 7 + Math.round(y * 3)) % 4) * 0.09; if ((i + Math.round(y)) % 3 === 0) k.tube(0.2, 0.2, tall, x0 + i * 0.62, F + y + 0.08 + tall / 2, -4.88, c, [0, 0, 0], 12).tube(0.21, 0.21, 0.16, x0 + i * 0.62, F + y + 0.1 + tall / 2, -4.88, "#fff3d6", [0, 0, 0], 12); else k.soft(0.44, tall, 0.44, x0 + i * 0.62, F + y + 0.08 + tall / 2, -4.88, c, 0.05).soft(0.3, 0.16, 0.06, x0 + i * 0.62, F + y + 0.1 + tall / 2, -4.64, "#fff3d6", 0.02); }
    for (const y of [1.3, 2.36, 3.44]) for (let i = 0; i < n; i += 2) k.box(0.4, 0.16, 0.04, x0 + 0.2 + i * 0.62, F + y - 0.98, -4.47, i % 4 ? "#ffcc33" : "#ffffff");
  };
  shelf(-6.6, 4); shelf(0.8, 10);
  // Alcancía gigante al fondo: ahí llegan las monedas.
  k.soft(2.6, 0.5, 1.4, -1.9, F + 0.25, -4.7, "#2f8f93", 0.08).soft(2, 1.5, 1.3, -1.9, F + 1.5, -4.7, "#ff9ab5", 0.4).soft(0.8, 0.6, 0.4, -1.9, F + 1.4, -3.95, "#ffc2d2", 0.16);
  for (const x of [-2.08, -1.72]) k.soft(0.14, 0.2, 0.08, x, F + 1.4, -3.74, "#c95f7f", 0.03); for (const x of [-2.4, -1.4]) k.soft(0.2, 0.26, 0.1, x, F + 1.86, -4.03, ink, 0.04).soft(0.4, 0.44, 0.2, x * 1.02, F + 2.3, -4.5, "#ff7a9c", 0.1);
  k.soft(0.8, 0.1, 0.2, -1.9, F + 2.27, -4.6, ink, 0.02);
  // Puestos de fruta con toldo.
  const stand = (x: number, z: number, turn: number, a: string, fruit: string[]) => {
    const put = (dx: number, dz: number): [number, number] => [x + dx * Math.cos(turn) + dz * Math.sin(turn), z - dx * Math.sin(turn) + dz * Math.cos(turn)];
    const at = (w: number, h: number, d: number, dx: number, y: number, dz: number, c: string, tilt = 0) => { const [px, pz] = put(dx, dz); k.soft(w, h, d, px, F + y, pz, c, 0.05, [tilt, turn, 0]); };
    at(2.8, 0.9, 1.2, 0, 0.45, 0, "#a8683a"); for (let i = 0; i < 3; i++) { at(0.84, 0.3, 1.2, -0.92 + i * 0.92, 1, 0.06, "#c98a4b", 0.2); for (let j = 0; j < 6; j++) at(0.3, 0.3, 0.3, -1.14 + i * 0.92 + (j % 3) * 0.22, 1.22 + (j % 2) * 0.1, -0.2 + (j >> 1) * 0.24, fruit[i]); }
    for (const dx of [-1.3, 1.3]) at(0.1, 2.6, 0.1, dx, 1.9, -0.4, "#f7f0df"); for (let i = 0; i < 7; i++) at(0.44, 0.12, 1.7, -1.32 + i * 0.44, 3.1, 0.1, i % 2 ? "#fff3d6" : a, 0.24);
  };
  stand(-6, 0.4, Math.PI / 2, "#2f8f93", ["#e8322c", "#ff9c3d", "#62c457"]); stand(6, -1.2, -Math.PI / 2, "#e8604c", ["#ffcc33", "#8a6ff0", "#e8322c"]);
  // Banderines y lámparas.
  for (const z of [-3, -0.4]) for (let i = 0; i < 17; i++) { const x = -6.8 + i * 0.85, dip = Math.sin((i / 16) * Math.PI) * 0.5; k.soft(0.42, 0.42, 0.06, x, -1.24 - dip, z, paint[i % 9], 0.02, [0, 0, 0.78]); }
  for (const x of [-4.6, 0.4, 5]) { k.box(0.05, 0.7, 0.05, x, -0.85, 1.2, ink).tube(0.18, 0.6, 0.34, x, -1.3, 1.2, "#e8604c", [0, 0, 0], 20); glow.tube(0.2, 0.2, 0.12, x, -1.48, 1.2, "#fff1c4", [0, 0, 0], 16); }
  // Caja registradora con cinta.
  k.soft(2.3, 1, 1, 4.4, F + 0.5, -3.7, "#2f8f93", 0.08).soft(2.1, 0.1, 0.7, 4.3, F + 1.05, -3.7, ink, 0.03).soft(0.6, 0.5, 0.5, 5.1, F + 1.34, -3.7, "#ffcc33", 0.08);
  k.soft(4.2, 0.05, 2.5, 0, F + 0.03, 2.3, "#1f6f73", 0.02).soft(3.7, 0.07, 2, 0, F + 0.035, 2.3, "#ffd766", 0.02).soft(3.4, 0.09, 1.7, 0, F + 0.035, 2.3, "#2f8f93", 0.02);
  group.add(k.build(), m.tube(0.1, 0.1, 14, 0, -0.9, -4.6, "#c98a5e", [0, 0, Math.PI / 2], 10).build({ material: metalMaterial }), glow.build({ material: glowMaterial, cast: false }));
  const lights = [[-3.4, -1.9, 1.6, 34, 16], [3.8, -1.9, 1.6, 30, 16], [-1.9, F + 2.8, -2.9, 9, 6]].map(([x, y, z, power, far]) => { const light = new PointLight("#ffd9a0", power, far, 1.7); light.position.set(x, y, z); group.add(light); return light; });
  return { group, lights };
}
