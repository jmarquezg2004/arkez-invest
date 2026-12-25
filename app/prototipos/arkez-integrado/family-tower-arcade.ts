// El espectáculo de los retos: túnel, criatura, objetos y efectos. Dibuja lo que decide family-tower-play.ts.
import {
  AdditiveBlending, BoxGeometry, CanvasTexture, Color, DoubleSide, Fog, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, RingGeometry,
  Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry, Vector3,
} from "three";
import { pace, wants, type Mode } from "./family-tower-data";
import { blockMaterial, Kit, type Obj } from "./family-tower-kit";
import { playTime, type Play, type PlayEvent, type PlayKind, type PlayResult, type Thing } from "./family-tower-play";
import { magic, MarketPlay, steps } from "./family-tower-market";
import { BankPlay } from "./family-tower-bank";
import { LookoutPlay, nests } from "./family-tower-lookout";
import { GardenPlay, makePlay, span } from "./family-tower-garden";
import { GardenShow } from "./family-tower-garden-stage";
import { LookoutShow } from "./family-tower-lookout-stage";
import { BankShow, drawBank, type Pen } from "./family-tower-bank-stage";
import { belts, jars, shop, WorkPlay } from "./family-tower-workshop";
import { drawShop, makeBelts, makeCounter, makeJars } from "./family-tower-shop";
import { drawProduct, makeCart, makeMagicBox, makeShelf, makeTheatre } from "./family-tower-stage";
import type { Actor, Sound } from "./family-tower-scene";
import { room, type VaultRoom } from "./family-tower-world";

export type PlayInfo = { time: number; vault: number; combo: number; hp: number; stage: number; live: boolean; need?: readonly string[]; got?: readonly string[]; level?: number; levels?: number; act3?: MarketPlay["act3"]; years?: number; paid?: number; trips?: number; now?: boolean; capped?: number; round?: number; safe?: number; held?: number; docked?: number; repelled?: number; big?: number; monthly?: number; months?: number; price?: number; seeds?: number; planted?: number };
export type Shot = { eye: Obj; look: Obj; up: Obj; fov: number; speed: number };
export type ArcadeSetup = { kind: PlayKind; vault: number; cost: number; mode: Mode; title: string; sale: string; label(id: string): string };

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
/** Lo que se lee en pantalla es siempre lo que de verdad cambió en la cuenta. */
const cash = (n = 0) => n > 0 ? `+$${n} ✓` : n < 0 ? `−$${-n}` : "✕";
const clamp = (k: number) => Math.max(0, Math.min(1, k));
const ease = (k: number) => 1 - (1 - clamp(k)) ** 3;
/** Rebote elástico: llega, se pasa un poco y se acomoda. */
const pop = (k: number) => k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2 ** (-9 * k) * Math.sin((k * 10 - 0.75) * 2.1) ;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const Z = 1.9, GROUND = room.floor + 0.02, DEEP = -400, SKY = 600, INTRO = 2.6, OUTRO = 1.1;
const party = ["#f2b632", "#e8604c", "#2fb7b0", "#ff8fc0", "#8a6ff0", "#fff3d6"];

/** Objetos de los retos, en bloques. */
function itemMesh(id: string): Obj {
  const k = new Kit(2), ink = "#1d1410";
  if (!drawProduct(k, id) && !drawBank(k, id)) drawShop(k, id);
  if (id === "helado") { k.tube(0.42, 0.06, 0.95, 0, -0.45, 0, "#d9a05b", [0, 0, 0], 12); for (const [y, w, c] of [[0.12, 0.98, "#ff8fb8"], [0.52, 0.82, "#fff1dc"], [0.86, 0.6, "#9fe0c0"]] as const) k.soft(w, w * 0.62, w, 0, y, 0, c, 0.18); k.soft(0.24, 0.24, 0.24, 0.04, 1.18, 0, "#d9483b", 0.1); }
  if (id === "consola") { k.soft(1.5, 0.82, 0.3, 0, 0.1, 0, "#4b3f8f", 0.2).soft(0.86, 0.6, 0.1, 0, 0.12, 0.14, "#5ff0e0", 0.04).soft(0.2, 0.2, 0.1, -0.12, 0.08, 0.2, "#ff5f9f", 0.03).soft(0.14, 0.3, 0.1, 0.16, 0.12, 0.2, "#f2b632", 0.03); for (const [x, y, c] of [[0.6, 0.24, "#ff7a6b"], [0.6, -0.04, "#f2b632"]] as const) k.soft(0.17, 0.17, 0.12, x, y, 0.16, c, 0.06); k.soft(0.24, 0.08, 0.12, -0.6, 0.12, 0.16, "#fff3d6", 0.02).soft(0.08, 0.24, 0.12, -0.6, 0.12, 0.16, "#fff3d6", 0.02); }
  if (id === "tenis") { k.soft(1.4, 0.2, 0.56, 0, -0.3, 0, "#ffffff", 0.08).soft(1.3, 0.34, 0.5, 0, -0.06, 0, "#e8604c", 0.12).soft(0.62, 0.5, 0.48, -0.32, 0.28, 0, "#e8604c", 0.12).soft(0.4, 0.2, 0.5, 0.48, -0.1, 0, "#ffffff", 0.08); for (let i = 0; i < 3; i++) k.soft(0.07, 0.07, 0.54, 0.02 + i * 0.14, 0.2 - i * 0.05, 0, "#ffffff", 0.02); k.soft(0.36, 0.36, 0.06, -0.5, 0.78, 0.2, "#f2b632", 0.04, [0, 0, 0.4]); }
  if (id === "regalo") { k.soft(1.1, 0.86, 1.1, 0, -0.05, 0, "#8a6ff0", 0.08).soft(1.2, 0.24, 1.2, 0, 0.44, 0, "#a58cff", 0.06).soft(0.24, 1.12, 1.24, 0, 0.02, 0, "#ffd766", 0.03).soft(1.24, 1.12, 0.24, 0, 0.02, 0, "#ffd766", 0.03); for (const x of [-0.24, 0.24]) k.soft(0.44, 0.26, 0.2, x, 0.72, 0, "#ffd766", 0.1, [0, 0, x > 0 ? 0.5 : -0.5]); }
  if (id === "duplica") { k.soft(1.7, 1, 0.16, 0, 0.1, 0, "#ff4f8b", 0.08).soft(1.5, 0.8, 0.08, 0, 0.1, 0.08, "#fff3d6", 0.04).soft(0.12, 0.44, 0.1, -0.42, 0.1, 0.14, ink, 0.02, [0, 0, 0.78]).soft(0.12, 0.44, 0.1, -0.42, 0.1, 0.14, ink, 0.02, [0, 0, -0.78]); for (const [x, y, w, h] of [[0.28, 0.32, 0.44, 0.1], [0.46, 0.2, 0.1, 0.2], [0.28, 0.1, 0.44, 0.1], [0.1, 0, 0.1, 0.2], [0.28, -0.12, 0.44, 0.1]]) k.soft(w, h, 0.1, x, y, 0.14, ink, 0.02); }
  if (id === "entrada") { for (const [x, y, c, a] of [[-0.12, 0.2, "#2fb7b0", 0.25], [0.12, 0, "#f2b632", -0.12]] as const) k.soft(1.5, 0.72, 0.1, x, y, c === "#f2b632" ? 0.1 : 0, c, 0.05, [0, 0, a]).soft(0.4, 0.4, 0.06, x - 0.3, y, c === "#f2b632" ? 0.16 : 0.06, "#fff3d6", 0.03, [0, 0, a + 0.78]); }
  if (id === "nevera") { k.soft(1.1, 1.9, 0.9, 0, 0.1, 0, "#cfe6ee", 0.1).soft(1.02, 0.6, 0.12, -0.12, 0.72, 0.52, "#f4fbff", 0.05, [0, -0.35, 0]).soft(1.02, 1, 0.12, 0, -0.26, 0.46, "#f4fbff", 0.05).soft(0.08, 0.5, 0.1, 0.36, -0.1, 0.56, "#50616e", 0.02); for (const [x, y, a] of [[-0.12, 0.05, 0.6], [0.02, -0.2, -0.6], [-0.1, -0.45, 0.6]]) k.soft(0.1, 0.38, 0.06, x, y, 0.54, ink, 0.02, [0, 0, a]); k.soft(1.5, 0.08, 1.2, 0.1, -0.86, 0.2, "#4db6ff", 0.03).soft(0.4, 0.4, 0.4, -0.3, 1.24, 0, "#8b97a3", 0.16).soft(0.3, 0.3, 0.3, 0.05, 1.42, 0, "#a9b4bd", 0.12); }
  if (id === "gotera") { k.tube(0.26, 0.26, 1.9, 0, 0.72, 0, "#8fa3ad", [0, 0, Math.PI / 2], 14).tube(0.36, 0.36, 0.2, -0.62, 0.72, 0, "#50616e", [0, 0, Math.PI / 2], 14).tube(0.36, 0.36, 0.2, 0.62, 0.72, 0, "#50616e", [0, 0, Math.PI / 2], 14).soft(0.3, 0.1, 0.56, 0, 0.5, 0, ink, 0.02); for (const [x, y, w] of [[0, 0.28, 0.24], [0.04, -0.02, 0.32], [-0.03, -0.4, 0.42], [0.3, 0.05, 0.16], [-0.3, -0.1, 0.18]]) k.soft(w, w * 1.3, w, x, y, 0, "#38a9ff", w / 2.4); k.soft(1.3, 0.1, 1, 0, -0.78, 0, "#38a9ff", 0.04); }
  if (id === "gafas") { for (const x of [-0.46, 0.46]) k.soft(0.8, 0.14, 0.14, x, 0.36, 0, "#d9483b", 0.05).soft(0.8, 0.14, 0.14, x, -0.3, 0, "#d9483b", 0.05).soft(0.14, 0.72, 0.14, x - 0.36, 0.03, 0, "#d9483b", 0.05).soft(0.14, 0.72, 0.14, x + 0.36, 0.03, 0, "#d9483b", 0.05).soft(0.62, 0.56, 0.05, x, 0.03, 0, "#d7f4ff", 0.02); for (const [y, a] of [[0.2, 0.7], [0.02, -0.6], [-0.15, 0.7]]) k.soft(0.06, 0.32, 0.08, 0.46, y, 0.04, ink, 0.01, [0, 0, a]); k.soft(0.12, 0.12, 0.8, -0.86, 0.3, -0.4, "#d9483b", 0.04).soft(0.12, 0.12, 0.5, 0.95, 0.05, -0.1, "#d9483b", 0.04, [0.6, 0.6, 0]); }
  if (id === "botiquin") { k.soft(1.4, 1, 0.56, 0, 0, 0, "#ffffff", 0.12).soft(0.5, 0.14, 0.2, 0, 0.62, 0, "#d9483b", 0.05).soft(0.24, 0.66, 0.1, 0, 0, 0.29, "#d9483b", 0.03).soft(0.66, 0.24, 0.1, 0, 0, 0.29, "#d9483b", 0.03); }
  if (id === "empleo") { k.soft(1.4, 0.9, 0.44, 0, -0.05, 0, "#8a5a35", 0.1).soft(0.5, 0.12, 0.16, 0, 0.52, 0, "#5a3820", 0.04).soft(1.42, 0.12, 0.48, 0, 0.12, 0, "#5a3820", 0.03).soft(0.2, 0.24, 0.1, 0, 0.08, 0.24, "#f2b632", 0.03).soft(0.12, 0.9, 0.06, 0, 0, 0.27, "#e8604c", 0.02, [0, 0, 0.78]).soft(0.12, 0.9, 0.06, 0, 0, 0.27, "#e8604c", 0.02, [0, 0, -0.78]); }
  return k.build({ ink: true, receive: false });
}

export type Beast = { root: Obj; body: Obj; eyes: Obj[]; arms: Obj[]; puffs: Obj[] };
/** El Imprevisto: nubarrón gruñón de bloques. Asusta un poquito y da más risa que miedo. */
function makeBeast(): Beast {
  const root = new Group(), body = new Group(); root.add(body);
  const core = new Kit(2).soft(3, 2.2, 1.7, 0, 0, 0, "#4b3f8f", 0.4);
  for (const x of [-0.75, 0.75]) core.soft(0.3, 0.7, 0.3, x, 1.3, 0, "#ffcc33", 0.05, [0, 0, x * -0.6]).soft(0.26, 0.6, 0.26, x * 1.3, 1.72, 0, "#ffcc33", 0.05, [0, 0, x * 0.7]);
  core.soft(1.7, 0.5, 0.2, 0, -0.55, 0.85, "#1d1410", 0.1);
  for (let i = 0; i < 5; i++) core.soft(0.24, 0.24, 0.14, -0.6 + i * 0.3, i % 2 ? -0.7 : -0.4, 0.93, "#ffffff", 0.05, [0, 0, 0.78]);
  for (const x of [-0.62, 0.62]) core.soft(0.8, 0.78, 0.2, x, 0.34, 0.82, "#ffffff", 0.2).soft(1, 0.26, 0.26, x, 0.8, 0.94, "#2b2457", 0.08, [0, 0, x > 0 ? 0.35 : -0.35]);
  body.add(core.build({ ink: true, receive: false }));
  const eyes = [-0.62, 0.62].map((x) => { const eye = new Group(); eye.position.set(x, 0.3, 0.96); eye.add(new Kit(2).soft(0.32, 0.36, 0.1, 0, 0, 0, "#1d1410", 0.1).soft(0.11, 0.11, 0.05, 0.06, 0.08, 0.05, "#ffffff", 0.02).build({ cast: false })); body.add(eye); return eye; });
  const puffs = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2, w = 1 + (i % 3) * 0.25, puff = new Group(); puff.position.set(Math.cos(a) * 1.45, Math.sin(a) * 0.95, -0.25); puff.add(new Kit(2).soft(w, w * 0.9, w, 0, 0, 0, i % 2 ? "#6a5bc0" : "#5a4da8", 0.26).build({ ink: true, receive: false })); body.add(puff); return puff; });
  const arms = [-1, 1].map((x) => { const arm = new Group(); arm.position.set(x * 2.15, -0.3, 0.3); arm.add(new Kit(2).soft(0.86, 0.86, 0.86, 0, 0, 0, "#6a5bc0", 0.24).soft(0.3, 0.3, 0.2, 0, 0, 0.42, "#ffcc33", 0.08).build({ ink: true, receive: false })); body.add(arm); return arm; });
  return { root, body, eyes, arms, puffs };
}

