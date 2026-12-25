// Reglas de La Torre del Ahorro. Funciones puras: no tocan la pantalla ni el 3D.
// Cada piso son 3 retos jugables y siempre se abre: ninguna partida puede quedar dando vueltas.
import { avatars, goals, holdStars, keyCost, payments, plans, pointsFor, ranks, rigor, starAt, surprises, vaultTarget, wallets, weeks, type Badge, type Mode } from "./family-tower-data.ts";
import type { PlayKind, PlayResult } from "./family-tower-play.ts";

export type Player = {
  avatar: string; goal: string; vault: number; treats: number;
  /** Mercado: billetera, antojos comprados, lista completa, buenos precios y si venció al vendedor. */
  purse: number; cravings: number; listed: boolean; compared: boolean; firm: boolean | null; returned: boolean;
  /** Taller: caja del negocio, buen pulso, clientes atendidos, cuentas al día y si tuvo que liquidar. */
  till: number; steady: boolean; served: boolean; paid: boolean | null; reopened: boolean;
  /** Banco: cuenta, torre casi sin recortes, cuotas en la fecha, clave a salvo y si tuvo que esperar otro plazo. */
  account: number; tall: boolean; punctual: boolean; safe: boolean | null; waited: boolean;
  /** Mirador: cartera, huevos bien repartidos, caídas aguantadas, estafas reconocidas y si necesitó más tiempo. */
  folio: number; spread: boolean; cool: boolean; alert: boolean | null; regrown: boolean;
  /** Huerta: cosecha, árboles bien regados, puentes con plan, semillas sembradas y si la familia ayudó a completar. */
  crop: number; watered: boolean; planned: boolean; sown: boolean | null; helped: boolean;
  right: boolean | null; covered: boolean | null; rescued: boolean; stars: number; railCoins: number; railTreats: number; railGames: number; flights: number;
  /** Monedas del último viaje: las ganadas menos las perdidas en choques. */
  trip: number;
  /** Récord de toda la torre: dinero ganado en los retos y estrellas de cada piso. No se reinicia al subir. */
  won: number; tally: number[];
  /** Dinero ganado en cada piso y monedas de cada viaje: al repetir un piso se reemplazan, no se suman dos veces. */
  gains: number[]; legs: number[];
  /** Piso que se subió con el comodín: no da logros. */
  lifted: number;
};
/** Comodín escondido en los viajes: sin encontrar, guardado o ya usado. */
export type Pass = "none" | "held" | "used";
export type Tower = { version: 11; pass: Pass; floor: number; mode: Mode; players: Player[]; turn: number; week: number; phase: "play" | "ready" | "fall" | "ride" | "arrived"; used: string[]; surprise: string | null;
  /** Pisos de los que ya se cayó por el tubo. De cada uno se cae una sola vez: así nadie queda dando vueltas. */
  falls: number[];
  /** Jugando por créditos: último reto que ya gastó su única repetición. */
  again?: string };
const freshMarket = { purse: 0, cravings: 0, listed: false, compared: false, firm: null, returned: false };
const freshShop = { till: 0, steady: false, served: false, paid: null, reopened: false };
const freshBank = { account: 0, tall: false, punctual: false, safe: null, waited: false };
const freshView = { folio: 0, spread: false, cool: false, alert: null, regrown: false };
const freshGarden = { crop: 0, watered: false, planned: false, sown: null, helped: false };
const freshStars = { stars: 0 };
const fresh = [{}, freshMarket, freshShop, freshBank, freshView, freshGarden];
const freshRecord = () => ({ won: 0, tally: plans.map(() => 0), gains: plans.map(() => 0), legs: plans.map(() => 0), lifted: -1 });
const freshRail = { railCoins: 0, railTreats: 0, railGames: 0, flights: 0, trip: 0 };
export type Rng = () => number;

