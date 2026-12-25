// El ascensor por dentro: cabina de cristal, pozo de luces y mirador. Se arma al subir y se suelta al llegar.
import { BoxGeometry, Color, DoubleSide, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry } from "three";
import { Kit, type Obj } from "./family-tower-kit";
import { climbAt, launch, signTimes } from "./family-tower-lift";
import { board, keyGeometry } from "./family-tower-shop";

const party = { wall: ["#5b1f7a", "#8a2b74", "#3b2a94", "#b23a62"], light: ["#ff5f9f", "#ffd766", "#5ff0e0", "#8dff7a", "#8a6ff0", "#ff8a3c"], floor: ["#ff5f9f", "#ffd766", "#5ff0e0", "#8dff7a", "#8a6ff0", "#ff8a3c"], post: "#fffaf0" };
const royal = { wall: ["#5a1526", "#7a2331", "#46101f", "#94343a"], light: ["#ffd766", "#fff3a6", "#f2b632", "#fffaf0"], floor: ["#a3222f", "#8a1b28"], post: "#ffd766" };

export function makeLaunch(gold: boolean, signs: readonly string[], coin: Obj, coinPaint: Obj) {
  const look = gold ? royal : party, group: Obj = new Group(), shaft: Obj = new Group(), cabin: Obj = new Group(), tint = new Color(), spare: Obj = new Group(), { half } = launch;
  group.add(shaft, cabin);
  // Pozo: cuatro paredes de paneles con ventanas; arriba quedan solo los marcos y se ve la ciudad.
  const tall = 2.1, levels = Math.round(launch.walls / tall), panels: Obj = new InstancedMesh(new PlaneGeometry(half, tall), new MeshBasicMaterial({ side: DoubleSide, toneMapped: false }), levels * 8);
  let n = 0;
  for (let l = 0; l < levels; l++) for (let side = 0; side < 4; side++) for (let c = 0; c < 2; c++) {
    if ((l + side * 2 + c * 3) % 5 === 0) continue;
    const a = side * Math.PI / 2, off = (c - 0.5) * half; spare.position.set(Math.sin(a) * half + Math.cos(a) * off, -3 + (l + 0.5) * tall, Math.cos(a) * half - Math.sin(a) * off); spare.rotation.set(0, a, 0); spare.updateMatrix();
    panels.setMatrixAt(n, spare.matrix); panels.setColorAt(n++, tint.set(look.wall[(l + side + c) % 4]));
  }
  panels.count = n; panels.frustumCulled = false; shaft.add(panels);
  // Marcos de luz: los colores corren hacia abajo y dan la velocidad.
  const rim = new Kit(); for (const s of [-1, 1]) rim.box(half * 2 + 0.16, 0.16, 0.16, 0, 0, s * half, "#ffffff", [0, 0, 0], 0).box(0.16, 0.16, half * 2, s * half, 0, 0, "#ffffff", [0, 0, 0], 0);
  const frames: Obj = new InstancedMesh(rim.build().geometry, new MeshBasicMaterial({ toneMapped: false }), 34), gaps = (launch.height + 10) / 34;
  spare.rotation.set(0, 0, 0); for (let i = 0; i < 34; i++) { spare.position.set(0, -3 + i * gaps, 0); spare.updateMatrix(); frames.setMatrixAt(i, spare.matrix); frames.setColorAt(i, tint.set(look.light[i % look.light.length])); }
  frames.frustumCulled = false; shaft.add(frames);
  const rails = new Kit(); for (const x of [-1, 1]) for (const z of [-1, 1]) rails.box(0.14, launch.height + 10, 0.14, x * half, launch.height / 2 + 2, z * half, look.post, [0, 0, 0], 0); shaft.add(rails.build({ cast: false }));
  // Letreros: cada uno muestra lo que el ahorro ya creció al pasar por ahí.
  signs.forEach((text, i) => { const sign = board(text, 3, 0.74), arm: Obj = new Group(); arm.position.set(0, climbAt(signTimes[i]) + 4.4, -half + 0.35); arm.rotation.x = 0.55; arm.add(sign); shaft.add(arm); });
  // Monedas en espiral por todo el pozo; en el mirador flotan alrededor de la cabina.
  const coins: Obj = new InstancedMesh(coin.clone(), coinPaint, 64), streaks: Obj = new InstancedMesh(new BoxGeometry(0.03, 1, 0.03), new MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false }), 30);
  coins.frustumCulled = streaks.frustumCulled = false; group.add(coins, streaks);

  // Cabina: piso de cristal, cuatro postes, baranda y techo abierto, para mirar hacia arriba.
  const kit = new Kit(2), tiles = new Kit(), edge = gold ? "#f2b632" : "#8a6ff0";
  for (const s of [-1.6, 1.6]) kit.soft(3.4, 0.22, 0.2, 0, -0.04, s, edge, 0.05).soft(0.2, 0.22, 3.4, s, -0.04, 0, edge, 0.05);
  for (let x = 0; x < 4; x++) for (let z = 0; z < 4; z++) tiles.box(0.74, 0.05, 0.74, -1.15 + x * 0.77, 0.03, -1.15 + z * 0.77, look.floor[(x + z * 2) % look.floor.length]);
  for (const x of [-1.55, 1.55]) { for (const z of [-1.55, 1.55]) kit.soft(0.16, 3.5, 0.16, x, 1.75, z, look.post, 0.05); kit.tube(0.05, 0.05, 3, x, 1.05, 0, gold ? "#fff3a6" : "#ffd766", [Math.PI / 2, 0, 0], 10).soft(0.2, 0.2, 3.2, x, 3.5, 0, look.light[0], 0.06); }
  kit.tube(0.05, 0.05, 3, 0, 1.05, -1.55, gold ? "#fff3a6" : "#ffd766", [0, 0, Math.PI / 2], 10); for (const z of [-1.55, 1.55]) kit.soft(3.2, 0.2, 0.2, 0, 3.5, z, look.light[0], 0.06);
  // Piso de cristal de colores: bajo los pies se ve cómo se aleja la ciudad.
  cabin.add(kit.build({ ink: true }), tiles.build({ material: new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false }), cast: false }));
  const ball: Obj = gold ? new Mesh(keyGeometry(), new MeshBasicMaterial({ vertexColors: true, toneMapped: false })) : new Mesh(new SphereGeometry(0.4, 14, 10), new MeshStandardMaterial({ color: "#ffffff", metalness: 1, roughness: 0.12, flatShading: true }));
  ball.position.set(0, 3.15, -1.2); if (gold) ball.scale.setScalar(0.62); cabin.add(ball);
  const paint = look.light.map((color) => new MeshBasicMaterial({ color, toneMapped: false })), dot = new SphereGeometry(0.1, 8, 6), lamps: Obj[] = [];
  for (let i = 0; i < 24; i++) { const side = i >> 3, at = -1.3 + (i % 8) * 0.37, lamp: Obj = new Mesh(dot, paint[i % paint.length]); lamp.position.set(side === 0 ? at : side === 1 ? -1.44 : 1.44, 3.36, side === 0 ? -1.44 : at); cabin.add(lamp); lamps.push(lamp); }

  return { group, cabin,
    /** y = altura de la cabina, fast = rapidez de 0 a 1, float = cuánto se flota en el mirador. */
    step(clock: number, y: number, fast: number, float: number) {
      cabin.position.y = y; ball.rotation.y = clock * 1.8;
      const run = Math.floor(clock * 7); lamps.forEach((l, i) => { l.material = paint[(i + run) % paint.length]; });
      const slow = Math.floor(clock * 5); for (let i = 0; i < 34; i++) frames.setColorAt(i, tint.set(look.light[(i + slow) % look.light.length])); frames.instanceColor.needsUpdate = true;
      for (let i = 0; i < 64; i++) {
        const a = i * 0.82 + clock * 0.5, near = i % 4 === 0, wide = near && float > 0 ? 1.9 + (i % 3) * 0.5 : 1.95;
        spare.position.set(Math.cos(a) * wide, near && float > 0 ? y + 0.8 + (i / 64) * 3.2 + Math.sin(clock * 1.4 + i) * 0.3 : 3 + i * 0.78, Math.sin(a) * wide); spare.rotation.set(0, clock * 3 + i, near ? Math.sin(clock + i) * float : 0); spare.scale.setScalar(0.8); spare.updateMatrix(); coins.setMatrixAt(i, spare.matrix);
      }
      coins.instanceMatrix.needsUpdate = true; spare.rotation.set(0, 0, 0);
      for (let i = 0; i < 30; i++) { const a = i * 2.399; spare.position.set(Math.cos(a) * 2.05, y + 12 - ((i * 5.3 + clock * (6 + fast * 40)) % 14), Math.sin(a) * 2.05); spare.scale.set(1, fast < 0.1 ? 0.001 : 0.6 + fast * 3, 1); spare.updateMatrix(); streaks.setMatrixAt(i, spare.matrix); }
      streaks.instanceMatrix.needsUpdate = true;
    } };
}
