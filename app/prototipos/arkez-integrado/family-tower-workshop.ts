// Simulación de los tres retos de El Taller. Pura, igual que family-tower-play.ts: sin 3D ni pantalla.
// Aquí «vault» es la caja del negocio.
import { bills, guests, tricks } from "./family-tower-data.ts";
import { makePlay as makeMarketPlay } from "./family-tower-market.ts";
import { Play, type PlayKind, type PlayResult } from "./family-tower-play.ts";

export const shop = { spoil: 2, price: 3, drink: 1, invest: 5, bill: 3, onTime: 2, late: 4 };
export const belts = [-2.6, 0, 2.6];
export const lanes = [-3.9, -1.3, 1.3, 3.9];
/** Dónde golpea el sello, delante del jugador. */
export const stampZ = -1.5;
/** Dónde se detiene el primero de cada fila, sin tocar el mostrador, y espacio entre clientes. */
export const lineZ = -2.7, lineGap = 1.9;
/** Los tres frascos del plan: cuentas, ahorro e inversión, con su tope. */
export const jars = [{ id: "cuentas", x: -2.9, top: 12 }, { id: "ahorro", x: 0, top: 10 }, { id: "inversion", x: 2.9, top: 12 }] as const;
const jarZ = -1.6, badAt = 13;
const near = (list: readonly number[], x: number) => list.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a);

export class WorkPlay extends Play {
  sold = 0;
  /** Lo que paga cada botella: sube al invertir en la máquina. */
  worth = 1;
  /** Dinero en cada frasco. */
  readonly level = [0, 0, 0];
  private row = 0; private rest = 0; private lastX = 0; private bag: string[] = []; private offers = 0; private bank = 0;

  constructor(kind: PlayKind, opts: ConstructorParameters<typeof Play>[1]) { super(kind, opts); this.next = 0.4; }

  /** El avatar siempre queda justo enfrente de una banda, una fila o un frasco. */
  protected override goal(x: number) { return near(this.kind === "belt" ? belts : this.kind === "serve" ? lanes : jars.map((j) => j.x), x); }
  protected override run(dt: number) {
    this.rest = Math.max(0, this.rest - dt);
    if (this.kind === "belt") this.belt(dt); else if (this.kind === "serve") this.serve(dt); else this.plan(dt);
  }

  // ---------- Fábrica de limonada: producir, y reinvertir para ganar más ----------
  private belt(dt: number) {
    const { rng, mode, calm } = this.opts, teens = mode === "teens";
    this.speed = (calm ? 2.6 : teens ? 3.7 : 3) + Math.min(1.2, this.time * 0.05);
    while (this.next <= this.time && this.time < 23) {
      // Nunca dos veces seguidas en la misma banda, ni dos bandas lejanas de golpe.
      const options = belts.filter((b) => b !== this.lastX && Math.abs(b - this.lastX) < 3), x = this.pick(options.length ? options : belts); this.lastX = x;
      // La mejora pasa hasta tres veces: cuesta hoy y paga en cada botella que sigue.
      // Solo aparece cuando ya se ganó con qué pagarla.
      const offer = this.worth === 1 && this.offers < 3 && this.time > 4 + this.offers * 5 && this.vault - this.opts.vault >= shop.invest; if (offer) this.offers += 1;
      this.add({ kind: "bottle", item: offer ? "mejora" : this.row > 2 && rng() < (teens ? 0.32 : 0.25) ? "rota" : "limonada", x, y: 0.95, z: -5.9 }); this.row += 1;
      this.next += Math.max(teens ? 0.62 : 0.8, (teens ? 0.95 : 1.2) - this.time * 0.02);
    }
    for (const t of this.things) if (t.kind === "bottle") {
      t.z += this.speed * dt;
      if (t.z > 0.5) { t.gone = true; if (t.item === "limonada" && !t.paid) { this.missed.push(t.item); this.combo = 0; this.say("slip", t); } }
    }
    if (this.time >= 26) this.done = true;
  }
  private stamp() {
    if (this.rest > 0) return; this.rest = 0.22;
    const x = near(belts, this.x), at = { x, y: 1, z: stampZ }, t = this.things.filter((b) => b.kind === "bottle" && !b.paid && !b.gone && b.x === x && Math.abs(b.z - stampZ) < 1).sort((a, b) => Math.abs(a.z - stampZ) - Math.abs(b.z - stampZ))[0];
    if (!t) { this.combo = 0; this.say("whiff", at); return; }
    if (t.item === "mejora") {
      if (this.vault - this.opts.vault < shop.invest) { this.say("empty", at); return; }
      t.gone = true; this.vault -= shop.invest; this.invested += shop.invest; this.worth = 2; this.say("invest", at, -shop.invest); return;
    }
    if (t.item === "rota") { t.gone = true; this.combo = 0; this.wrong.push("rota"); this.say("spoil", at, this.lose(shop.spoil)); return; }
    t.paid = true; this.fixed += 1; this.combo += 1;
    this.say("seal", at, this.gain(this.worth), Math.abs(t.z - stampZ) < 0.42 ? "perfect" : "ok");
  }