export function newTower(mode: Mode, picks: readonly { avatar: string; goal: string }[]): Tower {
  if (picks.length < 1 || picks.length > 4) throw new RangeError("De 1 a 4 jugadores");
  return {
    version: 11, pass: "none", floor: 0, mode, turn: 0, week: 1, phase: "play", used: [], surprise: null, falls: [],
    players: picks.map(({ avatar, goal }) => ({ avatar, goal, vault: 0, treats: 0, ...freshMarket, ...freshShop, ...freshBank, ...freshView, ...freshGarden, right: null, covered: null, rescued: false, ...freshStars, ...freshRail, ...freshRecord() })),
  };
}
/** Entra directo a un piso y a un reto, sin jugar lo anterior: sirve para los enlaces de cada piso. Con «ride», deja lista la salida al piso siguiente. */
export function towerAt(mode: Mode, picks: readonly { avatar: string; goal: string }[], floor: number, week = 1, ride = false, rng: Rng = Math.random): Tower {
  const t = newTower(mode, picks); t.floor = Math.max(0, Math.min(plans.length - 1, Math.floor(floor) || 0)); t.week = ride ? weeks : Math.max(1, Math.min(weeks, Math.floor(week) || 1));
  for (const p of t.players) for (let f = 0; f <= t.floor; f++) { const from = wallets[f]?.start ?? 0; p[pocket[f]] = f < t.floor || ride ? goalOf(f) : Math.round(from + (goalOf(f) - from) * (t.week - 1) / weeks); }
  if (ride) t.phase = "ready"; else if (kindOf(t) === "boss") draw(t, rng);
  return t;
}
export const kindOf = (tower: Tower) => plans[tower.floor][tower.week - 1].kind;
/** Dinero en juego en este piso: bóveda, billetera del mercado, caja del taller, cuenta del banco o cartera del mirador. */
const pocket = ["vault", "purse", "till", "account", "folio", "crop"] as const;
export const moneyOf = (tower: Tower, player: Player) => player[pocket[tower.floor]];
export const goalOf = (floor: number) => wallets[floor]?.goal ?? vaultTarget;
/** Del último piso alcanzado al siguiente, si ya existe. Lo ganado antes queda intacto: cada piso usa otro dinero. */
export const canClimb = (tower: Tower) => tower.phase === "arrived" && tower.floor + 1 < plans.length;
export const nextFloor = (tower: Tower): Tower => canClimb(tower) ? { ...structuredClone(tower), floor: tower.floor + 1, week: 1, turn: 0, phase: "play", surprise: null, players: tower.players.map((p) => ({ ...p, ...fresh[tower.floor + 1], ...freshStars, [pocket[tower.floor + 1]]: wallets[tower.floor + 1]!.start })) } : tower;
export const surpriseOf = (tower: Tower) => surprises.find((s) => s.id === tower.surprise) ?? null;

/** Saca una sorpresa sin repetir hasta agotar el mazo. */
function draw(next: Tower, rng: Rng) {
  const deck = surprises.filter((s) => next.mode !== "kids" || !s.teens);
  if (deck.every((s) => next.used.includes(s.id))) next.used = [];
  const left = deck.filter((s) => !next.used.includes(s.id)), card = left[Math.min(left.length - 1, Math.floor(rng() * left.length))];
  next.used.push(card.id); next.surprise = card.id;
}

/** Premio de cada reto: las estrellas salen del dinero ganado, así que nunca lo contradicen. Sin ganancia no hay estrellas. */
export const netOf = (r: PlayResult) => r.skipped ? 0 : Math.max(0, (r.earned ?? 0) - (r.lost ?? 0));
/** Cuánto dinero pide cada estrella en este nivel. Los árboles crecen a su ritmo: correr más no da más fruta, así que ahí el tope es el de jóvenes. */
export const starsNeed = (kind: PlayKind, mode: Mode = "kids") => starAt[kind].map((n) => Math.round(n * (kind === "field" ? Math.min(rigor[mode], rigor.teens) : rigor[mode])));
export function starsOf(kind: PlayKind, r: PlayResult, mode: Mode = "kids"): number {
  const net = netOf(r), [two, three] = starsNeed(kind, mode);
  return net >= three ? 3 : net >= two ? 2 : net > 0 ? 1 : 0;
}

