// El mundo de La Torre del Ahorro: edificio cortado, sótano con bóveda, plaza y ciudad.
import {
  BoxGeometry, CanvasTexture, Color, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, PointLight, RepeatWrapping, SRGBColorSpace,
} from "three";
import { Kit, glowMaterial, metalMaterial, type Obj } from "./family-tower-kit";

export const room = { floor: -5.2, halfW: 7.2, back: -4.6, front: 5.2 };

/** Azar fijo: la ciudad sale igual en cada visita. */
function seeded(seed: number) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, rx = 1, ry = 1) {
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  draw(canvas.getContext("2d")!);
  const texture: Obj = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(rx, ry);
  texture.anisotropy = 4;
  return texture;
}

function brick(base: string, light: string, dark: string, seam: string) {
  const rng = seeded(77);
  return canvasTexture(256, 256, (c) => {
    c.fillStyle = seam; c.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 8; row++) for (let col = -1; col < 4; col++) {
      const r = rng();
      c.fillStyle = r < 0.16 ? light : r > 0.86 ? dark : base;
      c.fillRect(col * 64 + (row % 2 ? 32 : 0) + 2, row * 32 + 2, 60, 28);
    }
  });
}

const floorTints = ["#c4543f", "#b84a3a", "#c4543f", "#b84a3a", "#c4543f"];
const accents = ["#d9483b", "#f2b632", "#2f8f93", "#7a4fa0", "#5fae7b"];