  // ---------- Hora pico: costo, precio y ganancia ----------
  private serve(dt: number) {
    const { rng, mode, calm } = this.opts, teens = mode === "teens";
    this.speed = (calm ? 3 : teens ? 4.6 : 3.8) + Math.min(1.4, this.time * 0.06);
    while (this.next <= this.time && this.time < 21) {
      const free = lanes.filter((l) => this.things.filter((t) => t.kind === "guest" && t.x === l && !t.paid).length < 2 && !this.things.some((t) => t.kind === "guest" && t.x === l && t.z < -13)), trick = this.row > 2 && rng() < (teens ? 0.34 : 0.26) ? this.pick(tricks.filter((k) => teens || !k.teens)).id : undefined;
      if (free.length) { this.add({ kind: "guest", item: this.pick(guests), trick, x: this.pick(free), y: 0, z: -17 }); this.row += 1; }
      this.next += Math.max(teens ? 0.75 : 0.95, (teens ? 1.15 : 1.4) - this.time * 0.025);
    }
    const crowd = this.things.filter((t) => t.kind === "guest" && !t.gone);
    const line = this.things.filter((t) => t.kind === "guest" && !t.paid && !t.gone).sort((a, b) => b.z - a.z);
    for (const t of this.things) {
      if (t.kind === "guest") {
        // Quien ya compró paga, salta de alegría y se va; quien se cansó solo se va. Los demás hacen fila delante del mostrador.
        if (t.paid) { t.y = t.away ? 0 : Math.abs(Math.sin(t.age * 9)) * 0.5; if (t.age > 0.6) t.gone = true; continue; }
        const ahead = crowd.filter((g) => g !== t && g.x === t.x && g.z > t.z).sort((a, b) => a.z - b.z)[0], stop = ahead ? ahead.z - lineGap : lineZ;
        t.z = Math.min(Math.max(t.z, stop), t.z + this.speed * dt);
        if (t.z < lineZ - 0.01) { t.wait = 0; continue; }
        t.wait = (t.wait ?? 0) + dt;
        if (t.wait < (teens ? 1.7 : 2.2)) continue;
        t.paid = t.away = true; t.age = 0;
        if (t.trick) this.say("dodge", t, 0, t.trick); else { this.missed.push("cliente"); this.combo = 0; this.say("angry", t); }
      } else if (t.kind === "drink") {
        t.z -= 17 * dt;
        const guest = line.find((g) => !g.paid && !g.gone && g.x === t.x && g.z >= t.z - 0.5);
        if (guest) {
          t.gone = true; guest.paid = true; guest.age = 0;
          if (guest.trick) { this.combo = 0; this.wrong.push(guest.trick); this.say("unpaid", guest, this.lose(shop.drink), guest.trick); }
          else { this.sold += 1; this.fixed += 1; this.combo += 1; this.say("sold", guest, this.gain(shop.price - shop.drink)); }
        } else if (t.z < -17) { t.gone = true; this.combo = 0; this.say("waste", t, this.lose(shop.drink)); }
      }
    }
    if (this.time >= 28) this.done = true;
  }
  private send() {
    if (this.rest > 0) return; this.rest = 0.3;
    const x = near(lanes, this.x);
    // Sin cliente enfrente, o si ya le va un vaso en camino, no se gasta nada.
    const waiting = this.things.filter((t) => t.kind === "guest" && !t.paid && !t.gone && t.x === x).length, served = this.things.filter((t) => t.kind === "drink" && !t.gone && t.x === x).length;
    if (waiting <= served) { this.say("whiff", { x, y: 1.2, z: -0.9 }); return; }
    this.add({ kind: "drink", item: "vaso", x, y: 1, z: -0.9 }); this.say("throw", { x, y: 1.2, z: -0.9 });
  }

