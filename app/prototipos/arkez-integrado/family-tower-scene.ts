// Motor 3D de La Torre del Ahorro. Solo se descarga al tocar «Jugar»; las reglas viven en family-tower-logic.ts.
import {
  ACESFilmicToneMapping, BackSide, BoxGeometry, BufferAttribute, CircleGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, Euler, Fog, Group, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, CatmullRomCurve3, Quaternion, Scene, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3, WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { avatars, liftPay } from "./family-tower-data";
import { Arcade, type ArcadeSetup, type PlayInfo } from "./family-tower-arcade";
import { coinGeometry, isaLook, Kit, makeDoll, metalMaterial, treatGeometry, blockMaterial, type Doll, type Obj } from "./family-tower-kit";
import { buildWorld, room } from "./family-tower-world";
import { makeMarket } from "./family-tower-stage";
import { makeBank } from "./family-tower-bank-stage";
import { makeLookout } from "./family-tower-lookout-stage";
import { makeGarden } from "./family-tower-garden-stage";
import { GardenPlay } from "./family-tower-garden";
import { laneWidth, makeCar, Rail, stop } from "./family-tower-rail";
import { Bubbles } from "./family-tower-bubbles";
import { carGap, loopSize, Ride, rideShot, type RideEvent, type RideScore } from "./family-tower-ride";
import { barrierGeometry, board, makePlane, makeRunway, makeStation, keyGeometry, makeWorkshop, padGeometry, ringGeometry, type Station } from "./family-tower-shop";
import { climbAt, earnedAt, launch, signTimes } from "./family-tower-lift";
import { makeLaunch } from "./family-tower-launch";

export type { PlayInfo } from "./family-tower-arcade";
export type RideInfo = { progress: number; driver: number; coins: number; treats: number; games: number; shield: boolean; turbo: boolean; flying: boolean; fresh: boolean; key: boolean; /** Comodín a la vista: hacia dónde moverse (-1, 0, 1). En el aire, también arriba o abajo. */ near: { x: number; y: number } | null; /** En el ascensor de la fiesta: no hay mandos, solo el contador. */ party?: boolean };
export type SceneOptions = {
  reduced: boolean;
  onPlay(info: PlayInfo): void;
  onRide(info: RideInfo): void;
  /** Cierra las puertas del ascensor sobre la pantalla; termina cuando ya la tapan. Se abren solas. */
  onDoors(): Promise<void>;
  /** El teléfono cortó el 3D o algo falló varias veces seguidas: la pantalla vuelve a armar la escena. */
  onLost(): void;
  /** Versión liviana, después de un corte: sin sombras y con menos nitidez. */
  lite?: boolean;
  /** Rótulo de los aros: «interés». */
  gain: string; joker: string;
  /** Letrero de la estación de cada piso. */
  signs: readonly string[];
};
type View = "setup" | "room" | "play" | "ride" | "lift" | "tube" | "arrived";
type Tween = { t: number; time: number; step(k: number): void; end?(): void };

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const mix2 = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp01 = (k: number) => Math.max(0, Math.min(1, k));
const smooth = (k: number) => k * k * (3 - 2 * k);
/** Fila de espera, a la derecha y mirando la sala. */
const seat = (i: number, n: number) => ({ x: 5.2 - (n - 1 - i) * 1.05, z: 3.5 + (i % 2) * 0.35 });

/** Efectos de sonido generados: sin archivos ni música de terceros. */
export class Sound {
  on = true;
  private ctx: AudioContext | null = null;
  private wind: { gain: GainNode; filter: BiquadFilterNode } | null = null;
  wake() { try { this.ctx ??= new AudioContext(); void this.ctx.resume(); } catch {} }
  note(freq: number, delay = 0, time = 0.18, type: OscillatorType = "triangle", volume = 0.12) {
    if (!this.on || !this.ctx) return;
    const at = this.ctx.currentTime + delay, osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(volume, at + 0.012); gain.gain.exponentialRampToValueAtTime(0.0001, at + time);
    osc.connect(gain).connect(this.ctx.destination); osc.start(at); osc.stop(at + time + 0.02);
  }
  coin(step = 0) { this.note(880 * 1.06 ** step, 0, 0.1, "square", 0.04); this.note(1320 * 1.06 ** step, 0.07, 0.25, "square", 0.04); }
  /** Fanfarria original del final de la torre y del comodín. */
  fanfare() { [[392, 0], [523, 0.13], [659, 0.26], [784, 0.39], [659, 0.6], [784, 0.73], [1047, 0.86]].forEach(([f, at]) => { this.note(f, at, 0.42, "triangle", 0.13); this.note(f / 2, at, 0.42, "square", 0.035); }); [523, 659, 784, 1319].forEach((f) => this.note(f, 1.15, 1.3, "triangle", 0.08)); }
  /** Música de error original: baja a tropezones y termina desinflándose. */
  fail() {
    [[349, 0, 0.24], [311, 0.26, 0.24], [330, 0.52, 0.24], [277, 0.78, 0.24], [294, 1.04, 0.24], [233, 1.3, 0.9]].forEach(([f, at, time]) => { this.note(f, at, time + 0.12, "sawtooth", 0.06); this.note(f / 2, at, time + 0.12, "triangle", 0.13); this.note(f * 1.02, at, time, "square", 0.018); });
    [208, 196, 185, 175, 165, 156].forEach((f, i) => this.note(f, 2.1 + i * 0.16, 0.2, "sawtooth", 0.05 - i * 0.006));
  }
  slide() { this.sweep(1250, 95, 5.2, "sine", 0.09); this.sweep(620, 60, 5.2, "triangle", 0.05); }
  good() { [523, 659, 784, 1047].forEach((f, i) => this.note(f, i * 0.09, 0.3)); }
  bad() { this.note(220, 0, 0.22, "sawtooth", 0.05); this.note(165, 0.14, 0.3, "sawtooth", 0.05); }
  go() { [392, 523, 784].forEach((f, i) => this.note(f, i * 0.05, 0.28, "square", 0.05)); }
  private sweep(from: number, to: number, time: number, type: OscillatorType, volume: number) {
    if (!this.on || !this.ctx) return;
    const at = this.ctx.currentTime, osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(from, at); osc.frequency.exponentialRampToValueAtTime(to, at + time);
    gain.gain.setValueAtTime(volume, at); gain.gain.exponentialRampToValueAtTime(0.0001, at + time);
    osc.connect(gain).connect(this.ctx.destination); osc.start(at); osc.stop(at + time + 0.02);
  }
  boom() { this.sweep(150, 38, 0.5, "sine", 0.4); }
  whoosh() { this.sweep(180, 1400, 0.45, "sine", 0.07); this.sweep(90, 700, 0.5, "triangle", 0.05); }
  /** Una burbuja que revienta: gotita de tono que sube y un chasquido; las grandes suenan más graves y las lejanas, más suave. */
  pop(size: number, far: number) {
    const tone = (420 + Math.random() * 260) / (0.45 + size), soft = 0.13 * Math.min(1, 9 / Math.max(4, far));
    this.sweep(tone, tone * 2.6, 0.055 + size * 0.05, "sine", soft); this.sweep(3200, 900, 0.014, "triangle", soft * 0.35);
  }
  roar() { this.sweep(190, 52, 0.9, "sawtooth", 0.11); this.sweep(140, 44, 1, "square", 0.05); }
  private pulse = 0; private step = 0;
  /** Base rítmica original, generada nota a nota mientras dura el reto. */
  groove(dt: number, pace: number) {
    this.pulse -= dt * pace; if (this.pulse > 0) return;
    this.pulse = 0.145; const n = this.step++ % 32, root = [110, 110, 87.31, 98][n >> 3];
    if (n % 4 === 0) this.sweep(120, 45, 0.16, "sine", 0.16);
    if (n % 2 === 0) this.note(root * (n % 8 === 6 ? 1.5 : 1), 0, 0.13, "triangle", 0.09);
    if ([0, 3, 6, 10, 12, 15, 19, 22, 24, 27, 30].includes(n)) this.note(root * [4, 5, 6, 8][(n * 3) % 4], 0, 0.1, "square", 0.014);
  }
  rush(speed: number) {
    if (!this.ctx) return;
    if (!this.wind) {
      const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate), data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const source = this.ctx.createBufferSource(), filter = this.ctx.createBiquadFilter(), gain = this.ctx.createGain();
      source.buffer = buffer; source.loop = true; filter.type = "bandpass"; gain.gain.value = 0;
      source.connect(filter).connect(gain).connect(this.ctx.destination); source.start();
      this.wind = { gain, filter };
    }
    this.wind.filter.frequency.value = 250 + speed * 70;
    this.wind.gain.gain.setTargetAtTime(this.on ? Math.max(0, speed - 4) * 0.008 : 0, this.ctx.currentTime, 0.1);
  }
  close() { void this.ctx?.close().catch(() => {}); this.ctx = null; }
}

/** Cabina del ascensor de privilegios: dorada, con la llave girando encima. */
function goldCabin(): Obj {
  const kit = new Kit().box(2.3, 0.2, 2, 0, 0, 0, "#f2b632").box(2.5, 0.24, 2.2, 0, 2.75, 0, "#ffd766").box(1.7, 0.2, 1.5, 0, 2.95, 0, "#fff3a6");
  for (const x of [-1.05, 1.05]) for (const z of [-0.9, 0.9]) kit.box(0.16, 2.7, 0.16, x, 1.4, z, "#ffd766");
  kit.box(2, 0.1, 0.1, 0, 0.95, -0.9, "#7a2331").box(1.7, 0.06, 1.5, 0, 0.13, 0, "#a3222f");
  const cabin: Obj = new Group(), key: Obj = new Mesh(keyGeometry(), new MeshBasicMaterial({ vertexColors: true, toneMapped: false })); key.name = "key"; key.position.y = 4.15; cabin.add(kit.build({ ink: true }), key);
  return cabin;
}

/** Billete de cien del juego: papel crema verdoso, marco labrado, óvalo con el búho de Isa y sellos. Se dibuja aquí, sin copiar ninguno real. */
function billPaint(): Obj {
  const c = document.createElement("canvas"); c.width = 512; c.height = 218; const g = c.getContext("2d")!, ink = "#2f5d45";
  const paper = g.createLinearGradient(0, 0, 512, 218); paper.addColorStop(0, "#e3ebcf"); paper.addColorStop(0.5, "#cfe0bd"); paper.addColorStop(1, "#dfe8cb"); g.fillStyle = paper; g.fillRect(0, 0, 512, 218);
  g.strokeStyle = ink; g.lineWidth = 9; g.strokeRect(11, 11, 490, 196); g.lineWidth = 2; g.strokeRect(22, 22, 468, 174);
  // Labrado del fondo: ondas finas cruzadas.
  g.globalAlpha = 0.35; g.lineWidth = 1.2; for (let k = 0; k < 13; k++) { g.beginPath(); for (let x = 24; x <= 488; x += 6) g.lineTo(x, 109 + Math.sin(x / 26 + k * 0.5) * (76 - k * 6)); g.stroke(); } g.globalAlpha = 1;
  const oval = (x: number, y: number, a: number, b: number, fill: string, line = 0) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); if (line) { g.lineWidth = line; g.stroke(); } };
  oval(256, 109, 74, 86, "#eef3dd", 7); oval(256, 109, 62, 74, "#a9c79d", 2);
  oval(256, 146, 40, 34, ink); oval(256, 96, 36, 34, ink); g.fillStyle = ink; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(256 + d * 34, 88); g.lineTo(256 + d * 32, 48); g.lineTo(256 + d * 8, 66); g.fill(); }
  for (const d of [-1, 1]) { oval(256 + d * 15, 94, 14, 14, "#eef3dd"); oval(256 + d * 14, 95, 6, 6, "#1d3a2b"); } g.fillStyle = "#e2b23c"; g.beginPath(); g.moveTo(248, 106); g.lineTo(264, 106); g.lineTo(256, 119); g.fill();
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = ink; g.font = "900 46px Georgia, serif"; for (const x of [74, 438]) for (const y of [50, 170]) g.fillText("100", x, y);
  oval(128, 110, 27, 27, "#2f8f5b"); oval(384, 110, 27, 27, "#e2b23c"); g.fillStyle = "#f4f7e6"; g.font = "900 38px Georgia, serif"; g.fillText("$", 128, 112); g.fillStyle = ink; g.fillText("$", 384, 112);
  const map: Obj = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; map.anisotropy = 4; return new MeshBasicMaterial({ map, side: DoubleSide, toneMapped: false });
}
/** Papel que se arquea, no una tablita. */
function billShape(): Obj {
  const shape: Obj = new PlaneGeometry(0.74, 0.315, 10, 1), at = shape.attributes.position;
  for (let i = 0; i < at.count; i++) { const x = at.getX(i); at.setZ(i, Math.sin(x * 7.5) * 0.055 + x * at.getY(i) * 0.25); }
  return shape;
}

