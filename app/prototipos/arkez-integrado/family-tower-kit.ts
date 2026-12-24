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

export type Look = Omit<Avatar, "id" | "name">;
/** Muñeco de bloques propio de Arkez: cabeza grande, overol de color y contorno de tinta. Mira hacia +z. */
export function makeDoll(look: Look, isa = false): Doll {
  const root = new Group(), body = new Group();
  root.add(body);
  const { skin, hair, top, bottom, accent } = look;

  const torso = new Kit(2).soft(0.62, 0.6, 0.38, 0, 0.75, 0, top, 0.1);
  if (isa) torso.soft(0.2, 0.56, 0.06, 0, 0.77, 0.18, "#fffaf0", 0.03).soft(0.1, 0.58, 0.08, -0.15, 0.76, 0.19, "#642036", 0.03).soft(0.1, 0.58, 0.08, 0.15, 0.76, 0.19, "#642036", 0.03);
  else torso.soft(0.44, 0.34, 0.05, 0, 0.62, 0.19, bottom, 0.03).soft(0.08, 0.34, 0.05, -0.17, 0.88, 0.185, bottom, 0.02).soft(0.08, 0.34, 0.05, 0.17, 0.88, 0.185, bottom, 0.02)
    .soft(0.09, 0.09, 0.05, -0.17, 0.77, 0.215, accent, 0.03).soft(0.09, 0.09, 0.05, 0.17, 0.77, 0.215, accent, 0.03)
    .soft(0.64, 0.12, 0.4, 0, 0.5, 0, bottom, 0.05).soft(0.4, 0.42, 0.18, 0, 0.78, -0.26, accent, 0.07);
  body.add(torso.build({ ink: true, receive: false }));

  const face = new Kit(2).soft(0.86, 0.76, 0.74, 0, 0.38, 0, skin, 0.17)
    .soft(0.1, 0.17, 0.1, -0.45, 0.34, 0, skin, 0.04).soft(0.1, 0.17, 0.1, 0.45, 0.34, 0, skin, 0.04)
    .soft(0.09, 0.07, 0.07, 0, 0.3, 0.38, skin, 0.03);
  const eyes = new Kit(2);
  const h = (w: number, t: number, d: number, x: number, y: number, z: number, r = 0.08) => face.soft(w, t, d, x, y, z, hair, r);
  h(0.92, 0.24, 0.8, 0, 0.71, -0.03, 0.1);
  h(0.92, 0.5, 0.2, 0, 0.5, -0.33, 0.08);
  if (look.style === "corto") { h(0.5, 0.16, 0.14, -0.18, 0.66, 0.36); h(0.3, 0.12, 0.12, 0.24, 0.68, 0.36); h(0.4, 0.14, 0.4, 0.1, 0.87, 0.05); }
  if (look.style === "cresta") for (let i = 0; i < 5; i++) h(0.2, 0.26 - Math.abs(i - 1.5) * 0.04, 0.2, 0, 0.92, 0.3 - i * 0.16, 0.06);
  if (look.style === "coleta") { h(0.6, 0.15, 0.14, 0.1, 0.67, 0.36); h(0.24, 0.24, 0.24, 0, 0.74, -0.52); h(0.2, 0.46, 0.2, 0, 0.48, -0.6); face.soft(0.28, 0.08, 0.1, 0, 0.7, -0.45, accent, 0.03); }
  if (look.style === "mono") { h(0.7, 0.14, 0.14, -0.06, 0.68, 0.36); h(0.38, 0.32, 0.38, 0, 0.98, -0.08, 0.12); face.soft(0.42, 0.08, 0.42, 0, 0.85, -0.08, accent, 0.03); }
  if (look.style === "rizos") {
    for (const [x, y, z, s] of [[-0.42, 0.72, 0.18, 0.28], [-0.2, 0.86, 0.26, 0.3], [0.08, 0.9, 0.26, 0.3], [0.34, 0.82, 0.2, 0.3], [0.46, 0.62, 0.06, 0.26], [-0.48, 0.52, -0.02, 0.27],
      [-0.3, 0.94, -0.06, 0.32], [0.04, 1.0, -0.06, 0.34], [0.34, 0.92, -0.12, 0.3], [-0.46, 0.68, -0.24, 0.3], [0.48, 0.66, -0.24, 0.3], [0, 0.84, -0.38, 0.34], [0.46, 0.4, -0.22, 0.26], [-0.46, 0.36, -0.22, 0.26]]) h(s, s, s, x, y, z, 0.1);
    if (isa) for (const [x, y, z, s] of [[-0.44, 0.16, -0.24, 0.26], [0.44, 0.18, -0.24, 0.26], [-0.2, 0.18, -0.4, 0.28], [0.2, 0.16, -0.4, 0.28]]) h(s, s, s, x, y, z, 0.1);
  }
  if (look.style === "gorro") face.soft(0.96, 0.3, 0.86, 0, 0.78, 0, top, 0.12).soft(0.99, 0.13, 0.89, 0, 0.64, 0, accent, 0.05).soft(0.2, 0.2, 0.2, 0, 1.0, 0, accent, 0.08);
  if (look.glasses) {
    const frame = isa ? "#2f3f66" : "#1d1410";
    for (const x of [-0.2, 0.2]) eyes.soft(0.32, 0.045, 0.05, x, 0.5, 0.415, frame, 0.02).soft(0.32, 0.045, 0.05, x, 0.235, 0.415, frame, 0.02).soft(0.045, 0.3, 0.05, x - 0.145, 0.365, 0.415, frame, 0.02).soft(0.045, 0.3, 0.05, x + 0.145, 0.365, 0.415, frame, 0.02);
    eyes.soft(0.1, 0.045, 0.05, 0, 0.42, 0.415, frame, 0.02);
  }
  if (isa) for (const x of [-0.48, 0.48]) face.soft(0.05, 0.14, 0.12, x, 0.2, 0.03, "#f2b632", 0.02);
  const head = joint(body, 0, 1.05, 0, face);
  for (const x of [-0.2, 0.2]) {
    eyes.soft(0.12, 0.17, 0.05, x, 0.37, 0.365, "#1d1410", 0.05).soft(0.05, 0.05, 0.03, x + 0.025, 0.41, 0.39, "#ffffff", 0.015)
      .soft(0.17, 0.045, 0.04, x, look.glasses ? 0.57 : 0.545, 0.37, hair, 0.015, [0, 0, x * 0.5]);
    eyes.soft(0.13, 0.07, 0.03, x * 1.5, 0.2, 0.362, "#e88a74", 0.03);
  }
  eyes.soft(0.2, 0.05, 0.04, 0, 0.14, 0.365, "#7a2333", 0.02).soft(0.05, 0.05, 0.04, -0.11, 0.165, 0.365, "#7a2333", 0.02).soft(0.05, 0.05, 0.04, 0.11, 0.165, 0.365, "#7a2333", 0.02);
  head.add(eyes.build({ cast: false, receive: false }));
  const lids = new Kit(2).soft(0.15, 0.2, 0.05, -0.2, 0.37, 0.378, skin, 0.04).soft(0.15, 0.2, 0.05, 0.2, 0.37, 0.378, skin, 0.04).build({ cast: false, receive: false });
  lids.visible = false;
  head.add(lids);

  const arm = () => new Kit(2).soft(0.2, 0.34, 0.22, 0, -0.13, 0, top, 0.07).soft(0.18, 0.24, 0.2, 0, -0.38, 0.01, skin, 0.07);
  const leg = () => new Kit(2).soft(0.25, 0.36, 0.27, 0, -0.16, 0, isa ? "#2b3440" : bottom, 0.06).soft(0.27, 0.16, 0.37, 0, -0.38, 0.04, isa ? "#7a2333" : accent, 0.06);
  return {
    root, body, head, lids,
    armL: joint(body, -0.42, 0.98, 0, arm()), armR: joint(body, 0.42, 0.98, 0, arm()),
    legL: joint(body, -0.16, 0.46, 0, leg()), legR: joint(body, 0.16, 0.46, 0, leg()),
  };
}
export const isaLook: Look = { skin: "#d89a6a", hair: "#3b211b", style: "rizos", top: "#8c2f45", bottom: "#2b3440", accent: "#f2b632", glasses: true };

/** Moneda gruesa de bloque, con cara en relieve. */
export function coinGeometry(): Obj {
  const kit = new Kit().tube(0.3, 0.3, 0.1, 0, 0, 0, "#f2b632", [Math.PI / 2, 0, 0], 20).tube(0.22, 0.22, 0.13, 0, 0, 0, "#ffd766", [Math.PI / 2, 0, 0], 20).box(0.07, 0.24, 0.16, 0, 0, 0, "#c98a16");
  return kit.build().geometry;
}
export function treatGeometry(): Obj {
  return new Kit().tube(0.2, 0.05, 0.42, 0, -0.18, 0, "#d9a05b", [0, 0, 0], 12).soft(0.44, 0.3, 0.44, 0, 0.12, 0, "#f59bb0", 0.13).soft(0.32, 0.24, 0.32, 0, 0.34, 0, "#fff1dc", 0.11).soft(0.13, 0.13, 0.13, 0.02, 0.52, 0, "#d9483b", 0.05).build().geometry;
}
