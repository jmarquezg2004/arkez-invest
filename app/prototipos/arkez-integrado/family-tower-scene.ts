// Motor 3D de La Torre del Ahorro. Solo se descarga al tocar «Jugar»; las reglas viven en family-tower-logic.ts.
import {
  ACESFilmicToneMapping, BackSide, BoxGeometry, CanvasTexture, Color, DirectionalLight, Fog, Group, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Quaternion, Scene, SphereGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { avatars } from "./family-tower-data";
import { Arcade, type ArcadeSetup, type PlayInfo } from "./family-tower-arcade";
import { coinGeometry, isaLook, Kit, makeDoll, metalMaterial, treatGeometry, blockMaterial, type Doll, type Obj } from "./family-tower-kit";
import { buildWorld, room } from "./family-tower-world";
import { makeMarket } from "./family-tower-stage";
import { makeCar, Rail } from "./family-tower-rail";
import { carGap, Ride, type RideEvent, type RideScore } from "./family-tower-ride";
import { barrierGeometry, makeWings, makeWorkshop, padGeometry } from "./family-tower-shop";

export type { PlayInfo } from "./family-tower-arcade";
export type RideInfo = { progress: number; driver: number; coins: number; treats: number; games: number; shield: boolean; turbo: boolean; flying: boolean; early: boolean };
export type SceneOptions = {
  reduced: boolean;
  onPlay(info: PlayInfo): void;
  onRide(info: RideInfo): void;
};
type View = "setup" | "room" | "play" | "ride" | "lift" | "arrived";
type Tween = { t: number; time: number; step(k: number): void; end?(): void };

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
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

export type Actor = Doll & { shadow: Obj; phase: number; cheer: number; blink: number };

export class TowerScene {
  readonly sound = new Sound();
  private renderer: Obj; private scene: Obj = new Scene(); private camera: Obj = new PerspectiveCamera(42, 1, 0.1, 220);
  private world: ReturnType<typeof buildWorld>;
  private sun: Obj; private isa: Actor; private cast: Actor[] = []; private party: string[] = []; private active = 0;
  private view: View = "setup"; private look = V(0, 2, 0); private pointer = new Vector2(); private snap = true;
  private tweens: Tween[] = []; private keys = new Set<string>(); private arcade: Arcade;
  private frame = 0; private last = 0; private clock = 0; private width = 1; private height = 1; private visible = true;
  private slow = 0; private quality = 0; private ratio: number;
  private rail: Rail | null = null; private railParts: { group: Obj; front: Obj } | null = null; private calm = -1; private leg = 0; private floor = 0; private halls: ({ group: Obj; lights: Obj[]; gears?: Obj[]; roof?: Obj } | null)[] = [null, null, null];
  private ride: null | { run: Ride; cars: { car: Obj; lane: number; wings?: Obj }[]; done(r: RideScore[]): void; told: number; begun: number; trail: { s: number; y: number }[]; jolt: number; gone: boolean } = null;
  private gameItems: Obj; private blockItems: Obj; private greenItems: Obj;
  private coinItems: Obj; private treatItems: Obj; private confetti: Obj; private bits: { p: Obj; v: Obj; r: Obj; w: number }[] = [];
  private lift: Obj; private shaft: Obj; private coinShape = coinGeometry(); private coinPaint: Obj;
  private observers: { disconnect(): void }[] = []; private abort = new AbortController();

  constructor(private canvas: HTMLCanvasElement, private opts: SceneOptions) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.ratio = Math.min(devicePixelRatio || 1, innerWidth < 800 ? 1.75 : 2);
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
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
    for (const mesh of [this.coinItems, this.treatItems, this.gameItems, this.blockItems, this.greenItems, this.confetti]) { mesh.count = 0; mesh.frustumCulled = false; this.scene.add(mesh); }
    const paint = ["#d9483b", "#f2b632", "#2f8f93", "#f7f0df", "#f59bb0", "#5fae7b"], tint = new Color();
    for (let i = 0; i < 150; i++) this.confetti.setColorAt(i, tint.set(paint[i % paint.length]));

    this.arcade = new Arcade(this.scene, this.world.vault, this.sound, opts.reduced, this.coinShape, this.coinPaint, opts.onPlay);
    this.arcade.eye = this.camera;

    // Ascensor simple: reemplaza a la montaña rusa con movimiento reducido.
    const shaft = new Kit();
    for (const x of [-1.2, 1.2]) for (const z of [-1, 1]) shaft.box(0.16, 19.2, 0.16, -10 + x, 4.4, 7.6 + z, "#f7f0df");
    shaft.box(2.7, 0.3, 2.3, -10, 14.1, 7.6, "#2f8f93").box(5.4, 0.3, 1.5, -6.6, 9.18, 7.1, "#c9a06a").box(5.4, 0.3, 1.5, -6.6, 4.58, 7.1, "#c9a06a").box(5.4, 0.3, 1.5, -6.6, -0.02, 7.1, "#c9a06a");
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

  /** Ratón: el avatar sigue al puntero. Dedo: se arrastra desde donde está. Un toque corto salta o lanza. */
  private listen() {
    const { signal } = this.abort, canvas = this.canvas;
    let down: { x: number; y: number; aim: number; far: number } | null = null;
    canvas.addEventListener("pointerdown", (e) => {
      this.sound.wake(); down = { x: e.clientX, y: e.clientY, aim: this.arcade.play?.x ?? 0, far: 0 };
      if (this.view === "play") { try { canvas.setPointerCapture(e.pointerId); } catch {} if (e.pointerType === "mouse") { this.arcade.act(); this.fire(true); } }
    }, { signal });
    canvas.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect(), play = this.arcade.play;
      this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
      if (this.view !== "play" || !play) return;
      if (e.pointerType === "mouse") play.aim = this.pointer.x * play.half * 1.35;
      else if (down) { down.far = Math.max(down.far, Math.hypot(e.clientX - down.x, e.clientY - down.y)); play.aim = Math.max(-play.half, Math.min(play.half, down.aim + ((e.clientX - down.x) / Math.min(r.width, 520)) * play.half * 2.6)); }
    }, { signal });
    canvas.addEventListener("pointerup", (e) => {
      this.fire(false); if (!down) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y, quick = down.far < 12; down = null;
      // En el tren: deslizar a un lado cambia de carril; tocar o deslizar hacia arriba salta.
      if (this.view === "ride") { if (Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(dy)) this.steer(Math.sign(dx)); else this.jump(); }
      else if (this.view === "play" && e.pointerType !== "mouse" && quick) this.arcade.act();
    }, { signal });
    canvas.addEventListener("pointercancel", () => { down = null; this.fire(false); }, { signal });
    const side: Record<string, number> = { ArrowLeft: -1, a: -1, A: -1, ArrowRight: 1, d: 1, D: 1 }, jump = [" ", "ArrowUp", "w", "W"];
    addEventListener("keydown", (e) => {
      if (this.view === "ride" && (side[e.key] || jump.includes(e.key)) && !(e.target instanceof HTMLButtonElement && e.key === " ")) { e.preventDefault(); if (!e.repeat) { if (side[e.key]) this.steer(side[e.key]); else this.jump(); } return; }
      if (this.view !== "play" || (!side[e.key] && !jump.includes(e.key)) || (e.target instanceof HTMLButtonElement && e.key === " ")) return;
      e.preventDefault(); if (e.repeat) return;
      this.keys.add(e.key); if (jump.includes(e.key)) { this.arcade.act(); this.fire(true); }
    }, { signal });
    addEventListener("keyup", (e) => { this.keys.delete(e.key); if (jump.includes(e.key)) this.fire(false); }, { signal });
    addEventListener("blur", () => { this.keys.clear(); this.fire(false); }, { signal });
    this.sides = side;
    document.addEventListener("visibilitychange", () => this.run(), { signal });
    const resize = new ResizeObserver(() => this.resize()); resize.observe(canvas.parentElement!);
    const seen = new IntersectionObserver(([entry]) => { this.visible = entry.isIntersecting; this.run(); }); seen.observe(canvas);
    this.observers.push(resize, seen);
  }
  private sides: Record<string, number> = {};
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
    if (this.abort.signal.aborted || document.hidden || !this.visible) { this.sound.rush(0); return; }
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
  setView(view: "setup" | "room" | "arrived") { this.arcade.stop(); this.view = view; this.snap = true; if (this.ride) this.endRide(); this.arrange(); }
  /** 0 = sótano, 1 = mercado, 2 = taller. Cada sala se construye la primera vez que se entra. */
  setFloor(floor: number) {
    this.floor = floor;
    if (floor && !this.halls[floor]) { this.halls[floor] = floor === 1 ? makeMarket() : makeWorkshop(); this.scene.add(this.halls[floor]!.group); }
    this.arcade.bank.set(floor === 2 ? -2.4 : -1.9, room.floor + (floor === 2 ? 3.4 : 1.8), -4.6);
    this.arrange();
  }
  private arrange() {
    const n = this.cast.length, inside = this.floor > 0 && (this.view === "room" || this.view === "play");
    // La segunda vía pasa junto al ascensor: en el tren no se dibuja.
    this.shaft.visible = this.lift.visible = this.view !== "ride";
    this.world.vault.group.visible = !inside; this.halls.forEach((hall, i) => { if (hall) hall.group.visible = inside && i === this.floor; });
    this.cast.forEach((a, i) => {
      a.root.scale.setScalar(1); a.body.rotation.set(0, 0, 0); a.legL.rotation.x = a.legR.rotation.x = 0; a.root.visible = true;
      if (this.view === "setup") { a.root.position.set((i - (n - 1) / 2) * 1.5, room.floor + 0.11, 11.2); a.root.rotation.set(0, 0, 0); }
      else if (this.view === "arrived") { a.root.position.set((i - (n - 1) / 2) * 1.5, 0.25 + this.floor * 4.6, 6.7); a.root.rotation.set(0, 0, 0); }
      else { const p = i === this.active ? { x: 0, z: 1.4 } : seat(i, n); a.root.position.set(p.x, room.floor + 0.02, p.z); a.root.rotation.set(0, i === this.active ? 0 : -0.7, 0); }
      a.shadow.visible = true;
    });
  }
  setActive(index: number) { this.active = index; this.arrange(); }
  /** La bóveda muestra una moneda por cada $2. */
  setVault(amount: number) { this.world.vault.setCoins(Math.min(30, Math.round(amount / 2))); }
  play(setup: ArcadeSetup) {
    this.keys.clear(); this.view = "play"; this.arrange(); this.snap = true; this.sound.wake();
    return this.arcade.start(setup, this.cast, this.active).then((result) => { this.view = "room"; this.snap = true; this.arrange(); const a = this.cast[this.active]; if (a) a.cheer = 1.6; return result; });
  }
  skipPlay() { this.arcade.skip(); }
  toys(from: number, to: number) { this.arcade.toys(from, to); }
  celebrate() {
    this.cast.forEach((a) => { a.cheer = 2.4; }); this.isa.cheer = 2.4; this.sound.good();
    if (this.opts.reduced) return;
    const c = this.view === "arrived" ? V(0, 3.4 + this.floor * 4.6, 8) : V(0, room.floor + 3.4, 2);
    this.bits = Array.from({ length: 150 }, () => ({ p: c.clone().add(V((Math.random() - 0.5) * 3, 0, 0)), v: V((Math.random() - 0.5) * 11, 3 + Math.random() * 7, (Math.random() - 0.3) * 6), r: V(Math.random() * 6, Math.random() * 6, 0), w: 3 + Math.random() * 8 }));
    this.confetti.count = 150;
  }

  // ---------- Montaña rusa ----------
  private setRail(calm: number) {
    if (this.calm === calm && this.leg === this.floor) return;
    if (this.railParts) this.free(this.railParts.group);
    this.calm = calm; this.leg = this.floor; this.rail = new Rail(calm, this.leg); this.railParts = this.rail.build();
    this.scene.add(this.railParts.group);
  }
  startRide(calm: number, elevator: boolean): Promise<RideScore[]> {
    const empty = this.cast.map(() => ({ coins: 0, treats: 0, games: 0 }));
    if (elevator || this.opts.reduced) return this.elevator(empty);
    this.setRail(calm);
    this.sound.wake();
    this.view = "ride"; this.snap = true; this.arrange();
    const cars = this.cast.map((a, i) => {
      const look = avatars.find((v) => v.id === this.party[i]) ?? avatars[0];
      const car = makeCar(look.bottom, look.accent); this.scene.add(car);
      a.root.position.set(0, 0.2, -0.1); a.root.rotation.set(0, 0, 0); a.legL.rotation.x = a.legR.rotation.x = -1.35; a.shadow.visible = false;
      car.add(a.root);
      return { car, lane: 0 };
    });
    this.arcade.open();
    return new Promise((done) => { this.ride = { run: new Ride(this.rail!, cars.length, Math.random), cars, done, told: 0, begun: this.clock, trail: [], jolt: 0, gone: false }; });
  }
  steer(direction: number) {
    if (!this.ride) return;
    const { run } = this.ride, before = run.aim; run.steer(direction);
    if (run.aim !== before) this.sound.note(run.aim * 60 + 420, 0, 0.08, "sine", 0.06);
  }
  jump() { this.ride?.run.jump(); }
  skipRide() { if (this.ride) this.endRide(); }
  private endRide() {
    const ride = this.ride!; this.ride = null;
    this.sound.rush(0);
    this.cast.forEach((a) => this.scene.add(a.root));
    ride.cars.forEach(({ car }) => this.free(car));
    for (const mesh of [this.coinItems, this.treatItems, this.gameItems, this.blockItems, this.greenItems]) mesh.count = 0;
    this.arcade.stopShow(); if (this.railParts) this.railParts.group.visible = true;
    this.view = "arrived"; this.snap = true; this.arrange(); this.celebrate();
    ride.done(ride.run.score);
  }
  private elevator(result: RideScore[]): Promise<RideScore[]> {
    this.view = "lift"; this.snap = true; this.arrange();
    const n = this.cast.length;
    this.cast.forEach((a, i) => { a.root.scale.setScalar(0.92); a.root.rotation.set(0, 0, 0); a.root.position.set(-10 + ((i % 2) - (n > 1 ? 0.5 : 0)) * 1, 0, 7.9 - (i >> 1) * 0.9); });
    const place = (k: number) => {
      const from = this.floor ? 0.1 + (this.floor - 1) * 4.6 : room.floor + 0.16, y = from + (0.1 + this.floor * 4.6 - from) * smooth(k);
      this.lift.position.y = y; this.cast.forEach((a) => { a.root.position.y = y + 0.08; });
    };
    place(0);
    return new Promise((done) => {
      let over = false;
      const finish = () => { if (over) return; over = true; this.lift.position.y = room.floor + 0.16; this.view = "arrived"; this.snap = true; this.arrange(); this.celebrate(); done(result); };
      // El ascensor sí se mueve, despacio y con la cámara quieta.
      this.tweens.push({ t: 0, time: 3.2, step: place, end: finish });
      setTimeout(finish, 8000);
    });
  }

  private stepRide(dt: number) {
    const ride = this.ride!, { run, cars } = ride, flew = run.flight;
    for (const e of run.step(dt)) this.reactRide(e);
    if (run.flight && !flew) { ride.trail = []; ride.cars.forEach((c) => { c.wings = makeWings(); c.wings.scale.setScalar(0.01); c.car.add(c.wings); }); }
    ride.jolt = Math.max(0, ride.jolt - dt * 2);
    // Los vagones de atrás saltan donde saltó el primero.
    ride.trail.unshift({ s: run.s, y: run.y }); if (ride.trail.length > 90) ride.trail.pop();
    cars.forEach((c, i) => {
      const goal = i === 0 ? run.lane : cars[i - 1].lane, before = c.lane, s = run.s - i * carGap;
      c.lane = i === 0 ? goal : c.lane + (goal - c.lane) * Math.min(1, dt * 11);
      const y = i === 0 ? run.y : ride.trail.find((p) => p.s <= s)?.y ?? 0;
      run.place(c.car, s, c.lane, 0.04 + y);
      c.car.rotateY((before - c.lane) / Math.max(dt, 1e-3) * 0.06); if (y > 0) c.car.rotateX(-run.vy * 0.03);
      if (run.roll > 0) c.car.rotateZ(run.roll * Math.PI * 2);
      if (c.wings) { c.wings.scale.setScalar(Math.min(1, c.wings.scale.x + dt * 2.5)); c.wings.getObjectByName("prop").rotation.z += dt * 26; }
      const a = this.cast[i], drop = -run.at(s).t.y, up = Math.max(y > 0.1 || run.flight ? 0.75 : 0, Math.min(1, (drop - 0.15) * 3));
      a.armL.rotation.x = a.armR.rotation.x = -0.9 - up * 2; a.armL.rotation.z = -up * 0.35; a.armR.rotation.z = up * 0.35;
      a.head.rotation.x = -up * 0.2; a.body.position.y = 0;
    });
    // Al despegar el tren, la vía se deshace en monedas y confeti.
    if (run.flight && !ride.gone && run.s > cars.length * carGap + 1) { ride.gone = true; this.railParts!.group.visible = false; for (let i = 1; i < 8; i++) this.arcade.burst(this.rail!.at((i / 8) * this.rail!.length).p, 26, ["#d9483b", "#f2b632", "#ffd9a0"], 9, 0.5); this.sound.boom(); }
    const back = run.at(run.s - (cars.length - 1) * carGap - 1).p;
    if (run.flight) { for (const color of ["#8dff7a", "#ffe14d", "#ffffff"]) this.arcade.burst(back, 1, [color], 1.4, 0.3, 0); }
    else if (run.turbo) this.arcade.burst(back, 2, ["#ff8fc0", "#fff1dc", "#9fe0c0"], 2.4, 0.26, 0.2);
    const holder = this.holder, count = { coin: 0, ice: 0, game: 0, block: 0, green: 0 }, meshes = { coin: this.coinItems, ice: this.treatItems, game: this.gameItems, block: this.blockItems, green: this.greenItems };
    for (const item of run.items) {
      if (item.s < run.s - 9 || item.s > run.s + 62 || item.taken || count[item.kind] >= meshes[item.kind].instanceMatrix.count) continue;
      const fixed = item.kind === "block", grow = Math.min(1, (run.s + 62 - item.s) / 10);
      run.place(holder, item.s, item.lane, fixed ? 0.05 : 0.85 + item.high + Math.sin(this.clock * 3 + item.s) * 0.06);
      if (!fixed) holder.rotateY(this.clock * (item.kind === "game" ? 1.6 : 2.4) + item.s * 0.4);
      holder.scale.setScalar(grow * (item.kind === "green" ? 1.9 + Math.sin(this.clock * 7) * 0.2 : item.kind === "game" ? 1.15 : item.kind === "block" ? 1 : 1.25)); holder.updateMatrix();
      meshes[item.kind].setMatrixAt(count[item.kind]++, holder.matrix);
      if (item.kind === "green" && item.s < run.s + 45) this.arcade.burst(holder.position, 1, ["#8dff7a", "#ffffff"], 2.5, 0.16, 0);
    }
    for (const kind of ["coin", "ice", "game", "block", "green"] as const) { meshes[kind].count = count[kind]; meshes[kind].instanceMatrix.needsUpdate = true; }
    this.sound.rush(run.v); this.sound.groove(dt, run.turbo || run.flight ? 1.4 : 1.1);
    if (this.clock - ride.told > 0.1) {
      ride.told = this.clock;
      const total = (key: "coins" | "treats" | "games") => run.score.reduce((t, r) => t + r[key], 0);
      this.opts.onRide({ progress: run.progress, driver: run.driver, coins: total("coins"), treats: total("treats"), games: total("games"), shield: run.shield, turbo: run.turbo > 0, flying: !!run.flight, early: this.clock - ride.begun < 6 });
    }
    if (run.done) this.endRide();
  }
  private reactRide(e: RideEvent) {
    const ride = this.ride!, { run } = ride, at = run.at(run.s + 1).p.clone().addScaledVector(run.at(run.s).up, 1), { sound, arcade } = this;
    if (e.type === "coin") { sound.coin(run.streak); arcade.burst(at, 7, ["#ffd766", "#fff3d6"], 5, 0.16); }
    else if (e.type === "ice") { sound.whoosh(); sound.note(1040, 0, 0.2, "sine", 0.08); arcade.burst(at, 26, ["#ff8fb8", "#fff1dc", "#9fe0c0"], 8, 0.24); arcade.wave(at, "#ff8fb8", 3.4); ride.jolt = 0.25; }
    else if (e.type === "game") { sound.good(); arcade.burst(at, 26, ["#8a6ff0", "#5ff0e0", "#ffcc33"], 8, 0.22); arcade.wave(at, "#8a6ff0", 3.6); }
    else if (e.type === "crash" || e.type === "shield") { sound.boom(); if (e.type === "crash") sound.bad(); arcade.burst(at, 44, e.type === "crash" ? ["#e8604c", "#ffffff", "#1d1410"] : ["#5ff0e0", "#8a6ff0", "#ffffff"], 11, 0.3); arcade.wave(at, e.type === "crash" ? "#ff6b5e" : "#5ff0e0", 5); ride.jolt = e.type === "crash" ? 1 : 0.4; }
    else if (e.type === "green") { sound.good(); sound.whoosh(); arcade.burst(at, 90, ["#8dff7a", "#ffe14d", "#ffffff"], 14, 0.34); arcade.wave(at, "#8dff7a", 9); arcade.wave(at, "#ffffff", 6); ride.jolt = 0.6; }
    else if (e.type === "jump") { sound.note(330, 0, 0.14, "sine", 0.08); sound.note(560, 0.06, 0.16, "sine", 0.07); }
    else if (e.type === "roll") sound.whoosh();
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
    let dir = 0; this.keys.forEach((k) => { dir += this.sides[k] ?? 0; });
    play.dir = Math.sign(dir);
  }

  private stepCamera(dt: number) {
    const cam = this.camera, aspect = cam.aspect;
    let eye: Obj, look: Obj, fov = 40, speed = 4;
    if (this.view === "ride" && this.ride) {
      const { run, cars, jolt } = this.ride, f = run.at(run.s - 1), back = run.at(run.s - (aspect < 1 ? 7 : 5.8) - cars.length * 1.1), ahead = run.at(run.s + (aspect < 1 ? 3.5 : 7)), shake = Math.sin(this.clock * 61) * jolt * jolt * 0.35;
      eye = back.p.clone().addScaledVector(back.up, 3.3 + cars.length * 0.35 + run.y * 0.4 + shake).addScaledVector(f.right, run.lane * 0.5 + shake);
      if (!run.flight && run.s < 7) eye.addScaledVector(f.t, -(7 - run.s) * 0.8);
      look = ahead.p.clone().lerp(run.at(run.s).p, 0.6).addScaledVector(ahead.up, 0.9 + run.y * 0.5);
      const up = V(0, 1, 0).lerp(f.up, 0.45).normalize();
      if (this.snap) cam.up.copy(up); else cam.up.lerp(up, Math.min(1, dt * 4)).normalize();
      fov = (aspect < 1 ? 74 : 60) + run.v * 0.7 + (run.turbo ? 7 : 0); speed = 9;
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
      } else if (this.view === "lift") { eye = V(-5.5, 0.4 + this.floor * 4.6, 20 * Math.max(1, 1 / aspect)); look = V(-6.5, -0.6 + this.floor * 4.6, 6); }
      else { eye = this.floor ? V(2.4 + px * 0.5, 2.7 + this.floor * 4.6 + py * 0.2, 9 + 4.6 * Math.max(1, 1.1 / aspect)) : V(3 + px * 0.6, 4 + py * 0.3, 9.5 + 7 * Math.max(1, 1.15 / aspect)); look = V(0, 2.0 + this.floor * 4.6, 5.6); fov = 44; }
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
      const floor = this.view === "arrived" ? this.floor * 4.6 - 6 : room.floor;
      if (b.p.y > floor) alive = true;
      q.setFromAxisAngle(V(Math.sin(b.r.y), Math.cos(b.r.y), 0.3).normalize(), b.r.x);
      this.confetti.setMatrixAt(i, at.compose(b.p, q, one));
    });
    this.confetti.instanceMatrix.needsUpdate = true;
    if (!alive) this.confetti.count = 0;
  }

  private tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick);
    const raw = this.last ? (now - this.last) / 1000 : 0.016, dt = Math.min(0.06, raw);
    this.last = now; this.clock += dt;
    this.adapt(raw);
    this.stepKeys();
    for (const t of [...this.tweens]) {
      t.t += dt; t.step(Math.min(1, t.t / t.time));
      if (t.t >= t.time) { this.tweens.splice(this.tweens.indexOf(t), 1); t.end?.(); }
    }
    if (this.ride) this.stepRide(dt);
    this.cast.forEach((a, i) => this.stepActor(a, dt, this.ride !== null || this.view === "play" && i === this.active));
    this.arcade.step(dt, this.cast[this.active]);
    const factory = this.view === "play" && this.arcade.play?.kind === "belt", roof = this.halls[2]?.roof;
    if (roof) roof.visible = !factory; this.isa.root.position.x = factory ? 4.9 : 1.9;
    this.stepActor(this.isa, dt, false);
    if (!this.opts.reduced) { this.world.sky.rotation.y += dt * 0.004; this.halls[this.floor]?.gears?.forEach((g, i) => { g.rotation.z += dt * (i % 2 ? -0.9 : 0.55); }); }
    this.stepConfetti(dt); this.stepLight(dt); this.stepCamera(dt);
    this.renderer.render(this.scene, this.camera);
  };

  /** Si el equipo va lento, baja nitidez y luego deja fijas las sombras. */
  private adapt(raw: number) {
    if (raw > 0.5 || this.quality > 3) return;
    this.slow = this.slow * 0.96 + (raw > 0.026 ? 0.04 : 0);
    if (this.slow < 0.7) return;
    this.slow = 0; this.quality += 1;
    if (this.quality <= 2) { this.ratio = Math.max(1, this.ratio * 0.75); this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(this.width, this.height, false); }
    else { this.renderer.shadowMap.autoUpdate = false; this.renderer.shadowMap.needsUpdate = true; }
  }

  dispose() {
    this.abort.abort(); cancelAnimationFrame(this.frame);
    this.observers.forEach((o) => o.disconnect()); this.sound.close();
    this.scene.traverse((o: Obj) => { o.geometry?.dispose(); });
    this.scene.environment?.dispose(); this.dome.material.map.dispose();
    this.arcade.dispose(); this.renderer.dispose();
  }
}