/** Piel del tubo: cristal, paneles de colores con ventanas y aros. `clear` deja los primeros metros solo de cristal, para ver a quien va adentro. */
function tubeSkin(path: Obj, clear = 0) {
  const group: Obj = new Group(), long = path.getLength();
  const glass: Obj = new Mesh(new TubeGeometry(path, 220, tubeWide, 18), new MeshStandardMaterial({ color: "#bfeaf2", transparent: true, opacity: 0.24, roughness: 0.08, metalness: 0.1, depthWrite: false, side: DoubleSide }));
  const cells = Math.round(long / 1.6), shell = new TubeGeometry(path, cells * 4, tubeWide * 0.955, 24).toNonIndexed(), n = shell.attributes.position.count, ink = new Float32Array(n * 3), tint = new Color(), keep: number[] = [];
  const bands = ["#2b2360", "#3a2f86", "#24567a", "#2f8f93"];
  // Cada cuadro de la malla son dos triángulos (6 puntos); un panel junta 4 cuadros a lo largo y 4 alrededor.
  for (let i = 0; i < n; i += 6) {
    const quad = i / 6, cell = Math.floor(quad / 24 / 4), slice = Math.floor((quad % 24) / 4);
    if ((cell + slice * 2) % 5 === 0 || (cell / cells) * long < clear) continue;
    tint.set(bands[(cell + slice) % bands.length]); for (let j = i; j < i + 6; j++) { ink.set([tint.r, tint.g, tint.b], j * 3); keep.push(j); }
  }
  shell.setAttribute("color", new BufferAttribute(ink, 3)); shell.setIndex(keep);
  glass.renderOrder = 3; const lining: Obj = new Mesh(shell, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, toneMapped: false })); group.add(glass, lining);
  const rings = Math.round(long / 1.9), hoops: Obj = new InstancedMesh(new TorusGeometry(tubeWide * 0.97, 0.085, 6, 40), new MeshBasicMaterial({ toneMapped: false }), rings + 1), spare: Obj = new Group();
  for (let i = 0; i <= rings; i++) { const k = i / rings; spare.position.copy(path.getPointAt(k)); spare.quaternion.setFromUnitVectors(V(0, 0, 1), path.getTangentAt(k)); spare.updateMatrix(); hoops.setMatrixAt(i, spare.matrix); hoops.setColorAt(i, tint.set(["#ff6a55", "#ffd766", "#3fe0d4"][i % 3])); }
  hoops.frustumCulled = false; group.add(hoops);
  return { group, long, glass, lining, hoops };
}
/** Salida del edificio: compuerta redonda en la fachada, con su letrero, y el tubo que asoma y se descuelga por fuera. */
function makeHatch(y: number, sign: string) {
  const x = -7.6, path: Obj = new CatmullRomCurve3([V(x - 0.2, y, 0), V(x - 1.8, y, 0), V(x - 3, y - 0.75, -0.7), V(x - 3.9, y - 2.5, -1.9), V(x - 4.1, y - 4.9, -3.2), V(x - 3.6, y - 7.4, -4.2), V(x - 2.8, y - 9.8, -4.6)]), { group } = tubeSkin(path, 3.7);
  const kit = new Kit();
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; kit.soft(0.7, 0.62, 0.78, x - 0.3, y + Math.sin(a) * 1.86, Math.cos(a) * 1.86, i % 2 ? "#f0dfbd" : "#d9483b", 0.08, [-a, 0, 0]); }
  // En la azotea no hay pared: la compuerta va en su propia caseta.
  if (y > 18.4) kit.soft(2.6, 4.4, 4.8, x + 1.4, y + 0.1, 0, "#c2583f", 0.12).soft(3, 0.3, 5.2, x + 1.4, y + 2.4, 0, "#f0dfbd", 0.1);
  const glow: Obj = new Mesh(new CircleGeometry(1.62, 32), new MeshBasicMaterial({ color: "#ffdf9e", toneMapped: false })); glow.rotation.y = -Math.PI / 2; glow.position.set(x - 0.46, y, 0);
  const name = board(sign, 3.4, 0.86); name.rotation.y = -Math.PI / 2; name.position.set(x - 0.75, y + 2.62, 0);
  group.add(kit.build({ ink: true }), glow, name); return { group, path };
}
const tubeWide = 1.5, billCount = 46, streakCount = 34;

/** Tubo por donde se baja al piso anterior: dos caídas casi verticales unidas por curvas en espiral. Los paneles de colores se ven iguales por fuera y por dentro, con ventanas de cristal. */
function makeTube(top: number, bottom: number) {
  const steps = 72, wave = Math.PI * 4, line = Array.from({ length: steps + 1 }, (_, i) => {
    // Donde la vía casi no gira, cae; donde gira, planea. Así cada caída se siente en el estómago.
    const k = i / steps, dive = Math.sin(k * wave) / wave, a = Math.PI * (1 + (k + dive * 0.8) * 4.2), wide = 4.4;
    return V(-15 + Math.cos(a) * wide, top + (bottom - top) * (k - dive * 0.86), 11.6 + Math.sin(a) * wide);
  });
  const path: Obj = new CatmullRomCurve3(line); path.arcLengthDivisions = 600;
  const { group, long, glass, lining, hoops } = tubeSkin(path);
  // La luz del final del tubo.
  const end: Obj = new Mesh(new CircleGeometry(tubeWide, 28), new MeshBasicMaterial({ color: "#fff6d8", side: DoubleSide, toneMapped: false })), tip = path.getTangentAt(1); end.position.copy(path.getPointAt(1)).addScaledVector(tip, 0.4); end.quaternion.setFromUnitVectors(V(0, 0, 1), tip); end.visible = false; group.add(end);
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!, shine = g.createRadialGradient(64, 64, 2, 64, 64, 64); shine.addColorStop(0, "rgba(255,250,230,1)"); shine.addColorStop(0.35, "rgba(255,240,200,.6)"); shine.addColorStop(1, "rgba(255,236,190,0)"); g.fillStyle = shine; g.fillRect(0, 0, 128, 128);
  const halo: Obj = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false, depthTest: false, toneMapped: false })); halo.visible = false; halo.renderOrder = 9; halo.frustumCulled = false; halo.position.copy(end.position).addScaledVector(tip, -0.3); group.add(halo);
  const bills: Obj = new InstancedMesh(billShape(), billPaint(), billCount), streaks: Obj = new InstancedMesh(new BoxGeometry(0.022, 0.022, 1), new MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }), streakCount);
  for (const mesh of [bills, streaks]) { mesh.visible = false; mesh.frustumCulled = false; group.add(mesh); }
  // Rapidez según lo que se ha caído: arranca despacio y cada bajón la dispara. Se guarda en una tabla de tiempo contra distancia.
  const table = [0], pace: number[] = [], cuts = 400; let clock = 0;
  for (let i = 0; i < cuts; i++) { const drop = clamp01((top - path.getPointAt(i / cuts).y) / (top - bottom)); pace.push(5 + 27 * drop ** 0.75); clock += 1 / pace[i]; table.push(clock); }
  const ride = (go: number) => { const t = clamp01(go) * clock; let i = 1; while (i < cuts && table[i] < t) i++; return { run: (i - 1 + (t - table[i - 1]) / (table[i] - table[i - 1])) / cuts, rush: (pace[i - 1] - 5) / 27 }; };
  // Al acercarse a la salida, la luz baña las paredes y el resplandor crece hasta llenarlo todo.
  const light = (k: number, eye: Obj) => { const bright = 1 + k * k * 4; lining.material.color.setScalar(bright); hoops.material.color.setScalar(1 + k); bills.material.color.setScalar(1 + k * 0.6); halo.visible = k > 0.02; halo.scale.setScalar(3 + k * k * 13); halo.lookAt(eye); };
  group.visible = false;
  return { group, path, long, bills, streaks, ride, light, start() { group.visible = end.visible = bills.visible = streaks.visible = true; glass.visible = false; } };
}

/** Cabina de la fiesta: bombillos de colores, bola de espejos y haces de luz. */
const bulbs = ["#ff5f9f", "#ffd766", "#5ff0e0", "#8dff7a", "#8a6ff0", "#ff8a3c"];
function partyCabin() {
  const kit = new Kit().box(2.5, 0.2, 2.1, 0, 0, 0, "#8a6ff0").box(2.7, 0.26, 2.3, 0, 2.95, 0, "#ff5f9f").box(2.1, 0.18, 1.7, 0, 3.16, 0, "#ffd766");
  for (const x of [-1.15, 1.15]) for (const z of [-0.95, 0.95]) kit.box(0.14, 2.8, 0.14, x, 1.5, z, "#fffaf0");
  for (let x = 0; x < 4; x++) for (let z = 0; z < 3; z++) kit.box(0.56, 0.06, 0.6, -0.87 + x * 0.58, 0.13, -0.62 + z * 0.62, bulbs[(x + z * 2) % 6]);
  const group: Obj = new Group(), ball: Obj = new Mesh(new SphereGeometry(0.42, 12, 9), new MeshStandardMaterial({ color: "#ffffff", metalness: 1, roughness: 0.12, flatShading: true })), lamps: Obj[] = [], beams: Obj[] = [];
  ball.position.set(0, 3.62, 0.2); group.add(kit.build({ ink: true }), ball);
  const paint = bulbs.map((color) => new MeshBasicMaterial({ color, toneMapped: false })), dot = new SphereGeometry(0.13, 10, 8);
  for (let i = 0; i < 18; i++) { const lamp: Obj = new Mesh(dot, paint[i % 6]), side = i % 9; lamp.position.set(...(i < 9 ? [-1.2 + side * 0.3, 2.95, 1.2] : [-1.2 + side * 0.3, 0, 1.1]) as [number, number, number]); group.add(lamp); lamps.push(lamp); }
  for (let i = 0; i < 5; i++) { const beam: Obj = new Mesh(new PlaneGeometry(0.8, 9), new MeshBasicMaterial({ color: bulbs[i], transparent: true, opacity: 0.32, depthWrite: false, side: DoubleSide, toneMapped: false })), arm: Obj = new Group(); beam.position.y = 4.5; arm.position.set(0, 1.6, -1.2); arm.add(beam); group.add(arm); beams.push(arm); }
  return { group, ball, lamps, beams, paint };
}

/** Chispas de las ruedas al frenar. */
const arcadeSpark = (arcade: Arcade, at: Obj) => arcade.burst(at, 2, ["#ffd766", "#ff8a3c", "#ffffff"], 5, 0.1, 0.8);
export type Actor = Doll & { shadow: Obj; phase: number; cheer: number; blink: number };

export class TowerScene {
  readonly sound = new Sound();
  private renderer: Obj; private scene: Obj = new Scene(); private camera: Obj = new PerspectiveCamera(42, 1, 0.1, 320);
  private world: ReturnType<typeof buildWorld>;
  private sun: Obj; private isa: Actor; private cast: Actor[] = []; private party: string[] = []; private active = 0;
  private view: View = "setup"; private look = V(0, 2, 0); private pointer = new Vector2(); private snap = true;
  private tweens: Tween[] = []; private keys = new Set<string>(); private arcade: Arcade;
  private frame = 0; private last = 0; private clock = 0; private width = 1; private height = 1; private visible = true;
  private wake: Obj;
  private flutter: Obj = new Quaternion(); private tilt: Obj = new Euler();
  private slow = 0; private quality = 0; private ratio: number;
  private rail: Rail | null = null; private railParts: { group: Obj; front: Obj } | null = null; private calm = -1; private leg = 0; private floor = 0; private halls: ({ group: Obj; lights: Obj[]; gears?: Obj[]; roof?: Obj } | null)[] = [null, null, null, null];
  private ride: null | { run: Ride; cars: { car: Obj; plane?: Obj }[]; done(r: RideScore[]): void; told: number; path: { p: Obj; q: Obj; far: number }[]; jolt: number; gone: boolean; flown: number; off: null | ({ p: Obj; q: Obj } | null)[] } = null;
  /** Donde se llega: estación del tren o pista del avión. Se queda puesta mientras se mira el piso nuevo. */
  private station: Station | null = null; private runway: Obj | null = null; private docked = -1;
  private gameItems: Obj; private blockItems: Obj; private greenItems: Obj; private ringItems: Obj; private keyItems: Obj;
  /** Burbujas del propulsor: flotan y revientan una por una. */
  private bubbles: Bubbles;
  /** Palanca del avión: botones en pantalla y dedo o ratón arrastrando. */
  private pad = { x: 0, y: 0 }; private drag = { x: 0, y: 0 };
  private coinItems: Obj; private treatItems: Obj; private confetti: Obj; private bits: { p: Obj; v: Obj; r: Obj; w: number }[] = [];
  private lift: Obj; private shaft: Obj; private coinShape = coinGeometry(); private coinPaint: Obj;
  private observers: { disconnect(): void }[] = []; private abort = new AbortController();