/** Guarda lo jugado y pasa al siguiente jugador, semana o piso. Si al final falta dinero, la venta de juguetes (o devolver compras) lo completa. */
export function finishPlay(tower: Tower, result: PlayResult, rng: Rng = Math.random): Tower {
  if (tower.phase !== "play") return tower;
  const next = structuredClone(tower), p = next.players[next.turn], kind = kindOf(next);
  const money = Math.max(0, Math.round(result.vault)), short = next.week === weeks && money < goalOf(next.floor);
  const got = starsOf(kind, result, next.mode); p.stars += got; p.tally[next.floor] += got; p.won += netOf(result); p.gains[next.floor] += netOf(result);
  if (next.floor === 5) {
    p.crop = short ? goalOf(5) : money; if (short) p.helped = true;
    if (kind === "water") p.watered = result.won;
    if (kind === "bridge") p.planned = result.won;
    if (kind === "field") p.sown = result.skipped ? null : result.won;
  } else if (next.floor === 4) {
    p.folio = short ? goalOf(4) : money; if (short) p.regrown = true;
    if (kind === "spread") p.spread = result.won;
    if (kind === "surf") p.cool = result.won;
    if (kind === "beam") p.alert = result.skipped ? null : result.won;
  } else if (next.floor === 3) {
    p.account = short ? goalOf(3) : money; if (short) p.waited = true;
    if (kind === "stack") p.tall = !result.skipped && !result.wrong.length && (result.sold ?? 0) >= result.missed.length * 2 && result.fixed > 7;
    if (kind === "swing") p.punctual = !result.skipped && (result.sold ?? 0) >= payments - 1;
    if (kind === "guard") p.safe = result.skipped ? null : result.won;
  } else if (next.floor === 2) {
    p.till = short ? goalOf(2) : money; if (short) p.reopened = true;
    if (kind === "belt") p.steady = !result.skipped && result.wrong.length < 3 && result.fixed > result.missed.length * 2;
    if (kind === "serve") p.served = !result.skipped && (result.sold ?? 0) > result.missed.length * 3;
    if (kind === "plan") p.paid = result.skipped ? null : result.won && result.missed.length < 3;
  } else if (next.floor) {
    p.purse = short ? goalOf(1) : money; p.cravings += result.treats; if (short) p.returned = true;
    if (kind === "carts") p.listed = !result.skipped && result.missed.length === 0;
    if (kind === "climb") p.compared = result.won && result.wrong.length + result.missed.length < 3;
    if (kind === "magic") p.firm = result.skipped ? null : result.won;
  } else { p.vault = short ? vaultTarget : money; p.treats += result.treats; if (short) p.rescued = true; }
  if (kind === "tunnel") p.right = !result.skipped && result.missed.length === 0 && result.fixed > 0;
  if (kind === "boss") p.covered = result.skipped ? null : result.won;
  next.turn += 1;
  if (next.turn === next.players.length) { next.turn = 0; next.week += 1; }
  if (next.week > weeks) { next.week = weeks; next.phase = canFall(next) && starsHere(next) < holdStars * next.players.length ? "fall" : "ready"; next.surprise = null; }
  else if (kindOf(next) === "boss") draw(next, rng);
  // Un reto perfecto gana la llave, si todavía queda dónde usarla.
  if (next.pass === "none" && got === 3 && (next.floor < 4 || next.floor === 4 && next.phase === "play")) next.pass = "held";
  return next;
}

