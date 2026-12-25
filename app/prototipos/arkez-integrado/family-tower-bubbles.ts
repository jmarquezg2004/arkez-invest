// Estela de burbujas del avión: película de jabón con brillo, colores que cambian y reventón con gotitas.
import { IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, ShaderMaterial, Vector3 } from "three";
import type { Obj } from "./family-tower-kit";

type Bubble = { p: Obj; v: Obj; age: number; end: number; size: number; pop: number; sway: number };
const TOTAL = 170, POP = 0.13;

const vertexShader = `
attribute vec2 info; uniform float time; varying vec3 vN; varying vec3 vV; varying vec3 vO; varying vec2 vI;
void main() {
  vI = info; vO = position;
  // La película tiembla un poco, como una burbuja recién soplada.
  float w = 1.0 + 0.035 * sin(time * 7.0 + info.x * 40.0 + position.y * 3.0) + 0.03 * sin(time * 5.0 + info.x * 23.0 + position.x * 4.0) + info.y * 0.22;
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position * w, 1.0);
  vN = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.0)).xyz); vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;
const fragmentShader = `
uniform float time; varying vec3 vN; varying vec3 vV; varying vec3 vO; varying vec2 vI;
void main() {
  // Al reventar, la película se rompe desde un punto y se abre con borde irregular.
  float tear = 1.0;
  if (vI.y > 0.0) {
    vec3 from = normalize(vec3(sin(vI.x * 50.0), 0.7, cos(vI.x * 50.0)));
    tear = (1.0 - dot(normalize(vO), from)) * 0.5 - vI.y * 1.15 + 0.07 * sin(vO.x * 17.0 + vI.x * 9.0) * sin(vO.z * 19.0);
    if (tear < 0.0) discard;
  }
  vec3 n = normalize(vN), v = normalize(vV);
  float edge = 1.0 - clamp(dot(n, v), 0.0, 1.0), rim = pow(edge, 2.6);
  // Interferencia de película delgada: el color depende del grosor y del ángulo.
  float film = edge * 1.5 + n.y * 0.45 + 0.16 * sin(n.x * 5.0 + time * 1.3 + vI.x * 30.0) + 0.12 * sin(n.y * 9.0 - time * 1.7) + vI.x;
  vec3 rainbow = 0.55 + 0.45 * cos(6.2832 * (film + vec3(0.0, 0.33, 0.67)));
  vec3 color = mix(vec3(0.3, 0.68, 1.0), rainbow, 0.4) + rim * 0.25;
  // Reflejo del cielo arriba, su imagen invertida abajo y un punto de sol.
  float sky = smoothstep(0.80, 0.90, dot(n, normalize(vec3(-0.5, 0.62, 0.6)))) * (0.65 + 0.35 * step(0.03, abs(n.x + 0.5)));
  float low = smoothstep(0.90, 0.99, dot(n, normalize(vec3(0.48, -0.55, 0.68)))) * 0.5;
  float sun = smoothstep(0.988, 0.996, dot(n, normalize(vec3(0.3, 0.5, 0.8))));
  float torn = vI.y > 0.0 ? 1.0 - smoothstep(0.0, 0.07, tear) : 0.0;
  float light = max(max(sky * 0.8, low), max(sun, torn));
  gl_FragColor = vec4(mix(color, vec3(1.0), light), clamp(0.13 + rim * 0.85 + edge * 0.2 + light * 0.85, 0.0, 0.96));
  #include <colorspace_fragment>
}`;

export class Bubbles {
  readonly mesh: Obj;
  private list: Bubble[] = []; private next = 0; private flow = 0; private quiet = 0; private info: Obj; private matrix: Obj = new Matrix4();
  private readonly onPop: (at: Obj, size: number, far: number) => void;
  /** detail: 4 en computador; 2 en teléfono, con la quinta parte de los triángulos. */
  constructor(detail: number, onPop: (at: Obj, size: number, far: number) => void) {
    this.onPop = onPop;
    const shape = new IcosahedronGeometry(1, detail); this.info = new InstancedBufferAttribute(new Float32Array(TOTAL * 2), 2); shape.setAttribute("info", this.info);
    this.mesh = new InstancedMesh(shape, new ShaderMaterial({ vertexShader, fragmentShader, uniforms: { time: { value: 0 } }, transparent: true, depthWrite: false }), TOTAL);
    for (let i = 0; i < TOTAL; i++) { this.list.push({ p: new Vector3(), v: new Vector3(), age: 9, end: 0, size: 1, pop: 0, sway: 0 }); this.info.setXY(i, Math.random(), 0); }
    this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }
  /** Sopla burbujas desde el propulsor: muchas pequeñas y algunas grandes, cada una con su propia vida. */
  blow(dt: number, at: Obj, ahead: Obj, strength: number) {
    this.flow += dt * strength;
    for (; this.flow > 1; this.flow--) {
      const b = this.list[this.next]; this.next = (this.next + 1) % TOTAL; if (b.age < b.end) continue;
      const r = () => Math.random() - 0.5;
      b.p.copy(at); b.p.x += r() * 0.5; b.p.y += r() * 0.5; b.p.z += r() * 0.5; b.v.copy(ahead).multiplyScalar(5 + Math.random() * 8); b.v.x += r() * 5; b.v.y += r() * 5; b.v.z += r() * 5; // salen con el impulso del avión y se van quedando atrás
      b.size = 0.09 + Math.random() ** 2.6 * 0.46; b.age = b.pop = 0; b.end = 0.7 + Math.random() * 2.1; b.sway = Math.random() * 6.28;
    }
  }
  step(dt: number, clock: number, eye: Obj) {
    this.mesh.material.uniforms.time.value = clock; this.quiet = Math.max(0, this.quiet - dt);
    this.list.forEach((b, i) => {
      if (b.age >= b.end + POP) { this.mesh.setMatrixAt(i, this.matrix.makeScale(0, 0, 0)); return; }
      const far = eye.distanceTo(b.p); b.age += dt;
      // Si va a chocar con la cámara, revienta antes.
      if (far < 2.4 && b.age < b.end) b.age = b.end;
      if (b.age >= b.end) { if (!b.pop) { const loud = this.quiet === 0; if (loud) this.quiet = 0.05 + Math.random() * 0.09; if (loud || far < 12) this.onPop(b.p, b.size, loud ? far : -1); } b.pop = Math.min(1, Math.max(0.01, (b.age - b.end) / POP)); }
      b.v.multiplyScalar(Math.max(0, 1 - dt * 2.4)); b.v.y += dt * 1.5; b.p.addScaledVector(b.v, dt); b.p.x += Math.sin(clock * 2.6 + b.sway) * dt * 0.35; b.p.z += Math.cos(clock * 2.2 + b.sway) * dt * 0.35;
      const grow = Math.min(1, b.age / 0.16), size = b.size * grow * (2 - grow); this.matrix.makeScale(size, size, size); this.matrix.setPosition(b.p); this.mesh.setMatrixAt(i, this.matrix); this.info.setY(i, b.pop);
    });
    this.mesh.count = TOTAL; this.mesh.instanceMatrix.needsUpdate = true; this.info.needsUpdate = true;
  }
  clear() { this.mesh.count = 0; this.list.forEach((b) => { b.age = 9; b.end = 0; }); }
}
