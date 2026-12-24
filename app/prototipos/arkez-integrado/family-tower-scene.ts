// Motor 3D de La Torre del Ahorro. Solo se descarga al tocar «Jugar»; las reglas viven en family-tower-logic.ts.
import {
  ACESFilmicToneMapping, BackSide, BoxGeometry, CanvasTexture, Color, DirectionalLight, Fog, Group, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Quaternion, Raycaster, Scene, SphereGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { avatars, type Station } from "./family-tower-data";
import { coinGeometry, isaLook, Kit, makeDoll, metalMaterial, treatGeometry, blockMaterial, type Doll, type Obj } from "./family-tower-kit";
import { buildWorld, room, stations, vaultCoinAt } from "./family-tower-world";
import { makeCar, Rail, type Pickup } from "./family-tower-rail";

export type RideInfo = { progress: number; driver: number; coins: number; treats: number };
export type SceneOptions = {
  reduced: boolean;
  tags: () => Partial<Record<Station, HTMLElement | null>>;
  onStation(station: Station): void;
  onNear(station: Station | null): void;
  onRide(info: RideInfo): void;
};
type View = "setup" | "room" | "ride" | "lift" | "arrived";
type Tween = { t: number; time: number; step(k: number): void; end?(): void };

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const smooth = (k: number) => k * k * (3 - 2 * k);
/** Fila de espera, a la derecha y mirando la sala. */
const seat = (i: number, n: number) => ({ x: 5.2 - (n - 1 - i) * 1.05, z: 3.5 + (i % 2) * 0.35 });

/** Efectos de sonido generados: sin archivos ni música de terceros. */
class Sound {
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

type Actor = Doll & { shadow: Obj; phase: number; target: Obj | null; face: number | null; arrive: (() => void) | null; cheer: number; blink: number };

export class TowerScene {
  readonly sound = new Sound();
  private renderer: Obj; private scene: Obj = new Scene(); private camera: Obj = new PerspectiveCamera(42, 1, 0.1, 220);
  private world: ReturnType<typeof buildWorld>;
  private sun: Obj; private isa: Actor; private cast: Actor[] = []; private party: string[] = []; private active = 0;
  private view: View = "setup"; private look = V(0, 2, 0); private pointer = new Vector2(); private snap = true;
  private tweens: Tween[] = []; private keys = new Set<string>(); private near: Station | null = null;
  private frame = 0; private last = 0; private clock = 0; private width = 1; private height = 1; private visible = true;
  private slow = 0; private quality = 0; private ratio: number;
  private rail: Rail | null = null; private railParts: { group: Obj; front: Obj } | null = null; private calm = -1;
  private ride: null | { s: number; v: number; lane: number; aim: number; cars: { car: Obj; lane: number }[]; items: Pickup[]; score: { coins: number; treats: number }[]; done(r: { coins: number; treats: number }[]): void; told: number; streak: number } = null;
  private coinItems: Obj; private treatItems: Obj; private confetti: Obj; private bits: { p: Obj; v: Obj; r: Obj; w: number }[] = [];
  private lift: Obj; private coinShape = coinGeometry(); private coinPaint: Obj;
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
    this.scene.add(new HemisphereLight("#d8edf0", "#b9854f", 0.95));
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
    for (const mesh of [this.coinItems, this.treatItems, this.confetti]) { mesh.count = 0; mesh.frustumCulled = false; this.scene.add(mesh); }
    const paint = ["#d9483b", "#f2b632", "#2f8f93", "#f7f0df", "#f59bb0", "#5fae7b"], tint = new Color();
    for (let i = 0; i < 150; i++) this.confetti.setColorAt(i, tint.set(paint[i % paint.length]));

    // Ascensor simple: reemplaza a la montaña rusa con movimiento reducido.
    const shaft = new Kit();
    for (const x of [-1.2, 1.2]) for (const z of [-1, 1]) shaft.box(0.16, 10, 0.16, -10 + x, -0.2, 7.6 + z, "#f7f0df");
    shaft.box(2.7, 0.3, 2.3, -10, 4.9, 7.6, "#2f8f93").box(5.4, 0.3, 1.5, -6.6, -0.02, 7.1, "#c9a06a");
    const cabin = new Kit().box(2.2, 0.16, 1.9, 0, 0, 0, "#f2b632").box(2.2, 0.16, 1.9, 0, 2.7, 0, "#d9483b");
    for (const x of [-1, 1]) cabin.box(0.1, 2.6, 0.1, x, 1.35, 0.85, "#d9483b").box(0.1, 2.6, 0.1, x, 1.35, -0.85, "#d9483b");
    this.lift = new Group(); this.lift.add(cabin.build({ ink: true })); this.lift.position.set(-10, room.floor + 0.16, 7.6);
    this.scene.add(shaft.build({ material: metalMaterial }), this.lift);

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

  private dome: Obj; private blob?: Obj;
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
    return { ...doll, shadow, phase: Math.random() * 6, target: null, face: null, arrive: null, cheer: 0, blink: 1 + Math.random() * 3 };
  }

  private free(object: Obj) {
    const shared = new Set([blockMaterial, metalMaterial, this.blob]);
    object.removeFromParent();
    object.traverse((o: Obj) => { o.geometry?.dispose(); if (o.material && !shared.has(o.material) && o.material.vertexColors === false && !o.material.map) o.material.dispose?.(); });
  }

  private listen() {
    const { signal } = this.abort, canvas = this.canvas;
    let down: { x: number; y: number } | null = null;
    canvas.addEventListener("pointerdown", (e) => { this.sound.wake(); down = { x: e.clientX, y: e.clientY }; }, { signal });
    canvas.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect();
      this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    }, { signal });
    canvas.addEventListener("pointerup", (e) => {
      if (!down) return;
      const dx = e.clientX - down.x, r = canvas.getBoundingClientRect();
      const far = Math.hypot(dx, e.clientY - down.y); down = null;
      if (this.view === "ride") { this.steer(Math.abs(dx) > 24 ? Math.sign(dx) : e.clientX - r.left < r.width / 2 ? -1 : 1); return; }
      if (this.view === "room" && far < 14) this.tap(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    }, { signal });
    canvas.addEventListener("pointercancel", () => { down = null; }, { signal });
    const moves = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
    canvas.addEventListener("keydown", (e) => {
      if (this.view === "ride" || !moves.includes(e.key) && e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      if (moves.includes(e.key)) this.keys.add(e.key); else if (this.near && !e.repeat) this.opts.onStation(this.near);
    }, { signal });
    addEventListener("keydown", (e) => {
      if (this.view !== "ride" || e.repeat || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
      e.preventDefault(); this.steer(e.key === "ArrowLeft" ? -1 : 1);
    }, { signal });
    addEventListener("keyup", (e) => { this.keys.delete(e.key); }, { signal });
    canvas.addEventListener("blur", () => this.keys.clear(), { signal });
    document.addEventListener("visibilitychange", () => this.run(), { signal });
    const resize = new ResizeObserver(() => this.resize()); resize.observe(canvas.parentElement!);
    const seen = new IntersectionObserver(([entry]) => { this.visible = entry.isIntersecting; this.run(); }); seen.observe(canvas);
    this.observers.push(resize, seen);
  }

  private tap(x: number, y: number) {
    const ray = new Raycaster(); ray.setFromCamera(new Vector2(x, y), this.camera);
    const hit = ray.intersectObject(this.world.vault.group, true)[0];
    if (!hit) return;
    const p = hit.point;
    // Tocar una estación la usa; tocar el piso solo camina.
    const zone: Station | null = p.z < -2.8 && p.x > -4.4 && p.x < 0.5 ? "vault" : Math.abs(p.x - 4.3) < 1.4 && p.z < 0.6 && p.z > -1.8 ? "treat" : null;
    if (zone) this.opts.onStation(zone);
    else if (p.y < room.floor + 0.3) this.walk(p.x, p.z);
  }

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
    this.cast.forEach((a) => { a.arrive?.(); this.free(a.root); });
    this.cast = ids.map((id) => this.actor(makeDoll(avatars.find((a) => a.id === id) ?? avatars[0])));
    this.active = Math.min(active, this.cast.length - 1);
    this.arrange();
  }
  setView(view: "setup" | "room" | "arrived") { this.view = view; this.snap = true; if (this.ride) this.endRide(); this.arrange(); }
  private arrange() {
    const n = this.cast.length;
    this.cast.forEach((a, i) => {
      a.target = null; a.face = null; a.root.scale.setScalar(1); a.body.rotation.set(0, 0, 0); a.legL.rotation.x = a.legR.rotation.x = 0;
      if (this.view === "setup") { a.root.position.set((i - (n - 1) / 2) * 1.5, room.floor + 0.11, 11.2); a.root.rotation.set(0, 0, 0); }
      else if (this.view === "arrived") { a.root.position.set((i - (n - 1) / 2) * 1.5, 0.25, 6.7); a.root.rotation.set(0, 0, 0); }
      else { const p = i === this.active ? { x: 0, z: 1.4 } : seat(i, n); a.root.position.set(p.x, room.floor + 0.02, p.z); a.root.rotation.set(0, i === this.active ? 0 : -0.7, 0); }
      a.shadow.visible = true;
    });
  }
  setActive(index: number) {
    if (index === this.active && this.view === "room") return;
    const old = this.cast[this.active], s = seat(this.active, this.cast.length);
    this.active = index;
    if (this.view !== "room") return;
    if (old) { old.arrive?.(); old.arrive = null; old.target = V(s.x, 0, s.z); old.face = -0.7; }
    this.walk(0, 1.4, 0);
  }
  private vaultTurn = 0;
  /** Muestra la bóveda del jugador en turno y descarta monedas que aún volaban hacia la anterior. */
  setVault(amount: number) { this.vaultTurn += 1; this.world.vault.setCoins(amount); }

  private walk(x: number, z: number, face: number | null = null): Promise<void> {
    const a = this.cast[this.active];
    if (!a) return Promise.resolve();
    a.arrive?.();
    a.target = V(Math.max(-6.4, Math.min(6.4, x)), 0, Math.max(-2.9, Math.min(4.5, z)));
    a.face = face;
    return new Promise((done) => { a.arrive = done; });
  }
  /** Lleva al muñeco a la estación. Nunca se queda esperando si la pestaña está oculta. */
  go(station: Station) {
    const s = stations[station], a = this.cast[this.active];
    // Con el lienzo fuera de pantalla no hay animación que esperar.
    if (a && (!this.visible || document.hidden)) { a.root.position.set(s.x, room.floor + 0.02, s.z); a.root.rotation.y = s.face; return Promise.resolve(); }
    const wait = new Promise<void>((done) => setTimeout(done, 3500));
    return Promise.race([this.walk(s.x, s.z, s.face), wait]);
  }
  private tween(time: number, step: (k: number) => void, end?: () => void) { this.tweens.push({ t: 0, time: this.opts.reduced ? 0.01 : time, step, end }); }

  private toss(from: Obj, to: Obj, delay: number, end?: () => void) {
    const coin = new Mesh(this.coinShape, this.coinPaint); coin.visible = false; coin.castShadow = true; this.scene.add(coin);
    this.tween(delay, () => {}, () => {
      coin.visible = true;
      this.tween(0.55, (k) => { coin.position.lerpVectors(from, to, k); coin.position.y += Math.sin(k * Math.PI) * 1.3; coin.rotation.y = k * 9; }, () => { coin.removeFromParent(); end?.(); });
    });
  }
  /** Moneda del bolsillo a la repisa; la puerta de la bóveda da un pequeño golpe. */
  saved(before: number, after: number) {
    const a = this.cast[this.active]; if (!a) return;
    const from = a.root.position.clone().add(V(0, 1.5, 0)), turn = ++this.vaultTurn;
    for (let i = before; i < after; i++) {
      const [x, y, z] = vaultCoinAt(i % 30);
      this.toss(from, V(x, y, z), (i - before) * 0.045, () => { if (turn === this.vaultTurn) this.world.vault.setCoins(i + 1); this.sound.coin(Math.min(12, i - before)); });
    }
    const door = this.world.vault.door;
    this.tween(0.9, (k) => { door.rotation.y = -1.95 + Math.sin(k * Math.PI * 2) * 0.12 * (1 - k); });
  }
  payday(coins: number) {
    const a = this.cast[this.active]; if (!a) return;
    for (let i = 0; i < coins; i++) this.toss(V((i - (coins - 1) / 2) * 1.2, room.floor + 4.6, 1.4), V(0, room.floor + 1.2, 1.4), 0.35 + i * 0.16, () => this.sound.coin(i));
  }
  treat() {
    const a = this.cast[this.active]; if (!a) return;
    const cone = new Mesh(this.treatItems.geometry, blockMaterial); a.root.add(cone);
    a.cheer = 1.2; this.sound.note(660, 0, 0.12); this.sound.note(880, 0.1, 0.2);
    this.tween(1.3, (k) => { cone.position.set(0.45, 1.25 + Math.sin(k * 14) * 0.05, 0.5); cone.scale.setScalar(k < 0.75 ? 1 : (1 - k) * 4 + 0.001); }, () => cone.removeFromParent());
  }
  react(good: boolean) {
    const a = this.cast[this.active]; if (!a) return;
    if (good) { a.cheer = 1.2; this.isa.cheer = 1; this.sound.good(); }
    else { this.sound.bad(); this.tween(0.6, (k) => { a.head.rotation.y = Math.sin(k * 18) * 0.3 * (1 - k); }); }
  }
  /** Sorpresa: las luces parpadean y salen monedas de la bóveda. */
  surprise(before: number, after: number) {
    this.sound.bad();
    const lights = this.world.vault.lights, power = lights.map((l) => l.intensity), a = this.cast[this.active];
    if (!this.opts.reduced) this.tween(0.8, (k) => lights.forEach((l, i) => { l.intensity = power[i] * (0.55 + 0.45 * Math.cos(k * 12)); }), () => lights.forEach((l, i) => { l.intensity = power[i]; }));
    this.setVault(after);
    if (a) for (let i = after; i < Math.min(before, after + 12); i++) { const [x, y, z] = vaultCoinAt(i % 30); this.toss(V(x, y, z), V(6, room.floor + 4.4, 5), (i - after) * 0.05); }
  }
  celebrate() {
    this.cast.forEach((a) => { a.cheer = 2.4; }); this.isa.cheer = 2.4; this.sound.good();
    if (this.opts.reduced) return;
    const c = this.view === "arrived" ? V(0, 3.4, 8) : V(0, room.floor + 3.4, 2);
    this.bits = Array.from({ length: 150 }, () => ({ p: c.clone().add(V((Math.random() - 0.5) * 3, 0, 0)), v: V((Math.random() - 0.5) * 11, 3 + Math.random() * 7, (Math.random() - 0.3) * 6), r: V(Math.random() * 6, Math.random() * 6, 0), w: 3 + Math.random() * 8 }));
    this.confetti.count = 150;
  }

  // ---------- Montaña rusa ----------
  private setRail(calm: number) {
    if (this.calm === calm) return;
    if (this.railParts) this.free(this.railParts.group);
    this.calm = calm; this.rail = new Rail(calm); this.railParts = this.rail.build();
    this.scene.add(this.railParts.group);
  }
  startRide(calm: number, elevator: boolean): Promise<{ coins: number; treats: number }[]> {
    const empty = this.cast.map(() => ({ coins: 0, treats: 0 }));
    if (elevator || this.opts.reduced) return this.elevator(empty);
    this.setRail(calm);
    this.sound.wake();
    this.view = "ride"; this.snap = true;
    const cars = this.cast.map((a, i) => {
      const look = avatars.find((v) => v.id === this.party[i]) ?? avatars[0];
      const car = makeCar(look.bottom, look.accent); this.scene.add(car);
      a.target = null; a.root.position.set(0, 0.2, -0.1); a.root.rotation.set(0, 0, 0); a.legL.rotation.x = a.legR.rotation.x = -1.35; a.shadow.visible = false;
      car.add(a.root);
      return { car, lane: 0 };
    });
    const items = this.rail!.pickups(Math.random);
    return new Promise((done) => { this.ride = { s: 1 + (cars.length - 1) * 1.95, v: 0, lane: 0, aim: 0, cars, items, score: empty, done, told: 0, streak: 0 }; });
  }
  steer(direction: number) {
    if (!this.ride) return;
    const aim = Math.max(-1, Math.min(1, this.ride.aim + direction));
    if (aim !== this.ride.aim) this.sound.note(aim * 60 + 420, 0, 0.08, "sine", 0.06);
    this.ride.aim = aim;
  }
  skipRide() { if (this.ride) this.endRide(); }
  private endRide() {
    const ride = this.ride!; this.ride = null;
    this.sound.rush(0);
    this.cast.forEach((a) => this.scene.add(a.root));
    ride.cars.forEach(({ car }) => this.free(car));
    this.coinItems.count = this.treatItems.count = 0;
    this.view = "arrived"; this.snap = true; this.arrange(); this.celebrate();
    ride.done(ride.score);
  }
  private elevator(result: { coins: number; treats: number }[]): Promise<{ coins: number; treats: number }[]> {
    this.view = "lift"; this.snap = true;
    const n = this.cast.length;
    this.cast.forEach((a, i) => { a.target = null; a.face = null; a.root.scale.setScalar(0.92); a.root.rotation.set(0, 0, 0); a.root.position.set(-10 + ((i % 2) - (n > 1 ? 0.5 : 0)) * 1, 0, 7.9 - (i >> 1) * 0.9); });
    const place = (k: number) => {
      const y = room.floor + 0.16 + (0.1 - room.floor - 0.16) * smooth(k);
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
    const ride = this.ride!, rail = this.rail!;
    ride.v += (rail.speed(ride.s) - ride.v) * Math.min(1, dt * 3);
    ride.s = Math.min(rail.length, ride.s + ride.v * dt);
    const n = ride.cars.length, progress = ride.s / rail.length, driver = Math.min(n - 1, Math.floor(progress * n));
    ride.cars.forEach((c, i) => {
      const goal = i === 0 ? ride.aim : ride.cars[i - 1].lane, before = c.lane;
      c.lane += (goal - c.lane) * Math.min(1, dt * (i === 0 ? 9 : 11));
      rail.place(c.car, ride.s - i * 1.95, c.lane, 0.04);
      c.car.rotateY((before - c.lane) / Math.max(dt, 1e-3) * 0.06);
      const a = this.cast[i], drop = -rail.at(ride.s - i * 1.95).t.y, up = Math.max(0, Math.min(1, (drop - 0.15) * 3));
      a.armL.rotation.x = a.armR.rotation.x = -0.9 - up * 2; a.armL.rotation.z = -up * 0.35; a.armR.rotation.z = up * 0.35;
      a.head.rotation.x = -up * 0.2; a.body.position.y = 0;
    });
    for (const item of ride.items) if (!item.taken && Math.abs(item.s - ride.s) < 0.9 && Math.abs(item.lane - ride.cars[0].lane) < 0.5) {
      item.taken = true;
      if (item.kind === "coin") { ride.score[driver].coins += 1; ride.streak = Math.min(12, ride.streak + 1); this.sound.coin(ride.streak); }
      else { ride.score[driver].treats += 1; ride.streak = 0; this.sound.bad(); }
    }
    let coins = 0, treats = 0;
    const holder = this.holder;
    for (const item of ride.items) {
      if (item.taken || item.s < ride.s - 9 || item.s > ride.s + 60) continue;
      rail.place(holder, item.s, item.lane, 0.85 + Math.sin(this.clock * 3 + item.s) * 0.06);
      holder.rotateY(this.clock * 2.4 + item.s * 0.4); holder.scale.setScalar(item.kind === "coin" ? 1.25 : 1.2); holder.updateMatrix();
      if (item.kind === "coin") this.coinItems.setMatrixAt(coins++, holder.matrix); else this.treatItems.setMatrixAt(treats++, holder.matrix);
    }
    this.coinItems.count = Math.min(90, coins); this.treatItems.count = Math.min(40, treats);
    this.coinItems.instanceMatrix.needsUpdate = this.treatItems.instanceMatrix.needsUpdate = true;
    this.sound.rush(ride.v);
    if (this.clock - ride.told > 0.1) {
      ride.told = this.clock;
      this.opts.onRide({ progress, driver, coins: ride.score.reduce((t, r) => t + r.coins, 0), treats: ride.score.reduce((t, r) => t + r.treats, 0) });
    }
    if (ride.s >= rail.length - 1.3) this.endRide();
  }
  private holder: Obj = new Group();

  // ---------- Cuadro a cuadro ----------
  private stepActor(a: Actor, dt: number, riding: boolean) {
    a.phase += dt;
    a.blink -= dt; a.lids.visible = a.blink < 0.11; if (a.blink < 0) a.blink = 2 + Math.random() * 3.5;
    if (riding) return;
    let moving = 0;
    if (a.target) {
      const dx = a.target.x - a.root.position.x, dz = a.target.z - a.root.position.z, dist = Math.hypot(dx, dz), step = 6.2 * dt;
      if (dist <= step || this.opts.reduced) {
        a.root.position.x = a.target.x; a.root.position.z = a.target.z; a.target = null;
        const done = a.arrive; a.arrive = null; done?.();
      } else { a.root.position.x += (dx / dist) * step; a.root.position.z += (dz / dist) * step; this.turn(a, Math.atan2(dx, dz), dt); moving = 1; }
    } else if (a.face !== null) this.turn(a, a.face, dt);
    const swing = moving * Math.sin(a.phase * 13) * 0.85, calm = this.opts.reduced ? 0 : 1;
    const ease = (joint: Obj, axis: "x" | "z", to: number) => { joint.rotation[axis] += (to - joint.rotation[axis]) * Math.min(1, dt * 16); };
    a.cheer = Math.max(0, a.cheer - dt);
    const joy = a.cheer > 0 ? 1 : 0;
    ease(a.legL, "x", swing); ease(a.legR, "x", -swing);
    ease(a.armL, "x", joy ? -2.9 : -swing * 0.9); ease(a.armR, "x", joy ? -2.9 : swing * 0.9);
    ease(a.armL, "z", joy ? -0.3 : -0.1); ease(a.armR, "z", joy ? 0.3 : 0.1);
    const idle = Math.sin(a.phase * 2.2) * calm;
    a.body.position.y = joy * calm * Math.abs(Math.sin(a.phase * 9)) * 0.32 + (moving ? Math.abs(Math.sin(a.phase * 13)) * 0.07 : idle * 0.012);
    a.head.rotation.z = idle * 0.03; a.head.rotation.x = 0;
  }
  private turn(a: Actor, to: number, dt: number) {
    const d = Math.atan2(Math.sin(to - a.root.rotation.y), Math.cos(to - a.root.rotation.y));
    a.root.rotation.y += this.opts.reduced ? d : d * Math.min(1, dt * 12);
  }

  private stepKeys(dt: number) {
    const a = this.cast[this.active];
    if (!a || this.view !== "room") return;
    const dx = Number(this.keys.has("ArrowRight")) - Number(this.keys.has("ArrowLeft")), dz = Number(this.keys.has("ArrowDown")) - Number(this.keys.has("ArrowUp"));
    if (dx || dz) {
      a.arrive?.(); a.arrive = null; a.face = null;
      const reach = this.opts.reduced ? 5 * dt : 0.5;
      a.target = V(Math.max(-6.4, Math.min(6.4, a.root.position.x + dx * reach)), 0, Math.max(-2.9, Math.min(4.5, a.root.position.z + dz * reach)));
    }
    let near: Station | null = null;
    for (const id of Object.keys(stations) as Station[]) if (Math.hypot(a.root.position.x - stations[id].x, a.root.position.z - stations[id].z) < 1.7) near = id;
    if (near !== this.near) { this.near = near; this.opts.onNear(near); }
  }

  private stepCamera(dt: number) {
    const cam = this.camera, aspect = cam.aspect;
    let eye: Obj, look: Obj, fov = 40, speed = 4;
    if (this.view === "ride" && this.ride) {
      const rail = this.rail!, f = rail.at(this.ride.s - 1), back = rail.at(this.ride.s - (aspect < 1 ? 7 : 5.8) - this.ride.cars.length * 1.1), ahead = rail.at(this.ride.s + (aspect < 1 ? 3.5 : 7));
      eye = back.p.clone().addScaledVector(back.up, 3.3 + this.ride.cars.length * 0.35).addScaledVector(f.right, this.ride.cars[0].lane * 0.5);
      if (this.ride.s < 7) eye.addScaledVector(f.t, -(7 - this.ride.s) * 0.8);
      look = ahead.p.clone().lerp(rail.at(this.ride.s).p, 0.6).addScaledVector(ahead.up, 0.9);
      const up = V(0, 1, 0).lerp(f.up, 0.45).normalize();
      if (this.snap) cam.up.copy(up); else cam.up.lerp(up, Math.min(1, dt * 4)).normalize();
      fov = (aspect < 1 ? 74 : 60) + this.ride.v * 0.7; speed = 9;
    } else {
      cam.up.set(0, 1, 0);
      const px = this.opts.reduced ? 0 : this.pointer.x, py = this.opts.reduced ? 0 : this.pointer.y;
      if (this.view === "setup") {
        const wide = Math.max(1, 1.25 / aspect);
        eye = V(3 + px * 0.8, room.floor + 1.7 + py * 0.3, 11.2 + 8.6 * wide); look = V(0, 0.2, 4); fov = 54;
      } else if (this.view === "room") {
        const narrow = aspect < 1.25, half = narrow ? Math.max(4.5, 6.9 * aspect / 1.25) : 7.7, a = this.cast[this.active];
        const follow = narrow && a ? Math.max(-3, Math.min(3, a.root.position.x * 0.62)) : 0;
        const d = Math.max(half / (Math.tan(fov * Math.PI / 360) * aspect), 9.4);
        eye = V(follow + px * 0.7, room.floor + 4.4 + py * 0.3, 1 + d); look = V(follow * 1.05, room.floor + 2, -1.2); speed = 3.2;
      } else if (this.view === "lift") { eye = V(-5.5, 0.4, 20 * Math.max(1, 1 / aspect)); look = V(-6.5, -0.6, 6); }
      else { eye = V(3 + px * 0.6, 4 + py * 0.3, 9.5 + 7 * Math.max(1, 1.15 / aspect)); look = V(0, 2.0, 5.6); fov = 44; }
    }
    const k = this.snap || this.opts.reduced ? 1 : 1 - Math.exp(-dt * speed);
    cam.position.lerp(eye, k); this.look.lerp(look, k);
    cam.fov += (fov - cam.fov) * (this.snap ? 1 : Math.min(1, dt * 4));
    cam.updateProjectionMatrix(); cam.lookAt(this.look); this.snap = false;
    if (this.railParts) this.railParts.front.visible = this.view === "ride";
  }

  private stepTags() {
    const tags = this.opts.tags();
    for (const id of Object.keys(stations) as Station[]) {
      const el = tags[id]; if (!el) continue;
      const p = V(...stations[id].tag).project(this.camera), x = (p.x + 1) / 2 * this.width, y = (1 - p.y) / 2 * this.height;
      const show = this.view === "room" && p.z < 1 && x > 10 && x < this.width - 10;
      el.style.opacity = show ? "1" : "0"; el.style.pointerEvents = show ? "" : "none";
      el.style.transform = `translate(${Math.max(52, Math.min(this.width - 52, x)).toFixed(1)}px,${Math.max(18, y).toFixed(1)}px) translate(-50%,-50%)`;
    }
  }

  private stepConfetti(dt: number) {
    if (!this.confetti.count) return;
    const at = new Matrix4(), q = new Quaternion(), one = V(1, 1, 1);
    let alive = false;
    this.bits.forEach((b, i) => {
      b.v.y -= 9 * dt; b.v.multiplyScalar(1 - dt * 0.9); b.p.addScaledVector(b.v, dt); b.r.x += b.w * dt; b.r.y += b.w * 0.7 * dt;
      const floor = this.view === "arrived" ? -6 : room.floor;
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
    this.stepKeys(dt);
    for (const t of [...this.tweens]) {
      t.t += dt; t.step(Math.min(1, t.t / t.time));
      if (t.t >= t.time) { this.tweens.splice(this.tweens.indexOf(t), 1); t.end?.(); }
    }
    if (this.ride) this.stepRide(dt);
    for (const a of this.cast) this.stepActor(a, dt, this.ride !== null);
    this.stepActor(this.isa, dt, false);
    if (!this.opts.reduced) this.world.sky.rotation.y += dt * 0.004;
    this.stepConfetti(dt); this.stepCamera(dt); this.stepTags();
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
    this.renderer.dispose();
  }
}
