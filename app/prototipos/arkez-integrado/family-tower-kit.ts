// Piezas de La Torre del Ahorro: todo se construye con bloques por código (sin modelos ni imágenes externas).
import {
  BackSide, BoxGeometry, BufferAttribute, Color, CylinderGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, Euler, Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Avatar } from "./family-tower-data";

export type Obj = any;
type Turn = [number, number, number];

export const blockMaterial: Obj = new MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 });
export const metalMaterial: Obj = new MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.55 });
export const glowMaterial: Obj = new MeshBasicMaterial({ vertexColors: true });
/** Contorno de tinta, como en las ilustraciones de Arkez. */
const inkMaterial: Obj = new MeshBasicMaterial({ color: "#1d1410", side: BackSide });
inkMaterial.onBeforeCompile = (shader: Obj) => {
  shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position + normal * 0.022;");
};

/** Junta muchos bloques en una sola malla: menos trabajo para el celular. */
export class Kit {
  private parts: Obj[] = [];
  private detail: number;
  /** detail 2 para los muñecos; 1 para el escenario. */
  constructor(detail = 1) { this.detail = detail; }
  private add(geometry: Obj, x: number, y: number, z: number, color: string, turn: Turn, shade: number) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.deleteAttribute("uv");
    g.clearGroups?.();
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    const pos = g.attributes.position, tint = new Color(color), colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      // La base de cada bloque va un poco más oscura: simula la sombra de contacto.
      const k = 1 - shade * (1 - (pos.getY(i) - min.y) / Math.max(1e-6, max.y - min.y));
      colors[i * 3] = tint.r * k; colors[i * 3 + 1] = tint.g * k; colors[i * 3 + 2] = tint.b * k;
    }
    g.setAttribute("color", new BufferAttribute(colors, 3));
    g.applyMatrix4(new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(1, 1, 1)));
    this.parts.push(g);
    return this;
  }
  /** Bloque recto, centrado en x, y, z. */
  box(w: number, h: number, d: number, x: number, y: number, z: number, color: string, turn: Turn = [0, 0, 0], shade = 0.16) {
    return this.add(new BoxGeometry(w, h, d), x, y, z, color, turn, shade);
  }
  /** Bloque con bordes suaves, para lo que se ve de cerca. */
  soft(w: number, h: number, d: number, x: number, y: number, z: number, color: string, r = 0.06, turn: Turn = [0, 0, 0], shade = 0.12) {
    return this.add(new RoundedBoxGeometry(w, h, d, this.detail, Math.min(r, w / 2.05, h / 2.05, d / 2.05)), x, y, z, color, turn, shade);
  }
  tube(r1: number, r2: number, h: number, x: number, y: number, z: number, color: string, turn: Turn = [0, 0, 0], sides = 24, shade = 0) {
    return this.add(new CylinderGeometry(r1, r2, h, sides), x, y, z, color, turn, shade);
  }
  build({ ink = false, material = blockMaterial, cast = true, receive = true } = {}): Obj {
    const geometry = mergeGeometries(this.parts);
    this.parts = [];
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = cast; mesh.receiveShadow = receive;
    if (ink) mesh.add(new Mesh(geometry, inkMaterial));
    return mesh;
  }
}

export type Doll = { root: Obj; body: Obj; head: Obj; armL: Obj; armR: Obj; legL: Obj; legR: Obj; lids: Obj };

function joint(parent: Obj, x: number, y: number, z: number, kit: Kit) {
  const group = new Group();
  group.position.set(x, y, z);
  group.add(kit.build({ ink: true, receive: false }));
  parent.add(group);
  return group;
}