/** Tubo por el que corre el túnel: curvas suaves, giro de cámara y sin mareo si hay movimiento reducido. */
class Path {
  constructor(private flat: boolean) {}
  private at(s: number) { return this.flat ? V(0, DEEP, -s) : V(Math.sin(s * 0.021) * 11 + Math.sin(s * 0.009) * 16, DEEP + Math.sin(s * 0.017) * 8, -s); }
  frame(s: number) {
    const p = this.at(s), t = this.at(s + 1).sub(this.at(s - 1)).normalize(), turn = this.at(s + 6).sub(p).normalize().x - t.x;
    const up = V(Math.max(-0.5, Math.min(0.5, turn * 3.2)), 1, 0).normalize(), right = t.clone().cross(up).normalize();
    return { p, t, right, up: right.clone().cross(t).normalize() };
  }
  place(o: Obj, x: number, y: number, s: number) {
    const f = this.frame(s);
    o.position.copy(f.p).addScaledVector(f.right, x).addScaledVector(f.up, y - 2.4);
    o.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(f.right, f.up, f.t.clone().negate()));
    return f;
  }
}
const RINGS = 30, SIDES = 14, GAP = 4.4;

export class Arcade {
  readonly root: Obj = new Group();
  play: Play | null = null;
  private setup!: ArcadeSetup; private path = new Path(false); private clock = 0; private stage: "in" | "live" | "out" = "in"; private t = 0; private slow = 0; private shake = 0; private punch = 0;
  private coins: Obj; private bits: Obj; private streaks: Obj; private tube: Obj; private dashes: Obj; private tubeBase = -1;
  private dots: { p: Obj; v: Obj; life: number; max: number; size: number; spin: number; heavy: number }[] = []; private dot = 0;
  private rings: { mesh: Obj; t: number; time: number; size: number }[] = []; private texts: { sprite: Obj; t: number; at: Obj }[] = [];
  private flying: { from: Obj; t: number; time: number; coin: boolean; mesh?: Obj; to?(): Obj; end(): void }[] = [];
  private shown = new Map<number, Obj>(); private models = new Map<string, Obj>(); private words = new Map<string, Obj>(); private marks: Obj[] = [];
  private portal: Obj; private storm: Beast; private stageSet: Obj = null; private boxes: { box: Obj; lid: Obj; item: string }[] = []; private beast: Beast; private cart: Obj; private goods: Obj; private carried = 0; private rig: { group: Obj; heads: Obj[] } | null = null; private hits = [0, 0, 0]; private counter: Obj = null; private jars: ReturnType<typeof makeJars> | null = null; private signs: (Obj | null)[] = [null, null, null, null]; private signText = ["", "", "", ""]; private yaw = 0; private gloom = 0; readonly bank: Obj = V(-1.9, room.floor + 1.8, -4.6); private board: Obj; private parade: Obj[] = []; private done: ((r: PlayResult) => void) | null = null;
  private bankShow: BankShow | null = null; private viewShow: LookoutShow | null = null; private gardenShow: GardenShow | null = null; private pen: Pen | null = null;
  private beastSize = 0; private beastHurt = 0; private told = 0; private spare = new Group(); private matrix = new Matrix4(); private quat = new Quaternion(); private tint = new Color(); private savedFog: Obj = null; private beat = 0; private count = 0;