/** Identifica un turno de un reto. Lleva las caídas: tras bajar por el tubo, el mismo reto se juega de nuevo y es otro. */
const turnId = (t: Tower) => [t.floor, t.week, t.turn, t.falls.length].join("-");
/** Se repite sin límite, salvo quien juega por créditos: una sola vez por reto. */
export const canRepeat = (t: Tower, forCredits: boolean) => !forCredits || t.again !== turnId(t);
/** La partida como estaba antes del reto, con esta repetición ya anotada. */
export const repeatPlay = (t: Tower): Tower => ({ ...t, again: turnId(t) });
/** Estrellas de todo el equipo en el piso donde va. */
export const starsHere = (t: Tower) => t.players.reduce((sum, p) => sum + p.stars, 0);
/** El tubo existe para jóvenes y adultos, del piso 1 a la azotea, y una sola vez por piso. */
export const canFall = (t: Tower) => t.mode !== "kids" && t.floor > 0 && !t.falls.includes(t.floor);
/** Baja al piso anterior y lo deja como nuevo. Lo ganado en los dos pisos y en el viaje entre ellos se vuelve a jugar. */
export function fallFloor(tower: Tower): Tower {
  if (tower.phase !== "fall") return tower;
  const next = structuredClone(tower), from = next.floor, to = from - 1;
  Object.assign(next, { floor: to, week: 1, turn: 0, phase: "play", surprise: null, falls: [...next.falls, from] });
  for (const p of next.players) {
    for (const f of [from, to]) { p.won -= p.gains[f]; p.gains[f] = p.tally[f] = 0; Object.assign(p, fresh[f]); }
    p.railCoins -= p.legs[to]; p.legs[to] = p.trip = 0; p[pocket[to]] = wallets[to]?.start ?? 0; p.stars = 0;
    // La llave ya usada sigue costando puntos, pero el piso repetido vuelve a dar logros.
    if (p.lifted === to) p.lifted = plans.length;
    if (!to) Object.assign(p, { treats: 0, right: null, covered: null, rescued: false });
  }
  return next;
}

export const startRide = (tower: Tower): Tower => tower.phase === "ready" ? { ...tower, phase: "ride" } : tower;
/** Reparte lo recogido en la vía entre quienes condujeron cada tramo. */
export function finishRide(tower: Tower, rail: readonly { coins: number; treats: number; games?: number; flew?: boolean; key?: boolean }[]): Tower {
  if (tower.phase !== "ride") return tower;
  const next = structuredClone(tower);
  next.players.forEach((p, i) => { p.trip = rail[i]?.coins ?? 0; p.railCoins += rail[i]?.coins ?? 0; p.legs[next.floor] += rail[i]?.coins ?? 0; p.railTreats += rail[i]?.treats ?? 0; p.railGames += rail[i]?.games ?? 0; p.flights += rail[i]?.flew ? 1 : 0; });
  // La llave se gana: hay que atraparla en la vía o sacar tres estrellas en un reto.
  if (next.pass === "none" && next.floor < 4 && rail.some((r) => r?.key)) next.pass = "held";
  next.phase = "arrived";
  return next;
}

/** El comodín sirve una sola vez, antes de cualquier reto de los pisos 1 a 4. Al sótano y a la azotea se llega por mérito. */
export const canPass = (t: Tower) => t.pass === "held" && t.phase === "play" && t.floor > 0 && t.floor < plans.length - 1;
/** Ascensor de privilegios: el piso queda abierto con su meta justa. Lo ya jugado se conserva; lo que falta no da estrellas ni puntos, y usarla descuenta del récord. */
export function usePass(tower: Tower): Tower {
  if (!canPass(tower)) return tower;
  const next = structuredClone(tower); next.pass = "used"; next.week = weeks; next.turn = 0; next.phase = "ready"; next.surprise = null;
  for (const p of next.players) { p[pocket[next.floor]] = goalOf(next.floor); p.lifted = next.floor; }
  return next;
}