  // ---------- El plan: en el mes bueno se reparte; en el malo, el ahorro paga las cuentas ----------
  private jarAt() { return jars.findIndex((j) => j.x === near(jars.map((k) => k.x), this.x)); }
  private plan(dt: number) {
    const teens = this.opts.mode === "teens";
    if (this.stage === 0) {
      while (this.next <= this.time && this.time < badAt - 0.8) { this.add({ kind: "coin", x: jars[this.jarAt()].x, y: 7, z: jarZ, price: this.jarAt() }); this.next += teens ? 0.44 : 0.46; }
      if (this.time >= badAt) { this.stage = 1; this.row = 0; this.next = this.time + 0.8; this.say("gloom", { x: 0, y: 4, z: jarZ }); }
    }
    // Lo invertido crece solo; mientras más temprano se invierte, más crece.
    this.bank += this.level[2] * 0.035 * dt;
    if (this.bank >= 1) { this.bank -= 1; this.level[2] += 1; this.say("grow", { x: jars[2].x, y: 3.6, z: jarZ }, this.gain(1)); }
    while (this.stage === 1 && this.row < 7 && this.next <= this.time) {
      if (!this.bag.length) this.bag = this.deck(bills).sort(() => this.opts.rng() - 0.5);
      this.add({ kind: "bill", item: this.bag.pop()!, price: shop.bill, x: jars[0].x, y: 6.6, z: jarZ, fly: 1.9 }); this.row += 1; this.next += 1.75;
    }
    for (const t of this.things) {
      if (t.kind === "coin") {
        t.y -= 10 * dt; if (t.y > 3) continue;
        const i = t.price!; t.gone = true;
        if (this.level[i] < jars[i].top) { this.level[i] += 1; this.combo += 1; this.say("coin", t, this.gain(1)); } else { this.combo = 0; this.say("waste", t); }
      } else if (t.kind === "bill") {
        t.y = 6.8 - 2.2 * Math.min(1, t.age / t.fly!); if (t.age < t.fly!) continue;
        t.gone = true;
        if (this.level[0] >= shop.bill) { this.level[0] -= shop.bill; this.fixed += 1; this.combo += 1; this.say("paid", t, this.gain(shop.onTime), t.item); }
        else { this.missed.push(t.item!); this.combo = 0; this.say("late", t, this.lose(shop.late), t.item); }
      }
    }
    if (this.stage === 1 && this.row >= 7 && !this.things.some((t) => t.kind === "bill" && !t.gone)) { this.stage = 2; this.won = this.missed.length < 3; this.say("sun", { x: 0, y: 3, z: jarZ }); }
    if (this.time >= 28) this.done = true;
  }
  /** Pasa dinero al frasco de las cuentas. El ahorro pasa completo; la inversión, vendida con afán, pierde la mitad. */
  private pump() {
    if (this.rest > 0) return; this.rest = 0.16;
    const i = this.jarAt(), at = { x: jars[i].x, y: 2.6, z: jarZ }, room = jars[0].top - this.level[0];
    if (this.stage !== 1 || i === 0 || this.level[i] < 2 || room < (i === 1 ? 2 : 1)) { this.say("whiff", at); return; }
    this.level[i] -= 2; this.level[0] += i === 1 ? 2 : 1;
    if (i === 1) this.say("pump", at, 2); else { this.wrong.push("afan"); this.say("rush", at, this.lose(1)); }
  }

  /** Sellar, despachar o usar el ahorro. */
  override act() {
    if (this.done) return;
    if (this.kind === "belt") this.stamp(); else if (this.kind === "serve") this.send(); else this.pump();
  }
  protected override touch() {}

  override result(): PlayResult { return { ...super.result(), sold: this.sold }; }
}
/** Un reto de cualquier piso. */
export const makePlay = (kind: PlayKind, opts: ConstructorParameters<typeof Play>[1]): Play => ["belt", "serve", "plan"].includes(kind) ? new WorkPlay(kind, opts) : makeMarketPlay(kind, opts);