  constructor(private scene: Obj, private vault: VaultRoom, private sound: Sound, private reduced: boolean, coinShape: Obj, coinPaint: Obj, private onInfo: (i: PlayInfo) => void) {
    const mesh = (geometry: Obj, material: Obj, n: number) => { const m = new InstancedMesh(geometry, material, n); m.count = 0; m.frustumCulled = false; this.root.add(m); return m; };
    const bright = () => new MeshBasicMaterial({ toneMapped: false });
    this.coins = mesh(coinShape, coinPaint, 140); this.coins.castShadow = true;
    this.bits = mesh(new BoxGeometry(1, 1, 1), bright(), 320);
    this.streaks = mesh(new BoxGeometry(0.05, 0.05, 5), new MeshBasicMaterial({ color: "#fff1c4", transparent: true, opacity: 0.5, blending: AdditiveBlending, depthWrite: false, fog: false }), 46);
    this.tube = mesh(new BoxGeometry(2.7, 0.9, 3.7), blockMaterial.clone(), RINGS * SIDES); this.tube.material.vertexColors = false; this.tube.material.emissive.set("#2b1c50"); this.tube.material.emissiveIntensity = 0.5;
    this.dashes = mesh(new BoxGeometry(0.14, 0.06, 2.2), bright(), 90);
    for (let i = 0; i < 320; i++) { this.dots.push({ p: V(), v: V(), life: 0, max: 1, size: 0.1, spin: 0, heavy: 1 }); this.bits.setColorAt(i, this.tint.set("#ffffff")); }
    for (let i = 0; i < 90; i++) this.dashes.setColorAt(i, this.tint.set(["#5ff0e0", "#ffd766", "#5ff0e0"][i % 3]));

    // Mercancía suelta de los estantes: 12 colores que se repiten.
    this.goods = mesh(new BoxGeometry(1, 1, 1), blockMaterial.clone(), 360); this.goods.material.vertexColors = false;
    ["#e8322c", "#ffcc33", "#2fb7b0", "#ff8fc0", "#8a6ff0", "#62c457", "#ff8a3c", "#4db6ff", "#fff3d6"].forEach((c, n) => { for (let i = n; i < 360; i += 9) this.goods.setColorAt(i, this.tint.set(c)); });

    this.portal = new Group();
    ["#fff3d6", "#f2b632", "#e8604c", "#8a6ff0", "#2fb7b0"].forEach((c, i) => { const ring = new Mesh(new TorusGeometry(0.5 + i * 0.34, 0.13, 6, 8), new MeshBasicMaterial({ color: c, toneMapped: false })); this.portal.add(ring); });
    this.portal.visible = false; this.root.add(this.portal);
    this.board = new Kit(2).soft(1.5, 0.16, 2.3, 0, 0, 0, "#f2b632", 0.08).soft(1.1, 0.12, 1.8, 0, 0.09, 0, "#ffd766", 0.05).soft(0.3, 0.2, 0.7, -0.5, -0.1, 0.9, "#e8604c", 0.06).soft(0.3, 0.2, 0.7, 0.5, -0.1, 0.9, "#e8604c", 0.06).build({ ink: true });
    this.board.visible = false; this.root.add(this.board);
    this.cart = new Group(); this.cart.add(makeCart()); this.cart.visible = false; this.root.add(this.cart);
    this.beast = this.storm = makeBeast(); this.beast.root.visible = false; this.root.add(this.beast.root);
    for (let i = 0; i < 5; i++) { const m = new Mesh(new RingGeometry(0.55, 0.8, 20), new MeshBasicMaterial({ color: "#ff4f4f", transparent: true, opacity: 0.85, side: DoubleSide, toneMapped: false, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.visible = false; this.root.add(m); this.marks.push(m); }
    this.root.visible = false; scene.add(this.root);
  }

  // ---------- Piezas reutilizables ----------
  private model(id: string): Obj {
    let base = this.models.get(id);
    if (!base) { base = id === "shelf" ? makeShelf() : id === "bolt" ? new Kit(2).soft(0.8, 1, 0.12, 0, 0, 0, "#fffaf0", 0.04).soft(0.8, 0.2, 0.14, 0, 0.38, 0, "#e8322c", 0.03).soft(0.5, 0.08, 0.15, 0, 0.1, 0, "#8b97a3", 0.02).soft(0.5, 0.08, 0.15, 0, -0.08, 0, "#8b97a3", 0.02).soft(0.3, 0.12, 0.15, 0.14, -0.32, 0, "#e8322c", 0.02).build({ ink: true }) : itemMesh(id); this.models.set(id, base); }
    return base.clone();
  }
  private word(text: string, color: string, back = ""): Obj {
    const key = text + color + back;
    let material = this.words.get(key);
    if (!material) {
      const c = document.createElement("canvas"), g = c.getContext("2d")!, font = "800 64px system-ui, sans-serif";
      g.font = font; c.width = Math.ceil(g.measureText(text).width) + 56; c.height = 100;
      g.font = font; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
      if (back) { g.fillStyle = "#1d1410"; g.beginPath(); g.roundRect(0, 0, c.width, 100, 50); g.fill(); g.fillStyle = back; g.beginPath(); g.roundRect(7, 7, c.width - 14, 86, 43); g.fill(); }
      else { g.lineWidth = 16; g.strokeStyle = "#1d1410"; g.strokeText(text, c.width / 2, 52); }
      g.fillStyle = color; g.fillText(text, c.width / 2, 52);
      const map: Obj = new CanvasTexture(c); map.colorSpace = SRGBColorSpace;
      material = new SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }); material.userData.wide = c.width / c.height; this.words.set(key, material);
    }
    const sprite = new Sprite(material); sprite.renderOrder = 9; sprite.userData.wide = material.userData.wide;
    return sprite;
  }
  say(text: string, color: string, at: Obj) { const sprite = this.word(text, color); this.root.add(sprite); this.texts.push({ sprite, t: 0, at: at.clone() }); }
  burst(at: Obj, n: number, colors: string[], power = 6, size = 0.16, heavy = 1) {
    for (let i = 0; i < (this.reduced ? Math.ceil(n / 3) : n); i++) {
      const index = this.dot, d = this.dots[index]; this.dot = (this.dot + 1) % this.dots.length;
      d.p.copy(at); d.v.set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize().multiplyScalar(power * (0.4 + Math.random() * 0.8));
      d.life = d.max = 0.45 + Math.random() * 0.55; d.size = size * (0.6 + Math.random()); d.spin = Math.random() * 6; d.heavy = heavy;
      this.bits.setColorAt(index, this.tint.set(colors[i % colors.length]));
    }
    this.bits.instanceColor.needsUpdate = true;
  }
  wave(at: Obj, color: string, size = 3, flat = false) {
    let ring = this.rings.find((r) => r.t >= r.time);
    if (!ring) { if (this.rings.length > 11) return; ring = { mesh: new Mesh(new RingGeometry(0.82, 1, 28), new MeshBasicMaterial({ transparent: true, side: DoubleSide, depthWrite: false, toneMapped: false })), t: 1, time: 1, size }; this.root.add(ring.mesh); this.rings.push(ring); }
    ring.t = 0; ring.time = 0.5; ring.size = size; ring.mesh.material.color.set(color); ring.mesh.position.copy(at); ring.mesh.userData.flat = flat;
  }
  private place(o: Obj, x: number, y: number, z: number) { if (this.track) this.path.place(o, x, y, z); else if (this.air) { o.position.set(x, SKY + y, z); o.quaternion.identity(); } else { o.position.set(x, GROUND + y, Z + z); o.quaternion.identity(); } }
  private spot(x: number, y: number, z: number) { this.place(this.spare, x, y, z); return this.spare.position.clone(); }

  /** Dos retos corren por una vía; los demás pasan en la sala, salvo la escalada. */
  private get track() { return this.setup.kind === "tunnel" || this.setup.kind === "carts"; }
  private get air() { return ["climb", "serve", "plan", "stack", "swing", "guard", "magic", "spread", "surf", "beam", "water", "bridge", "field"].includes(this.setup.kind); }
  /** En la fábrica y en el plan el avatar se para un paso atrás para no tapar lo que mira. */
  private get back() { return this.setup.kind === "belt" ? 1.1 : this.setup.kind === "plan" || this.setup.kind === "magic" ? 2.4 : 0; }
  private get hall() { return !this.track && !this.air; }
  /** Partículas para la montaña rusa, sin nada de los retos a la vista. */
  open() { this.root.visible = true; for (const m of [this.tube, this.goods, this.streaks, this.dashes, this.coins]) m.count = 0; }
  stopShow() { this.root.visible = false; this.dots.forEach((d) => { d.life = 0; }); this.rings.forEach((r) => { r.t = r.time; r.mesh.visible = false; }); }

  // ---------- Vida de un reto ----------
  start(setup: ArcadeSetup, cast: Actor[], active: number): Promise<PlayResult> {
    this.setup = setup; this.path = new Path(this.reduced); this.stage = "in"; this.t = 0; this.slow = this.shake = this.punch = this.told = this.beat = this.count = 0;
    this.play = makePlay(setup.kind, { vault: setup.vault, cost: setup.cost, mode: setup.mode, calm: this.reduced, rng: Math.random });
    this.root.visible = true; this.beastSize = 0; this.beast.root.visible = false; this.portal.visible = false; this.tubeBase = -1;
    const tunnel = !this.hall, hero = cast[active], seats = [[-6.4, 1.5, 0.9], [6.5, 1.3, -0.9], [6.5, -1.4, -0.9]];
    cast.forEach((a, i) => { a.root.visible = !tunnel || i === active; if (i !== active) { const [x, z, turn] = seats[(i > active ? i - 1 : i) % 3]; a.root.position.set(x, GROUND, z); a.root.rotation.y = turn; a.cheer = 99; } });
    hero.shadow.visible = !tunnel; this.board.visible = setup.kind === "tunnel"; this.cart.visible = setup.kind === "carts"; this.goods.count = tunnel && setup.kind !== "tunnel" ? 360 : 0;
    while (this.cart.children.length > 1) this.cart.remove(this.cart.children[1]); this.carried = 0;
    this.tube.visible = tunnel; this.dashes.visible = setup.kind === "tunnel"; this.streaks.visible = this.track;
    this.tube.count = tunnel ? RINGS * SIDES : 0;
    if (tunnel) { this.savedFog = this.scene.fog; const back = { carts: "#ffb58a", climb: "#2b7f9c", serve: "#8adbe6", plan: "#9fe3ee", stack: "#ffb27d", swing: "#ff9d7a", guard: "#141b3d", spread: "#ffc48a", surf: "#9fe3ee", beam: "#16234a", water: "#bfe9e4", bridge: "#ffc9b8", field: "#aee0ef", magic: "#2a1038" }[setup.kind as string] ?? "#1b1440"; this.scene.fog = ["stack", "swing", "guard", "magic", "spread", "surf", "beam", "water", "bridge", "field"].includes(setup.kind) ? new Fog(back, 34, 100) : setup.kind === "climb" ? new Fog(back, 13, 34) : new Fog(back, setup.kind === "serve" || setup.kind === "plan" ? 26 : 34, setup.kind === "serve" || setup.kind === "plan" ? 90 : 118); this.scene.background = new Color(back); }
    // Desfile de antojos: productos girando por la sala durante la lluvia.
    if (setup.kind === "rain") this.parade = wants.filter((w) => setup.mode !== "kids" || !w.teens).flatMap((w) => [w.id, w.id]).map((id) => { const m = this.model(id); this.root.add(m); return m; });
    // Escalón de salida de la montaña de precios.
    if (setup.kind === "climb") { const m = this.model("shelf"); m.position.set(0, SKY, 0); this.root.add(m); this.parade = [m]; }
    if (setup.kind === "magic" && !this.stageSet) { this.stageSet = makeTheatre(); this.stageSet.position.set(0, SKY, 0); this.boxes = magic.spots.map(() => { const b = { ...makeMagicBox(), item: "" }; this.stageSet.add(b.box); return b; }); this.root.add(this.stageSet); }
    if (this.stageSet) this.stageSet.visible = setup.kind === "magic";
    if (setup.kind === "boss") { const tag = this.word(setup.title, "#1d1410", "#ffcc33"); tag.name = "tag"; tag.scale.set(0.62 * tag.userData.wide, 0.62, 1); this.beast.root.add(tag); tag.position.set(0, 2.35, 0.4); }
    if (setup.kind === "belt" && !this.rig) { this.rig = makeBelts(); this.rig.group.position.set(0, GROUND, Z); this.root.add(this.rig.group); }
    if (setup.kind === "serve" && !this.counter) { this.counter = makeCounter(); this.counter.position.set(0, SKY, 0); this.root.add(this.counter); }
    if (setup.kind === "plan" && !this.jars) { this.jars = makeJars(); this.jars.group.position.set(0, SKY, 0); this.root.add(this.jars.group); }
    if (this.play instanceof BankPlay || this.play instanceof LookoutPlay || this.play instanceof GardenPlay) {
      const self = this; this.pen ??= { sky: SKY, still: this.reduced, get clock() { return self.clock; }, blocks: this.tube, goods: this.goods, coins: this.coins, bright: this.dashes, one: this.spare, tint: this.tint, scene: this.scene, sign: (...a) => this.sign(...a), label: (id) => this.setup.label(id), burst: (...a) => this.burst(...a) };
      this.goods.count = this.dashes.count = 0; this.dashes.visible = true;
    }
    if (this.play instanceof BankPlay) { if (!this.bankShow) { this.bankShow = new BankShow(); this.root.add(this.bankShow.root); } this.bankShow.start(this.play); } else if (this.bankShow) this.bankShow.root.visible = false;
    if (this.play instanceof LookoutPlay) { if (!this.viewShow) { this.viewShow = new LookoutShow(); this.root.add(this.viewShow.root); } this.viewShow.start(this.play); } else if (this.viewShow) this.viewShow.root.visible = false;
    if (this.play instanceof GardenPlay) { if (!this.gardenShow) { this.gardenShow = new GardenShow(); this.root.add(this.gardenShow.root); } this.gardenShow.start(this.play); } else if (this.gardenShow) this.gardenShow.root.visible = false;
    if (["tunnel", "belt", "magic"].includes(setup.kind)) { for (let i = 0; i < 90; i++) this.dashes.setColorAt(i, this.tint.set(["#5ff0e0", "#ffd766", "#5ff0e0"][i % 3])); this.dashes.instanceColor.needsUpdate = true; }
    if (this.rig) this.rig.group.visible = setup.kind === "belt"; if (this.counter) this.counter.visible = setup.kind === "serve"; if (this.jars) this.jars.group.visible = setup.kind === "plan"; this.gloom = 0;
    if (setup.kind === "belt") this.dashes.visible = true; if (setup.kind === "plan") this.streaks.visible = true;
    this.sound.whoosh();
    return new Promise((done) => { this.done = done; });
  }
  act() { if (this.stage === "live") this.play?.act(); }
  nudge(side: number) { if (this.stage === "live") this.play?.nudge(side); }
  skip() { if (this.play && this.stage !== "out") this.close(this.play.skip()); }
  /** Corta sin resultado: el jugador salió o empezó otra partida. */
  stop() { if (this.play) this.close(null); }
  private close(result: PlayResult | null) {
    const done = this.done; this.done = null; this.play = null; this.root.visible = false; this.portal.visible = this.board.visible = this.cart.visible = this.beast.root.visible = false;
    this.shown.forEach((m) => m.removeFromParent()); this.shown.clear(); this.parade.forEach((m) => m.removeFromParent()); this.parade = [];
    this.texts.forEach((w) => w.sprite.removeFromParent()); this.texts = []; this.signs.forEach((m) => m?.removeFromParent()); this.signs = [null, null, null, null]; this.signText = ["", "", "", ""]; this.flying.forEach((f) => f.mesh?.removeFromParent()); this.flying = [];
    this.beast.root.getObjectByName("tag")?.removeFromParent(); this.marks.forEach((m) => { m.visible = false; }); this.dots.forEach((d) => { d.life = 0; }); this.rings.forEach((r) => { r.t = r.time; r.mesh.visible = false; });
    if (this.savedFog) { this.scene.fog = this.savedFog; this.scene.background = null; this.savedFog = null; }
    this.sound.rush(0);
    if (result) done?.(result);
  }

  /** Venta de juguetes: vuelan a la bóveda y se vuelven monedas. */
  toys(from: number, to: number, bags = false) {
    this.open(); for (const m of [this.rig?.group, this.counter, this.jars?.group, this.bankShow?.root, this.viewShow?.root, this.gardenShow?.root, this.stageSet]) if (m) m.visible = false; this.setup = { ...this.setup, kind: "rain" };
    const ids = wants.filter((w) => !w.teens).map((w) => w.id);
    for (let i = 0; i < 8; i++) { const mesh = this.model(bags ? "saco" : ids[i % ids.length]); mesh.visible = false; this.root.add(mesh); this.flying.push({ from: this.spot(i % 2 ? 6 : -6, 1 + (i % 3), 2), t: -i * 0.16, time: 0.8, coin: false, mesh, end: () => { const at = this.bank.clone(); this.burst(at, 16, party, 5); this.wave(at, "#f2b632", 2.4); this.sound.coin(i); this.vault.setCoins(Math.round(mix(from, to, (i + 1) / 8) / 2)); } }); }
  }

  step(raw: number, hero: Actor) {
    this.clock += raw;
    this.slow = Math.max(0, this.slow - raw); this.shake = Math.max(0, this.shake - raw * 1.8); this.punch = Math.max(0, this.punch - raw * 3);
    const dt = raw * (this.slow > 0 && !this.reduced ? 0.28 : 1), play = this.play;
    this.effects(dt);
    if (!play) return;
    this.t += raw;
    if (this.stage === "in") this.enter(play, hero, raw);
    else if (this.stage === "live") {
      for (const e of play.step(dt * pace[this.setup.mode])) this.react(e, play);
      this.pose(play, hero, dt);
      if (this.hall && !this.flying.some((f) => f.coin)) this.vault.setCoins(Math.min(30, Math.round(play.vault / 2)));
      this.sound.groove(raw, this.track ? 1.15 : play.kind === "climb" ? 1.08 : play.kind === "boss" && play.stage === 0 ? 1.3 : 1);
      if (play.done) { this.stage = "out"; this.t = 0; this.sound.good(); this.sound.whoosh(); }
    } else this.leave(play, hero);
    if (!this.play) return;
    this.things(play, dt); if (play.kind === "tunnel") this.tunnel(play, dt); if (play.kind === "carts") this.aisle(play); if (play.kind === "climb") this.well(play as MarketPlay); if (play.kind === "belt") this.factory(play, dt); if (play.kind === "serve") this.fair(); if (play.kind === "plan") this.garden(play as WorkPlay, dt); if (play.kind === "magic") this.theatre(play as MarketPlay, dt); if (play instanceof BankPlay) this.bankShow!.draw(play, this.pen!, dt); if (play instanceof LookoutPlay) this.viewShow!.draw(play, this.pen!, dt); if (play instanceof GardenPlay) this.gardenShow!.draw(play, this.pen!, dt); if (play.kind === "boss") this.monster(play, dt);
    if (play.kind === "rain") this.parade.forEach((m, i) => { const a = this.clock * 0.7 + (i / this.parade.length) * Math.PI * 2; m.position.set(Math.cos(a) * 5.4, room.floor + 3.5 + Math.sin(this.clock * 2 + i) * 0.25, -1.6 + Math.sin(a) * 1.8); m.rotation.set(0, this.clock * 1.6 + i, Math.sin(this.clock * 2 + i) * 0.2); m.scale.setScalar(0.42 * pop(this.t * 1.2 - i * 0.1 + (this.stage === "in" ? 0 : 9))); });
    if (this.clock - this.told > 0.08) { this.told = this.clock; this.onInfo({ time: play.kind === "bridge" ? playTime.bridge * ((play as GardenPlay).act5 === "choose" ? (play as GardenPlay).left / (play as GardenPlay).think : 1) : play.kind === "spread" ? playTime.spread * ((play as LookoutPlay).act4 === "fill" ? (play as LookoutPlay).left / ((play as LookoutPlay).round ? nests.think : nests.first) : 1) : play instanceof MarketPlay && play.kind !== "carts" ? playTime[play.kind] * (play.kind === "climb" ? play.hop ? 1 : play.left / play.think : play.act3 === "pick" ? play.left / magic.think : 1) : Math.max(0, playTime[play.kind] - play.time), vault: play.vault, combo: play.combo, hp: play.hp, stage: play.stage, live: this.stage === "live", ...(play instanceof MarketPlay && { need: play.need, got: [...play.got], level: play.kind === "magic" ? play.round + 1 : play.level, levels: play.kind === "magic" ? magic.rounds : play.levels, act3: play.act3 }), ...(play.kind === "belt" && { capped: play.fixed, now: (play as WorkPlay).ready }), ...(play instanceof BankPlay && { years: play.years, paid: play.at, trips: play.trips, now: ["suelta", "salta"].includes(play.cue) }), ...(play instanceof LookoutPlay && { round: play.round + 1, safe: play.fixed, held: play.held, docked: play.docked, repelled: play.repelled, now: ["lanza", "fuera"].includes(play.cue) }), ...(play instanceof GardenPlay && { round: play.round + 1, levels: span.rounds, big: play.ripe, monthly: play.plank, months: play.months, price: play.price, seeds: play.seeds, planted: play.planted, now: ["riega", "pon"].includes(play.cue) }) }); }
  }

  // Entrada: un portal escupe al avatar, cae con onda expansiva y cuenta 3, 2, 1.
  private enter(play: Play, hero: Actor, dt: number) {
    const k = this.t / INTRO, fall = clamp((this.t - 0.35) / 0.75), tunnel = this.track;
    if (this.air) { play.y = 0; this.pose(play, hero, 0); hero.root.position.y += this.reduced ? 0 : (1 - fall * fall) * 7; hero.root.rotateY((1 - ease(this.t / 1.2)) * 9); if (fall >= 1 && this.beat === 0) { this.beat = 1; const at = play instanceof BankPlay || play instanceof LookoutPlay || play instanceof GardenPlay ? hero.root.position.clone() : this.spot(0, 0.1, 0); this.burst(at, 40, party, 8); this.wave(at, "#f2b632", 5, true); this.shake = 0.6; this.sound.boom(); } }
    else if (tunnel) { play.s += 9 * dt * clamp(this.t); this.pose(play, hero, dt); hero.root.rotateY((1 - ease(this.t / 1.2)) * 9); }
    else {
      hero.root.position.set(0, GROUND + (this.reduced ? 0 : (1 - fall * fall) * 4.2), Z + this.back); hero.root.rotation.set(0, (this.reduced ? 1 : ease(fall)) * Math.PI * (play.kind === "boss" ? 5 : 4) , 0);
      hero.root.scale.setScalar(0.2 + 0.8 * pop(this.t * 1.4)); hero.legL.rotation.x = -0.5; hero.legR.rotation.x = 0.4; hero.armL.rotation.set(-2.6, 0, -0.5); hero.armR.rotation.set(-2.6, 0, 0.5);
      this.portal.visible = this.t < 1.25; this.portal.position.set(0, GROUND + 4.3, Z); this.portal.rotation.set(Math.PI / 2, 0, 0);
      this.portal.children.forEach((r: Obj, i: number) => { r.rotation.z = this.clock * (i % 2 ? 5 : -4); r.scale.setScalar(Math.max(0.001, pop(this.t * 2 - i * 0.12) * (1 - ease((this.t - 0.8) / 0.4)))); });
      if (fall >= 1 && this.beat === 0) { this.beat = 1; const at = this.spot(0, 0.1, 0); this.burst(at, 40, party, 8); this.wave(at, "#f2b632", 5, true); this.wave(at, "#fff3d6", 3, true); this.shake = 0.6; this.sound.boom(); }
    }
    if (play.kind === "boss" && this.t > 0.9 && !this.beast.root.visible) {
      this.beast.root.visible = true; this.shake = 1; this.slow = 0.3; this.sound.roar();
      for (const y of [1, 2.2]) this.burst(this.spot(-1.9, y, -6.4), 46, ["#8fb0ba", "#6a5bc0", "#ffcc33", "#50616e"], 11, 0.32);
      this.wave(this.spot(-1.9, 2, -6), "#ffcc33", 6);
    }
    if (play.kind === "rain") this.vault.door.rotation.y = -1.95 + (1 - ease(this.t / 1.4)) * 1.95;
    const tick = Math.floor((this.t - 1.2) / 0.45);
    if (tick >= this.count && this.count < 3) { this.count += 1; this.sound.note(520, 0, 0.12, "square", 0.05); }
    if (k >= 1) { this.stage = "live"; this.t = 9; this.yaw = hero.root.rotation.y; this.sound.go(); this.punch = 1; play.aim = play.x; hero.root.scale.setScalar(1); this.portal.visible = false; }
  }

  // Salida: el avatar gira y se lo traga el portal.
  private leave(play: Play, hero: Actor) {
    const k = clamp(this.t / OUTRO), deep = this.track ? play.s : 0, high = play.kind === "climb" ? play.y : play.kind === "stack" ? (play as BankPlay).lift : play.kind === "swing" ? (play as BankPlay).py - 1.75 : play.kind === "surf" ? this.viewShow!.rise(play as LookoutPlay) : 0, wide = play.kind === "swing" ? (play as BankPlay).px : play.x, at = this.spot(wide, 1.1 + high, play instanceof GardenPlay && play.kind === "field" ? play.pz : deep);
    if (!this.portal.visible) { this.portal.visible = true; this.burst(at, 60, party, 9); this.wave(at, "#f2b632", 6); this.shown.forEach((m) => m.removeFromParent()); this.shown.clear(); play.things.length = 0; }
    this.place(this.portal, wide, 1.1 + high, this.track ? play.s + 1.4 : -1);
    this.portal.children.forEach((r: Obj, i: number) => { r.rotation.z = this.clock * (i % 2 ? 6 : -5); r.scale.setScalar(Math.max(0.001, pop(k * 2.4 - i * 0.1) * 1.25)); });
    hero.root.rotateY(0.3); hero.root.scale.setScalar(Math.max(0.001, 1 - ease((k - 0.3) / 0.7)));
    if (k >= 1) { const result = play.result(); hero.root.scale.setScalar(1); this.close(result); }
  }

  private pose(play: Play, hero: Actor, dt: number) {
    const run = Math.min(1, Math.abs(play.vx) / 5), air = play.y > 0.05, swing = Math.sin(this.clock * 15) * run * 0.9;
    if (play.kind === "tunnel") {
      this.path.place(hero.root, play.x, play.y + 0.42 + Math.sin(this.clock * 3) * 0.06, play.s); hero.root.rotateY(Math.PI); hero.root.rotateZ(play.vx * 0.045);
      this.path.place(this.board, play.x, Math.max(0.3, play.y * 0.9 + 0.3) + Math.sin(this.clock * 3) * 0.06, play.s); this.board.rotateZ(-play.vx * 0.05); this.board.rotateX(air ? play.vy * 0.05 : 0);
      hero.legL.rotation.x = -0.25; hero.legR.rotation.x = 0.35; hero.armL.rotation.set(air ? -2.6 : -0.4, 0, -1.1); hero.armR.rotation.set(air ? -2.6 : -0.4, 0, 1.1);
      if (Math.random() < dt * 50) this.burst(this.spot(play.x, 0.2, play.s - 1.3), 1, ["#ffd766", "#ff8a3c", "#5ff0e0"], 1.5, 0.2, 0);
      return;
    }
    if (play.kind === "carts") {
      const market = play as MarketPlay, bump = Math.sin(this.clock * 26) * 0.02;
      this.path.place(this.cart, play.x, play.y + 0.05 + bump, play.s + 0.5); this.cart.rotateY(Math.PI - play.vx * 0.03); this.cart.rotateX(air ? -play.vy * 0.03 : 0); this.cart.rotateZ(play.vx * 0.02);
      this.path.place(hero.root, play.x, play.y + 0.3 + bump, play.s - 0.35); hero.root.rotateY(Math.PI - play.vx * 0.03); hero.root.rotateZ(play.vx * 0.03);
      hero.legL.rotation.x = 0.5 + Math.sin(this.clock * 11) * 0.7; hero.legR.rotation.x = 0; hero.armL.rotation.set(-1.4, 0, -0.1); hero.armR.rotation.set(-1.4, 0, 0.1);
      // Lo comprado se ve dentro del carrito.
      while (this.carried < market.got.length) { const i = this.carried++, m = this.model(market.got[i]); m.position.set(i % 2 ? 0.36 : -0.36, 0.75 + (i >> 2) * 0.5, 0.15 + ((i >> 1) % 2) * 0.7); m.rotation.y = i; m.scale.setScalar(0.55); this.cart.add(m); }
      if (Math.random() < dt * 40) this.burst(this.spot(play.x + (Math.random() - 0.5) * 1.4, 0.15, play.s - 1), 1, ["#ffd766", "#fff3d6", "#ff8fc0"], 1.5, 0.16, 0);
      return;
    }
    if (play.kind === "climb") {
      // Espera de pie, de cara a los precios, y salta en arco al escalón escogido.
      const { hop } = play as MarketPlay, rise = play.vy > 0, squash = hop ? 0 : this.punch * 0.18 + Math.sin(this.clock * 3) * 0.015, face = hop ? Math.sign(hop.x - play.x) * 1.1 : Math.sin(this.clock * 1.6) * 0.5;
      hero.root.position.set(play.x, SKY + play.y, 0); hero.root.rotation.set(0, face, 0); hero.root.scale.set(1 + squash, 1 - squash, 1 + squash);
      hero.legL.rotation.x = hop ? rise ? 0.3 : -0.9 : 0; hero.legR.rotation.x = hop ? rise ? -0.3 : 0.7 : 0; hero.armL.rotation.set(hop ? rise ? -2.9 : -1.6 : -0.2, 0, -0.4); hero.armR.rotation.set(hop ? rise ? -2.9 : -1.6 : -0.2, 0, 0.4);
      if (hop && rise && Math.random() < dt * 40) this.burst(this.spot(play.x, play.y, 0), 1, party, 1.2, 0.16, 0);
      return;
    }
    if (play instanceof BankPlay) { this.bankShow!.pose(play, hero, this.pen!, this.punch); return; }
    if (play instanceof LookoutPlay) { this.viewShow!.pose(play, hero, this.pen!, this.punch); return; }
    if (play instanceof GardenPlay) { this.gardenShow!.pose(play, hero, this.pen!); return; }
    // Al jefe se le da la espalda a la cámara; en la lluvia corre de lado.
    const face = play.kind === "boss" && play.stage === 0 || play.kind === "belt" || play.kind === "serve" || play.kind === "plan" || play.kind === "magic" ? Math.PI : Math.sign(play.vx) * run * 1.25, turn = Math.atan2(Math.sin(face - this.yaw), Math.cos(face - this.yaw));
    this.yaw += turn * (dt ? Math.min(1, dt * 14) : 1); this.place(hero.root, play.x, play.y, this.back); hero.root.rotateY(this.yaw);
    hero.body.rotation.z = -play.vx * 0.012; hero.body.position.y = air ? 0 : Math.abs(swing) * 0.1;
    hero.legL.rotation.x = air ? -0.9 : swing; hero.legR.rotation.x = air ? 0.5 : -swing;
    const up = air || run < 0.1 && play.kind === "rain" ? -2.5 : null;
    hero.armL.rotation.set(up ?? -swing, 0, -0.35); hero.armR.rotation.set(play.firing || this.punch > 0.4 ? -2.2 : up ?? swing, 0, 0.35);
    hero.root.scale.set(1 + this.punch * 0.1, 1 - this.punch * 0.12, 1 + this.punch * 0.1);
  }

  private react(e: PlayEvent, play: Play) {
    const at = this.spot(e.x, e.y, e.z), s = this.sound;
    if (e.type === "coin") {
      this.burst(at, e.amount! > 1 ? 40 : 9, ["#ffd766", "#f2b632", "#fff3d6"], e.amount! > 1 ? 9 : 5); this.wave(at, "#ffd766", e.amount! > 1 ? 4 : 1.5); this.punch = 0.5; s.coin(Math.min(14, play.combo));
      this.say(`+$${e.amount}`, "#ffd766", at); if (e.amount! > 1) { this.slow = 0.35; this.shake = 0.35; s.good(); }
      if (this.hall) this.flying.push({ from: at, t: 0, time: 0.5, coin: true, end: () => { this.vault.setCoins(Math.min(30, Math.round(play.vault / 2))); } });
    } else if (e.type === "treat") { this.burst(at, 34, ["#ff8fc0", "#fff3d6", "#8a6ff0"], 8, 0.2); this.wave(at, "#ff5f9f", 3); this.say(cash(e.amount), "#ff8fa8", at); this.shake = 0.7; s.bad(); }
    else if (e.type === "fixed") { this.burst(at, 46, ["#5ff0e0", "#9fffd0", "#ffffff"], 10, 0.2); this.wave(at, "#5ff0e0", 4.5); this.wave(at, "#ffffff", 3); this.say(cash(e.amount), "#8dffcf", at); this.slow = play.kind === "tunnel" ? 0.22 : 0.1; this.punch = 0.8; s.good(); }
    else if (e.type === "missed") { this.say(cash(e.amount), "#ff6b5e", this.spot(play.x, 2.6, play.s)); this.burst(this.spot(play.x, 1.4, play.s), 18, ["#e8322c", "#50616e"], 6); this.shake = 0.8; s.bad(); }
    else if (e.type === "ouch") { this.say(cash(e.amount), "#ff6b5e", this.spot(e.x, 2.6, 0)); this.burst(at, 30, ["#fffaf0", "#e8322c", "#ffd766"], 8); this.shake = 0.9; this.punch = 1; s.bad(); }
    else if (e.type === "jump") { this.burst(at, 7, ["#fff3d6"], 3, 0.12); s.note(330, 0, 0.12, "sine", 0.07); s.note(520, 0.05, 0.12, "sine", 0.06); }
    else if (e.type === "land") { this.burst(at, e.amount ? 26 : 9, ["#fff3d6", "#d9c7a2"], e.amount ? 8 : 3.5, 0.13); this.wave(at, "#fff3d6", e.amount ? 3 : 1.6, true); if (e.amount) { this.shake = 0.5; s.boom(); } }
    else if (e.type === "throw") { this.punch = 0.5; s.note(700, 0, 0.08, "square", 0.04); }
    else if (e.type === "empty") { this.say("✕", "#ff8fa8", this.spot(e.x, 2.6, 0)); s.note(150, 0, 0.1, "square", 0.04); }
    else if (e.type === "hit") { this.beastHurt = 1; this.burst(at, 24, ["#ffd766", "#6a5bc0", "#a58cff"], 8, 0.22); this.wave(at, "#ffcc33", 2.6); this.shake = 0.3; s.note(140, 0, 0.2, "square", 0.07); s.coin(4); }
    else if (e.type === "spawn" && play.kind === "rain") this.burst(at, 5, party, 3, 0.12);
    else if (e.type === "wave") { this.shake = 0.8; this.punch = 1; s.boom(); for (const x of [-4.5, 0, 4.5]) this.burst(this.spot(x, 4, -2), 22, e.amount === 2 ? ["#ffd766", "#fff3d6"] : ["#ff8fc0", "#8a6ff0"], 8, 0.2); if (e.amount === 2) this.vault.door.rotation.y = -1.95; }
    else if (e.type === "list") { this.slow = 0.8; this.shake = 0.5; this.burst(at, 90, party, 13, 0.26); this.wave(at, "#8dffcf", 8); s.good(); s.whoosh(); }
    else if (e.type === "stumble") { this.say(cash(e.amount), "#ff8fa8", at); this.burst(at, 30, ["#c98a4b", "#ffd766", "#b8763a"], 9, 0.24); this.shake = 0.9; s.boom(); }
    else if (e.type === "bargain") { this.punch = 1; this.say(`${this.setup.label("ahorras")} +$${e.amount}`, "#8dffcf", this.spot(e.x * 0.5, e.y - 0.9, 1.8)); this.burst(at, 24, ["#8dffcf", "#ffd766", "#ffffff"], 8, 0.18); this.wave(at, "#8dffcf", 3.4, true); s.coin(Math.min(14, play.combo + 2)); }
    else if (e.type === "timeup") { this.say(`${this.setup.label("sintiempo")}${e.amount ? ` −$${-e.amount}` : ""}`, "#ff8f80", this.spot(e.x * 0.4, e.y - 0.9, 1.8)); this.burst(at, 24, ["#e8322c", "#fffaf0"], 7, 0.2); this.shake = 0.6; s.bad(); }
    else if (e.type === "dear") { this.say(`${this.setup.label("caro")}${e.amount ? ` −$${-e.amount}` : ""}`, "#ff8f80", this.spot(e.x * 0.4, e.y - 0.9, 1.8)); this.burst(at, 24, ["#e8322c", "#fffaf0"], 7, 0.2); this.shake = 0.6; s.bad(); }
    else if (e.type === "peek") { this.wave(at, "#ffd766", 6); this.punch = 0.5; s.good(); }
    else if (e.type === "lids") { for (const x of magic.spots) this.burst(this.spot(x, 2.6, magic.z), 16, ["#ffd766", "#ff5f9f", "#ffffff"], 6, 0.18); this.shake = 0.35; s.boom(); s.note(180, 0, 0.2, "square", 0.06); }
    else if (e.type === "swap") { this.burst(at, 8, ["#c79bff", "#ffd766"], 4, 0.14); s.whoosh(); s.note(300 + play.time * 9, 0, 0.12, "triangle", 0.07); }
    else if (e.type === "pickit") { this.punch = 0.7; s.go(); }
    else if (e.type === "found") { this.burst(at, 80, party, 12, 0.26); this.wave(at, "#8dffcf", 6); this.say(`✓ +$${e.amount}`, "#8dffcf", this.spot(e.x, 3.4, magic.z + 1)); this.slow = 0.12; s.good(); s.coin(Math.min(14, play.combo + 3)); }
    else if (e.type === "fooled") { this.burst(at, 40, ["#e8322c", "#ff5f9f", "#50616e"], 9, 0.24); this.say(cash(e.amount), "#ff6b5e", this.spot(e.x, 3.4, magic.z + 1)); this.shake = 0.7; s.boom(); s.bad(); }
    else if (e.type === "seal") { const best = e.item === "perfect"; this.hits[belts.indexOf(e.x)] = 1; this.burst(at, best ? 26 : 12, best ? ["#7dffd0", "#ffe14d", "#ffffff"] : ["#ffe14d", "#ffffff"], best ? 9 : 5, 0.18); this.wave(at, best ? "#7dffd0" : "#ffe14d", best ? 3.4 : 2); this.say(`+$${e.amount}${best ? " ★" : ""}`, best ? "#8dffcf" : "#ffd766", at); this.shake = 0.18; this.punch = 0.7; s.note(120, 0, 0.12, "square", 0.09); s.coin(Math.min(14, play.combo)); this.flying.push({ from: at, t: 0, time: 0.6, coin: true, end: () => {} }); }
    else if (e.type === "spoil") { this.hits[belts.indexOf(e.x)] = 1; this.burst(at, 40, ["#a8c46a", "#8b97a3", "#ff3f4f"], 9, 0.24); this.say(cash(e.amount), "#ff6b5e", at); this.shake = 0.9; s.boom(); s.bad(); }
    else if (e.type === "whiff") { if (play.kind === "belt") this.hits[belts.indexOf(e.x)] = 1; s.note(150, 0, 0.09, "square", 0.05); }
    else if (e.type === "slip") { this.burst(at, 12, ["#ffe14d", "#fff8d8"], 5); s.note(210, 0, 0.16, "sine", 0.07); }
    else if (e.type === "sold") { const up = this.spot(e.x, 1.4, e.z); this.burst(up, 28, ["#ffe14d", "#8dffcf", "#ffffff"], 8, 0.2); this.wave(up, "#8dffcf", 3); this.say(`$${shop.price} − $${shop.drink} = +$${e.amount}`, "#8dffcf", up); this.punch = 0.4;
      // Las monedas del cliente vuelan hasta el avatar.
      for (let i = 0; i < 3; i++) this.flying.push({ from: up.clone(), t: -i * 0.12, time: 0.55, coin: true, to: () => this.spot(play.x, 1.3, 0), end: () => s.coin(4 + i) });
      s.coin(Math.min(14, play.combo + 2)); }
    else if (e.type === "unpaid") { const up = this.spot(e.x, 1.4, e.z); this.burst(up, 26, ["#ff3f7f", "#50616e"], 7, 0.2); this.say(cash(e.amount), "#ff8fa8", up); this.shake = 0.6; s.bad(); }
    else if (e.type === "dodge") { this.say("✓", "#8dffcf", this.spot(e.x, 2, -1.4)); s.note(520, 0, 0.1, "sine", 0.06); }
    else if (e.type === "angry") { const up = this.spot(e.x, 1.6, -1.4); this.burst(up, 26, ["#fff3d6", "#c9d3da"], 5, 0.18); this.say(this.setup.label("sefue"), "#ffe58a", up); s.note(180, 0, 0.24, "sawtooth", 0.06); }
    else if (e.type === "waste") { s.note(160, 0, 0.12, "square", 0.04); if (play.kind === "serve") this.say(cash(e.amount), "#ff8fa8", this.spot(e.x, 1.6, -5)); }
    else if (e.type === "paid") { this.burst(at, 34, ["#8dffcf", "#ffd766", "#ffffff"], 10, 0.22); this.wave(at, "#8dffcf", 4); this.say(cash(e.amount), "#8dffcf", at); this.slow = 0.08; s.good(); }
    else if (e.type === "late") { this.burst(at, 24, ["#e8322c", "#fffaf0"], 9, 0.22); this.say(cash(e.amount), "#ff6b5e", at); this.shake = 0.8; s.bad(); }
    else if (e.type === "gloom") { this.shake = 0.8; this.say(this.setup.label("malmes"), "#ff8fa8", V(0, SKY + 4.4, 0)); this.slow = 0.4; s.roar(); }
    else if (e.type === "pump") { const to = this.spot(jars[0].x, 3.4, -1.6); this.burst(at, 10, ["#2fb7b0", "#ffd766"], 5, 0.18); this.burst(to, 12, ["#ffd766", "#ffffff"], 5, 0.18); this.say("✓", "#8dffcf", to); s.coin(6); }
    else if (e.type === "rush") { this.burst(at, 16, ["#ff6b5e", "#ffd766"], 6, 0.18); this.say(cash(e.amount), "#ff6b5e", at); s.note(200, 0, 0.18, "sawtooth", 0.05); }
    else if (e.type === "grow") { this.burst(at, 18, ["#62c457", "#ffd766"], 6, 0.2); this.say(`+$1 ${this.setup.label("crece")}`, "#b6ff9a", at); s.coin(10); }
    else if (e.type === "sun") { this.shake = 0.6; this.slow = 0.6; for (const x of [-4, 0, 4]) this.burst(V(x, SKY + 4, -1), 40, party, 12, 0.28); this.wave(V(0, SKY + 3, -1), "#ffd766", 10); s.good(); s.whoosh(); }
    else if (e.type === "release") { this.punch = 0.6; s.note(420, 0, 0.1, "sine", 0.07); s.whoosh(); }
    else if (e.type === "stack") { this.burst(at, 30, ["#8dffcf", "#ffd766", "#ffffff"], 8, 0.18); this.wave(at, "#8dffcf", 5, true); this.say(`${this.setup.label("exacto")} +$${e.amount}`, "#8dffcf", this.spot(e.x, e.y + 0.6, 1.4)); s.coin(Math.min(14, play.combo + 3)); s.note(110, 0, 0.12, "sine", 0.12); }
    else if (e.type === "slice") { this.burst(at, 16, ["#e8604c", "#fff3d6"], 6, 0.2); this.wave(at, "#fff3d6", 3.6, true); this.say(`+$${e.amount}`, "#ffd766", this.spot(e.x, e.y + 0.6, 1.4)); this.shake = 0.35; s.note(140, 0, 0.14, "square", 0.06); s.coin(1); }
    else if (e.type === "topple") { this.burst(at, 34, ["#e8322c", "#50616e", "#fff3d6"], 9, 0.24); this.shake = 0.6; s.boom(); }
    else if (e.type === "year") { this.slow = 0.35; this.shake = 0.4; this.burst(at, 90, ["#ffd766", "#fff0a8", "#8dffcf"], 13, 0.26); this.wave(at, "#ffd766", 9, true); this.say(`+$${e.amount} ${this.setup.label("intereses")}`, "#ffe58a", this.spot(0, e.y - 0.8, 2)); s.good(); s.whoosh(); }
    else if (e.type === "ontime") { this.burst(at, 44, ["#8dffcf", "#ffd766", "#ffffff"], 10, 0.22); this.wave(at, "#8dffcf", 4.6); this.say(`${this.setup.label("atiempo")} +$${e.amount}`, "#8dffcf", at); this.punch = 0.6; s.whoosh(); s.coin(Math.min(14, play.combo + 2)); }
    else if (e.type === "tardy") { this.burst(at, 18, ["#ff9a3d", "#fff3d6"], 7, 0.2); this.say(`${this.setup.label("tarde")} +$${e.amount}`, "#ffb25e", at); s.whoosh(); s.note(220, 0, 0.16, "square", 0.05); }
    else if (e.type === "fee") { this.say(this.setup.label("tarde"), "#ffb25e", at); s.note(220, 0, 0.16, "square", 0.05); }
    else if (e.type === "fallen") { this.say(this.setup.label("espera"), "#ffe58a", at); this.burst(at, 14, ["#fff3d6", "#ffd766"], 5, 0.18); this.shake = 0.25; s.note(500, 0, 0.5, "sine", 0.08); }
    else if (e.type === "grab") { this.burst(at, 10, ["#ffd766", "#ffffff"], 4, 0.14); s.note(620, 0, 0.08, "square", 0.04); }
    else if (e.type === "debtfree") { this.slow = 0.7; this.shake = 0.6; this.burst(at, 130, party, 14, 0.3); this.wave(at, "#ffd766", 9); this.say(`${this.setup.label("bicitua")} +$${e.amount}`, "#8dffcf", at); s.boom(); s.good(); }
    else if (e.type === "bag") { this.burst(at, 12, ["#ffd766", "#d9a465"], 5, 0.16); s.coin(2); }
    else if (e.type === "deposit") { this.burst(at, 50, ["#ffd766", "#8dffcf", "#ffffff"], 10, 0.22); this.wave(at, "#8dffcf", 4.6); this.say(`+$${e.amount}`, "#8dffcf", at); this.punch = 0.5; s.good(); s.coin(Math.min(14, play.combo + 4)); }
    else if (e.type === "interest") { this.burst(at, 26, ["#ffd766", "#fff0a8"], 7, 0.18); this.say(`+$${e.amount} ${this.setup.label("intereses")}`, "#ffe58a", at); s.coin(10); }
    else if (e.type === "seen") { this.burst(at, 44, ["#e8322c", "#ffe06a", "#ffffff"], 10, 0.22); this.wave(at, "#ff6b5e", 5); this.say(this.setup.label("tevieron"), "#ff8fa8", at); this.shake = 0.9; this.slow = 0.2; s.boom(); s.bad(); }
    else if (e.type === "dawn") { this.slow = 0.5; this.shake = 0.5; this.burst(at, 120, ["#ffd766", "#fff0a8", "#8dffcf"], 14, 0.28); this.wave(at, "#ffd766", 10); s.good(); s.whoosh(); }
    else if (e.type === "toss") { this.punch = 0.6; s.note(420 + play.combo * 40, 0, 0.12, "sine", 0.08); s.whoosh(); }
    else if (e.type === "nest") { this.burst(at, 8, ["#fff6e0", "#f2b632"], 3, 0.14); s.note(660, 0, 0.09, "triangle", 0.07); }
    else if (e.type === "cloud") { s.roar(); this.shake = 0.3; }
    else if (e.type === "strike") { this.viewShow!.strike(); this.shake = 1; this.slow = 0.25; this.burst(at, 46, ["#ffe14d", "#fff6e0", "#ffffff"], 10, 0.24); this.wave(at, "#ffe14d", 6); s.boom(); if (Number(e.item) > 3) s.bad(); }
    else if (e.type === "hatch") { this.burst(at, 34, ["#ffd766", "#8dffcf", "#fff6e0"], 9, 0.22); this.wave(at, "#8dffcf", 4); this.say(`${this.setup.label("asalvo")} +$${e.amount}`, "#8dffcf", at); s.good(); s.coin(8); }
    else if (e.type === "refill") s.note(520, 0, 0.12, "triangle", 0.07);
    else if (e.type === "news") { this.shake = 0.35; s.note(880, 0, 0.12, "square", 0.06); s.note(660, 0.13, 0.16, "square", 0.06); }
    else if (e.type === "wipeout") { const p = this.spot(0, this.viewShow!.rise(play as LookoutPlay) + 0.6, 0.4); this.burst(p, 70, ["#bff3ff", "#ffffff", "#2f9fb0"], 10, 0.3); this.wave(p, "#bff3ff", 5); this.say(`${this.setup.label("alagua")}${e.amount ? ` −$${-e.amount}` : ""}`, "#ff8f80", this.spot(0, 5.1, 1)); this.shake = 0.8; s.boom(); s.bad(); }
    else if (e.type === "held") { const p = this.spot(0, this.viewShow!.rise(play as LookoutPlay) + 1.2, 0.4); this.burst(p, 50, ["#8dffcf", "#ffd766", "#ffffff"], 10, 0.24); this.wave(p, "#8dffcf", 5); this.say(`${this.setup.label("aguantaste")} +$${e.amount}`, "#8dffcf", this.spot(0, 5.1, 1)); this.punch = 0.6; s.good(); s.coin(9); }
    else if (e.type === "turn") s.note(300, 0, 0.08, "square", 0.04);
    else if (e.type === "horn") { this.viewShow!.horn(); this.punch = 0.6; s.note(150, 0, 0.5, "sawtooth", 0.08); s.note(112, 0.04, 0.5, "sawtooth", 0.07); }
    else if (e.type === "dock") { this.burst(at, 40, ["#8dffcf", "#ffd766", "#ffffff"], 9, 0.22); this.wave(at, "#8dffcf", 4.4); this.say(`${this.setup.label("puerto")} +$${e.amount}`, "#8dffcf", at); s.good(); s.coin(8); }
    else if (e.type === "repel") { this.burst(at, 50, ["#ff8a5a", "#ffd766", "#ffffff"], 11, 0.24); this.wave(at, "#ffd766", 5); this.say(`${this.setup.label("espantada")} +$${e.amount}`, "#ffe58a", this.spot(e.x * 0.7, 3.4, e.z)); this.shake = 0.4; s.good(); s.coin(6); }
    else if (e.type === "shoo") { this.say(`${this.setup.label("erahonesto")}${e.amount ? ` −$${-e.amount}` : ""}`, "#ff8f80", this.spot(e.x * 0.7, 3.4, e.z)); s.bad(); }
    else if (e.type === "scammed") { this.burst(at, 50, ["#e8322c", "#1d1410", "#ffd766"], 10, 0.26); this.wave(at, "#ff6b5e", 5); this.say(`${this.setup.label("estafado")}${e.amount ? ` −$${-e.amount}` : ""}`, "#ff8f80", this.spot(e.x * 0.7, 3, e.z)); this.shake = 0.9; s.boom(); s.bad(); }
    else if (e.type === "lost") { this.burst(at, 10, ["#a9d8ff"], 4, 0.16); s.note(240, 0, 0.3, "sine", 0.05); }
    else if (e.type === "splash") { this.gardenShow!.pour(); s.note(700, 0, 0.1, "sine", 0.07); s.note(520, 0.06, 0.14, "sine", 0.06); }
    else if (e.type === "sprout") { this.burst(at, 22, ["#86c66b", "#ffd766", "#ffffff"], 6, 0.18); this.wave(at, "#8dffcf", 3); if (play.kind === "water") this.say(this.setup.label("creceelarbol"), "#b6ff9a", at); s.note(520, 0, 0.14, "triangle", 0.07); s.note(780, 0.08, 0.16, "triangle", 0.06); }
    else if (e.type === "ripe") { this.burst(at, 28, ["#e8604c", "#ffd766", "#ffffff"], 8, 0.2); this.wave(at, "#ffd766", 3.4); this.say(`+$${e.amount}`, "#ffd766", at); this.punch = 0.4; s.coin(Math.min(14, play.combo)); }
    else if (e.type === "wither") { this.burst(at, 18, ["#b98d62", "#8a5a34"], 5, 0.18); this.say(`${this.setup.label("seseco")}${e.amount ? ` −$${-e.amount}` : ""}`, "#ff8f80", at); s.bad(); }
    else if (e.type === "dial") s.note(360 + (play as GardenPlay).plank * 50, 0, 0.08, "square", 0.05);
    else if (e.type === "plank") { this.burst(at, 12, ["#d9a05b", "#fff3d6"], 5, 0.16); this.shake = 0.25; s.note(140, 0, 0.12, "square", 0.08); s.coin(3); }
    else if (e.type === "meet") { this.burst(at, 90, party, 12, 0.26); this.wave(at, "#8dffcf", 7); this.say(`${this.setup.label("justo")} +$${e.amount}`, "#8dffcf", V(0, SKY + 2.4, 1)); this.punch = 0.8; s.good(); s.coin(9); }
    else if (e.type === "over") { this.burst(at, 40, ["#ffd766", "#8dffcf"], 9, 0.22); this.wave(at, "#ffd766", 5); this.say(`${this.setup.label("sobro")} +$${e.amount}`, "#ffe58a", V(0, SKY + 2.4, 1)); s.good(); }
    else if (e.type === "short") { this.burst(at, 30, ["#ffffff", "#ffeadf"], 7, 0.24); this.say(`${this.setup.label("falto")}${e.amount ? ` −$${-e.amount}` : ""}`, "#ff8f80", V(0, SKY + 2.4, 1)); this.shake = 0.5; s.bad(); }
    else if (e.type === "plant") { this.burst(at, 40, ["#8a5a34", "#86c66b", "#ffd766"], 8, 0.2); this.wave(at, "#8dffcf", 4, true); this.say(this.setup.label("sembraste"), "#8dffcf", at); s.go(); }
    else if (e.type === "goat") { this.burst(at, 40, ["#fffaf0", "#e8604c", "#ffd766"], 9, 0.22); this.say(`${this.setup.label("antojo")}${e.amount ? ` −$${-e.amount}` : ""}`, "#ff8f80", at); this.shake = 0.8; s.boom(); s.bad(); }
    else if (e.type === "win") { this.slow = 1; this.shake = 1; this.burst(at, 130, [...party, "#6a5bc0"], 14, 0.34); this.wave(at, "#ffcc33", 9); this.wave(at, "#ffffff", 6); s.boom(); s.good(); }
    else if (e.type === "away") { this.shake = 0.8; s.roar(); }
  }

  // ---------- Dibujo por cuadro ----------
  private things(play: Play, dt: number) {
    let coins = 0, mark = 0;
    const put = (o: Obj, size: number) => { o.scale.setScalar(size); o.updateMatrix(); if (coins < 140) this.coins.setMatrixAt(coins++, o.matrix); };
    const seen = new Set<number>();
    for (const t of play instanceof BankPlay || play instanceof LookoutPlay || play instanceof GardenPlay ? [] : play.things) {
      const far = this.track ? t.z - play.s : 0;
      if (play instanceof MarketPlay && t.kind === "step" && (t.level! > play.level + 1 || t.y < play.y - 9)) continue;
      if (far > 100 || far < -8) continue;
      const born = this.track ? pop((100 - far) / 26) : play.kind === "climb" ? 1 : Math.min(1, 0.4 + t.age * 4), fade = t.fly && t.age - t.fly > 1.4 ? Math.abs(Math.sin(t.age * 14)) * 0.4 + 0.6 : 1;
      if (t.kind === "coin" || t.kind === "big" || t.kind === "shot") { this.place(this.spare, t.x, t.y, t.z); this.spare.rotateY(this.clock * (t.kind === "shot" ? 16 : 4) + t.id); put(this.spare, (t.kind === "big" ? 2.7 + Math.sin(this.clock * 8) * 0.2 : t.kind === "shot" ? 1.5 : 1.35) * born * fade); if (t.kind === "big" && Math.random() < dt * 24) this.burst(this.spare.position, 1, ["#ffffff", "#ffd766"], 2, 0.12, 0); continue; }
      if (far < -1.5) continue;
      seen.add(t.id);
      let m = this.shown.get(t.id);
      if (!m) {
        m = new Group(); const body = this.model(t.kind === "step" ? "shelf" : t.kind === "block" ? "block" : t.kind === "bolt" ? "bolt" : t.item!); m.add(body);
        if (t.kind === "step") this.dress(m, t);
        const note = t.kind === "guest" ? t.trick ? [this.setup.label(t.trick), "#ffffff", "#ff3f7f"] : [this.setup.label("paga"), "#1d1410", "#8dffcf"] : t.kind === "bill" ? [`${this.setup.label(t.item!)} $${t.price}`, "#1d1410", "#ffe58a"] : t.item === "rota" ? [`✕ ${this.setup.label("rotabotella")}`, "#ffffff", "#e8322c"] : null;
        if (note) { const tag = this.word(note[0], note[1], note[2]), size = t.kind === "guest" ? 0.62 : t.item === "rota" ? 0.8 : 0.56; tag.position.y = t.kind === "guest" ? 1.75 : 1.2; tag.scale.set(size * tag.userData.wide, size, 1); m.add(tag); }
        // En el túnel cada objeto lleva su nombre: a esa velocidad se decide leyendo o reconociendo la forma.
        if (this.track && t.item) { const tag = this.word(`${play.kind === "carts" && t.urgent ? "✓ " : ""}${this.setup.label(t.item)}`, "#1d1410", play.kind === "carts" && t.urgent ? "#8dffcf" : "#fffaf0"); tag.name = "tag"; tag.position.y = t.x === 0 ? 2.05 : 1.4; tag.scale.set(0.46 * tag.userData.wide, 0.46, 1); m.add(tag); }
        this.root.add(m); this.shown.set(t.id, m);
      }
      this.place(m, t.x, t.y + (this.track ? 0.25 + Math.sin(this.clock * 4 + t.id) * 0.12 : 0.2), t.z);
      const tag = m.getObjectByName("tag"); if (tag) tag.visible = far < 46;
      if (t.kind === "step") { m.userData.t = (m.userData.t ?? 0) + dt; const grow = pop(m.userData.t * 1.9 - (t.x > 0 ? 0.12 : 0)); m.position.set(t.x, SKY + t.y + (t.paid ? 0 : Math.sin(this.clock * 2.2 + t.id) * 0.05), 0); m.scale.setScalar(Math.max(0.001, grow)); m.children[1].rotation.y = Math.sin(this.clock * 1.6 + t.id) * 0.5; if (t.paid) for (const c of m.children) if (c.name === "price") c.visible = false; continue; }
      if (t.kind === "block") { this.place(m, t.x, t.y, t.z); m.scale.setScalar(Math.max(0.001, born)); continue; }
      if (t.kind === "bottle") {
        if (t.paid && m.children.length < 2) m.add(this.model("tapa"));
        this.place(m, t.x, t.y + 0.2, t.z); m.scale.setScalar((t.item === "rota" ? 0.66 : 0.78) * born * (t.paid ? 1.08 : 1)); m.rotation.z = t.item === "rota" ? 0.5 + Math.sin(this.clock * 9 + t.id) * 0.1 : Math.sin(this.clock * 9 + t.id) * 0.04; if (m.children[1]?.isSprite) m.children[1].material.rotation = 0; continue;
      }
      if (t.kind === "guest") {
        // Al caminar da saltitos; en el mostrador espera quieto, apenas respirando.
        const waiting = t.wait && !t.paid, hop = waiting ? 0 : Math.abs(Math.sin(this.clock * 7 + t.id)) * 0.16, sway = waiting || t.away ? 0 : Math.sin(this.clock * 7 + t.id) * 0.1, bye = t.paid ? clamp((t.age - 0.15) / 0.4) : 0;
        this.place(m, t.x, t.y + (t.away ? 0 : hop) + 0.05, t.z); m.children[0].rotation.set(0, t.away ? Math.PI * clamp(t.age / 0.25) : t.paid ? this.clock * 9 : sway, sway);
        // Solo el primero de la fila muestra su letrero: así no se tapan.
        m.children[1].visible = !t.paid && !play.things.some((o) => o.kind === "guest" && !o.paid && !o.gone && o.x === t.x && o.z > t.z);
        m.scale.set(1, 1, 1).multiplyScalar(Math.max(0.001, 1.35 * pop((t.z + 17.4) / 2.5 + (t.paid ? 1 : 0)) * (1 - bye))); if (waiting) m.scale.y *= 1 + Math.sin(this.clock * 2.4 + t.id) * 0.012; continue;
      }
      if (t.kind === "drink") { this.place(m, t.x, t.y + 0.1, t.z); m.children[0].rotation.set(0, this.clock * 12, 0.15); m.scale.setScalar(0.6); continue; }
      if (t.kind === "bill") { this.place(m, t.x, t.y + 0.2, t.z); m.children[0].rotation.set(0, Math.sin(this.clock * 2 + t.id) * 0.25, t.from ? this.clock * 5 : 0); m.scale.setScalar(1.1 + Math.sin(this.clock * 6 + t.id) * 0.03); continue; }
      const body = m.children[0], wild = t.kind === "bolt";
      body.rotation.set(wild ? this.clock * 7 : 0, wild ? this.clock * 5 : Math.sin(this.clock * 2.4 + t.id) * 0.5 + (play.kind === "rain" ? this.clock * 2 : 0), Math.sin(this.clock * 3 + t.id) * 0.16);
      m.scale.setScalar(Math.max(0.001, (this.track ? 1.45 : wild ? 1 : 0.92) * born * fade * (1 + Math.sin(this.clock * 7 + t.id) * 0.035)));
      if (wild && mark < this.marks.length) { const ring = this.marks[mark++]; ring.visible = true; ring.position.set(t.to!, GROUND + 0.12, Z); ring.scale.setScalar(1.7 - clamp(t.age / t.fly!) * 0.8); }
    }
    this.shown.forEach((m, id) => { if (!seen.has(id)) { m.removeFromParent(); this.shown.delete(id); } });
    for (; mark < this.marks.length; mark++) this.marks[mark].visible = false;
    for (const f of this.flying) if (f.coin) { const k = clamp(f.t / f.time); this.spare.position.lerpVectors(f.from, f.to?.() ?? this.bank, k * k); this.spare.position.y += Math.sin(k * Math.PI) * 1.2; this.spare.quaternion.identity(); this.spare.rotateY(k * 14); put(this.spare, 1.2 - k * 0.5); }
    this.coins.count = coins; this.coins.instanceMatrix.needsUpdate = true;
  }

  /** Producto con su precio en grande y, a veces, un cartel de oferta que no siempre dice la verdad. */
  private dress(m: Obj, t: Thing) {
    const item = this.model(t.item!); item.position.set(0, 0.62, -0.5); item.scale.setScalar(0.85); m.add(item);
    const price = this.word(t.units ? `$${t.price} ÷ ${t.units}` : `$${t.price}`, "#1d1410", "#ffe58a"), tall = t.units ? 1.05 : 1.45; price.name = "price"; price.position.set(0, -0.62, 1); price.scale.set(tall * price.userData.wide, tall, 1); m.add(price);
    if (t.sale) { const sale = this.word(this.setup.sale, "#ffffff", "#ff3f7f"); sale.name = "price"; sale.position.set(0.7, 1.45, 0.6); sale.scale.set(0.55 * sale.userData.wide, 0.55, 1); m.add(sale); }
  }

  // Pasillo del mercado: estantes a los lados, productos que saltan al pasar y arcos de luz.
  private aisle(play: Play) {
    const base = Math.floor(play.s / GAP) - 3, color = this.tint, m = this.matrix, one = this.spare;
    if (base !== this.tubeBase) {
      this.tubeBase = base;
      for (let r = 0; r < RINGS; r++) for (let i = 0; i < SIDES; i++) { const n = base + r; color.set(i < 8 ? (i % 4 === 0 ? "#2f6f73" : "#f7f0df") : i < 12 ? ((n + i) % 2 ? "#f4e3bd" : "#5fb3a5") : n % 4 === 0 ? "#ffcc33" : "#e8604c"); this.tube.setColorAt(r * SIDES + i, color); }
      this.tube.instanceColor.needsUpdate = true;
    }
    let good = 0;
    for (let r = 0; r < RINGS; r++) {
      const n = base + r, s = n * GAP, ahead = s - play.s, far = this.reduced ? 0 : clamp((ahead - 50) / 66), wide = 5.5 + far * far * 16;
      for (let i = 0; i < SIDES; i++) {
        const side = i % 8 < 4 ? -1 : 1, tier = i % 4;
        // 0-7 repisas, 8-11 piso, 12-13 arco del techo.
        if (i < 8) { this.path.place(one, side * wide, [0.1, 1.7, 3.3, 4.9][tier] - 0.2, s); one.scale.set(0.9, tier ? 0.2 : 0.7, 1.22); }
        else if (i < 12) { this.path.place(one, -4.05 + (i - 8) * 2.7, -0.75 - far * far * 12, s); one.scale.set(1, 0.7, 1.19); }
        else { this.path.place(one, (i - 12.5) * 5, 7.2 + far * far * 14, s); one.rotateZ((i - 12.5) * -0.36); one.scale.set(n % 4 === 0 ? 2 : 0.001, 0.6, 0.3); }
        one.updateMatrix(); this.tube.setMatrixAt(r * SIDES + i, one.matrix);
      }
      for (let i = 0; i < 12; i++) {
        const side = i < 6 ? -1 : 1, tier = i % 3, hop = this.reduced ? 0 : Math.max(0, Math.sin(this.clock * 5 + n * 2.1 + i * 1.7)) * 0.22, tall = 0.8 + ((n * 3 + i) % 3) * 0.2;
        this.path.place(one, side * (wide - 0.55), [0.35, 1.72, 3.32][tier] + tall / 2 - 0.2 + hop + (tier ? 0 : 0.12), s + (i % 6 < 3 ? -1 : 1)); one.rotateY(n + i); one.scale.set(0.95, tall, 0.95); one.updateMatrix(); this.goods.setMatrixAt(((((n * 12 + i) % 360) + 360) % 360), one.matrix); good++;
      }
    }
    one.scale.setScalar(1); this.goods.count = good; this.tube.instanceMatrix.needsUpdate = this.goods.instanceMatrix.needsUpdate = true;
    this.streaks.count = this.reduced ? 0 : 30;
    for (let i = 0; i < this.streaks.count; i++) { const s = play.s + 60 - ((this.clock * (34 + (i % 5) * 7) + i * 13) % 66); this.path.place(one, (i % 2 ? 1 : -1) * (3.9 + (i % 3) * 0.3), 1 + (i % 7) * 0.8, s); one.updateMatrix(); this.streaks.setMatrixAt(i, one.matrix); }
    this.streaks.instanceMatrix.needsUpdate = true;
    this.sound.rush(this.stage === "live" ? play.speed * 0.8 : 8);
  }

  // Pozo de estantes que gira alrededor de la escalada.
  private well(play: MarketPlay) {
    // En los dos primeros escalones un letrero señala cuál es el más bajo; solo a los niños.
    const cheap = this.setup.mode === "kids" && play.level < steps.helped && !play.hop ? play.options.find((o) => o.urgent) : null;
    this.sign(3, cheap ? `${cheap.x < 0 ? "◀" : "▶"} ${this.setup.label("este")}` : "", "#8dffcf", (cheap?.x ?? 0) * 0.72, (cheap?.y ?? 0) + 2.2 + Math.abs(Math.sin(this.clock * 4)) * 0.14, 0.9, 0.62);
    const step = 1.9, base = Math.floor(play.y / step) - 11, color = this.tint, one = this.spare;
    if (base !== this.tubeBase) {
      this.tubeBase = base;
      for (let r = 0; r < RINGS; r++) for (let i = 0; i < SIDES; i++) { const n = base + r; color.set(n % 5 === 0 ? "#c98a4b" : ["#2a7488", "#2d5f8c", "#40509a"][((n % 3) + 3) % 3]); if ((n + i) % 2) color.multiplyScalar(0.8); this.tube.setColorAt(r * SIDES + i, color); }
      this.tube.instanceColor.needsUpdate = true;
    }
    const turn = this.reduced ? 0 : this.clock * 0.1;
    for (let r = 0; r < RINGS; r++) {
      const n = base + r, y = SKY + n * step;
      for (let i = 0; i < SIDES; i++) {
        const a = (i / SIDES) * Math.PI * 2 + turn * (n % 2 ? 1 : -1) + n * 0.16, radius = 12.5;
        one.position.set(Math.cos(a) * radius, y, Math.sin(a) * radius - 3); one.rotation.set(0, -a, 0); one.scale.set(0.8, 0.34, 1.4); if (one.position.z > 3) one.scale.setScalar(0.001); one.updateMatrix(); this.tube.setMatrixAt(r * SIDES + i, one.matrix);
        if (i < 12) { const hop = this.reduced ? 0 : Math.max(0, Math.sin(this.clock * 4 + n + i * 2)) * 0.2; one.position.y += 0.65 + hop; one.rotation.y += i; one.scale.set(1, 0.85, 1); if (one.position.z > 3) one.scale.setScalar(0.001); one.updateMatrix(); this.goods.setMatrixAt((((n * 12 + i) % 360) + 360) % 360, one.matrix); }
      }
    }
    one.scale.setScalar(1); one.rotation.set(0, 0, 0); this.goods.count = 360; this.tube.instanceMatrix.needsUpdate = this.goods.instanceMatrix.needsUpdate = true;
    if (!this.reduced && Math.random() < 0.25) this.burst(V((Math.random() - 0.5) * 9, SKY + play.y + 8, -1 - Math.random() * 3), 1, party, 0.5, 0.2, 0.25);
  }

  // Bandas que avanzan y sellos que golpean.
  private factory(play: Play, dt: number) {
    const one = this.spare; let n = 0;
    for (const x of belts) for (let i = 0; i < 12; i++) { const z = -5.9 + ((i * 0.46 + play.time * play.speed) % 5.5); one.position.set(x, GROUND + 0.6, Z + z); one.quaternion.identity(); one.scale.set(4.6, 0.6, 0.05); one.updateMatrix(); this.dashes.setMatrixAt(n++, one.matrix); }
    one.scale.setScalar(1); this.dashes.count = n; this.dashes.instanceMatrix.needsUpdate = true;
    const mine = belts.reduce((a, b) => Math.abs(b - play.x) < Math.abs(a - play.x) ? b : a);
    this.rig!.heads.forEach((head, i) => { this.hits[i] = Math.max(0, this.hits[i] - dt * 5); head.position.y = 2.4 - Math.sin(Math.min(1, this.hits[i]) * Math.PI) * 0.75 + (belts[i] === mine ? Math.sin(this.clock * 8) * 0.05 : 0.15); head.scale.setScalar(belts[i] === mine ? 1.15 : 0.85); });
    // Las primeras botellas llevan el aviso de la tecla justo encima.
    const now = play.fixed < 5 && (play as WorkPlay).ready; this.sign(0, now ? this.setup.label("tapa") : "", "#8dffcf", mine, GROUND - SKY + 2.2, Z - 0.6, 0.5 + Math.abs(Math.sin(this.clock * 9)) * 0.06);
    if (!this.reduced && Math.random() < dt * 14) this.burst(V((Math.random() - 0.5) * 7, room.floor + 2.5, -4.4), 2, ["#ffffff", "#d7f4ff"], 1.6, 0.3, -0.3);
  }

  // Feria: puestos a los lados, público que salta, globos y una rueda gigante al fondo.
  private fair() {
    const one = this.spare, c = this.clock, still = this.reduced, color = this.tint; let n = 0, g = 0;
    const paint = this.tubeBase !== 1, put = (x: number, y: number, z: number, w: number, h: number, d: number, hue: string, roll = 0) => { one.position.set(x, SKY + y, z); one.rotation.set(0, 0, roll); one.scale.set(w / 2.7, h / 0.9, d / 3.7); one.updateMatrix(); if (paint) this.tube.setColorAt(n, color.set(hue)); this.tube.setMatrixAt(n++, one.matrix); };
    for (let r = 0; r < 12; r++) for (let i = 0; i < 4; i++) put(-3.9 + i * 2.6, -0.45, 3 - r * 2.4, 2.5, 0.9, 2.34, (r + i) % 2 ? "#ffe0a3" : "#ffc978");
    put(0, -0.7, -10, 60, 0.9, 40, "#7fcf7a");
    for (let r = 0; r < 7; r++) for (const side of [-1, 1]) { const z = -1 - r * 4, hue = ["#e8604c", "#8a6ff0", "#2fb7b0", "#ff8fc0"][(r + (side > 0 ? 2 : 0)) % 4]; put(side * 7.6, 0.6, z, 2.4, 1.2, 3, hue); put(side * 8.8, 1.6, z, 0.3, 3.4, 3, "#fff3d6"); for (let i = 0; i < 3; i++) put(side * 7.5, 3.4, z - 1 + i, 2.9, 0.22, 1, i % 2 ? "#fffaf0" : hue, side * 0.25); }
    const turn = still ? 0 : c * 0.25;
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2 + turn; put(Math.cos(a) * 9, 10 + Math.sin(a) * 9, -34, 2.6, 0.4, 0.6, "#fffaf0", a + Math.PI / 2); }
    for (let i = 0; i < 6; i++) put(0, 10, -34, 18, 0.24, 0.4, "#ffd766", (i / 6) * Math.PI + turn);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + turn; put(Math.cos(a) * 9, 9 + Math.sin(a) * 9, -33.4, 1.7, 1.5, 1.4, party[i % 5]); }
    for (const x of [-1, 1]) put(x * 3.4, 4.6, -34.6, 0.8, 11.5, 0.8, "#e8604c", x * 0.32);
    this.tube.count = n; this.tubeBase = 1;
    for (let i = 0; i < 90; i++) { const side = i % 2 ? 1 : -1, hop = still ? 0 : Math.max(0, Math.sin(c * 6 + i * 1.9)) * 0.5; one.position.set(side * (5.7 + (i % 3) * 0.24), SKY + 0.42 + hop, -1.6 - (i >> 1) * 0.62); one.rotation.set(0, i, 0); one.scale.set(0.5, 0.86, 0.46); one.updateMatrix(); this.goods.setMatrixAt(g++, one.matrix); }
    for (let i = 0; i < 26; i++) { const y = still ? 5 + (i % 9) : 3 + ((c * 1.4 + i * 1.7) % 15); one.position.set(((i * 5.3) % 24) - 12 + Math.sin(c + i) * 0.5, SKY + y, -9 - (i % 7) * 2.6); one.rotation.set(0, c + i, 0.78); one.scale.setScalar(0.62); one.updateMatrix(); this.goods.setMatrixAt(g++, one.matrix); }
    one.scale.setScalar(1); one.rotation.set(0, 0, 0); this.goods.count = g; if (paint) this.tube.instanceColor.needsUpdate = true; this.tube.instanceMatrix.needsUpdate = this.goods.instanceMatrix.needsUpdate = true;
  }

  /** Rótulo fijo que cambia de texto sin crear uno nuevo en cada cuadro. */
  private sign(i: number, text: string, back: string, x: number, y: number, z: number, size: number) {
    if (this.signText[i] !== text + back) { this.signs[i]?.removeFromParent(); this.signText[i] = text + back; const m = this.signs[i] = text ? this.word(text, "#1d1410", back) : null; if (m) this.root.add(m); }
    const m = this.signs[i]; if (m) { m.position.set(x, SKY + y, z); m.scale.set(size * m.userData.wide, size, 1); }
  }
  // El plan: monedas apiladas en cada frasco, un árbol que crece con la inversión y un cielo que se nubla cuando no entra dinero.
  private garden(play: WorkPlay, dt: number) {
    const one = this.spare, c = this.clock, still = this.reduced, bad = play.stage === 1, { spout, arrow } = this.jars!, color = this.tint;
    this.gloom += ((bad ? 1 : 0) - this.gloom) * Math.min(1, dt * 2.5);
    spout.position.x += (play.x - spout.position.x) * Math.min(1, dt * 16);
    // El dinero de cada frasco se ve y se cuenta: una moneda grande por cada $1.
    let coins = this.coins.count;
    jars.forEach((j, i) => { for (let n = 0; n < play.level[i] && coins < 140; n++) { one.position.set(j.x + Math.sin(n * 2.3) * 0.06, SKY + 0.42 + n * 0.215, -1.6); one.rotation.set(Math.PI / 2, 0, n); one.scale.set(2.3, 2.3, 1.5); one.updateMatrix(); this.coins.setMatrixAt(coins++, one.matrix); } });
    this.coins.count = coins; this.coins.instanceMatrix.needsUpdate = true;
    jars.forEach((j, i) => this.sign(i, `${this.setup.label(j.id)} $${play.level[i]}/${j.top}`, play.level[i] >= j.top ? "#8dffcf" : i === 0 && bad && play.level[0] < 3 ? "#ff9a8a" : "#fffaf0", j.x, 3.2, -0.3, 0.46));
    // En el mal mes una flecha muestra qué frasco puede pagar.
    const from = play.level[1] >= 2 ? 1 : play.level[2] >= 2 ? 2 : -1, help = bad && from > 0 && play.level[0] < 9, src = jars[Math.max(0, from)];
    arrow.visible = help; if (help) { arrow.position.set(src.x, 3.9 + Math.abs(Math.sin(c * 5)) * 0.4, -1.6); arrow.rotation.y = c * 2; }
    this.sign(3, help ? this.setup.label(from === 1 ? "usa" : "vende") : "", from === 1 ? "#8dffcf" : "#ffd08a", help ? src.x * 0.8 : 0, 5.3, -1.4, 0.5);
    // Jardín: praderas, colinas, nubes y el árbol de la inversión.
    let n = 0, g = 0;
    const paint = this.tubeBase !== 1, put = (x: number, y: number, z: number, w: number, h: number, d: number, hue: string) => { one.position.set(x, SKY + y, z); one.rotation.set(0, 0, 0); one.scale.set(w / 2.7, h / 0.9, d / 3.7); one.updateMatrix(); if (paint) this.tube.setColorAt(n, color.set(hue)); this.tube.setMatrixAt(n++, one.matrix); };
    for (let i = 0; i < 48; i++) put(((i % 8) - 3.5) * 5, -1.1, 11 - Math.floor(i / 8) * 5, 4.98, 1, 4.98, (i + (i >> 3)) % 2 ? "#8fd37a" : "#7cc56b");
    for (let i = 0; i < 26; i++) { const x = (i - 12.5) * 4.6, h = 1.4 + ((i * 7) % 5) * 0.7; put(x, h / 2 - 1.2, -17 - (i % 3) * 4, 6.5, h + (i % 3) * 1.1, 6, ["#6fbf7d", "#5aa972", "#86cf86"][i % 3]); }
    for (let i = 0; i < 22; i++) { const x = ((i * 7.3 + c * (still ? 0 : 0.5 + this.gloom * 2)) % 60) - 30, low = 11 - this.gloom * 2.4; put(x, low + (i % 4) * 1.3, -26 - (i % 5) * 1.6, 3.4 + (i % 3) * 1.4, 1.3, 2.4, "#ffffff"); }
    // Árbol detrás del frasco de inversión: más dinero, más hojas.
    const size = 1 + play.level[2] / 7; put(7, size - 0.6, -5, 0.5, size * 2.1 + 0.4, 0.5, "#8a5a34");
    for (let i = 0; i < 16; i++) { const a = i * 2.4, w = i < 3 + play.level[2] ? 1.1 * size * 0.52 : 0.001; put(7 + Math.cos(a) * size * 0.6, size * 1.75 + ((i * 5) % 7) * 0.13 * size, -5 + Math.sin(a) * size * 0.45, w, w, w, i % 4 === 1 ? "#ffd766" : i % 2 ? "#4fb35c" : "#6cc96b"); }
    this.tube.count = n; this.tubeBase = 1; if (paint) this.tube.instanceColor.needsUpdate = true; this.tube.instanceMatrix.needsUpdate = true;
    // Flores del jardín; en el mal mes se encogen.
    for (let i = 0; i < 110; i++) { const x = ((i * 3.7) % 34) - 17, z = -4.6 - ((i * 2.3) % 13); one.position.set(x, SKY - 0.35 + Math.sin(c * 2 + i) * 0.04, z); one.rotation.set(0, i, 0); one.scale.setScalar(0.34 * (1 - this.gloom * 0.5)); one.updateMatrix(); this.goods.setMatrixAt(g++, one.matrix); }
    this.goods.count = g; this.goods.instanceMatrix.needsUpdate = true;
    this.streaks.count = bad && !still ? 40 : 0;
    for (let i = 0; i < this.streaks.count; i++) { const y = 11 - ((c * (20 + (i % 5) * 3) + i * 3.7) % 13); one.position.set(((i * 4.7) % 24) - 12, SKY + y, -4 - (i % 6) * 1.2); one.rotation.set(Math.PI / 2, 0, 0); one.scale.set(0.8, 0.8, 0.22); one.updateMatrix(); this.streaks.setMatrixAt(i, one.matrix); }
    one.scale.setScalar(1); one.rotation.set(0, 0, 0); this.streaks.instanceMatrix.needsUpdate = true;
    this.scene.background.copy(color.set("#9fe3ee")).lerp(new Color("#64759a"), this.gloom); this.scene.fog.color.copy(this.scene.background);
    this.sound.rush(bad ? 8 : 0);
  }
  /** Viento alrededor del tren o del avión: da la sensación de velocidad. */
  wind(at: (s: number) => { p: Obj; t: Obj; up: Obj; right: Obj }, s: number, amount: number) {
    const count = this.reduced ? 0 : Math.round(46 * clamp(amount)), one = this.spare, m = this.matrix; this.streaks.visible = true; this.streaks.count = count;
    for (let i = 0; i < count; i++) {
      const a = i * 2.4, f = at(s + 46 - ((this.clock * (52 + (i % 5) * 9) + i * 13) % 56)), r = 5.4 + (i % 4) * 1.3;
      m.makeBasis(f.right.clone().negate(), f.up, f.t); one.position.copy(f.p).addScaledVector(f.right, Math.cos(a) * r).addScaledVector(f.up, 1 + Math.sin(a) * r); one.quaternion.setFromRotationMatrix(m); one.scale.set(1, 1, 0.8); one.updateMatrix(); this.streaks.setMatrixAt(i, one.matrix);
    }
    one.scale.setScalar(1); this.streaks.instanceMatrix.needsUpdate = true;
  }

  // Los bloques llegan volando y arman el túnel delante del jugador; detrás salen despedidos.
  private tunnel(play: Play, dt: number) {
    const base = Math.floor(play.s / GAP) - 3, color = this.tint, m = this.matrix;
    if (base !== this.tubeBase) {
      this.tubeBase = base;
      for (let r = 0; r < RINGS; r++) for (let i = 0; i < SIDES; i++) { const n = base + r; color.set(n % 6 === 0 ? "#f2b632" : ["#2f8f93", "#5a4da8", "#e8604c", "#3c6fd0"][Math.floor(n / 6 + 400) % 4]); if (n % 6 && (i + n) % 2) color.multiplyScalar(0.72); this.tube.setColorAt(r * SIDES + i, color); }
      this.tube.instanceColor.needsUpdate = true;
    }
    for (let r = 0; r < RINGS; r++) {
      const s = (base + r) * GAP, ahead = s - play.s, f = this.path.frame(s), far = this.reduced ? 0 : clamp((ahead - 48) / 70), near = this.reduced ? 0 : clamp((-ahead - 1) / 9);
      const spin = this.reduced ? 0 : (base + r) * 0.11 + this.clock * 0.12 * ((base + r) % 2 ? 1 : -1) + far * 2.4;
      for (let i = 0; i < SIDES; i++) {
        const a = (i / SIDES) * Math.PI * 2 + spin, radius = 6.6 + far * far * (18 + (i * 7) % 11) + near * near * 12 + Math.sin(this.clock * 3 + i * 1.7 + r) * 0.12, dir = f.right.clone().multiplyScalar(Math.cos(a)).addScaledVector(f.up, Math.sin(a));
        const side = f.t.clone().cross(dir).normalize();
        m.makeBasis(side, dir, side.clone().cross(dir)); m.scale(this.spare.scale.setScalar(1 - far * 0.6)); m.setPosition(f.p.clone().addScaledVector(dir, radius));
        this.tube.setMatrixAt(r * SIDES + i, m);
      }
    }
    this.tube.instanceMatrix.needsUpdate = true; this.spare.scale.setScalar(1);
    for (let i = 0; i < 90; i++) { const s = (Math.floor(play.s / 3.6) - 2 + Math.floor(i / 3)) * 3.6; this.path.place(this.spare, (i % 3 - 1) * 1.55 + (i % 3 - 1) * 1.55, -0.25, s); this.spare.updateMatrix(); this.dashes.setMatrixAt(i, this.spare.matrix); }
    this.dashes.count = 90; this.dashes.instanceMatrix.needsUpdate = true;
    this.streaks.count = this.reduced ? 0 : 46;
    for (let i = 0; i < this.streaks.count; i++) { const a = i * 2.4, s = play.s + 60 - ((this.clock * (34 + (i % 5) * 7) + i * 13) % 66); this.path.place(this.spare, Math.cos(a) * (3.6 + (i % 4) * 0.5), 2.4 + Math.sin(a) * (3.6 + (i % 3) * 0.5), s); this.spare.updateMatrix(); this.streaks.setMatrixAt(i, this.spare.matrix); }
    this.streaks.instanceMatrix.needsUpdate = true;
    this.sound.rush(this.stage === "live" ? play.speed * 0.8 : 9);
  }

  /** Magia de precios: tres cajas idénticas que se cruzan sobre la mesa; el precio de antes solo se ve al principio. */
  private theatre(play: MarketPlay, dt: number) {
    const c = this.clock, one = this.spare, still = this.reduced; let g = 0, n = 0;
    play.boxes.forEach((b, i) => {
      const m = this.boxes[i], shown = b.lid > 0.45;
      m.box.position.set(b.x, 0.82, b.z); m.box.rotation.y = play.act3 === "mix" && !still ? Math.sin((b.x + b.z) * 1.6) * 0.16 : 0;
      m.lid.position.y = 0.16 + b.lid * 2.5; m.lid.scale.setScalar(1 - b.lid * 0.42); m.lid.rotation.y = b.lid * Math.PI * 2 * (still ? 0 : 1); m.lid.position.z = -b.lid * 1.1;
      if (m.item !== b.item) { m.box.getObjectByName("item")?.removeFromParent(); const item = this.model(b.item); item.name = "item"; m.box.add(item); m.item = b.item; }
      const item = m.box.getObjectByName("item"); item.visible = b.lid > 0.08; item.position.set(0, 1.02, 0); item.scale.setScalar(0.95); item.rotation.y = Math.sin(c * 1.6 + i) * 0.5;
      // La primera vez se señala cuál es; al abrirlas siempre se ve cuál era.
      const best = b.best && (play.act3 === "open" || play.act3 === "peek" && !play.round && this.setup.mode === "kids"), text = !shown ? "?" : b.off && play.act3 === "peek" ? `$${b.full} −${b.off}%` : `$${b.price}`;
      this.sign(i, text, shown ? best ? "#8dffcf" : "#ffe58a" : "#ff8fc0", b.x, shown ? 0.8 : 1.7 + (still ? 0 : Math.abs(Math.sin(c * 6 + i)) * 0.06), b.z + (shown ? 1.9 : 0.9), shown ? b.off && play.act3 === "peek" ? 0.58 : 1.05 : 0.6);
      if (best) this.sign(3, this.setup.label("este"), "#8dffcf", b.x * 0.8, 3.9 + (still ? 0 : Math.abs(Math.sin(c * 5)) * 0.15), b.z, 0.62);
    });
    if (!play.boxes.some((b) => b.best) || play.act3 !== "open" && !(play.act3 === "peek" && !play.round && this.setup.mode === "kids")) this.sign(3, "", "", 0, 0, 0, 0);
    // Flecha de luces frente a la caja escogida.
    const pick = play.act3 === "pick"; for (let i = 0; i < 90; i++) { const a = i * 2.4, y = still ? (i % 12) * 0.7 + 1 : ((c * (0.5 + (i % 4) * 0.2) + i * 1.3) % 9) + 0.6; one.position.set(((i * 3.7) % 20) - 10, SKY + y, -4.4 + Math.sin(a) * 0.8); one.rotation.set(0, c + i, 0.78); one.scale.setScalar(0.13 + Math.sin(c * 3 + i) * 0.05); one.updateMatrix(); this.goods.setMatrixAt(g++, one.matrix); }
    this.goods.count = g; this.goods.instanceMatrix.needsUpdate = true;
    if (pick) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + c * 2; one.position.set(play.x + Math.cos(a) * 1.25, SKY + 0.86, magic.z + Math.sin(a) * 1.1); one.rotation.set(0, -a, 0); one.scale.set(2, 1.4, 0.12); one.updateMatrix(); this.dashes.setMatrixAt(n++, one.matrix); }
    this.dashes.visible = true; this.dashes.count = n; this.dashes.instanceMatrix.needsUpdate = true; one.scale.setScalar(1); one.rotation.set(0, 0, 0); this.tube.count = 0;
    if (dt && !still && Math.random() < dt * 8) this.burst(V((Math.random() - 0.5) * 12, SKY + 6, -3), 1, party, 1, 0.2, 0.3);
  }

  private monster(play: Play, dt: number) {
    const b = this.beast; if (!b.root.visible) return;
    const goal = play.stage === 0 ? 0.62 + 0.38 * (play.hp / Math.max(1, this.setup.cost)) : 0, c = this.clock;
    this.beastSize += (goal - this.beastSize) * Math.min(1, dt * (goal ? 5 : 9)); this.beastHurt = Math.max(0, this.beastHurt - dt * 4);
    if (play.stage && !play.won) b.root.position.y += dt * 9; else b.root.position.set(play.bossX + Math.sin(c * 40) * this.beastHurt * 0.14, GROUND + 2.35 + Math.sin(c * 2) * 0.2, Z - 4.6);
    b.root.scale.setScalar(Math.max(0.001, this.beastSize * (1 + this.beastHurt * 0.12))); b.body.rotation.set(-this.beastHurt * 0.35, Math.sin(c * 1.3) * 0.14, Math.sin(c * 1.7) * 0.06);
    b.puffs.forEach((p, i) => p.scale.setScalar(1 + Math.sin(c * 4 + i * 1.3) * 0.12));
    b.arms.forEach((a, i) => { a.position.y = -0.3 + Math.sin(c * 5 + i * Math.PI) * 0.45; a.position.z = 0.3 + Math.max(0, Math.sin(c * 5 + i * Math.PI)) * 0.5; });
    b.eyes.forEach((e, i) => { e.position.x = (i ? 0.62 : -0.62) + Math.max(-0.16, Math.min(0.16, (play.x - play.bossX) * 0.05)); });
    if (!this.reduced && Math.random() < dt * 9) this.burst(b.root.position, 2, ["#ffcc33", "#a58cff"], 4, 0.14, 0);
  }

  private effects(dt: number) {
    const m = this.matrix, one = V();
    let top = 0;
    this.dots.forEach((d, i) => {
      if (d.life <= 0) { m.makeScale(0, 0, 0); this.bits.setMatrixAt(i, m); return; }
      top = i + 1; d.life -= dt; d.v.y -= 11 * d.heavy * dt; d.v.multiplyScalar(Math.max(0, 1 - dt * 1.4)); d.p.addScaledVector(d.v, dt); d.spin += dt * 9;
      this.quat.setFromAxisAngle(one.set(0.5, 0.7, 0.5).normalize(), d.spin); m.compose(d.p, this.quat, V().setScalar(Math.max(0, d.size * Math.min(1, (d.life / d.max) * 1.8)))); this.bits.setMatrixAt(i, m);
    });
    this.bits.count = top; this.bits.instanceMatrix.needsUpdate = true;
    for (const r of this.rings) { r.t += dt; const k = r.t / r.time; r.mesh.visible = k < 1; if (k >= 1) continue; r.mesh.scale.setScalar(0.2 + ease(k) * r.size); r.mesh.material.opacity = (1 - k) * 0.9; if (r.mesh.userData.flat) r.mesh.rotation.set(-Math.PI / 2, 0, 0); else if (this.eye) r.mesh.quaternion.copy(this.eye.quaternion); }
    for (const w of [...this.texts]) { w.t += dt; const k = w.t / 0.95, size = 0.8 * pop(k * 3); w.sprite.position.copy(w.at); w.sprite.position.y += ease(k) * 1.5; if (this.play && this.track) w.sprite.position.z -= w.t * this.play.speed * 0.92; w.sprite.scale.set(size * w.sprite.userData.wide, size, 1).multiplyScalar(k > 0.7 ? Math.max(0.001, (1 - k) / 0.3) : 1); if (k >= 1) { w.sprite.removeFromParent(); this.texts.splice(this.texts.indexOf(w), 1); } }
    for (const f of [...this.flying]) {
      f.t += dt; const k = clamp(f.t / f.time);
      if (f.mesh) { f.mesh.visible = f.t > 0; f.mesh.position.lerpVectors(f.from, this.bank, k); f.mesh.position.y += Math.sin(k * Math.PI) * 1.8; f.mesh.rotation.set(k * 5, k * 8, 0); f.mesh.scale.setScalar(Math.max(0.001, 0.9 - k * 0.5)); }
      if (f.t >= f.time) { this.flying.splice(this.flying.indexOf(f), 1); f.mesh?.removeFromParent(); f.end(); }
    }
  }
  eye: Obj = null;
  /** Luces de espectáculo: cuánto queda de luz de día y el color de los focos. */
  mood(): { day: number; color: Obj } | null {
    if (this.play instanceof BankPlay) { const day = this.bankShow!.day(this.play); return day < 0.99 ? { day, color: this.tint.set("#ffd9a0") } : null; }
    if (this.play instanceof LookoutPlay) return { day: this.viewShow!.day(this.play), color: this.tint.set("#ffd9a0") };
    if (this.play instanceof GardenPlay) return null;
    if (!this.play || !this.hall) return null;
    if (this.setup.kind === "belt") return { day: 0.72, color: this.tint.set("#ffd08a") };
    const boss = this.setup.kind !== "rain", gold = boss ? this.play.stage === 1 && this.play.won : this.play.stage === 2;
    return { day: this.reduced ? 0.8 : gold ? 0.85 : boss ? 0.34 : 0.5, color: this.tint.set(gold ? "#ffc861" : boss ? "#9a7bff" : "#ff9fd0") };
  }

  /** Cámara de cada reto, con entrada en giro, temblor y golpe de zoom. */
  shot(aspect: number): Shot {
    const play = this.play!, tall = aspect < 1, inn = this.stage === "in" ? clamp(this.t / (INTRO * 0.8)) : 1, k = this.reduced ? 1 : ease(inn), kick = this.reduced ? 0 : this.shake * this.shake * 0.3, jolt = (n: number) => Math.sin(this.clock * (53 + n * 17)) * kick;
    let shot: Shot;
    if (play instanceof BankPlay) shot = this.bankShow!.shot(play, tall, k, SKY); else if (play instanceof LookoutPlay) shot = this.viewShow!.shot(play, tall, k, SKY); else if (play instanceof GardenPlay) shot = this.gardenShow!.shot(play, tall, aspect, k, SKY);
    else if (play.kind === "belt") {
      shot = { eye: V(mix(-3, play.x, k), GROUND + mix(2, 4.85, k), Z + mix(-2, tall ? 6 : 4.5, k)), look: V(play.x, GROUND + (tall ? 0.2 : 0.5), Z - 1.8), up: V(0, 1, 0), fov: tall ? 78 : 60, speed: 7 };
    } else if (play.kind === "serve") {
      shot = { eye: V(play.x * 0.8 + (1 - k) * 9, SKY + mix(9, tall ? 5.4 : 4.4, k), mix(-6, tall ? 7 : 5.6, k)), look: V(play.x * 0.8, SKY + 0.7, mix(-14, -5.5, k)), up: V(0, 1, 0), fov: tall ? 76 : 62, speed: 7 };
    } else if (play.kind === "magic") {
      shot = { eye: V(play.x * 0.1 + (1 - k) * 8, SKY + mix(8, tall ? 5.8 : 4.6, k), mix(3, tall ? 16 : 8.4, k)), look: V(play.x * 0.1, SKY + (tall ? 1.6 : 1.9), -1.6), up: V(0, 1, 0), fov: tall ? 54 : 56, speed: 6 };
    } else if (play.kind === "plan") {
      shot = { eye: V(play.x * 0.12 + (1 - k) * 8, SKY + mix(9, tall ? 6.2 : 5.4, k), mix(4, tall ? 17.5 : 9.4, k)), look: V(play.x * 0.12, SKY + (tall ? 1.3 : 2.3), -1.2), up: V(0, 1, 0), fov: tall ? 56 : 58, speed: 6 };
    } else if (play.kind === "climb") {
      const y = SKY + play.y + 2.5;
      shot = { eye: V(play.x * (tall ? 0.1 : 0.2) + (1 - k) * 7, y + (1 - k) * 5, mix(6, tall ? 16.5 : 9.4, k)), look: V(play.x * (tall ? 0.1 : 0.2), y + 0.4, 0), up: V(0, 1, 0), fov: tall ? 62 : 60, speed: 6 };
    } else if (this.track) {
      const a = (1 - k) * Math.PI * 1.1, f = this.path.frame(play.s), back = tall ? 7.4 : 6.4;
      const local = (x: number, y: number, z: number) => { const g = this.path.frame(play.s + z); return g.p.clone().addScaledVector(g.right, x).addScaledVector(g.up, y - 2.4); };
      const eye = local(play.x * 0.6 + Math.sin(a) * 5, (play.kind === "carts" ? 3.9 : 3) + play.y * 0.35 - Math.sin(a) * 1.2, -Math.cos(a) * mix(4, back, k)), look = local(play.x * 0.45, 1.25 + play.y * 0.3, mix(0, 8, k));
      shot = { eye, look, up: this.reduced ? V(0, 1, 0) : f.up, fov: (tall ? 80 : 62) + (this.reduced ? 0 : play.speed * 0.75), speed: 14 };
    } else if (play.kind === "boss") {
      const face = this.reduced ? 1 : ease((this.t - 1.5) / 0.9), live = this.stage !== "in" ? 1 : face, wide = play.stage === 1 ? 0.6 : 0;
      shot = { eye: V(mix(2.4, play.x * 0.62, live), GROUND + mix(1.4, tall ? 3.7 : 3.1, live), Z + mix(2.4, (tall ? 7.2 : 5.6) + wide, live)), look: V(mix(-0.4, mix(play.x, play.bossX, 0.45), live), GROUND + mix(2.4, tall ? 1.9 : 1.75, live), Z - mix(4, 2.8, live)), up: V(0, 1, 0), fov: mix(48, tall ? 76 : 60, live), speed: this.stage === "in" ? 6 : 8 };
    } else {
      shot = { eye: V(mix(-1.9, play.x * 0.5, k), GROUND + mix(1.9, 2.7, k), mix(-3.4, tall ? 10.4 : 8.9, k)), look: V(mix(0, play.x * 0.62, k), GROUND + mix(2.6, tall ? 1.5 : 1.9, k), mix(4, -1, k)), up: V(0, 1, 0), fov: mix(80, tall ? 66 : 54, k), speed: this.stage === "in" ? 9 : 7 };
    }
    shot.eye.add(V(jolt(0), jolt(1), 0)); shot.look.add(V(jolt(2) * 0.6, jolt(3) * 0.6, 0)); shot.fov -= this.reduced ? 0 : this.punch * 3;
    return shot;
  }
  dispose() { this.words.forEach((w) => { w.map.dispose(); w.dispose(); }); this.models.forEach((m) => m.geometry.dispose()); }
}