function tower(): Obj {
  const group = new Group();
  const map = brick("#cf6049", "#dd775c", "#b54e3b", "#a5483a");
  const wall = (w: number, h: number, x: number, y: number, z: number, turn: number) => {
    const t = map.clone(); t.repeat.set(w / 3.2, h / 3.2); t.needsUpdate = true;
    const mesh = new Mesh(new PlaneGeometry(w, h), new MeshStandardMaterial({ map: t, roughness: 0.9 }));
    mesh.position.set(x, y, z); mesh.rotation.y = turn; mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  };
  const H = 4 * 4.6;
  wall(15.2, H, 0, H / 2, 5.6, 0); wall(15.2, H, 0, H / 2, -5.6, Math.PI);
  wall(11.2, H, 7.6, H / 2, 0, Math.PI / 2); wall(11.2, H, -7.6, H / 2, 0, -Math.PI / 2);

  const k = new Kit(), glass = new Kit(), glow = new Kit();
  const stone = "#f0dfbd";
  for (const x of [-7.6, 7.6]) for (const z of [-5.6, 5.6]) for (let i = 0; i < 18; i++) k.box(i % 2 ? 0.9 : 1.2, 0.92, i % 2 ? 1.2 : 0.9, x, 0.5 + i, z, i % 2 ? stone : "#e3cfa8", [0, 0, 0], 0.1);
  for (let f = 0; f < 4; f++) {
    const y = f * 4.6, accent = accents[f];
    k.box(15.9, 0.34, 11.9, 0, y + 0.02, 0, stone).box(16.2, 0.16, 12.2, 0, y + 0.26, 0, accent);
    const windowAt = (x: number, z: number, side: 0 | 1, lit: boolean) => {
      const w = 1.5, h = 2.1, cy = y + 2.5;
      const put = (kit: Kit, ww: number, hh: number, dd: number, dx: number, dy: number, dz: number, c: string) => side
        ? kit.box(dd, hh, ww, x + Math.sign(x) * dz, cy + dy, z + dx, c, [0, 0, 0], 0.1) : kit.box(ww, hh, dd, x + dx, cy + dy, z + Math.sign(z) * dz, c, [0, 0, 0], 0.1);
      put(lit ? glow : glass, w, h, 0.1, 0, 0, 0.03, lit ? "#ffd98a" : "#8ecbd6");
      put(k, w + 0.5, 0.3, 0.34, 0, h / 2 + 0.16, 0.1, stone); put(k, w + 0.6, 0.2, 0.46, 0, -h / 2 - 0.1, 0.16, stone);
      put(k, 0.16, h, 0.22, -w / 2, 0, 0.08, "#6b2f26"); put(k, 0.16, h, 0.22, w / 2, 0, 0.08, "#6b2f26");
      put(k, 0.08, h, 0.14, 0, 0, 0.08, "#f7f0df"); put(k, w, 0.08, 0.14, 0, 0.15, 0.08, "#f7f0df");
      if (f > 0) {
        put(k, w + 0.2, 0.3, 0.4, 0, -h / 2 - 0.32, 0.26, "#8a5a34");
        for (let i = -2; i <= 2; i++) put(k, 0.26, 0.28, 0.26, i * 0.3, -h / 2 - 0.08, 0.3, ["#5fae7b", "#e8604c", "#4c9a67", "#f2b632", "#5fae7b"][i + 2]);
      }
    };
    for (const x of f === 0 ? [-5.2, 5.2] : [-5.2, -1.75, 1.75, 5.2]) windowAt(x, 5.6, 0, (f * 3 + x) % 2 > 0.6);
    for (const x of [-5.2, -1.75, 1.75, 5.2]) windowAt(x, -5.6, 0, x > 0);
    for (const z of [-3.2, 0, 3.2]) { windowAt(7.6, z, 1, z === 0 && f % 2 === 0); windowAt(-7.6, z, 1, z !== 0 && f % 2 === 1); }
  }
  // Piso 1: puerta del mercado y toldo.
  glow.box(2.5, 3, 0.1, 0, 1.9, 5.64, "#ffdf9c");
  k.box(0.22, 3.2, 0.3, -1.35, 1.9, 5.7, "#6b2f26").box(0.22, 3.2, 0.3, 1.35, 1.9, 5.7, "#6b2f26").box(0.12, 3, 0.2, 0, 1.9, 5.7, "#6b2f26");
  for (let i = 0; i < 12; i++) k.soft(0.58, 0.14, 1.6, -3.2 + i * 0.582, 3.75, 6.3, i % 2 ? "#fff3d6" : "#d9483b", 0.04, [0.42, 0, 0]).soft(0.58, 0.34, 0.12, -3.2 + i * 0.582, 3.3, 7.02, i % 2 ? "#fff3d6" : "#d9483b", 0.05);
  // Balcón de llegada.
  k.box(9.4, 0.34, 2.1, 0, -0.02, 6.6, "#c9a06a").box(9.6, 0.14, 2.2, 0, 0.18, 6.6, "#e3c08a");
  // Balcón del piso 2: llegada de la segunda montaña rusa.
  k.box(9.4, 0.34, 2.1, 0, 4.58, 6.6, "#c9a06a").box(9.6, 0.14, 2.2, 0, 4.78, 6.6, "#f2b632");
  // Balcón del piso 3 y puertas de cada llegada.
  k.box(9.4, 0.34, 2.1, 0, 9.18, 6.6, "#c9a06a").box(9.6, 0.14, 2.2, 0, 9.38, 6.6, "#8a6ff0");
  // Balcón del piso 4.
  k.box(9.4, 0.34, 2.1, 0, 13.78, 6.6, "#c9a06a").box(9.6, 0.14, 2.2, 0, 13.98, 6.6, "#2f8f6b");
  // Mirador de la azotea: se llega a la altura de la huerta.
  k.box(9.4, 0.34, 2.1, 0, 18.38, 6.6, "#c9a06a").box(9.6, 0.14, 2.2, 0, 18.58, 6.6, "#7dbb62");
  for (const [y, c] of [[4.85, "#2f8f93"], [9.45, "#6b4fc4"], [14.05, "#1f6b57"]] as const) { glow.box(1.3, 2.5, 0.1, 0, y + 1.25, 5.66, "#ffdf9c"); k.box(0.2, 2.7, 0.3, -0.72, y + 1.3, 5.72, c).box(0.2, 2.7, 0.3, 0.72, y + 1.3, 5.72, c).box(1.7, 0.24, 0.4, 0, y + 2.7, 5.74, c); }
  for (const x of [-4.4, 4.4]) k.soft(0.4, 1.4, 0.6, x, 3.8, 5.9, stone, 0.06);
  // Azotea con huerta.
  k.box(16.4, 0.5, 12.4, 0, H + 0.2, 0, stone).box(15, 0.3, 11, 0, H + 0.55, 0, "#7dbb62");
  for (const z of [-5.9, 5.9]) k.box(16.4, 0.7, 0.4, 0, H + 0.75, z, stone);
  for (const x of [-8, 8]) k.box(0.4, 0.7, 12.2, x, H + 0.75, 0, stone);
  for (const [x, z] of [[-5, 2.8], [-2, 2.8], [1, 2.8], [-5, -2.5]]) {
    k.box(2.3, 0.6, 1.3, x, H + 0.95, z, "#8a5a34");
    for (let i = 0; i < 4; i++) k.soft(0.42, 0.5 + (i % 2) * 0.2, 0.42, x - 0.8 + i * 0.53, H + 1.45, z, i % 2 ? "#5fae7b" : "#86c66b", 0.1).soft(0.2, 0.2, 0.2, x - 0.7 + i * 0.53, H + 1.75, z + 0.18, "#e8604c", 0.06);
  }
  k.box(0.5, 1.7, 0.5, 0.5, H + 1.5, -2.4, "#7a4a2c").soft(2.4, 1.6, 2.4, 0.5, H + 3, -2.4, "#4c9a67", 0.3).soft(1.6, 1.3, 1.6, 0.8, H + 4.1, -2.2, "#69b26f", 0.3);
  glass.box(4, 2.2, 3.4, 5, H + 1.8, -1.6, "#bfe6e6").box(3, 0.7, 3.4, 5, H + 3.2, -1.6, "#d3f0ee");
  for (const x of [3, 5, 7]) for (const z of [0.1, -3.3]) k.box(0.14, 2.4, 0.14, x, H + 1.85, z, "#f7f0df");
  k.box(4.2, 0.14, 0.14, 5, H + 2.95, 0.1, "#f7f0df").box(4.2, 0.14, 0.14, 5, H + 2.95, -3.3, "#f7f0df");
  group.add(k.build(), glass.build({ material: metalMaterial }), glow.build({ material: glowMaterial, cast: false }));
  return group;
}