  /** Teléfono o tableta: la tarjeta gráfica es lo que más pronto se queda corta. */
  private phone = matchMedia("(pointer: coarse)").matches || innerWidth < 800;
  constructor(private canvas: HTMLCanvasElement, private opts: SceneOptions) {
    this.renderer = new WebGLRenderer({ canvas, antialias: !opts.lite, powerPreference: opts.lite ? "default" : "high-performance" });
    this.ratio = Math.min(devicePixelRatio || 1, opts.lite ? 1.25 : this.phone ? 1.5 : 2);
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.shadowMap.enabled = !opts.lite;
    this.renderer.shadowMap.type = PCFShadowMap;

    const pmrem = new PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.32;
    pmrem.dispose();
    this.dome = new Mesh(new SphereGeometry(190, 24, 24), new MeshBasicMaterial({ map: this.skyTexture(), side: BackSide, fog: false, depthWrite: false, toneMapped: false }));
    this.scene.add(this.dome);
    this.scene.fog = new Fog("#f6dfb6", 45, 170);
    this.scene.add(this.hemi = new HemisphereLight("#d8edf0", "#b9854f", 0.95));
    this.sun = new DirectionalLight("#ffd79a", 2.7);
    this.sun.position.set(20, 30, 34);
    this.sun.castShadow = true;
    const size = innerWidth < 800 ? 1024 : 2048;
    this.sun.shadow.mapSize.set(size, size);
    Object.assign(this.sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -20, near: 5, far: 100 });
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.04;
    this.scene.add(this.sun);

    this.world = buildWorld();
    this.scene.add(this.world.group);
    this.isa = this.actor(makeDoll(isaLook));
    this.isa.root.position.set(1.9, room.floor + 0.02, -2.4);
    this.isa.root.rotation.y = -0.15;