export type Look = Omit<Avatar, "id" | "name" | "kind"> & { id: Avatar["id"] | "buho" };
/** Avatar animal de bloques, propio de Arkez: overol, mochila y contorno de tinta. Mira hacia +z. */
export function makeDoll(look: Look): Doll {
  const root = new Group(), body = new Group();
  root.add(body);
  const { id, fur, light, detail, top, bottom, accent } = look, ink = "#1d1410", owl = id === "buho";

  const torso = new Kit(2).soft(0.62, 0.6, 0.38, 0, 0.75, 0, top, 0.1);
  if (owl) torso.soft(0.2, 0.56, 0.06, 0, 0.77, 0.18, "#fffaf0", 0.03).soft(0.1, 0.58, 0.08, -0.15, 0.76, 0.19, "#642036", 0.03).soft(0.1, 0.58, 0.08, 0.15, 0.76, 0.19, "#642036", 0.03);
  else torso.soft(0.44, 0.34, 0.05, 0, 0.62, 0.19, bottom, 0.03).soft(0.08, 0.34, 0.05, -0.17, 0.88, 0.185, bottom, 0.02).soft(0.08, 0.34, 0.05, 0.17, 0.88, 0.185, bottom, 0.02)
    .soft(0.09, 0.09, 0.05, -0.17, 0.77, 0.215, accent, 0.03).soft(0.09, 0.09, 0.05, 0.17, 0.77, 0.215, accent, 0.03)
    .soft(0.64, 0.12, 0.4, 0, 0.5, 0, bottom, 0.05).soft(0.4, 0.42, 0.18, 0, 0.78, -0.26, accent, 0.07);
  // Cola, por debajo de la mochila.
  if (id === "zorro") torso.soft(0.24, 0.24, 0.46, 0, 0.5, -0.4, fur, 0.1, [0.5, 0, 0]).soft(0.2, 0.2, 0.22, 0, 0.66, -0.64, light, 0.08, [0.5, 0, 0]);
  if (id === "tigre" || id === "gato") torso.soft(0.11, 0.11, 0.44, 0.1, 0.46, -0.36, fur, 0.05, [0.4, 0, 0]).soft(0.12, 0.34, 0.12, 0.1, 0.68, -0.56, id === "tigre" ? detail : fur, 0.05);
  if (id === "conejo" || id === "panda") torso.soft(0.24, 0.24, 0.2, 0, 0.46, -0.27, id === "panda" ? detail : light, 0.1);
  if (id === "dino") torso.soft(0.32, 0.26, 0.4, 0, 0.42, -0.32, fur, 0.1, [-0.2, 0, 0]).soft(0.2, 0.17, 0.32, 0, 0.36, -0.6, fur, 0.07);
  body.add(torso.build({ ink: true, receive: false }));

  const face = new Kit(2).soft(0.88, 0.8, 0.76, 0, 0.4, 0, fur, 0.18), eyes = new Kit(2);
  // z = cuánto sobresale el hocico; mouth = altura de la boca.
  let eyeX = 0.2, eyeY = 0.45, eyeZ = 0.375, mouthY = 0.13, mouthZ = 0.47, lid = fur;
  const nose = (color: string, y = 0.3, z = 0.5, w = 0.14) => eyes.soft(w, 0.09, 0.07, 0, y, z, color, 0.03);
  const muzzle = (w = 0.44, t = 0.28, y = 0.2) => face.soft(w, t, 0.2, 0, y, 0.37, light, 0.09);
  const whiskers = () => { for (const x of [-1, 1]) for (const [y, turn] of [[0.24, 0.12], [0.16, -0.12]]) eyes.soft(0.2, 0.025, 0.025, x * 0.36, y, 0.42, ink, 0.01, [0, 0, x * turn]); };
  /** Oreja en punta hecha de tres bloques. */
  const pointed = (outer: string, inner: string, tip = outer) => { for (const x of [-0.29, 0.29]) face.soft(0.32, 0.2, 0.18, x, 0.84, 0, outer, 0.05).soft(0.24, 0.18, 0.16, x * 1.05, 0.98, 0, outer, 0.05).soft(0.14, 0.16, 0.14, x * 1.1, 1.11, 0, tip, 0.04).soft(0.14, 0.18, 0.05, x * 1.03, 0.92, 0.085, inner, 0.02); };
  const round = (outer: string, inner: string) => { for (const x of [-0.35, 0.35]) face.soft(0.32, 0.32, 0.18, x, 0.83, 0, outer, 0.08).soft(0.17, 0.17, 0.05, x, 0.84, 0.09, inner, 0.02); };

  if (id === "zorro") { pointed(fur, detail, detail); for (const x of [-0.3, 0.3]) face.soft(0.26, 0.3, 0.08, x, 0.2, 0.345, light, 0.03); face.soft(0.3, 0.24, 0.3, 0, 0.2, 0.42, light, 0.08); nose(ink, 0.31, 0.57); mouthZ = 0.57; mouthY = 0.15; }
  if (id === "panda") { round(detail, "#4a505a"); for (const x of [-1, 1]) face.soft(0.27, 0.32, 0.05, x * 0.21, 0.44, 0.375, detail, 0.02, [0, 0, x * -0.25]); muzzle(0.36, 0.24, 0.18); nose(ink, 0.26); eyeZ = 0.405; lid = detail; }
  if (id === "conejo") { for (const x of [-0.2, 0.2]) face.soft(0.22, 0.62, 0.16, x, 1.04, -0.02, fur, 0.08, [0, 0, x * -0.5]).soft(0.11, 0.44, 0.05, x, 1.04, 0.065, detail, 0.02, [0, 0, x * -0.5]); muzzle(0.4, 0.24, 0.19); nose(detail, 0.28); eyes.soft(0.11, 0.09, 0.03, 0, 0.115, 0.475, "#ffffff", 0.01); mouthY = 0.17; }
  if (id === "tigre") { round(fur, light); muzzle(); nose("#e8604c"); whiskers();
    for (const [x, y, w] of [[0, 0.79, 0.09], [-0.17, 0.77, 0.07], [0.17, 0.77, 0.07]]) face.soft(w, 0.12, 0.5, x, y, 0.13, detail, 0.03);
    for (const x of [-0.43, 0.43]) for (const y of [0.24, 0.42, 0.58]) face.soft(0.06, 0.07, 0.34, x, y, 0.06, detail, 0.02); }
  if (id === "rana") { for (const x of [-0.25, 0.25]) face.soft(0.34, 0.34, 0.34, x, 0.84, 0.16, fur, 0.13).soft(0.25, 0.25, 0.05, x, 0.86, 0.325, "#ffffff", 0.02); face.soft(0.8, 0.3, 0.1, 0, 0.18, 0.345, light, 0.05); for (const x of [-0.3, 0.3]) eyes.soft(0.13, 0.08, 0.04, x, 0.4, 0.385, detail, 0.02); eyeX = 0.25; eyeY = 0.86; eyeZ = 0.355; mouthY = 0.24; mouthZ = 0.4; }
  if (id === "pinguino") { for (const x of [-0.18, 0.18]) face.soft(0.38, 0.44, 0.06, x, 0.42, 0.365, light, 0.02); face.soft(0.6, 0.3, 0.06, 0, 0.2, 0.365, light, 0.02).soft(0.26, 0.13, 0.22, 0, 0.26, 0.45, detail, 0.05); for (const [x, y, v] of [[0, 0.9, 0], [-0.1, 0.87, 0.5], [0.1, 0.87, -0.5]]) face.soft(0.09, 0.24, 0.09, x, y, 0, fur, 0.03, [0, 0, v]); eyeZ = 0.4; lid = light; mouthY = -1; }
  if (id === "gato") { pointed(fur, detail); muzzle(0.38, 0.24, 0.19); nose(detail, 0.28); whiskers(); for (const x of [-0.14, 0, 0.14]) face.soft(0.07, 0.1, 0.4, x, 0.785, 0.16, "#6d7890", 0.03); }
  if (id === "dino") { for (let i = 0; i < 4; i++) face.soft(0.16, 0.36 - i * 0.03, 0.2, 0, 0.9 - i * 0.12, 0.2 - i * 0.19, detail, 0.05, [-0.35 - i * 0.2, 0, 0]); for (const x of [-0.3, 0.3]) face.soft(0.16, 0.24, 0.16, x, 0.86, 0.16, light, 0.05, [0, 0, x * -0.9]); face.soft(0.62, 0.32, 0.32, 0, 0.19, 0.4, fur, 0.1).soft(0.5, 0.1, 0.05, 0, 0.09, 0.56, light, 0.02); for (const x of [-0.12, 0.12]) eyes.soft(0.06, 0.05, 0.03, x, 0.3, 0.565, ink, 0.02); for (const x of [-0.17, 0.17]) eyes.soft(0.07, 0.08, 0.03, x, 0.1, 0.59, "#ffffff", 0.01); eyeY = 0.52; mouthY = 0.17; mouthZ = 0.565; }
  if (owl) {
    for (const x of [-0.3, 0.3]) face.soft(0.2, 0.3, 0.18, x, 0.88, 0, fur, 0.06, [0, 0, x * -1.1]);
    for (const x of [-0.2, 0.2]) face.soft(0.4, 0.42, 0.06, x, 0.42, 0.365, light, 0.02);
    face.soft(0.15, 0.2, 0.16, 0, 0.26, 0.43, detail, 0.05).soft(0.3, 0.1, 0.4, 0, 0.78, 0.16, "#6b4a96", 0.04);
    for (const x of [-0.2, 0.2]) eyes.soft(0.34, 0.05, 0.05, x, 0.6, 0.44, "#2f3f66", 0.02).soft(0.34, 0.05, 0.05, x, 0.3, 0.44, "#2f3f66", 0.02).soft(0.05, 0.34, 0.05, x - 0.155, 0.45, 0.44, "#2f3f66", 0.02).soft(0.05, 0.34, 0.05, x + 0.155, 0.45, 0.44, "#2f3f66", 0.02);
    eyeZ = 0.4; lid = light; mouthY = -1;
  }
  const head = joint(body, 0, 1.05, 0, face);
  for (const x of [-eyeX, eyeX]) eyes.soft(0.14, 0.19, 0.05, x, eyeY, eyeZ, id === "panda" ? "#fffaf0" : ink, 0.02).soft(0.06, 0.06, 0.03, x + 0.03, eyeY + 0.045, eyeZ + 0.026, "#ffffff", 0.01);
  if (id === "panda") for (const x of [-eyeX, eyeX]) eyes.soft(0.1, 0.14, 0.03, x, eyeY - 0.01, eyeZ + 0.024, ink, 0.01);
  // El pico hace de boca en las aves.
  if (mouthY > 0) { const w = id === "rana" ? 0.4 : 0.14; eyes.soft(w, 0.04, 0.03, 0, mouthY, mouthZ, ink, 0.01); for (const x of [-1, 1]) eyes.soft(0.04, 0.07, 0.03, x * (w / 2 + 0.01), mouthY + 0.02, mouthZ, ink, 0.01); }
  head.add(eyes.build({ cast: false, receive: false }));
  const lids = new Kit(2).soft(0.17, 0.22, 0.05, -eyeX, eyeY, eyeZ + 0.03, lid, 0.02).soft(0.17, 0.22, 0.05, eyeX, eyeY, eyeZ + 0.03, lid, 0.02).build({ cast: false, receive: false });
  lids.visible = false;
  head.add(lids);

  const paw = id === "panda" ? detail : fur, shoe = id === "pinguino" ? detail : owl ? "#f2b632" : accent;
  const arm = () => new Kit(2).soft(0.2, 0.34, 0.22, 0, -0.13, 0, top, 0.07).soft(0.18, 0.24, 0.2, 0, -0.38, 0.01, paw, 0.07);
  const leg = () => new Kit(2).soft(0.25, 0.36, 0.27, 0, -0.16, 0, bottom, 0.06).soft(0.27, 0.16, 0.37, 0, -0.38, 0.04, shoe, 0.06);
  return {
    root, body, head, lids,
    armL: joint(body, -0.42, 0.98, 0, arm()), armR: joint(body, 0.42, 0.98, 0, arm()),
    legL: joint(body, -0.16, 0.46, 0, leg()), legR: joint(body, 0.16, 0.46, 0, leg()),
  };
}
/** Isa, la guía: una búha con gafas y chaqueta. */
export const isaLook: Look = { id: "buho", fur: "#8d68bd", light: "#fbeccb", detail: "#f2b632", top: "#8c2f45", bottom: "#2b3440", accent: "#f2b632" };

/** Moneda gruesa de bloque, con cara en relieve. */
export function coinGeometry(): Obj {
  const kit = new Kit().tube(0.3, 0.3, 0.1, 0, 0, 0, "#f2b632", [Math.PI / 2, 0, 0], 20).tube(0.22, 0.22, 0.13, 0, 0, 0, "#ffd766", [Math.PI / 2, 0, 0], 20).box(0.07, 0.24, 0.16, 0, 0, 0, "#c98a16");
  return kit.build().geometry;
}
export function treatGeometry(): Obj {
  return new Kit().tube(0.2, 0.05, 0.42, 0, -0.18, 0, "#d9a05b", [0, 0, 0], 12).soft(0.44, 0.3, 0.44, 0, 0.12, 0, "#f59bb0", 0.13).soft(0.32, 0.24, 0.32, 0, 0.34, 0, "#fff1dc", 0.11).soft(0.13, 0.13, 0.13, 0.02, 0.52, 0, "#d9483b", 0.05).build().geometry;
}