// ---------- Récord y clasificación ----------
export const starsTotal = (p: Player) => p.tally.reduce((a, b) => a + b, 0);
/** Los puntos, por partes, para poder mostrarlos: dinero de los retos, estrellas y monedas de los viajes. */
export const pointsOf = (p: Player) => { const money = p.won * pointsFor.money, stars = starsTotal(p) * pointsFor.star, ride = p.railCoins * pointsFor.ride, sum = money + stars + ride, key = p.lifted < 0 ? 0 : Math.min(sum, keyCost); return { money, stars, ride, key, total: sum - key }; };
export const rankOf = (p: Player) => [...ranks].reverse().find((r) => starsTotal(p) >= r.from)!;
/** Los pisos con menos estrellas primero: de ahí salen las recomendaciones. */
export const weakest = (players: readonly Player[], n = 3) => plans.map((_, f) => ({ f, stars: players.reduce((sum, p) => sum + p.tally[f], 0) })).sort((a, b) => a.stars - b.stars || a.f - b.f).slice(0, n).map((x) => x.f);
/** Logros de verdad: los que se dan por recibir ayuda no cuentan como mejor decisión. */
const helpedBadges: readonly Badge[] = ["rescate", "devolver", "liquidar", "plazo", "repone"];
export const bestOf = (p: Player) => plans.flatMap((_, f) => badgesOf(p, f)).filter((b) => !helpedBadges.includes(b));
/** Clasificación de este equipo: solo avatar, nivel, puntos y estrellas. Nunca nombres ni fechas. */
export type Mark = { avatar: string; mode: Mode; points: number; stars: number };
export const keepTop = 10;
export function readRanking(raw: string | null): Mark[] {
  try { const list = JSON.parse(raw ?? "[]") as Mark[]; return Array.isArray(list) ? list.filter((m) => m && avatars.some((a) => a.id === m.avatar) && m.mode in rigor && Number.isFinite(m.points) && Number.isFinite(m.stars)).map(({ avatar, mode, points, stars }) => ({ avatar, mode, points, stars })) : []; } catch { return []; }
}
/** Suma la partida a la tabla de su nivel y guarda las diez mejores. */
export function addMarks(list: readonly Mark[], tower: Tower): Mark[] {
  const all = [...list, ...tower.players.map((p) => ({ avatar: p.avatar, mode: tower.mode, points: pointsOf(p).total, stars: starsTotal(p) }))].sort((a, b) => b.points - a.points);
  return (Object.keys(rigor) as Mode[]).flatMap((mode) => all.filter((m) => m.mode === mode).slice(0, keepTop));
}
/** Partida de ejemplo para el enlace directo al final. */
export function sampleEnd(mode: Mode, picks: readonly { avatar: string; goal: string }[]): Tower {
  const t = towerAt(mode, picks, plans.length - 1, 1, true); t.phase = "arrived";
  t.players.forEach((p, i) => Object.assign(p, { right: true, covered: true, listed: true, compared: i === 0, firm: true, steady: true, served: i > 0, paid: true, tall: true, punctual: true, safe: true, spread: true, cool: i === 0, alert: true, watered: true, planned: true, sown: true, stars: 8 - i, tally: [8, 7, 6, 8, 7, 8].map((n) => n - i), won: 318 - i * 40, railCoins: 96 - i * 12 }));
  return t;
}

/** Todo lo que la familia dejó en cada piso, más las monedas de los viajes: el patrimonio de la torre. */
export const wealthOf = (p: Player) => pocket.reduce((sum, key) => sum + p[key], 0) + p.railCoins;

/** 1 = caída corta; 0 = caída honda. Baja si ganó el jefe del piso o hizo falta ayuda al final. */
export function calmness(tower: Tower): number {
  const f = tower.floor, rough = tower.players.reduce((sum, p) => sum + ([p.covered, p.firm, p.paid, p.safe, p.alert, p.sown][f] === false ? 0.5 : 0) + ([p.rescued, p.returned, p.reopened, p.waited, p.regrown, p.helped][f] ? 0.5 : 0), 0) / tower.players.length;
  return Math.max(0, 1 - rough);
}