    this.coinPaint = new MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.35, emissive: "#8a5600", emissiveIntensity: 0.45 });
    this.coinItems = new InstancedMesh(this.coinShape, this.coinPaint, 90);
    this.treatItems = new InstancedMesh(treatGeometry(), blockMaterial, 40);
    this.confetti = new InstancedMesh(new BoxGeometry(0.2, 0.2, 0.05), new MeshBasicMaterial(), 150);
    this.gameItems = new InstancedMesh(padGeometry(), blockMaterial, 40); this.blockItems = new InstancedMesh(barrierGeometry(), blockMaterial, 40);
    this.greenItems = new InstancedMesh(new Kit().tube(0.42, 0.42, 0.14, 0, 0, 0, "#2fa84f", [Math.PI / 2, 0, 0], 20).tube(0.32, 0.32, 0.18, 0, 0, 0, "#8dff7a", [Math.PI / 2, 0, 0], 20).box(0.34, 0.09, 0.22, 0, 0.06, 0, "#fffaf0", [0, 0, 0.5]).box(0.34, 0.09, 0.22, 0, -0.08, 0, "#fffaf0", [0, 0, -0.5]).build().geometry, new MeshBasicMaterial({ vertexColors: true, toneMapped: false }), 4);
    this.ringItems = new InstancedMesh(ringGeometry(), new MeshBasicMaterial({ vertexColors: true, toneMapped: false }), 24);
    this.wake = new InstancedMesh(new BoxGeometry(0.62, 0.03, 0.95), new MeshBasicMaterial({ color: "#5ff0e0", transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false }), 14); this.wake.count = 0; this.wake.frustumCulled = false; this.scene.add(this.wake);
    this.keyItems = new InstancedMesh(keyGeometry(), new MeshBasicMaterial({ vertexColors: true, toneMapped: false }), 2);
    this.bubbles = new Bubbles(this.phone ? 2 : 4, (at, size, far) => { if (far >= 0) this.sound.pop(size, far); this.arcade.burst(at, 3, ["#d9f6ff", "#ffffff", "#8fd4ff"], 2.4 + size * 3, 0.05 + size * 0.05, 0.5); });
    this.scene.add(this.bubbles.mesh);
    for (const mesh of [this.coinItems, this.treatItems, this.gameItems, this.blockItems, this.greenItems, this.ringItems, this.keyItems, this.confetti]) { mesh.count = 0; mesh.frustumCulled = false; this.scene.add(mesh); }
    const paint = ["#d9483b", "#f2b632", "#2f8f93", "#f7f0df", "#f59bb0", "#5fae7b"], tint = new Color();
    for (let i = 0; i < 150; i++) this.confetti.setColorAt(i, tint.set(paint[i % paint.length]));

    this.arcade = new Arcade(this.scene, this.world.vault, this.sound, opts.reduced, this.coinShape, this.coinPaint, opts.onPlay);
    this.arcade.eye = this.camera;

    // Ascensor simple: reemplaza a la montaña rusa con movimiento reducido.
    const shaft = new Kit();
    for (const x of [-1.2, 1.2]) for (const z of [-1, 1]) shaft.box(0.16, 26.8, 0.16, -10 + x, 8.2, 7.6 + z, "#f7f0df");
    shaft.box(2.7, 0.3, 2.3, -10, 21.7, 7.6, "#2f8f93"); for (let i = 0; i < 5; i++) shaft.box(5.4, 0.3, 1.5, -6.6, i * 4.6 - 0.02, 7.1, "#c9a06a");
    const cabin = new Kit().box(2.2, 0.16, 1.9, 0, 0, 0, "#f2b632").box(2.2, 0.16, 1.9, 0, 2.7, 0, "#d9483b");
    for (const x of [-1, 1]) cabin.box(0.1, 2.6, 0.1, x, 1.35, 0.85, "#d9483b").box(0.1, 2.6, 0.1, x, 1.35, -0.85, "#d9483b");
    this.lift = new Group(); this.lift.add(cabin.build({ ink: true })); this.lift.position.set(-10, room.floor + 0.16, 7.6);
    this.shaft = shaft.build({ material: metalMaterial }); this.scene.add(this.shaft, this.lift);

    this.setRail(1);
    this.listen();
    this.resize();
    this.frame = requestAnimationFrame(this.tick);
  }

  private skyTexture() {
    const c = document.createElement("canvas"); c.width = 4; c.height = 256;
    const g = c.getContext("2d")!, fill = g.createLinearGradient(0, 0, 0, 256);
    for (const [at, color] of [[0, "#3f9fb0"], [0.28, "#7cc6cb"], [0.42, "#c5e3d6"], [0.5, "#fbe6bd"], [1, "#f6dfb6"]] as const) fill.addColorStop(at, color);
    g.fillStyle = fill; g.fillRect(0, 0, 4, 256);
    const texture: Obj = new CanvasTexture(c); texture.colorSpace = SRGBColorSpace;
    return texture;
  }

  private hemi: Obj; private warm = new Color("#ffd9a0"); private dome: Obj; private blob?: Obj;
  private actor(doll: Doll): Actor {
    if (!this.blob) {
      const c = document.createElement("canvas"); c.width = c.height = 64;
      const g = c.getContext("2d")!, fill = g.createRadialGradient(32, 32, 4, 32, 32, 31);
      fill.addColorStop(0, "rgba(40,20,10,.55)"); fill.addColorStop(1, "rgba(40,20,10,0)");
      g.fillStyle = fill; g.fillRect(0, 0, 64, 64);
      this.blob = new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false });
    }
    const shadow = new Mesh(new PlaneGeometry(1.25, 1.05), this.blob);
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.09;
    doll.root.add(shadow);
    this.scene.add(doll.root);
    return { ...doll, shadow, phase: Math.random() * 6, cheer: 0, blink: 1 + Math.random() * 3 };
  }

  private free(object: Obj) {
    const shared = new Set([blockMaterial, metalMaterial, this.blob]);
    object.removeFromParent();
    object.traverse((o: Obj) => { o.geometry?.dispose(); if (o.material && !shared.has(o.material) && o.material.vertexColors === false && !o.material.map) o.material.dispose?.(); });
  }

  /** Suelta de la memoria gráfica un piso o una vía que ya no se usa. Lo que sea compartido se vuelve a subir solo si hace falta. */
  private drop(object: Obj) {
    const shared = new Set([blockMaterial, metalMaterial, this.blob, this.coinPaint]);
    object.removeFromParent();
    object.traverse((o: Obj) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m && !shared.has(m)) { m.map?.dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); });
  }

  /** Flechas del teclado o de la pantalla. Dedo: se arrastra desde donde está. Un toque corto salta o lanza. */
  private listen() {
    const { signal } = this.abort, canvas = this.canvas;
    let down: { x: number; y: number; aim: number; far: number } | null = null;
    canvas.addEventListener("pointerdown", (e) => {
      this.sound.wake(); if (e.pointerType === "mouse") return;
      down = { x: e.clientX, y: e.clientY, aim: this.arcade.play?.x ?? 0, far: 0 };
      if (this.view === "play") { try { canvas.setPointerCapture(e.pointerId); } catch {} }
    }, { signal });
    canvas.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect(), play = this.arcade.play;
      this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
      if (this.view === "ride" && down && this.ride?.run.flight) { const lever = (d: number) => Math.max(-1, Math.min(1, d / 60)); down.far = Math.max(down.far, Math.hypot(e.clientX - down.x, e.clientY - down.y)); this.drag = { x: lever(e.clientX - down.x), y: lever(down.y - e.clientY) }; return; }
      if (this.view !== "play" || !play) return;
      // El tractor se maneja arrastrando el dedo hacia donde debe ir.
      if (down && play.kind === "field") { const lever = (d: number) => Math.max(-1, Math.min(1, d / 40)); this.drag = { x: lever(e.clientX - down.x), y: lever(down.y - e.clientY) }; return; }
      if (down) { down.far = Math.max(down.far, Math.hypot(e.clientX - down.x, e.clientY - down.y)); play.aim = Math.max(-play.half, Math.min(play.half, down.aim + ((e.clientX - down.x) / Math.min(r.width, 520)) * play.half * 2.6)); }
    }, { signal });
    canvas.addEventListener("pointerup", (e) => {
      this.fire(false); if (!down) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y, quick = down.far < 12; down = null;
      // En el tren: deslizar a un lado cambia de carril; tocar o deslizar hacia arriba salta.
      this.drag = { x: 0, y: 0 };
      if (this.view === "ride" && this.ride?.run.flight) { if (quick) this.jump(); }
      else if (this.view === "ride") { if (Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(dy)) this.steer(Math.sign(dx)); else this.jump(); }
      else if (this.view === "play" && e.pointerType !== "mouse") {
        // Escalones: tocar o deslizar hacia un lado salta a ese lado.
        const box = canvas.getBoundingClientRect(); this.arcade.nudge(quick ? Math.sign(e.clientX - box.left - box.width / 2) || 1 : Math.sign(dx)); if (quick) this.arcade.act();
      }
    }, { signal });
    canvas.addEventListener("pointercancel", () => { down = null; this.drag = { x: 0, y: 0 }; this.fire(false); }, { signal });
    const side: Record<string, number> = { ArrowLeft: -1, a: -1, A: -1, ArrowRight: 1, d: 1, D: 1 }, jump = ["ArrowUp", "w", "W", "ArrowDown", "s", "S"], tall: Record<string, number> = { ArrowUp: 1, w: 1, W: 1, ArrowDown: -1, s: -1, S: -1 };
    addEventListener("keydown", (e) => {
      // Se juega solo con las flechas; la barra espaciadora no hace nada, ni siquiera mover la página.
      if (e.key === " " && ["play", "ride"].includes(this.view) && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); return; }
      if (this.view === "ride" && this.ride?.run.flight && (side[e.key] || tall[e.key])) { e.preventDefault(); this.keys.add(e.key); return; }
      if (this.view === "ride" && side[e.key]) this.keys.add(e.key);
      if (this.view === "ride" && (side[e.key] || jump.includes(e.key))) { e.preventDefault(); if (!e.repeat) { if (side[e.key]) this.steer(side[e.key]); else this.jump(); } return; }
      if (this.view !== "play" || (!side[e.key] && !jump.includes(e.key))) return;
      e.preventDefault(); if (e.repeat) return;
      this.keys.add(e.key); if (side[e.key] && !e.repeat) this.arcade.nudge(side[e.key]); if (jump.includes(e.key)) { this.arcade.act(); this.fire(true); }
    }, { signal });
    addEventListener("keyup", (e) => { this.keys.delete(e.key); if (jump.includes(e.key)) this.fire(false); }, { signal });
    addEventListener("blur", () => { this.keys.clear(); this.fire(false); }, { signal });
    this.sides = side; this.talls = tall;
    document.addEventListener("visibilitychange", () => this.run(), { signal });
    const resize = new ResizeObserver(() => this.resize()); resize.observe(canvas.parentElement!);
    // Pueden llegar varios avisos juntos: vale el último.
    const seen = new IntersectionObserver((entries) => { this.visible = entries[entries.length - 1].isIntersecting; this.run(); }); seen.observe(canvas);
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.lose(); }, { signal });
    // Vigía: si el dibujo se detuvo con el juego a la vista, lo despierta.
    const watch = setInterval(() => { if (document.hidden || performance.now() - this.beat < 1500) return; const r = canvas.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight && r.height) { this.visible = true; this.run(); } }, 1000);
    signal.addEventListener("abort", () => clearInterval(watch));
    this.observers.push(resize, seen);
  }
  private beat = 0; private faults = 0; private lost = false;
  private lose() { if (this.lost) return; this.lost = true; cancelAnimationFrame(this.frame); this.sound.rush(0); this.opts.onLost(); }
  private sides: Record<string, number> = {}; private talls: Record<string, number> = {};
  /** Botones de dirección del avión: se mantienen oprimidos. */
  lever(x: number, y: number) { this.pad = { x, y }; if (x || y) this.sound.wake(); }
  /** Flechas de la pantalla: se mantienen oprimidas. */
  walk(dir: number) { this.walking = dir; if (dir) { this.sound.wake(); this.arcade.nudge(dir); } }
  private walking = 0;
  fire(on: boolean) { if (this.arcade.play) this.arcade.play.firing = on; }
  act() { this.arcade.act(); }

  private resize() {
    const box = this.canvas.parentElement!.getBoundingClientRect();
    this.width = Math.max(1, box.width); this.height = Math.max(1, box.height);
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.snap = true;
  }
  private run() {
    cancelAnimationFrame(this.frame);
    if (this.lost || this.abort.signal.aborted || document.hidden || !this.visible) { this.sound.rush(0); return; }
    this.last = 0; this.frame = requestAnimationFrame(this.tick);
  }

  // ---------- Órdenes desde la interfaz ----------
  setParty(ids: readonly string[], active = 0) {
    this.party = [...ids];
    this.cast.forEach((a) => this.free(a.root));
    this.cast = ids.map((id) => this.actor(makeDoll(avatars.find((a) => a.id === id) ?? avatars[0])));
    this.active = Math.min(active, this.cast.length - 1);
    this.arrange();
  }
  setView(view: "setup" | "room" | "arrived") {
    // La bajada por el tubo termina sola: nadie devuelve la cámara a la sala a mitad de camino.
    if (this.slide) { if (view === "room" && !this.slide.clean) return; this.slide.clean?.(); }
    this.arcade.stop(); this.view = view; this.snap = true; if (this.ride) this.endRide(); this.arrange(); }
  /** 0 = sótano, 1 = mercado, 2 = taller. Cada sala se construye la primera vez que se entra. */
  setFloor(floor: number) {
    this.floor = floor;
    // Solo queda en memoria el piso donde se juega.
    this.halls.forEach((hall, i) => { if (hall && i !== floor) { this.drop(hall.group); this.halls[i] = null; } });
    if (floor && !this.halls[floor]) { this.halls[floor] = [makeMarket, makeWorkshop, makeBank, makeLookout, makeGarden][floor - 1](); this.scene.add(this.halls[floor]!.group); }
    this.arcade.bank.set([-1.9, -1.9, -2.4, -3.4, 0.2, -4.8][floor], room.floor + [1.8, 1.8, 3.4, 2.2, 2.7, 2.8][floor], -4.6);
    this.arrange();
  }
  private arrange() {
    if (this.view === "arrived" && this.floor < 5) { if (!this.runway) this.dock(); } else if (!this.traveling) this.undock(); else if (this.view === "ride") this.undock();
    const n = this.cast.length, inside = this.floor > 0 && (this.view === "room" || this.view === "play");
    // La segunda vía pasa junto al ascensor: en el tren no se dibuja.
    this.shaft.visible = this.lift.visible = this.view !== "ride" && this.view !== "tube";
    this.world.vault.group.visible = !inside; this.halls.forEach((hall, i) => { if (hall) hall.group.visible = inside && i === this.floor; });
    this.cast.forEach((a, i) => {
      a.root.scale.setScalar(1); a.body.rotation.set(0, 0, 0); a.legL.rotation.x = a.legR.rotation.x = 0; a.root.visible = true;
      if (this.view === "setup") { a.root.position.set((i - (n - 1) / 2) * 1.5, room.floor + 0.11, 11.2); a.root.rotation.set(0, 0, 0); }
      else if (this.view === "arrived") { a.root.position.set((i - (n - 1) / 2) * 1.5, 0.25 + this.top, 6.7); a.root.rotation.set(0, 0, 0); }
      else { const p = i === this.active ? { x: 0, z: 1.4 } : seat(i, n); a.root.position.set(p.x, room.floor + 0.02, p.z); a.root.rotation.set(0, i === this.active ? 0 : -0.7, 0); }
      a.shadow.visible = true;
    });
  }
  setActive(index: number) { this.active = index; /* En pleno viaje nadie se baja del tren ni del ascensor. */ if (!this.traveling) this.arrange(); }
  private get traveling() { return this.view === "ride" || this.view === "lift" || this.view === "tube"; }
  /** La bóveda muestra una moneda por cada $2. */
  setVault(amount: number) { this.world.vault.setCoins(Math.min(30, Math.round(amount / 2))); }
  play(setup: ArcadeSetup) {
    this.keys.clear(); this.walking = 0; this.pad = { x: 0, y: 0 }; this.drag = { x: 0, y: 0 }; this.view = "play"; this.arrange(); this.snap = true; this.sound.wake();
    return this.arcade.start(setup, this.cast, this.active).then((result) => { this.view = "room"; this.snap = true; this.arrange(); const a = this.cast[this.active]; if (a) a.cheer = 1.6; return result; });
  }
  skipPlay() { this.arcade.skip(); }
  /** Deja el reto a medias, sin resultado. */
  dropPlay() { this.hold = false; this.arcade.stop(); }
  toys(from: number, to: number) { this.arcade.toys(from, to, this.floor === 3); }
  celebrate() {
    this.cast.forEach((a) => { a.cheer = 2.4; }); this.isa.cheer = 2.4; this.sound.good();
    if (this.opts.reduced) return;
    const c = this.view === "arrived" ? V(0, 3.4 + this.top, 8) : V(0, room.floor + 3.4, 2);
    this.bits = Array.from({ length: 150 }, () => ({ p: c.clone().add(V((Math.random() - 0.5) * 3, 0, 0)), v: V((Math.random() - 0.5) * 11, 3 + Math.random() * 7, (Math.random() - 0.3) * 6), r: V(Math.random() * 6, Math.random() * 6, 0), w: 3 + Math.random() * 8 }));
    this.confetti.count = 150;
  }

  /** La gran fiesta: fanfarria, tres lluvias de confeti y fuegos artificiales alrededor de la azotea. */
  party3() {
    this.celebrate(); this.sound.fanfare(); if (this.opts.reduced) return;
    this.arcade.open(); const paint = [["#ffd766", "#fff3a6", "#ffffff"], ["#ff8fb8", "#ffffff", "#e8604c"], ["#5ff0e0", "#8a6ff0", "#ffffff"], ["#8dff7a", "#ffe14d", "#ffffff"]];
    for (let i = 0; i < 16; i++) this.tweens.push({ t: -0.5 - i * 0.5, time: 0.02, step: () => {}, end: () => { if (this.view !== "arrived") return; const at = V((Math.random() - 0.5) * 17, this.top + 4 + Math.random() * 6, 3 - Math.random() * 7); this.arcade.burst(at, 46, paint[i % 4], 9, 0.26); this.arcade.wave(at, paint[i % 4][0], 4); this.sound.pop(1.2, 9); if (i % 5 === 4) this.celebrate(); } });
  }

  // ---------- Montaña rusa ----------
  private setRail(calm: number) {
    // La vía se esconde al llegar a un piso: hay que volver a mostrarla si se repite la misma subida.
    if (this.calm === calm && this.leg === this.floor) { this.railParts!.group.visible = true; return; }
    if (this.railParts) this.drop(this.railParts.group);
    this.calm = calm; this.leg = this.floor; this.rail = new Rail(calm, this.leg); this.railParts = this.rail.build();
    // La vía se puede recortar: al llegar se abre como un telón y deja ver la estación completa.
    this.scene.add(this.railParts.group);
  }
  startRide(calm: number, elevator: boolean, key = false, gold = false): Promise<RideScore[]> {
    const empty = this.cast.map(() => ({ coins: 0, treats: 0, games: 0 }));
    if (elevator || this.opts.reduced) return this.elevator(empty, gold);
    this.setRail(calm);
    this.sound.wake();
    this.view = "ride"; this.snap = true; this.arrange();
    const cars = this.cast.map((a, i) => {
      const look = avatars.find((v) => v.id === this.party[i]) ?? avatars[0];
      const car = makeCar(look.bottom, look.accent); this.scene.add(car);
      a.root.position.set(0, 0.2, -0.1); a.root.rotation.set(0, 0, 0); a.legL.rotation.x = a.legR.rotation.x = -1.35; a.shadow.visible = false;
      car.add(a.root);
      return { car };
    });
    this.arcade.open();
    return new Promise((done) => { this.ride = { run: new Ride(this.rail!, cars.length, Math.random, key), cars, done, told: 0, path: [], jolt: 0, gone: false, flown: 0, off: null }; this.dock(); this.lever(0, 0); });
  }
  steer(direction: number) {
    if (!this.ride) return;
    const { run } = this.ride, before = run.aim; run.steer(direction);
    if (run.aim !== before) this.sound.note(run.aim * 60 + 420, 0, 0.08, "sine", 0.06);
  }
  jump() { this.ride?.run.jump(); }
  skipRide() { if (this.ride) this.endRide(); }
  private endRide() {
    const ride = this.ride!, parked = ride.run.done; this.ride = null;
    this.sound.rush(0);
    this.cast.forEach((a) => this.scene.add(a.root));
    const spots = ride.cars.map(({ car }) => car.position.clone()); ride.cars.forEach(({ car }) => this.free(car));
    for (const mesh of [this.coinItems, this.treatItems, this.gameItems, this.blockItems, this.greenItems, this.ringItems, this.keyItems, this.wake]) mesh.count = 0;
    this.bubbles.clear();
    this.arcade.stopShow(); if (this.railParts) this.railParts.group.visible = true;
    this.view = "arrived"; this.snap = !parked; this.arrange(); this.celebrate();
    if (parked) for (const p of spots) this.arcade.burst(p.add(V(0, 0.6, 0)), 30, ["#cfefff", "#ffffff", "#ffd766"], 6, 0.3, 0.2);
    ride.done(ride.run.score);
  }
  /** Altura del balcón al que se llega; la gran final es en la misma azotea. */
  private get top() { return Math.min(4, this.floor) * 4.6; }
  private get dir() { return this.floor % 2 ? 1 : -1; }
  /** Pone la estación del piso al que se llega. */
  private dock() {
    if (this.docked === this.floor && this.station) { this.station.group.visible = true; return; }
    this.undock(); this.docked = this.floor; this.station = makeStation(this.opts.signs[this.floor + 1], this.dir); this.station.group.position.set(0, 0.45 + this.floor * 4.6, 0); this.scene.add(this.station.group);
  }
  private undock() { if (this.station) this.free(this.station.group); if (this.runway) this.free(this.runway); this.station = this.runway = null; this.docked = -1; }
  /** Con el comodín la cabina es dorada, lleva la llave encima, suelta chispas y la cámara sube con ella. */
  private gold = false; private crown: Obj = null; private disco: ReturnType<typeof partyCabin> | null = null; private leap = -9; private heard = 0;
  /** En la fiesta del ascensor, un toque hace saltar a todos. */
  dance() { if (this.view !== "lift" || this.gold || this.clock - this.leap < 0.35) return; this.leap = this.clock; this.sound.coin(Math.floor(Math.random() * 8)); this.arcade.burst(this.cage ? this.cage.eye.clone().add(V(0, 0.6, -3.4)) : V(-10, this.lift.position.y + 1.6, 8.8), 26, bulbs, 7, this.cage ? 0.13 : 0.2, 0.8); }
  /** Mientras se baja por el tubo: por dónde va, y si la cámara ya está adentro. */
  slide: { eye: Obj; look: Obj; up: Obj; inside: boolean; rush: number; clean: (() => void) | null } | null = null;
  /** Baja a todo el equipo por el tubo al piso anterior, con música de error. Primero se ve de frente la boca; al soltarse, se cae en primera persona. */
  fallTube(onLight: () => void): Promise<void> {
    this.sound.wake(); this.sound.fail();
    if (this.opts.reduced) return new Promise((done) => setTimeout(done, 3200));
    const top = this.floor * 4.6 + 13, bottom = this.floor > 1 ? (this.floor - 2) * 4.6 + 0.6 : room.floor + 1.8, tube = makeTube(top, bottom), { path } = tube, hatch = makeHatch((this.floor - 1) * 4.6 + (this.floor === 5 ? 2.2 : 2.45), this.opts.signs[this.floor]); let lit = false;
    this.scene.add(tube.group, hatch.group); this.view = "tube"; this.arrange(); this.snap = true; this.arcade.open(); if (this.railParts) this.railParts.group.visible = false;
    const slide: NonNullable<TowerScene["slide"]> = { eye: V(), look: V(), up: V(0, 1, 0), inside: false, rush: 0, clean: null }, spare = this.holder;
    this.slide = slide;
    // Marco del tubo en un punto: hacia dónde baja, el techo y el costado.
    const frame = (k: number) => { const at = clamp01(k), p = path.getPointAt(at), t = path.getTangentAt(at), side = t.clone().cross(V(0, 1, 0)).normalize(); return { p, t, side, up: side.clone().cross(t).normalize() }; };
    const pose = (a: Actor, at: ReturnType<typeof frame>, spin: number) => a.root.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(at.side.clone().negate(), at.t.clone().negate(), at.up.clone())).multiply(new Quaternion().setFromAxisAngle(V(0, 1, 0), spin));
    let over = false;
    const place = (k: number) => {
      if (over) return;
      const me = this.cast[this.active] ?? this.cast[0], mates = this.cast.filter((a) => a !== me); if (!me) { this.snap = true; return; }
      // Un momento asomados a la boca y luego, cuesta abajo cada vez más rápido.
      const go = clamp01((k - 0.27) / 0.73), { run: gone, rush } = tube.ride(go), run = gone * 0.985; slide.rush = rush; this.sound.rush(go > 0 ? 6 + rush * 20 : 0);
      if (go > 0 && !slide.inside) { slide.inside = true; this.snap = true; this.sound.slide(); tube.start(); hatch.group.visible = false; }
      if (go > 0.86 && !lit) { lit = true; onLight(); }
      const here = frame(run);
      if (!slide.inside) {
        // De frente a la fachada: el tubo sale de la compuerta del piso que se pierde. El equipo asoma, resbala y se va por él.
        const y = hatch.path.getPointAt(0).y, wide = Math.max(1, 0.82 / this.camera.aspect), slip = clamp01((k - 0.13) / 0.14), long = hatch.path.getLength();
        this.cast.forEach((a, i) => {
          const off = (i - (this.cast.length - 1) / 2) * 0.62, d = (0.75 + slip * slip * 8) / long, p = hatch.path.getPointAt(Math.min(0.97, d)), t = hatch.path.getTangentAt(Math.min(0.97, d));
          a.root.scale.setScalar(0.72); a.root.position.copy(p).add(V(-0.35, -1.2 + slip * 0.35, off * (1 - slip * 0.5))); a.root.rotation.set(0, -Math.PI / 2 + Math.sin(this.clock * 9 + i) * 0.2 * (1 - slip), 0); a.body.rotation.x = -Math.min(1, slip * 2.4) * 0.9 - Math.max(0, -t.y) * 0.3; a.legL.rotation.x = a.legR.rotation.x = -Math.min(1, slip * 3) * 0.9; a.shadow.visible = false; a.cheer = 0.4;
        });
        slide.eye = V(-7.6 - 8.6 * wide, y + 2.3 + (1 - Math.min(1, k * 6)) * 0.8, 2.4); slide.look = V(-8.6, y + (this.camera.aspect > 1 ? 1.1 : 0.45) - slip * slip * 0.9, 0); return;
      }
      // Primera persona: acostado sobre la espalda, con los pies por delante.
      // El cuerpo se ladea en cada curva, tiembla con la velocidad y da una vuelta completa en la segunda caída.
      const sway = Math.sin(this.clock * 7) * 0.07, jolt = rush * rush * 0.05, twist = Math.sin(run * 15) * (0.2 + rush * 0.35) + smooth(clamp01((run - 0.6) / 0.24)) * Math.PI * 2, ahead = frame(run + (2.6 + rush * 1.6) / tube.long);
      slide.eye = here.p.clone().addScaledVector(here.up, 0.12 + sway * 0.5 + Math.sin(this.clock * 53) * jolt).addScaledVector(here.side, sway + Math.sin(this.clock * 47) * jolt); slide.look = ahead.p; slide.up = here.up.clone().multiplyScalar(Math.cos(twist)).addScaledVector(here.side, Math.sin(twist)).normalize();
      tube.light(smooth(clamp01((go - 0.72) / 0.28)), slide.eye);
      this.cast.forEach((a) => { a.body.rotation.x = 0; }); me.head.visible = false; me.root.scale.setScalar(0.72);
      // El cuerpo apunta hacia donde se mira: en las curvas los pies siguen al frente.
      const t = ahead.p.clone().sub(slide.eye).normalize(), side = t.clone().cross(slide.up).normalize(), mine = { p: here.p, t, side, up: side.clone().cross(t).normalize() };
      pose(me, mine, 0); me.root.position.copy(slide.eye).addScaledVector(mine.up, -0.8).addScaledVector(t, 1.28);
      me.legL.rotation.x = -0.25 + Math.sin(this.clock * 17) * 0.28; me.legR.rotation.x = -0.25 - Math.sin(this.clock * 17) * 0.28;
      mates.forEach((a, i) => { const at = frame(run + (3.6 + i * 1.7) / tube.long); a.root.visible = run + (3.6 + i * 1.7) / tube.long < 0.985; a.root.scale.setScalar(0.6); pose(a, at, Math.sin(this.clock * 4 + i * 2) * 0.9); a.root.position.copy(at.p).addScaledVector(at.up, -0.62).addScaledVector(at.side, Math.sin(this.clock * 3 + i) * 0.3).addScaledVector(at.t, 0.6); a.shadow.visible = false; a.cheer = 0.4; });
      // Billetes que se escapan: aletean en el tubo y uno los va pasando, cada vez más rápido.
      for (let i = 0; i < billCount; i++) { const at = frame((i + 1.5) / (billCount + 1)), a = i * 2.4 + this.clock * 0.8, far = 0.72 + (i % 3) * 0.17; spare.position.copy(at.p).addScaledVector(at.side, Math.cos(a) * far).addScaledVector(at.up, 0.18 + Math.sin(a) * far * 0.8); spare.quaternion.setFromUnitVectors(V(0, 0, 1), at.t).multiply(this.flutter.setFromEuler(this.tilt.set(Math.sin(this.clock * 5 + i) * 0.7, Math.sin(this.clock * 4 + i * 2) * 0.8, a * 0.6))); spare.scale.setScalar(spare.position.distanceTo(slide.eye) < 2.3 && spare.position.clone().sub(slide.eye).dot(slide.up) < 0.1 ? 0.001 : 1); spare.updateMatrix(); tube.bills.setMatrixAt(i, spare.matrix); }
      // Rayas de velocidad pegadas a la pared: más largas y más rápidas cuanto más se cae.
      for (let i = 0; i < streakCount; i++) { const d = 14 - ((i * 5.37 + this.clock * (6 + rush * 34)) % 15), at = frame(run + d / tube.long), a = i * 2.399; spare.position.copy(at.p).addScaledVector(at.side, Math.cos(a) * 1.3).addScaledVector(at.up, Math.sin(a) * 1.3); spare.quaternion.setFromUnitVectors(V(0, 0, 1), at.t); spare.scale.set(1, 1, rush < 0.08 ? 0.001 : 0.5 + rush * 2.6); spare.updateMatrix(); tube.streaks.setMatrixAt(i, spare.matrix); }
      tube.streaks.instanceMatrix.needsUpdate = true;
      tube.bills.instanceMatrix.needsUpdate = true;
    };
    place(0);
    return new Promise((done) => {
      // El tubo se queda puesto hasta que el cambio de pantalla lo tape: nunca se ve de nuevo el piso perdido.
      const finish = () => { if (over) return; over = true; this.sound.rush(0); this.sound.boom(); slide.clean = () => { this.drop(tube.group); this.drop(hatch.group); this.cast.forEach((a) => { a.head.visible = true; a.root.rotation.set(0, 0, 0); }); this.arcade.stopShow(); this.slide = null; }; done(); };
      this.tweens.push({ t: 0, time: 7.6, step: place, end: finish }); setTimeout(finish, 16000);
    });
  }
  /** Llegada: un tramo de tubo asoma del techo, suelta al equipo en la sala y se recoge. */
  land(): Promise<void> {
    if (this.opts.reduced || this.view !== "room") return Promise.resolve();
    const floor = room.floor + 0.02, low = room.floor + 3.05, path = new CatmullRomCurve3([V(0, 6, 1.4), V(0, 3, 1.4), V(0, 0, 1.4)]), { group } = tubeSkin(path), beam: Obj = new Mesh(new CircleGeometry(tubeWide * 0.92, 28), new MeshBasicMaterial({ color: "#fff6d8", side: DoubleSide, toneMapped: false }));
    beam.rotation.x = Math.PI / 2; beam.position.set(0, 0.5, 1.4); group.add(beam); group.position.y = low; this.scene.add(group); this.arcade.open();
    const homes = this.cast.map((a) => a.root.position.clone()), hit = this.cast.map(() => false), order = this.cast.map((_, i) => (i === this.active ? 0 : i < this.active ? i + 1 : i));
    const step = (k: number) => {
      const t = k * (2.1 + (this.cast.length - 1) * 0.2);
      this.cast.forEach((a, i) => {
        if (!homes[i]) return; const at = t - 0.35 - order[i] * 0.22, down = clamp01(at / 0.5), slide = smooth(clamp01(at / 0.5)); a.root.visible = at > 0; a.shadow.visible = down >= 1;
        a.root.position.set(homes[i].x * slide, floor + 3.4 * (1 - down * down), 1.4 + (homes[i].z - 1.4) * slide);
        if (down >= 1) { const b = at - 0.5, squash = Math.exp(-b * 7) * Math.cos(b * 22) * 0.32; a.root.scale.set(1 + squash * 0.6, 1 - squash, 1 + squash * 0.6); a.cheer = Math.max(a.cheer, 0.3); if (!hit[i]) { hit[i] = true; this.sound.boom(); this.arcade.burst(a.root.position.clone().add(V(0, 0.15, 0)), 14, ["#fff6d8", "#8fce9a", "#ffd766"], 4.5, 0.12); } }
      });
      group.position.y = low + smooth(clamp01((t - 1.05 - (this.cast.length - 1) * 0.2) / 0.7)) * 5;
    };
    step(0);
    return new Promise((done) => {
      let over = false; const finish = () => { if (over) return; over = true; this.drop(group); this.cast.forEach((a, i) => { a.root.scale.setScalar(1); a.root.visible = a.shadow.visible = true; if (homes[i] && this.view === "room") a.root.position.copy(homes[i]); }); if (this.view === "room") this.arcade.stopShow(); done(); };
      this.tweens.push({ t: 0, time: 2.1 + (this.cast.length - 1) * 0.2, step, end: finish }); setTimeout(finish, 6000);
    });
  }
  private elevator(result: RideScore[], gold = false): Promise<RideScore[]> {
    this.view = "lift"; this.gold = gold; this.lift.children[0].visible = false; this.sound.wake();
    if (!gold && !this.disco) { this.disco = partyCabin(); this.lift.add(this.disco.group); } if (this.disco) this.disco.group.visible = !gold;
    if (gold && !this.crown) { this.crown = goldCabin(); this.lift.add(this.crown); } if (this.crown) this.crown.visible = gold;
    if (!gold) result = result.map((r) => ({ ...r, coins: liftPay })); this.sound.fanfare(); this.arcade.open(); this.heard = this.clock; let paid = -1; this.snap = true; this.arrange(); if (this.railParts) this.railParts.group.visible = false;
    const n = this.cast.length;
    this.cast.forEach((a, i) => { a.root.scale.setScalar(0.92); a.root.rotation.set(0, 0, 0); a.root.position.set(-10 + ((i % 2) - (n > 1 ? 0.5 : 0)) * 1, 0, 7.9 - (i >> 1) * 0.9); });
    const place = (k: number) => {
      const from = this.floor ? 0.1 + (this.floor - 1) * 4.6 : room.floor + 0.16, y = from + (0.1 + this.floor * 4.6 - from) * smooth(k);
      this.lift.position.y = y; const beat = this.clock * 6.2, up = Math.max(0, 1 - Math.abs((this.clock - this.leap) / 0.3 - 1)) * 0.7;
      this.cast.forEach((a, i) => { a.root.position.y = y + 0.1 + (gold || this.opts.reduced ? 0 : Math.abs(Math.sin(beat + i * 0.6)) * 0.16 + up); a.cheer = 0.4; if (!gold && !this.opts.reduced) { a.root.rotation.y = Math.sin(beat / 2 + i) * 0.6; a.root.rotation.z = Math.sin(beat + i) * 0.09; } });
      if (!gold) this.revel(y);
      // El contador sube como el interés: despacio al principio y cada vez más rápido.
      const coins = gold ? 0 : Math.round(liftPay * k * k); if (!gold && coins !== paid) { if (paid >= 0) this.sound.coin(coins % 12); paid = coins; this.opts.onRide({ progress: k, driver: 0, coins, treats: 0, games: 0, shield: false, turbo: false, flying: false, fresh: false, key: false, near: null, party: true }); }
      if (gold) { this.crown.getObjectByName("key").rotation.y = this.clock * 2.4; this.arcade.burst(V(-10 + (Math.random() - 0.5) * 2.4, y - 0.1, 8.6), 2, ["#ffd766", "#fff3a6", "#ffffff"], 2.6, 0.2, 0.5); }
    };
    const finish = () => { this.lift.position.y = room.floor + 0.16; this.view = "arrived"; this.snap = true; this.gold = false; this.cast.forEach((a) => { a.root.rotation.set(0, 0, 0); a.head.visible = a.shadow.visible = a.legL.visible = a.legR.visible = a.body.children[0].visible = true; }); this.arcade.stopShow(); this.arrange(); this.celebrate(); return result; };
    // Con movimiento reducido, la cabina sube despacio y la cámara se queda quieta afuera.
    if (this.opts.reduced) { place(0); return this.stage(gold ? 5.2 : 7, place).then(finish); }
    return this.shoot(gold, place).then(finish);
  }
  /** Un tramo de animación. Si el teléfono va muy lento, termina igual. */
  private stage(time: number, step: (k: number) => void): Promise<void> {
    return new Promise((done) => {
      let over = false; const end = () => { if (over) return; over = true; done(); };
      this.tweens.push({ t: 0, time, step: (k) => { if (!over) step(k); }, end }); setTimeout(end, time * 2200);
    });
  }
  /** Dentro del ascensor: por dónde va la cabina y hacia dónde se mira. */
  private cage: { eye: Obj; look: Obj; rush: number } | null = null;
  /** El viaje completo: el equipo baila en la cabina, se cierran las puertas y, por dentro, sale disparado por el pozo hasta el mirador. */
  private async shoot(gold: boolean, outside: (k: number) => void) {
    // El pozo por dentro va separado de la fachada: así ninguna piedra se mete en la cabina.
    const { signal } = this.abort, X = -14, Z = 7.6; outside(0);
    await this.stage(2, () => outside(0)); if (signal.aborted) return;
    await this.opts.onDoors(); if (signal.aborted) return;
    const from = this.lift.position.y, ride = makeLaunch(gold, gold ? ["★", "★ ★", "★ ★ ★"] : signTimes.map((k) => `${this.opts.gain.toUpperCase()} +$${earnedAt(k, liftPay)}`), this.coinShape, this.coinPaint);
    ride.group.position.set(X, from, Z); this.scene.add(ride.group); this.shaft.visible = this.lift.visible = false;
    const me = this.cast[this.active] ?? this.cast[0], mates = this.cast.filter((a) => a !== me), isa = this.isa, home = isa.root.position.clone(), turn = isa.root.rotation.y;
    // Isa acompaña cuando hay sitio: nadie sube solo.
    if (mates.length < 2) mates.push(isa);
    const cage = this.cage = { eye: V(), look: V(), rush: 0 }; let paid = 0, shot = false; this.snap = true;
    const place = (k: number) => {
      const y = climbAt(k), fast = clamp01(Math.abs(climbAt(k + 0.004) - climbAt(k - 0.004)) / 0.008 / (launch.height * 2.9)), float = smooth(clamp01((k - launch.top + 0.03) / 0.08)) * (1 - smooth(clamp01((k - launch.fall + 0.03) / 0.05))), c = this.clock, up = Math.max(0, 1 - Math.abs((c - this.leap) / 0.3 - 1));
      if (!shot && k > launch.start) { shot = true; this.sound.whoosh(); this.sound.boom(); }
      ride.step(c, y, fast, float); cage.rush = fast; this.sound.rush(4 + fast * 20); this.sound.groove(c - this.heard, float > 0.5 ? 0.8 : 1.25 + fast * 0.4); this.heard = c;
      // Arriba la mirada gira hacia la torre y la ciudad, y vuelve.
      const sway = Math.sin(c * 1.7) * 0.05 + Math.sin(clamp01((k - launch.top) / (launch.fall - launch.top)) * Math.PI) * 0.62 * float;
      // Los compañeros bailan al frente; arriba, sin peso, flotan y giran despacio.
      const base = from + y, press = shot ? 1 - fast * 0.1 : 0.94;
      const snug = this.camera.aspect < 1 && mates.length > 1, build = snug ? 0.7 : 0.86, gap = snug ? 0.74 : 0.98;
      mates.forEach((a, i) => {
        const side = i - (mates.length - 1) / 2, hop = Math.abs(Math.sin(c * 6.2 + i * 0.7)) * 0.16 * (1 - float) + up * 0.5;
        a.root.visible = true; a.shadow.visible = false; a.cheer = 0.4; a.root.scale.set(build, build * press, build);
        a.root.position.set(X + side * gap + Math.sin(sway) * 1.6 * float, base + 0.06 + hop + float * (0.75 + Math.sin(c * 1.6 + i * 2) * 0.28), Z - 0.95 + Math.abs(side) * 0.22);
        a.root.rotation.set(Math.sin(c * 1.1 + i) * 0.35 * float, Math.sin(c * 3.1 + i) * 0.45 * (1 - float) + Math.sin(c * 0.9 + i) * 0.9 * float, Math.sin(c * 6.2 + i) * 0.09 * (1 - float) + Math.sin(c * 0.8 + i * 1.7) * 0.4 * float);
      });
      // La mirada: al frente con el equipo, arriba durante el disparo, la ciudad desde el mirador y de vuelta al frente.
      const lift = smooth(clamp01((k - launch.start) / 0.09)) * (1 - smooth(clamp01((k - launch.top + 0.14) / 0.13))), tip = -0.02 + lift * 0.62 - float * 0.46, shake = fast * fast * 0.035;
      cage.eye.set(X + Math.sin(c * 47) * shake, base + 1.62 + float * 0.3 + up * 0.22 + Math.sin(c * 53) * shake, Z + 1.42); cage.look.copy(cage.eye).add(V(Math.sin(sway) * 5, Math.tan(tip) * 5, -Math.cos(sway) * 5));
      if (me) { me.head.visible = false; me.shadow.visible = false; me.root.visible = lift > 0.15; me.body.children[0].visible = me.legL.visible = me.legR.visible = false; me.cheer = 0.4; const tall = this.camera.aspect < 1, size = tall ? 0.42 : 0.6; me.root.scale.setScalar(size); me.root.position.set(cage.eye.x, cage.eye.y - size * 1.32 + (tall ? 0.16 : 0.04), cage.eye.z - (tall ? 0.42 : 0.2)); me.root.rotation.set(-tip * 0.8, Math.PI + sway, 0); }
      if (!gold) { const coins = earnedAt(k, liftPay); if (coins !== paid) { this.sound.coin(coins % 12); paid = coins; } this.opts.onRide({ progress: k, driver: 0, coins, treats: 0, games: 0, shield: false, turbo: false, flying: false, fresh: false, key: false, near: null, party: true }); }
      if (float > 0.3 && Math.random() < 0.5) this.arcade.burst(V(X + (Math.random() - 0.5) * 4, base + 1 + Math.random() * 3, Z - 3 + Math.random() * 1.5), 2, gold ? ["#ffd766", "#fff3a6", "#ffffff"] : bulbs, 1.6, 0.16, 0.05);
    };
    place(0); await this.stage(8.6, place);
    if (!signal.aborted) { this.sound.rush(0); this.sound.go(); await this.opts.onDoors(); }
    this.cage = null; this.drop(ride.group); isa.root.position.copy(home); isa.root.rotation.set(0, turn, 0); isa.root.scale.setScalar(1); isa.shadow.visible = true;
  }
  /** Luces, música y lluvia de monedas alrededor de la cabina. */
  private revel(y: number) {
    const { ball, lamps, beams, paint } = this.disco!, c = this.clock, still = this.opts.reduced; this.sound.groove(c - this.heard, 1.25); this.heard = c;
    ball.rotation.y = still ? 0 : c * 1.6;
    // Los colores corren por los bombillos, sin destellos.
    const step = still ? 0 : Math.floor(c * 4); lamps.forEach((l, i) => { l.material = paint[(i + step) % 6]; });
    beams.forEach((b, i) => { b.rotation.z = (i - 2) * 0.5 + (still ? 0 : Math.sin(c * 1.3 + i * 1.7) * 0.35); });
    if (!still) this.arcade.burst(V(-10 + (Math.random() - 0.5) * 7, y + 6.4, 7.4 + Math.random() * 1.6), 1, ["#ffd766", "#f2b632", ...bulbs], 1.4, 0.26, 0.9);
  }

  private stepRide(dt: number) {
    const ride = this.ride!, { run, cars } = ride, flew = run.flight, was = run.lane;
    if (run.flight) {
      let x = this.pad.x + this.drag.x, y = this.pad.y + this.drag.y; this.keys.forEach((k) => { x += this.sides[k] ?? 0; y += this.talls[k] ?? 0; });
      run.stick.x = Math.max(-1, Math.min(1, x)); run.stick.y = Math.max(-1, Math.min(1, y));
    }
    for (const e of run.step(dt)) this.reactRide(e);
    if (run.flight && !flew) ride.cars.forEach((c, i) => { const look = avatars.find((v) => v.id === this.party[i]) ?? avatars[0]; c.plane = makePlane(i, cars.length, look.bottom, look.accent); c.plane.scale.setScalar(0.01); c.car.add(c.plane); });
    ride.jolt = Math.max(0, ride.jolt - dt * 2); if (run.flight) ride.flown += dt;
    // La pista sale de la fachada cuando el avión ya viene bajando.
    if (run.flight && !this.runway && run.s > run.flight.length - 110) { this.undock(); this.runway = makeRunway(this.opts.signs[this.floor + 1]); this.runway.position.set(0, run.flight.at(run.flight.length).p.y, 7.75); this.scene.add(this.runway); }
    if (this.runway) this.runway.scale.z = Math.max(0.01, smooth(Math.min(1, (run.s - run.flight!.length + 110) / 30)));
    // Frenada en la estación: chispas en las ruedas, luces que pasan a verde y el tope que cede.
    const left = this.rail!.length - run.s;
    // La estación de llegada aparece a mitad del viaje: al salir quedaría encima y taparía el vagón.
    if (this.station) this.station.group.visible = !run.flight && run.progress > 0.45;
    if (this.station && !run.flight) {
      const at = Math.abs(run.at(run.s).p.x + stop.end * this.dir); this.station.lamps.forEach((lamp, i) => lamp.material.color.set(left < 16 && (run.park || at > i * 1.8 - 0.6) ? "#5dff9a" : Math.sin(this.clock * 9 - i * 0.8) > 0 ? "#ff4f3f" : "#7a1f1a"));
      if (left < 12 && !run.park && run.v > 1) for (const side of [-2.1, 2.1]) { const f = run.at(run.s - Math.random() * 2); arcadeSpark(this.arcade, f.p.clone().addScaledVector(f.right, side).addScaledVector(f.up, 0.1)); }
      this.station.pad.scale.x = run.park ? 1 - Math.exp(-run.park * 3) * Math.abs(Math.cos(run.park * 9)) * 0.5 : 1;
    }
    if (run.park) { this.tellRide(); this.arcade.wind((s) => run.at(s), run.s, 0); this.stepOff(dt); if (run.done) this.endRide(); return; }
    this.leadCar(cars[0].car, (run.lane - was) / Math.max(dt, 1e-3));
    // Los vagones de atrás pasan por donde pasó el primero: saltan, viran y dan la vuelta en el mismo punto.
    const lead = cars[0].car, { path } = ride;
    if (!path.length) for (let i = 0; i < 24; i++) { run.place(this.holder, Math.max(0, run.s - i * 0.4), 0, 0.04); path.push({ p: this.holder.position.clone(), q: this.holder.quaternion.clone(), far: -i * 0.4 }); }
    path.unshift({ p: lead.position.clone(), q: lead.quaternion.clone(), far: path[0].far + lead.position.distanceTo(path[0].p) }); if (path.length > 260) path.pop();
    cars.forEach((c, i) => {
      if (i) {
        const goal = path[0].far - i * carGap, n = path.findIndex((q) => q.far <= goal), b = path[n < 0 ? path.length - 1 : n], a = path[Math.max(0, (n < 0 ? path.length : n) - 1)], k = a.far > b.far ? Math.max(0, Math.min(1, (goal - b.far) / (a.far - b.far))) : 0;
        c.car.position.lerpVectors(b.p, a.p, k); c.car.quaternion.slerpQuaternions(b.q, a.q, k);
      }
      if (c.plane) {
        const grow = Math.min(1, ride.flown * 1.6 - i * 0.15); c.plane.scale.setScalar(Math.max(0.01, grow < 1 ? Math.max(0, grow) * (1 + Math.sin(Math.max(0, grow) * Math.PI) * 0.35) : 1));
        const flame = c.plane.getObjectByName("flame"); if (flame) flame.scale.set(1, 1, 0.22 + Math.abs(Math.sin(this.clock * 37)) * 0.1 + (run.turbo ? 0.25 : 0));
      }
      const a = this.cast[i], drop = -run.at(run.s - i * carGap).t.y, up = Math.max(run.loop ? 1 : run.flight ? 0.35 + Math.abs(run.vy) * 0.08 : run.y > 0.1 ? 0.75 : 0, Math.min(1, (drop - 0.15) * 3));
      a.armL.rotation.x = a.armR.rotation.x = -0.9 - up * 2; a.armL.rotation.z = -up * 0.35; a.armR.rotation.z = up * 0.35;
      a.head.rotation.x = -up * 0.2; a.body.position.y = 0; a.body.rotation.z = run.flight ? run.vx * 0.02 : 0;
    });
    // Al despegar el tren, la vía se deshace en monedas y confeti.
    if (run.flight && !ride.gone && run.s > cars.length * carGap + 1) { ride.gone = true; this.railParts!.group.visible = false; for (let i = 1; i < 8; i++) this.arcade.burst(this.rail!.at((i / 8) * this.rail!.length).p, 26, ["#d9483b", "#f2b632", "#ffd9a0"], 9, 0.5); this.sound.boom(); }
    const tail = cars[cars.length - 1].car, back = tail.localToWorld(V(0, 0.45, run.flight ? -2.6 : -1));
    if (run.flight) {
      this.bubbles.blow(dt, back, run.at(run.s).t, run.turbo || run.loop ? 105 : 76);
    } else if (run.turbo) this.arcade.burst(back, 2, ["#ff8fc0", "#fff1dc", "#9fe0c0"], 2.4, 0.26, 0.2);
    if (run.flight) this.bubbles.step(dt, this.clock, this.camera.position);
    this.arcade.wind((s) => run.at(s), run.s, run.flight ? (0.7 + (run.turbo ? 0.3 : 0)) * Math.min(1, Math.max(0, run.v - 5) / 9) : (run.v - 7) / 9);
    // En la vía los artículos van más grandes, y más todavía en un teléfono de pie: se distinguen desde lejos.
    const big = this.camera.aspect < 1 ? 1.36 : 1.22;
    const holder = this.holder, count = { coin: 0, ice: 0, game: 0, block: 0, green: 0, ring: 0, key: 0 }, meshes = { coin: this.coinItems, ice: this.treatItems, game: this.gameItems, block: this.blockItems, green: this.greenItems, ring: this.ringItems, key: this.keyItems };
    for (const item of run.items) {
      if (item.s < run.s - 9 || item.s > run.s + 72 || item.taken || count[item.kind] >= meshes[item.kind].instanceMatrix.count) continue;
      const fixed = item.kind === "block", grow = Math.min(1, (run.s + 72 - item.s) / 10);
      run.place(holder, item.s, run.flight ? item.lane : item.lane * laneWidth, fixed ? 0.05 : 0.85 + item.high + Math.sin(this.clock * 3 + item.s) * 0.06);
      if (item.kind === "ring") holder.rotateZ(this.clock); else if (!fixed) holder.rotateY(this.clock * (item.kind === "game" ? 1.6 : 2.4) + item.s * 0.4);
      holder.scale.setScalar(grow * (item.kind === "green" ? 1.9 + Math.sin(this.clock * 7) * 0.2 : item.kind === "game" ? 1.15 : item.kind === "block" ? 1 : item.kind === "key" ? 1.9 + Math.sin(this.clock * 6) * 0.2 : item.kind === "ring" ? 1.5 + Math.sin(this.clock * 5 + item.s) * 0.06 : run.flight ? 1.6 : 1.25) * (run.flight || fixed || item.kind === "key" || item.kind === "green" ? 1 : big)); holder.updateMatrix();
      meshes[item.kind].setMatrixAt(count[item.kind]++, holder.matrix);
      // El comodín echa una columna de chispas doradas: se ve desde lejos.
      if (item.kind === "key" && item.s < run.s + 60) this.arcade.burst(holder.position.clone().add(V(0, Math.random() * 7, 0)), 1, ["#ffd766", "#fff3a6", "#ffffff"], 1.2, 0.24, 0);
      if (item.kind === "green" && item.s < run.s + 45) this.arcade.burst(holder.position, 1, ["#8dff7a", "#ffffff"], 2.5, 0.16, 0);
    }
    // Estela en el carril propio: en la espiral deja claro por cuál vuelta se sigue y dónde va a caer el vagón.
    let mark = 0;
    if (!run.flight) for (let d = 2.4 - (run.s % 1.7); mark < 14; d += 1.7) { if (d < 1.4) continue; if (run.s + d > this.rail!.length - 10) break; run.place(holder, run.s + d, (run.lane + (run.aim - run.lane) * Math.min(1, d / 5)) * laneWidth, 0.12); holder.scale.set(1 - mark * 0.03, 1, 1); holder.updateMatrix(); this.wake.setMatrixAt(mark++, holder.matrix); }
    this.wake.count = mark; this.wake.instanceMatrix.needsUpdate = true;
    for (const kind of ["coin", "ice", "game", "block", "green", "ring", "key"] as const) { meshes[kind].count = count[kind]; meshes[kind].instanceMatrix.needsUpdate = true; }
    this.sound.rush(run.v); this.sound.groove(dt, run.turbo || run.flight ? 1.4 : 1.1);
    this.tellRide();
    if (run.done) this.endRide();
  }
  /** Marcador del viaje: también se actualiza mientras frenan y se bajan. */
  private tellRide() {
    const ride = this.ride!, { run } = ride; if (this.clock - ride.told < 0.1) return; ride.told = this.clock;
    const total = (key: "coins" | "treats" | "games") => run.score.reduce((t, r) => t + r[key], 0);
    this.opts.onRide({ progress: run.progress, driver: run.driver, coins: total("coins"), treats: total("treats"), games: total("games"), shield: run.shield, turbo: run.turbo > 0, flying: !!run.flight, fresh: !!run.flight && ride.flown < 4, key: run.score.some((r) => r.key), near: this.keyAhead() });
  }
  private keyAhead() {
    const { run } = this.ride!, key = run.items.find((i) => i.kind === "key" && !i.taken && i.s > run.s && i.s < run.s + 45); if (!key) return null;
    const toward = (d: number, slack: number) => Math.abs(d) < slack ? 0 : Math.sign(d);
    return run.flight ? { x: toward(key.lane - run.x, 1), y: toward(key.high - run.y, 1) } : { x: toward(key.lane - run.aim, 0.5), y: 1 };
  }
  /** Ya frenaron: cada avatar salta de su puesto al balcón, uno tras otro. */
  private stepOff(dt: number) {
    const { run, off, cars } = this.ride!, n = this.cast.length;
    this.cast.forEach((a, i) => {
      const k = Math.max(0, Math.min(1, (run.park - 0.7 - i * 0.22) / 0.8)); if (!k) return;
      if (!off![i]) { this.scene.attach(a.root); off![i] = { p: a.root.position.clone(), q: a.root.quaternion.clone() }; this.sound.note(420 + i * 90, 0, 0.14, "sine", 0.08); }
      const { p, q } = off![i]!; a.root.position.lerpVectors(p, V((i - (n - 1) / 2) * 1.5, 0.25 + this.floor * 4.6, 6.7), smooth(k)); a.root.position.y += Math.sin(k * Math.PI) * 1.7;
      a.root.quaternion.slerpQuaternions(q, new Quaternion(), smooth(k)); a.legL.rotation.x = a.legR.rotation.x = -1.35 * (1 - k); a.shadow.visible = k === 1;
      a.armL.rotation.set(-2.7, 0, -0.35); a.armR.rotation.set(-2.7, 0, 0.35); a.head.rotation.x = 0; a.body.rotation.z = 0;
    });
    cars.forEach((c) => { const flame = c.plane?.getObjectByName("flame"); if (flame) flame.scale.multiplyScalar(Math.max(0, 1 - dt * 5)); });
    if (run.flight) this.bubbles.step(dt, this.clock, this.camera.position);
  }
  /** El primer vagón: en la vía sigue su carril; en el aire se inclina, sube, baja, gira de costado y da la vuelta completa. */
  private leadCar(car: Obj, slide: number) {
    const { run } = this.ride!;
    if (!run.flight) { run.place(car, run.s, run.lane * laneWidth, 0.04 + run.y); car.rotateY(-slide * 0.07); car.rotateZ(slide * 0.05); if (run.y > 0) car.rotateX(-run.vy * 0.03); return; }
    const turn = run.loop ? (1 - run.loop) * Math.PI * 2 : 0, round = turn - Math.sin(turn) * 0.12;
    run.place(car, run.s + Math.sin(turn) * loopSize, run.x, 0.04 + run.y + (1 - Math.cos(turn)) * loopSize);
    car.rotateY(-run.vx * 0.045); car.rotateX(-run.vy * 0.075 - round); car.rotateZ(run.vx * 0.085);
  }
  private reactRide(e: RideEvent) {
    const ride = this.ride!, { run } = ride, near = run.at(run.s + 1), at = near.p.clone().addScaledVector(near.up, 1 + (run.flight ? run.y : 0)).addScaledVector(near.right, run.flight ? run.x : run.lane * laneWidth), { sound, arcade } = this;
    if (e.type === "coin") { sound.coin(run.streak); arcade.burst(at, 7, ["#ffd766", "#fff3d6"], 5, 0.16); arcade.say("+$1", "#ffd766", at); }
    else if (e.type === "ice") { sound.whoosh(); sound.note(1040, 0, 0.2, "sine", 0.08); arcade.burst(at, 26, ["#ff8fb8", "#fff1dc", "#9fe0c0"], 8, 0.24); arcade.wave(at, "#ff8fb8", 3.4); ride.jolt = 0.25; }
    else if (e.type === "game") { sound.good(); arcade.burst(at, 26, ["#8a6ff0", "#5ff0e0", "#ffcc33"], 8, 0.22); arcade.wave(at, "#8a6ff0", 3.6); }
    else if (e.type === "crash" || e.type === "shield") { sound.boom(); if (e.type === "crash") sound.bad(); arcade.burst(at, 44, e.type === "crash" ? ["#e8604c", "#ffffff", "#1d1410"] : ["#5ff0e0", "#8a6ff0", "#ffffff"], 11, 0.3); arcade.wave(at, e.type === "crash" ? "#ff6b5e" : "#5ff0e0", 5); ride.jolt = e.type === "crash" ? 1 : 0.4; if (e.amount) arcade.say(`−$${e.amount}`, "#ff8f80", at); }
    else if (e.type === "green") { sound.good(); sound.whoosh(); arcade.burst(at, 90, ["#8dff7a", "#ffe14d", "#ffffff"], 14, 0.34); arcade.wave(at, "#8dff7a", 9); arcade.wave(at, "#ffffff", 6); ride.jolt = 0.6; }
    else if (e.type === "key") { sound.fanfare(); arcade.burst(at, 120, ["#ffd766", "#fff3a6", "#ffffff", "#f2b632"], 15, 0.36); arcade.wave(at, "#ffd766", 10); arcade.wave(at, "#ffffff", 6); arcade.say(this.opts.joker, "#ffe58a", at); ride.jolt = 0.5; }
    else if (e.type === "jump") { sound.note(330, 0, 0.14, "sine", 0.08); sound.note(560, 0.06, 0.16, "sine", 0.07); }
    else if (e.type === "ring") { sound.good(); sound.coin(run.streak); arcade.burst(at, 40, ["#ffd766", "#fff3a6", "#8dff7a"], 12, 0.3); arcade.wave(at, "#ffd766", 7); arcade.say(`+$3 ${this.opts.gain}`, "#ffe58a", at); }
    else if (e.type === "touch") { sound.boom(); sound.note(150, 0, 0.3, "square", 0.05); ride.jolt = 0.45; for (const x of [-1, 1]) arcade.burst(run.at(run.s).p.clone().addScaledVector(run.at(run.s).right, x), 26, ["#ffffff", "#dfe6ea"], 6, 0.36, 0.2); }
    else if (e.type === "park") { sound.rush(0); sound.good(); ride.off = this.cast.map(() => null); }
    else if (e.type === "loop") { sound.whoosh(); sound.note(260, 0, 0.5, "triangle", 0.07); sound.note(780, 0.35, 0.5, "triangle", 0.06); }
    else if (e.type === "land") { sound.note(110, 0, 0.12, "sine", 0.14); arcade.burst(run.at(run.s).p, 10, ["#ffd766", "#ffffff"], 5, 0.14); ride.jolt = Math.max(ride.jolt, 0.2); }
  }
  private holder: Obj = new Group();

  // ---------- Cuadro a cuadro ----------
  private stepActor(a: Actor, dt: number, riding: boolean) {
    a.phase += dt;
    a.blink -= dt; a.lids.visible = a.blink < 0.11; if (a.blink < 0) a.blink = 2 + Math.random() * 3.5;
    if (riding) return;
    const swing = 0, calm = this.opts.reduced ? 0 : 1;
    const ease = (joint: Obj, axis: "x" | "z", to: number) => { joint.rotation[axis] += (to - joint.rotation[axis]) * Math.min(1, dt * 16); };
    a.cheer = Math.max(0, a.cheer - dt);
    const joy = a.cheer > 0 ? 1 : 0;
    ease(a.legL, "x", swing); ease(a.legR, "x", -swing);
    ease(a.armL, "x", joy ? -2.9 : -swing * 0.9); ease(a.armR, "x", joy ? -2.9 : swing * 0.9);
    ease(a.armL, "z", joy ? -0.3 : -0.1); ease(a.armR, "z", joy ? 0.3 : 0.1);
    const idle = Math.sin(a.phase * 2.2) * calm;
    a.body.position.y = joy * calm * Math.abs(Math.sin(a.phase * 9)) * 0.32 + idle * 0.012;
    a.head.rotation.z = idle * 0.03; a.head.rotation.x = 0;
  }
  private stepKeys() {
    const play = this.arcade.play; if (!play) return;
    let dir = this.walking; this.keys.forEach((k) => { dir += this.sides[k] ?? 0; });
    dir += this.pad.x + (this.arcade.play instanceof GardenPlay ? this.drag.x : 0); play.dir = Math.abs(dir) < 0.35 ? 0 : Math.sign(dir);
    if (play instanceof GardenPlay) { let up = this.pad.y + this.drag.y; this.keys.forEach((k) => { up += this.talls[k] ?? 0; }); play.tilt = Math.abs(up) < 0.35 ? 0 : Math.sign(up); }
  }

  /** La llegada se mira de cerca. En el tren, desde el lado libre de la espiral: así la vía sigue completa y no estorba. */
  private landing(aspect: number) {
    const y = this.floor * 4.6, tall = aspect < 1;
    if (this.ride?.run.flight) return { eye: V(5.5, y + 5.4, 14 + 12 * Math.max(1, 1.15 / aspect)), look: V(0, y + 1.2, 9.4), fov: 46 };
    return { eye: V(8.6 * this.dir, y + 3.7, tall ? 23 : 20.5), look: V(3.2 * this.dir, y + 1.5, 9.4), fov: tall ? 74 : 54 };
  }
  private stepCamera(dt: number) {
    const cam = this.camera, aspect = cam.aspect;
    let eye: Obj, look: Obj, fov = 40, speed = 4;
    if (this.view === "ride" && this.ride?.run.park) {
      cam.up.lerp(V(0, 1, 0), Math.min(1, dt * 4)).normalize(); ({ eye, look, fov } = this.landing(aspect)); speed = 2.6;
    } else if (this.view === "ride" && this.ride) {
      const { run, cars, jolt } = this.ride, shot = rideShot(run, cars.length, aspect), shake = Math.sin(this.clock * 61) * jolt * jolt * 0.35;
      ({ look, fov } = shot); eye = shot.eye.addScaledVector(shot.up, shake).addScaledVector(run.at(run.s).right, shake); speed = 9;
      if (this.snap) cam.up.copy(shot.up); else cam.up.lerp(shot.up, Math.min(1, dt * 4)).normalize();
      // Al entrar a la estación o a la pista la cámara se abre a un lado: se ve sobre qué frena.
      const near = smooth(clamp01((run.s - run.track.length + 24) / 15));
      if (near) { const wide = this.landing(aspect); if (!run.flight) wide.look.lerp(run.at(run.s).p.add(V(0, 0.6, 0)), clamp01((run.track.length - run.s) / 12) * 0.8); eye.lerp(wide.eye, near); look.lerp(wide.look, near); cam.up.lerp(V(0, 1, 0), near).normalize(); fov += (wide.fov - fov) * near; speed = 9 - near * 5; }
    } else if (this.view === "play" && this.arcade.play) {
      const shot = this.arcade.shot(aspect); ({ eye, look, fov, speed } = shot);
      if (this.snap) cam.up.copy(shot.up); else cam.up.lerp(shot.up, Math.min(1, dt * 5)).normalize();
    } else {
      cam.up.set(0, 1, 0);
      const px = this.opts.reduced ? 0 : this.pointer.x, py = this.opts.reduced ? 0 : this.pointer.y;
      if (this.view === "setup") {
        const wide = Math.max(1, 1.25 / aspect);
        eye = V(3 + px * 0.8, room.floor + 1.7 + py * 0.3, 11.2 + 8.6 * wide); look = V(0, 0.2, 4); fov = 54;
      } else if (this.view === "room") {
        // Presentación del turno: el avatar en primer plano y la cámara dando la vuelta despacio.
        const a = this.opts.reduced ? 0.2 : Math.sin(this.clock * 0.35) * 0.42, d = aspect < 1 ? 7.4 : 6;
        eye = V(Math.sin(a) * d + px * 0.4, room.floor + 1.7 + py * 0.2, 1.4 + Math.cos(a) * d); look = V(aspect < 1.2 ? 0 : 1.7, room.floor + (aspect < 1 ? 0.7 : 1.5), 0.6); fov = 46;
      } else if (this.view === "lift" && this.cage) { eye = this.cage.eye.clone(); look = this.cage.look.clone(); fov = (aspect < 1 ? 84 : 68) + this.cage.rush * 22; speed = 60;
      } else if (this.view === "lift" && this.gold) { const y = this.lift.position.y; eye = V(-7.6, y + 2.9, 8.6 + 9 * Math.max(1, 0.8 / aspect)); look = V(-9.7, y + 2.8, 7.6); fov = 44; speed = 8;
      } else if (this.view === "lift") { const y = this.lift.position.y; eye = V(-9.4, y + 2.4, 8.6 + 7.4 * Math.max(1, 0.8 / aspect)); look = V(-10, y + 2.2, 7.6); fov = 46; speed = 8; }
      else if (this.view === "tube" && this.slide) { const { inside, up } = this.slide; eye = this.slide.eye.clone(); look = this.slide.look.clone(); cam.up.copy(up); fov = inside ? (aspect < 1 ? 88 : 72) + this.slide.rush * (aspect < 1 ? 26 : 34) : 46; speed = inside ? 60 : 24; }
      else { eye = this.floor ? V(2.4 + px * 0.5, 2.7 + this.top + py * 0.2, 9 + (this.floor > 4 ? 6.4 : 4.6) * Math.max(1, 1.1 / aspect)) : V(3 + px * 0.6, 4 + py * 0.3, 9.5 + 7 * Math.max(1, 1.15 / aspect)); look = V(0, 2.0 + this.top, 5.6); fov = 44; }
    }
    const k = this.snap || this.opts.reduced ? 1 : 1 - Math.exp(-dt * speed);
    cam.position.lerp(eye, k); this.look.lerp(look, k);
    cam.fov += (fov - cam.fov) * (this.snap ? 1 : Math.min(1, dt * 4));
    cam.updateProjectionMatrix(); cam.lookAt(this.look); this.snap = false;
    // Al llegar la vía se guarda: así no tapa a los avatares.
    if (this.railParts) { this.railParts.front.visible = this.view === "ride"; if (this.view === "arrived") this.railParts.group.visible = false; }
  }

  private stepLight(dt: number) {
    const mood = this.arcade.mood(), k = Math.min(1, dt * 3), day = mood?.day ?? 1;
    this.hemi.intensity += (0.95 * day - this.hemi.intensity) * k; this.sun.intensity += (2.7 * day - this.sun.intensity) * k; this.scene.environmentIntensity += (0.32 * day - this.scene.environmentIntensity) * k;
    for (const light of [...this.world.vault.lights, ...(this.halls[this.floor]?.lights ?? [])]) light.color.lerp(mood?.color ?? this.warm, k);
  }
  private stepConfetti(dt: number) {
    if (!this.confetti.count) return;
    const at = new Matrix4(), q = new Quaternion(), one = V(1, 1, 1);
    let alive = false;
    this.bits.forEach((b, i) => {
      b.v.y -= 9 * dt; b.v.multiplyScalar(1 - dt * 0.9); b.p.addScaledVector(b.v, dt); b.r.x += b.w * dt; b.r.y += b.w * 0.7 * dt;
      const floor = this.view === "arrived" ? this.top - 6 : room.floor;
      if (b.p.y > floor) alive = true;
      q.setFromAxisAngle(V(Math.sin(b.r.y), Math.cos(b.r.y), 0.3).normalize(), b.r.x);
      this.confetti.setMatrixAt(i, at.compose(b.p, q, one));
    });
    this.confetti.instanceMatrix.needsUpdate = true;
    if (!alive) this.confetti.count = 0;
  }

  private tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick); this.beat = performance.now();
    // Un fallo suelto no apaga el juego; si se repite, se arma la escena de nuevo.
    try { this.draw(now); this.faults = 0; } catch (error) { if (!this.faults) console.error(error); if (++this.faults > 20) this.lose(); }
  };
  /** Pausa el reto mientras se decide si usar la llave: queda la última imagen quieta. */
  hold = false;
  private draw(now: number) {
    if (this.hold) { this.last = 0; return; }
    const raw = this.last ? (now - this.last) / 1000 : 0.016, dt = Math.min(0.2, raw);
    this.last = now; this.clock += dt;
    this.adapt(raw); this.shade();
    this.stepKeys();
    for (const t of [...this.tweens]) {
      t.t += dt; t.step(Math.min(1, t.t / t.time));
      if (t.t >= t.time) { this.tweens.splice(this.tweens.indexOf(t), 1); t.end?.(); }
    }
    // El viaje sigue el reloj aunque el teléfono dibuje pocos cuadros: se avanza en pasos cortos, nunca en cámara lenta.
    for (let rest = dt; rest > 1e-4 && this.ride; rest -= 0.05) this.stepRide(Math.min(0.05, rest));
    this.cast.forEach((a, i) => this.stepActor(a, dt, this.ride !== null || this.view === "play" && i === this.active));
    for (let rest = dt; rest > 1e-4; rest -= 0.06) this.arcade.step(Math.min(0.06, rest), this.cast[this.active]);
    const factory = this.view === "play" && this.arcade.play?.kind === "belt", roof = this.halls[2]?.roof;
    if (roof) roof.visible = !factory; if (!this.cage) this.isa.root.position.x = factory ? 4.9 : 1.9;
    this.stepActor(this.isa, dt, false);
    if (!this.opts.reduced) { this.world.sky.rotation.y += dt * 0.004; this.halls[this.floor]?.gears?.forEach((g, i) => { g.rotation.z += dt * (i % 2 ? -0.9 : 0.55); }); }
    this.stepConfetti(dt); this.stepLight(dt); this.stepCamera(dt);
    this.renderer.render(this.scene, this.camera);
  }

  /** Si el equipo va lento casi un segundo seguido, baja la nitidez un escalón; el segundo escalón deja fijas las sombras. */
  private adapt(raw: number) {
    if (raw > 0.5 || this.quality >= 4) return;
    // Los dos últimos escalones se notan: solo si va por debajo de 28 cuadros por segundo.
    this.slow = raw > (this.quality < 2 ? 0.025 : 0.036) ? this.slow + raw : Math.max(0, this.slow - raw * 1.5);
    if (this.slow < 0.9) return;
    this.slow = -0.4; this.quality += 1; if (this.quality === 2) return;
    this.ratio = Math.min(this.ratio, [0, 1.15, 0, 0.95, 0.8][this.quality]); this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(this.width, this.height, false);
  }
  /** Sombras vivas o fijas. En los viajes desde un teléfono quedan fijas: redibujarlas en cada cuadro casi duplica el trabajo. */
  private shade() {
    const map = this.renderer.shadowMap, live = this.quality < 2 && !(this.phone && this.traveling); if (!map.enabled || live === map.autoUpdate) return;
    map.autoUpdate = live; if (live) return;
    // La última sombra se toma sin el equipo: si no, quedaría pintada donde estaba.
    const movers = [...this.cast.map((a) => a.root), ...(this.ride?.cars.map((c) => c.car) ?? [])], seen = movers.map((o) => o.visible);
    movers.forEach((o) => { o.visible = false; }); map.needsUpdate = true; this.renderer.render(this.scene, this.camera); movers.forEach((o, i) => { o.visible = seen[i]; });
  }

  dispose() {
    this.abort.abort(); cancelAnimationFrame(this.frame);
    this.observers.forEach((o) => o.disconnect()); this.sound.close();
    this.scene.traverse((o: Obj) => { o.geometry?.dispose(); });
    this.scene.environment?.dispose(); this.dome.material.map.dispose();
    this.arcade.dispose(); this.renderer.dispose(); if (!this.lost) this.renderer.forceContextLoss();
  }
}