export type VaultRoom = { group: Obj; door: Obj; coins: Obj; lights: Obj[]; setCoins(amount: number): void };
export const vaultCoinAt = (i: number): [number, number, number] => [-3.13 + (i % 10) * 0.318, room.floor + 0.66 + Math.floor(i / 10) * 1.02, -4.72];

function basement(): VaultRoom {
  const group = new Group(), F = room.floor;
  const tiles = canvasTexture(128, 128, (c) => {
    for (let i = 0; i < 4; i++) { c.fillStyle = (i + (i >> 1)) % 2 ? "#d9ad6c" : "#efd3a0"; c.fillRect((i % 2) * 64, (i >> 1) * 64, 64, 64); }
    c.strokeStyle = "rgba(120,80,40,.25)"; c.lineWidth = 2; c.strokeRect(0, 0, 64, 64); c.strokeRect(64, 64, 64, 64); c.strokeRect(64, 0, 64, 64);
  }, 7.6, 5.4);
  const ground = new Mesh(new PlaneGeometry(15.2, 10.8), new MeshStandardMaterial({ map: tiles, roughness: 0.55 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, F, 0.2); ground.receiveShadow = true; ground.name = "suelo";
  group.add(ground);

  const k = new Kit(), m = new Kit(), glow = new Kit();
  // Muros con zócalo; el de atrás deja un hueco para la bóveda.
  const wall = "#f7dfae", low = "#2f8f93";
  k.box(3.7, 5, 0.4, -5.75, F + 2.5, -5, wall).box(7.5, 5, 0.4, 3.85, F + 2.5, -5, wall).box(4, 1.3, 0.4, -1.9, F + 4.35, -5, wall);
  k.box(3.7, 1.1, 0.46, -5.75, F + 0.55, -4.99, low).box(7.5, 1.1, 0.46, 3.85, F + 0.55, -4.99, low).box(3.7, 0.12, 0.54, -5.75, F + 1.14, -4.98, "#f7f0df").box(7.5, 0.12, 0.54, 3.85, F + 1.14, -4.98, "#f7f0df");
  for (const x of [-7.4, 7.4]) k.box(0.4, 5, 10.6, x, F + 2.5, 0.1, wall).box(0.46, 1.1, 10.6, x, F + 0.55, 0.1, low).box(0.54, 0.12, 10.6, x, F + 1.14, 0.1, "#f7f0df");
  // Losa y vigas del borde del corte.
  k.box(15.8, 0.5, 11.2, 0, -0.27, 0, "#50616e").box(14.8, 0.08, 10.2, 0, -0.56, 0, "#d9b98a").box(15.8, 0.36, 0.3, 0, -0.3, 5.55, "#3a4854").box(15.8, 0.3, 11, 0, F - 0.17, 0.2, "#50616e");
  for (const x of [-7.6, 7.6]) k.box(0.5, 5, 0.5, x, F + 2.5, 5.4, "#50616e");
  // Bóveda: hueco de acero con 3 repisas, una por semana de gastos.
  m.box(4, 3.7, 0.2, -1.9, F + 1.85, -5.9, "#55707c").box(0.2, 3.7, 1.2, -3.85, F + 1.85, -5.3, "#6f8a96").box(0.2, 3.7, 1.2, 0.05, F + 1.85, -5.3, "#6f8a96").box(4, 0.2, 1.2, -1.9, F + 3.62, -5.3, "#6f8a96").box(4, 0.3, 1.2, -1.9, F + 0.15, -5.3, "#6f8a96");
  for (const y of [0.42, 1.44, 2.46]) m.box(3.7, 0.12, 0.95, -1.9, F + y, -4.95, "#b9cdd3");
  m.box(0.34, 4, 0.36, -4, F + 2, -4.72, "#91a9b3").box(0.34, 4, 0.36, 0.2, F + 2, -4.72, "#91a9b3").box(4.5, 0.34, 0.36, -1.9, F + 3.85, -4.72, "#91a9b3");
  for (let i = 0; i < 5; i++) for (const x of [-4, 0.2]) m.tube(0.09, 0.09, 0.1, x, F + 0.4 + i * 0.8, -4.5, "#f2b632", [Math.PI / 2, 0, 0], 10);
  glow.box(3.5, 0.06, 0.1, -1.9, F + 3.48, -4.8, "#fff1c4");
  // Cajitas de seguridad.
  for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) {
    const x = 1.25 + c * 0.66, y = F + 1.55 + r * 0.56;
    m.soft(0.6, 0.5, 0.16, x, y, -4.72, (r * 5 + c * 3) % 7 === 0 ? "#f2b632" : (r + c) % 2 ? "#8fb0ba" : "#7d9eaa", 0.04).box(0.18, 0.06, 0.08, x, y - 0.06, -4.6, "#3a4854");
  }
  // Mesa de retos.
  const wood = "#a8683a", dark = "#7a4627";
  k.soft(2.7, 0.18, 1.2, -5.1, F + 1.02, 0.1, wood, 0.05).box(0.2, 0.95, 0.9, -6.2, F + 0.48, 0.1, dark).box(0.2, 0.95, 0.9, -4, F + 0.48, 0.1, dark).box(2.1, 0.12, 0.8, -5.1, F + 0.4, 0.1, dark);
  k.soft(0.9, 0.06, 0.66, -5.2, F + 1.15, 0.15, "#fffaf0", 0.02, [0, 0.2, 0]).soft(0.5, 0.05, 0.05, -5.2, F + 1.2, 0.05, "#d9483b", 0.02, [0, 0.2, 0]).soft(0.4, 0.05, 0.05, -5.15, F + 1.2, 0.25, "#2f8f93", 0.02, [0, 0.2, 0]);
  k.soft(0.6, 0.34, 0.4, -4.25, F + 1.28, 0, "#d9483b", 0.06).box(0.3, 0.1, 0.06, -4.25, F + 1.5, 0, "#3a2419").soft(0.3, 0.36, 0.3, -6.05, F + 1.28, 0.05, "#2f8f93", 0.08);
  for (const [x, c, t] of [[-6.12, "#f2b632", 0.1], [-6, "#d9483b", -0.12], [-6.04, "#5fae7b", 0.02]] as const) k.box(0.06, 0.4, 0.06, x, F + 1.6, 0.05, c, [0, 0, t]);
  // Tablero de herramientas y estantería.
  k.soft(0.12, 1.7, 2.6, -7.14, F + 2.9, 0.2, "#c9a06a", 0.04);
  for (let i = 0; i < 4; i++) k.box(0.1, 0.7, 0.12, -7.04, F + 2.9, -0.7 + i * 0.55, ["#d9483b", "#2f8f93", "#f2b632", "#7a4627"][i]).box(0.12, 0.2, 0.34, -7.03, F + 3.3, -0.7 + i * 0.55, "#50616e");
  // Carrito de antojos con toldo.
  k.soft(2.3, 1.05, 1.1, 4.3, F + 0.85, -0.6, "#f7a8b5", 0.1).soft(2.34, 0.18, 1.14, 4.3, F + 1.42, -0.6, "#fff3d6", 0.05).soft(1.5, 0.5, 0.06, 4.3, F + 0.88, -0.02, "#fff3d6", 0.03);
  for (const x of [3.35, 5.25]) for (const z of [-1.05, -0.15]) k.box(0.09, 1.7, 0.09, x, F + 2.2, z, "#f7f0df");
  for (let i = 0; i < 7; i++) k.soft(0.38, 0.13, 1.7, 3.16 + i * 0.38, F + 3.12, -0.55, i % 2 ? "#fff3d6" : "#e8604c", 0.04, [0.16, 0, 0]).soft(0.38, 0.28, 0.1, 3.16 + i * 0.38, F + 2.88, 0.31, i % 2 ? "#fff3d6" : "#e8604c", 0.04);
  for (const x of [3.6, 5]) k.tube(0.32, 0.32, 0.14, x, F + 0.32, 0.02, "#3a2419", [Math.PI / 2, 0, 0], 16).tube(0.14, 0.14, 0.18, x, F + 0.32, 0.03, "#f2b632", [Math.PI / 2, 0, 0], 12);
  for (const [x, c] of [[3.7, "#f59bb0"], [4.3, "#9fd6b8"], [4.9, "#ffe08a"]] as const) k.tube(0.13, 0.04, 0.32, x, F + 1.68, -0.4, "#d9a05b", [0, 0, 0], 10).soft(0.34, 0.28, 0.34, x, F + 1.94, -0.4, c, 0.11);
  // Alcancía de bloques.
  k.soft(1, 0.72, 0.74, 5.9, F + 0.62, -2.6, "#f08fa0", 0.18, [0, -0.5, 0]).soft(0.24, 0.26, 0.34, 5.52, F + 0.62, -2.38, "#f7b0bb", 0.07, [0, -0.5, 0]);
  for (const [x, z] of [[5.55, -2.5], [6.1, -2.2], [5.75, -2.95], [6.25, -2.7]]) k.soft(0.2, 0.32, 0.2, x, F + 0.17, z, "#dc7587", 0.05);
  k.soft(0.18, 0.2, 0.1, 5.62, F + 1.02, -2.7, "#dc7587", 0.04).soft(0.18, 0.2, 0.1, 5.86, F + 1.02, -2.24, "#dc7587", 0.04).box(0.32, 0.05, 0.08, 5.95, F + 0.98, -2.62, "#7a2333", [0, -0.5, 0]);
  // Montones de monedas, plantas y tapete.
  for (const [x, z, n] of [[1.1, -3.9, 5], [1.65, -4.05, 3], [-6.6, -3.9, 6], [-6.05, -4.05, 4], [-6.4, -3.35, 2]]) for (let i = 0; i < n; i++) m.tube(0.25, 0.25, 0.11, x + (i % 2) * 0.03, F + 0.07 + i * 0.13, z, i % 2 ? "#f2b632" : "#ffd766", [0, 0, 0], 16);
  for (const [x, z] of [[6.5, -3.9], [-6.5, 4]]) { k.soft(0.7, 0.62, 0.7, x, F + 0.32, z, "#d9774f", 0.1); for (const [a, b, c, s] of [[0, 1, 0, 0.8], [0.25, 1.45, 0.1, 0.56], [-0.22, 1.5, -0.1, 0.5]]) k.soft(s, s, s, x + a, F + b, z + c, s > 0.7 ? "#4c9a67" : "#69b26f", 0.16); }
  k.soft(4.2, 0.05, 2.5, 0, F + 0.03, 2.3, "#8c2f45", 0.02).soft(3.8, 0.06, 2.1, 0, F + 0.035, 2.3, "#a63c55", 0.02).soft(3.3, 0.07, 1.6, 0, F + 0.04, 2.3, "#f0dfbd", 0.02).soft(3, 0.08, 1.3, 0, F + 0.045, 2.3, "#a63c55", 0.02);
  // Tubos y lámparas.
  m.tube(0.11, 0.11, 14, 0, -0.95, -4.3, "#c98a5e", [0, 0, Math.PI / 2], 12).tube(0.09, 0.09, 14, 0, -0.72, -3.95, "#2f8f93", [0, 0, Math.PI / 2], 12);
  for (const x of [-4.6, 0.4, 5]) { k.box(0.05, 0.7, 0.05, x, -0.85, 1.2, "#3a2419").tube(0.18, 0.6, 0.34, x, -1.3, 1.2, "#2f8f93", [0, 0, 0], 20); glow.tube(0.2, 0.2, 0.12, x, -1.48, 1.2, "#fff1c4", [0, 0, 0], 16); }
  group.add(k.build(), m.build({ material: metalMaterial }), glow.build({ material: glowMaterial, cast: false }));

  // Puerta redonda, con bisagra a la izquierda.
  const door = new Group();
  door.position.set(-4.1, F + 1.95, -4.45);
  const d = new Kit().tube(1.8, 1.8, 0.4, 1.85, 0, 0, "#8fb0ba", [Math.PI / 2, 0, 0], 40).tube(1.5, 1.5, 0.5, 1.85, 0, 0.02, "#b4ccd3", [Math.PI / 2, 0, 0], 40).tube(1.12, 1.12, 0.56, 1.85, 0, 0.02, "#7d9eaa", [Math.PI / 2, 0, 0], 40).tube(0.34, 0.34, 0.86, 1.85, 0, 0.1, "#f2b632", [Math.PI / 2, 0, 0], 20);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; d.tube(0.1, 0.1, 0.56, 1.85 + Math.cos(a) * 1.3, Math.sin(a) * 1.3, 0.02, "#f2b632", [Math.PI / 2, 0, 0], 10); }
  for (let i = 0; i < 3; i++) d.soft(1.7, 0.12, 0.12, 1.85, 0, 0.46, "#f7f0df", 0.05, [0, 0, i * Math.PI / 3]);
  door.add(d.build({ material: metalMaterial }));
  door.rotation.y = -1.95;
  group.add(door);

  const coins = new InstancedMesh(new BoxGeometry(0.25, 0.44, 0.44), new MeshStandardMaterial({ color: "#f5a911", roughness: 0.35, metalness: 0.35, emissive: "#6b3c00", emissiveIntensity: 0.3 }), 60);
  coins.castShadow = true; coins.count = 0; coins.frustumCulled = false;
  group.add(coins);
  const at = new Matrix4();
  const setCoins = (amount: number) => {
    // Lo que pase de 30 se apila en una segunda fila, delante.
    const n = Math.min(60, amount);
    for (let i = 0; i < n; i++) { const [x, y, z] = vaultCoinAt(i % 30); coins.setMatrixAt(i, at.makeTranslation(x, y + 0.04, z + (i >= 30 ? 0.36 : -0.14))); }
    coins.count = n; coins.instanceMatrix.needsUpdate = true;
  };
  const lights = [[-3.4, 34], [3.8, 30]].map(([x, power]) => { const light = new PointLight("#ffd9a0", power, 16, 1.7); light.position.set(x, -1.9, 1.6); group.add(light); return light; });
  const inVault = new PointLight("#ffe3a8", 9, 6, 1.6); inVault.position.set(-1.9, F + 2.6, -3.7); group.add(inVault);
  return { group, door, coins, lights: [...lights, inVault], setCoins };
}