export function badgesOf(p: Player, floor = 0): Badge[] {
  if (p.lifted === floor) return [];
  if (floor === 5) {
    const won: Badge[] = ["constructor"];
    if (!p.helped) won.push("abundancia");
    if (p.watered) won.push("riego");
    if (p.planned) won.push("puente");
    if (p.sown) won.push("semilla");
    return won;
  }
  if (floor === 4) {
    const won: Badge[] = [p.regrown ? "repone" : "cosecha"];
    if (p.spread) won.push("canastas");
    if (p.cool) won.push("sangrefria");
    if (p.alert) won.push("vigia");
    return won;
  }
  if (floor === 3) {
    const won: Badge[] = [p.waited ? "plazo" : "paciencia"];
    if (p.tall) won.push("interes");
    if (p.punctual) won.push("puntual");
    if (p.safe) won.push("clave");
    return won;
  }
  if (floor === 2) {
    const won: Badge[] = [p.reopened ? "liquidar" : "emprendedor"];
    if (p.steady) won.push("sello");
    if (p.served) won.push("clientes");
    if (p.paid) won.push("tormenta");
    return won;
  }
  if (floor) {
    const won: Badge[] = [p.returned ? "devolver" : "comprador"];
    if (p.listed) won.push("lista");
    if (p.compared) won.push("comparar");
    if (p.firm) won.push("firme");
    return won;
  }
  const won: Badge[] = [p.rescued ? "rescate" : "colchon"];
  if (p.covered) won.push("sorpresa");
  if (p.right) won.push("cabeza");
  if (!p.rescued && p.treats > 0 && p.treats < 3) won.push("medida");
  return won;
}

/** Lee una partida guardada; si algo no cuadra o es de una versión anterior, se descarta. */
export function restore(raw: string | null): Tower | null {
  try {
    const t = JSON.parse(raw ?? "null") as Tower | null;
    // Las partidas de cuando la torre tenía menos pisos siguen sirviendo.
    if (t && [3, 4, 5, 6, 7, 8, 9, 10].includes(t.version as number) && Array.isArray(t.players)) {
      const before = t.version as number; t.version = 11; t.floor ??= 0; t.pass ??= "none"; t.players = t.players.map((p) => ({ ...freshMarket, ...freshShop, ...freshBank, ...freshView, ...freshGarden, ...freshStars, ...freshRail, ...freshRecord(), ...p }));
      // Antes solo se guardaban las estrellas del piso actual: el récord empieza a contar desde ahí.
      if (before < 11) for (const p of t.players) if (Array.isArray(p.tally) && !p.tally.some(Boolean)) p.tally = plans.map((_, f) => f === t.floor && Number.isFinite(p.stars) ? p.stars : 0);
      // El mercado ahora cuenta lo ahorrado, no lo gastado: quien iba a mitad de ese piso lo empieza de nuevo.
      if (before < 8 && t.floor === 1 && t.phase === "play") { t.week = 1; t.turn = 0; t.surprise = null; t.players = t.players.map((p) => ({ ...p, ...freshMarket, ...freshStars })); }
    }
    if (t && Array.isArray(t.players)) { t.falls ??= []; for (const p of t.players) { p.gains ??= plans.map(() => 0); p.legs ??= plans.map(() => 0); } }
    if (!t || t.version !== 11 || !(t.mode in rigor) || !["none", "held", "used"].includes(t.pass) || !plans[t.floor] || !Array.isArray(t.players) || t.players.length < 1 || t.players.length > 4 || !t.players[t.turn]) return null;
    if (!["play", "ready", "fall", "ride", "arrived"].includes(t.phase) || !Array.isArray(t.falls) || !t.players.every((p) => [p.gains, p.legs].every((l) => Array.isArray(l) && l.length === plans.length && l.every(Number.isFinite))) || !Array.isArray(t.used) || !Number.isInteger(t.week) || t.week < 1 || t.week > weeks) return null;
    if (!t.players.every((p) => avatars.some((a) => a.id === p.avatar) && goals.some((g) => g.id === p.goal) && [p.vault, p.treats, p.railCoins, p.railTreats, p.purse, p.cravings, p.till, p.account, p.folio, p.crop, p.trip, p.stars, p.railGames, p.flights, p.won, p.lifted, ...(Array.isArray(p.tally) && p.tally.length === plans.length ? p.tally : [NaN])].every(Number.isFinite))) return null;
    if (t.phase === "play" && kindOf(t) === "boss" && !surpriseOf(t)) return null;
    if (t.phase === "fall") return canFall(t) ? fallFloor(t) : { ...t, phase: "ready" };
    return t.phase === "ride" ? { ...t, phase: "ready" } : t;
  } catch { return null; }
}