function surroundings(): Obj {
  const group = new Group(), rng = seeded(2024), F = room.floor;
  const k = new Kit();
  // Calle arriba, plaza hundida al frente: así el sótano queda a la vista.
  k.box(420, 0.5, 200, 0, -0.35, -105.7, "#97a96d", [0, 0, 0], 0).box(200, 0.5, 11.4, -107.6, -0.35, -0.1, "#a9b08b", [0, 0, 0], 0).box(200, 0.5, 11.4, 107.6, -0.35, -0.1, "#a9b08b", [0, 0, 0], 0);
  k.box(420, 0.5, 200, 0, F - 0.25, 105.6, "#7fb35a", [0, 0, 0], 0).box(26, 0.12, 15, 0, F + 0.02, 13.1, "#dfbf88", [0, 0, 0], 0);
  for (let i = 0; i < 13; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2) k.box(1.96, 0.06, 1.96, -12 + i * 2, F + 0.08, 7 + j * 2.1, "#cda56a", [0, 0, 0], 0);
  // Corte de tierra a los lados.
  for (const s of [-1, 1]) {
    k.box(200, 1.1, 0.7, s * 107.8, -0.75, 5.5, "#7a5236").box(200, 1.5, 0.8, s * 107.8, -2.05, 5.5, "#8f6340").box(200, 2.5, 0.9, s * 107.8, -4, 5.5, "#6d472f");
    for (let i = 0; i < 26; i++) k.soft(0.5 + rng() * 0.7, 0.35 + rng() * 0.4, 0.4, s * (8.6 + rng() * 26), -1 - rng() * 3.7, 5.95, ["#b98d62", "#a07550", "#d0ab7c"][i % 3], 0.12);
    k.box(200, 0.26, 1.1, s * 107.8, 0, 5.4, "#f0dfbd");
  }
  // Calle con sus líneas.
  k.box(160, 0.06, 7, 0, -0.06, -12.4, "#5d6670", [0, 0, 0], 0);
  for (let i = 0; i < 20; i++) k.box(1.8, 0.04, 0.24, -38 + i * 4, 0, -12.4, "#f7f0df", [0, 0, 0], 0);
  group.add(k.build({ cast: false }));

  const city = new Kit(), panes: number[][] = [];
  const paint = ["#d98d62", "#e6b877", "#7fb0ab", "#c9705a", "#ecd3a1", "#8ea9b5", "#b98a9a"];
  const place = (x: number, z: number, base: number) => {
    const w = 5 + rng() * 4, h = 6 + rng() * 15, d = 5 + rng() * 3, c = paint[Math.floor(rng() * paint.length)];
    city.box(w, h, d, x, base + h / 2, z, c, [0, 0, 0], 0.25).box(w + 0.5, 0.5, d + 0.5, x, base + h, z, "#f0dfbd").box(w * 0.3, 1.2, d * 0.3, x + w * 0.15, base + h + 0.8, z, "#a07550");
    for (let y = 1.6; y < h - 1.2; y += 2) for (let i = 0; i < 3; i++) {
      panes.push([x + (i - 1) * w * 0.29, base + y, z + (z > 20 ? -1 : 1) * (d / 2 + 0.02), w * 0.16, 1.1, 0.1]);
      panes.push([x - Math.sign(x || 1) * (w / 2 + 0.02), base + y, z + (i - 1) * d * 0.29, 0.1, 1.1, d * 0.16]);
    }
  };
  for (let i = 0; i < 13; i++) place(-54 + i * 9 + rng() * 2, -24 - rng() * 5, 0);
  for (let i = 0; i < 12; i++) place(-52 + i * 9.4, -38 - rng() * 6, 0);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) place(s * (29 + i * 9.5), -2 - rng() * 2, 0);
  for (let i = 0; i < 11; i++) place(-55 + i * 11, 52 + rng() * 6, F);
  group.add(city.build({ receive: false }));
  const glassPanes = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ roughness: 0.4 }), panes.length);
  const at = new Matrix4(), tint = new Color();
  panes.forEach(([x, y, z, w, h, d], i) => { at.makeScale(w, h, d).setPosition(x, y, z); glassPanes.setMatrixAt(i, at); glassPanes.setColorAt(i, tint.set(rng() < 0.3 ? "#ffe3a0" : "#5f8d9b")); });
  group.add(glassPanes);

  // Árboles, faroles y bancas.
  const spots: number[][] = [];
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) spots.push([s * (25.5 + i * 4.6), 2.6 - (i % 2) * 1.6 + (i % 3), 0]);
  for (let i = 0; i < 12; i++) spots.push([-44 + i * 8, -8.2, 0]);
  for (let i = 0; i < 26; i++) { const x = -48 + rng() * 96, z = 25 + rng() * 18; spots.push([x, z, F]); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) spots.push([s * (25.5 + rng() * 12), 10 + i * 4, F]);
  const green = new Kit();
  for (const [x, z, y] of spots) {
    if (Math.abs(x) < 9 && Math.abs(z) < 9) continue;
    const s = 0.8 + rng() * 0.6;
    green.box(0.4 * s, 1.8 * s, 0.4 * s, x, y + 0.8 * s, z, "#7a4a2c").box(2.2 * s, 1.5 * s, 2.2 * s, x, y + 2.3 * s, z, "#4c9a67", [0, 0.3, 0], 0.3).box(1.5 * s, 1.2 * s, 1.5 * s, x + 0.2, y + 3.5 * s, z, "#69b26f", [0, 0.6, 0], 0.2);
  }
  for (const [x, z, y] of [[-11.5, 7.6, F], [11.5, 7.6, F], [-11.5, 19, F], [11.5, 19, F], [-12, 3.6, 0], [12, 3.6, 0]]) {
    green.box(0.18, 3.2, 0.18, x, y + 1.6, z, "#27424f").box(0.5, 0.12, 0.5, x, y + 3.2, z, "#27424f").box(0.5, 0.12, 0.5, x, y + 3.86, z, "#27424f");
  }
  for (const s of [-1, 1]) {
    green.soft(2.4, 0.16, 0.7, s * 9.8, F + 0.6, 13, "#a8683a", 0.04, [0, -s * 1.2, 0]).box(0.2, 0.55, 0.5, s * 9.6, F + 0.3, 12.3, "#27424f").box(0.2, 0.55, 0.5, s * 10, F + 0.3, 13.7, "#27424f");
    for (let i = 0; i < 5; i++) green.soft(1, 0.8, 0.9, s * (8.9 + i * 0.95), F + 0.45, 6.7, i % 2 ? "#4c9a67" : "#69b26f", 0.2).soft(0.2, 0.2, 0.2, s * (8.8 + i), F + 0.85, 7.05, ["#e8604c", "#f2b632", "#f59bb0"][i % 3], 0.07);
  }
  group.add(green.build({ receive: false }));
  const lamps = new Kit();
  for (const [x, z, y] of [[-11.5, 7.6, F], [11.5, 7.6, F], [-11.5, 19, F], [11.5, 19, F], [-12, 3.6, 0], [12, 3.6, 0]]) lamps.box(0.36, 0.56, 0.36, x, y + 3.54, z, "#ffe3a0", [0, 0, 0], 0);
  group.add(lamps.build({ material: glowMaterial, cast: false }));
  return group;
}

function clouds(): Obj {
  const rng = seeded(9), k = new Kit();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, r = 60 + rng() * 25, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 24 + rng() * 18, s = 1.4 + rng();
    k.box(9 * s, 1.8 * s, 4 * s, x, y, z, "#fff6e6", [0, a, 0], 0.14).box(5 * s, 1.8 * s, 3.4 * s, x + s, y + 1.6 * s, z, "#ffffff", [0, a, 0], 0.08).box(3 * s, 1.2 * s, 3 * s, x - 3 * s, y + 1.2 * s, z, "#fffaf0", [0, a, 0], 0.08);
  }
  return k.build({ cast: false, receive: false, material: glowMaterial });
}

export function buildWorld() {
  const vault = basement(), sky = clouds();
  const group = new Group();
  group.add(tower(), vault.group, surroundings(), sky);
  return { group, vault, sky };
}
