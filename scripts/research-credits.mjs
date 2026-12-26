// Libro de créditos de Arkez (1 crédito = USD 0,10). Precios autoritativos en el servidor: la página solo los muestra.
// Saldo = gratis del mes (20, no se acumulan) + abonos pagados (Básico 200, Plus 600 por cobro) + movimientos del libro.
// Cada gasto usa primero los créditos gratis del mes.
const creditFreeMonthly = 20;
const creditCatalog = {
  isa: { credits: 1 }, backtest: { credits: 2 }, story: { credits: 3 },
  unboxing: { credits: 5, order: true }, alerta: { credits: 5, order: true }, plataforma: { credits: 30, order: true },
  dd: { credits: 40, order: true }, revision: { credits: 60, order: true }, sesion: { credits: 120, order: true }, guia: { credits: 150, order: true },
};
const creditMonth = (ms) => new Date(ms).toISOString().slice(0, 7);
// Expresión SQL del saldo disponible. Parámetros: ?1 cuenta, ?2 mes, ?9 ahora (los meses futuros del plan anual aún no suman).
const creditGrantsSql = `(SELECT COALESCE(SUM(CASE plan WHEN 'basico' THEN 200 WHEN 'plus' THEN 600 WHEN 'guia' THEN 3 WHEN 'taller' THEN 3 ELSE 0 END), 0)
  FROM research_payments WHERE account = ?1 AND created_at <= ?9)`;
const creditFreeLeftSql = `MAX(0, ${creditFreeMonthly} - COALESCE((SELECT SUM(free_part) FROM research_credit_ledger WHERE account = ?1 AND month = ?2), 0))`;
const creditPaidSql = `(${creditGrantsSql} + COALESCE((SELECT SUM(delta + free_part) FROM research_credit_ledger WHERE account = ?1), 0))`;
const creditAvailableSql = `(${creditFreeLeftSql} + ${creditPaidSql})`;

// Crea las tablas si la migración 0007 aún no se aplicó (idempotente; una vez por instancia).
let creditTables;
function creditReady(db) {
  return creditTables ??= db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS research_credit_ledger (id TEXT PRIMARY KEY, account TEXT NOT NULL, at INTEGER NOT NULL, month TEXT NOT NULL,
      delta INTEGER NOT NULL, free_part INTEGER NOT NULL DEFAULT 0, kind TEXT NOT NULL CHECK (kind IN ('spend', 'refund', 'adjust', 'legacy')), item TEXT NOT NULL, ref TEXT)`).bind(),
    db.prepare("CREATE INDEX IF NOT EXISTS research_credit_ledger_account ON research_credit_ledger(account, month)").bind(),
    db.prepare(`CREATE TABLE IF NOT EXISTS research_credit_orders (id TEXT PRIMARY KEY, account TEXT NOT NULL, email TEXT NOT NULL, item TEXT NOT NULL,
      credits INTEGER NOT NULL, details TEXT NOT NULL, status TEXT NOT NULL CHECK (status IN ('pending', 'delivered', 'refunded')), created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`).bind(),
    db.prepare("CREATE INDEX IF NOT EXISTS research_credit_orders_account ON research_credit_orders(account)").bind(),
  ]).catch((error) => { creditTables = undefined; throw error; });
}

/** Prepara un gasto condicional: solo se escribe si el saldo alcanza. Parámetros fijos: ?1 cuenta, ?2 mes. */
function creditSpendStatement(db, { account, item, cost, id, ref, now, reserved = 0 }) {
  return db.prepare(`INSERT OR IGNORE INTO research_credit_ledger (id, account, at, month, delta, free_part, kind, item, ref)
    SELECT ?3, ?1, ?4, ?2, -?5, MIN(?5, ${creditFreeLeftSql}), 'spend', ?6, ?7
    WHERE ?5 = 0 OR ${creditAvailableSql} - ?8 >= ?5`).bind(account, creditMonth(now), id, now, cost, item, ref ?? null, reserved, now);
}

async function researchSpendCredits(env, account, item, { now = Date.now(), ref, id = crypto.randomUUID(), cost = creditCatalog[item]?.credits } = {}) {
  if (!env.RESEARCH_DB || !Number.isInteger(cost)) return null;
  await creditReady(env.RESEARCH_DB);
  const result = await creditSpendStatement(env.RESEARCH_DB, { account, item, cost, id, ref, now }).run();
  return result.meta.changes > 0 ? id : null;
}

async function researchRefundCredits(env, account, spendId, now = Date.now()) {
  const db = env.RESEARCH_DB;
  await db.prepare(`INSERT OR IGNORE INTO research_credit_ledger (id, account, at, month, delta, free_part, kind, item, ref)
    SELECT 'refund:' || id, account, ?3, ?4, -delta, 0, 'refund', item, id FROM research_credit_ledger
    WHERE id = ?1 AND account = ?2 AND kind = 'spend' AND delta < 0`).bind(spendId, account, now, creditMonth(now)).run();
}

/** Isa por encima del límite diario: cobra 1 crédito a quien tiene cuenta. Devuelve el id del gasto o null. */
async function researchIsaCharge(request, env) {
  if (!researchAuthConfig(env) || !env.RESEARCH_DB) return null;
  const user = await researchIdentity(request, env).catch(() => null);
  if (!user) return null;
  const id = await researchSpendCredits(env, user.id, "isa");
  return id && { id, refund: () => researchRefundCredits(env, user.id, id) };
}

async function researchCreditSummary(env, account, now = Date.now()) {
  const db = env.RESEARCH_DB;
  await creditReady(db);
  const month = creditMonth(now);
  const [{ results: [totals] }, { results: usage }, { results: movements }, { results: orders }] = await db.batch([
    db.prepare(`SELECT ${creditFreeLeftSql} AS free_left, ${creditPaidSql} AS paid, ${creditGrantsSql} AS granted`).bind(account, month, null, null, null, null, null, null, now),
    db.prepare(`SELECT item, COUNT(*) AS n, -SUM(delta) AS credits FROM research_credit_ledger
      WHERE account = ?1 AND month = ?2 AND kind = 'spend' GROUP BY item`).bind(account, month),
    db.prepare(`SELECT at, delta, kind, item FROM research_credit_ledger WHERE account = ?1 AND kind <> 'legacy' ORDER BY at DESC LIMIT 25`).bind(account),
    db.prepare(`SELECT id, item, credits, details, status, created_at FROM research_credit_orders WHERE account = ?1 ORDER BY created_at DESC LIMIT 20`).bind(account),
  ]);
  const freeLeft = Number(totals?.free_left ?? creditFreeMonthly), paid = Number(totals?.paid ?? 0);
  return {
    available: Math.max(0, freeLeft + paid), freeLeft, freeMonthly: creditFreeMonthly, paid, granted: Number(totals?.granted ?? 0),
    usage: Object.fromEntries(usage.map(({ item, n, credits }) => [item, { count: n, credits }])),
    movements, orders, prices: Object.fromEntries(Object.entries(creditCatalog).map(([id, { credits }]) => [id, credits])),
    renews: Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth() + 1, 1),
  };
}

/** Plan vigente: el último cobro de Básico o Plus de los últimos 31 días. */
async function researchActivePlan(db, account, now) {
  const row = await db.prepare(`SELECT plan FROM research_payments WHERE account = ? AND plan IN ('basico', 'plus') AND created_at > ?
    ORDER BY created_at DESC LIMIT 1`).bind(account, now - 31 * 86_400_000).first();
  return row?.plan ?? null;
}

async function researchCreditOrder(env, user, data, now = Date.now()) {
  const db = env.RESEARCH_DB;
  await creditReady(db);
  const item = String(data?.item ?? "");
  const details = typeof data?.details === "string" ? data.details.trim().replace(/\s+/g, " ") : "";
  if (!creditCatalog[item]?.order) return researchReply(422, { error: "item" });
  if (details.length < 3 || details.length > 500) return researchReply(422, { error: "details" });
  const plan = await researchActivePlan(db, user.id, now);
  const month = creditMonth(now);
  let cost = creditCatalog[item].credits;
  if (item === "guia" && plan === "plus") return researchReply(409, { error: "included" });
  if (item === "sesion") {
    if (!plan) return researchReply(403, { error: "plan-required" });
    const taken = await db.prepare(`SELECT COUNT(*) AS n FROM research_credit_orders WHERE account = ? AND item = 'sesion'
      AND status <> 'refunded' AND created_at >= ?`).bind(user.id, Date.parse(month + "-01T00:00:00Z")).first();
    if (Number(taken?.n) >= 1) return researchReply(409, { error: "monthly-limit" });
    if (plan === "plus") cost = 0;
  }
  const id = crypto.randomUUID();
  const [spent] = await db.batch([
    creditSpendStatement(db, { account: user.id, item, cost, id, ref: id, now }),
    db.prepare(`INSERT INTO research_credit_orders (id, account, email, item, credits, details, status, created_at, updated_at)
      SELECT ?, ?, ?, ?, ?, ?, 'pending', ?, ? WHERE EXISTS (SELECT 1 FROM research_credit_ledger WHERE id = ?)`)
      .bind(id, user.id, user.email, item, cost, details, now, now, id),
  ]);
  if (!spent.meta.changes) return researchReply(402, { error: "credits" });
  return researchReply(200, { order: { id, item, credits: cost, status: "pending" } });
}

// ---------- Premio de La Torre del Ahorro ----------
// Solo adultos con cuenta: 5 créditos, una vez por cuenta y mes, con tope mensual para todos. Solo en homologación.
// La partida ocurre en el navegador y no se puede comprobar del todo: por eso el premio es pequeño, único y con tope.
const towerReward = { credits: 5, stars: 30, top: 54, minutes: 8, days: 7, pool: 2000 };
const towerOpen = (request) => /(?:^|\.)arkez-invest-staging\.pages\.dev$/.test(new URL(request.url).hostname);
const towerId = (account, month) => "torre:" + account + ":" + month;
const towerPoolSql = "COALESCE((SELECT SUM(delta) FROM research_credit_ledger WHERE item = 'torre' AND kind = 'adjust' AND month = ?2), 0)";

async function towerStatus(request, env, account, now = Date.now()) {
  if (!towerOpen(request)) return null;
  await creditReady(env.RESEARCH_DB);
  const month = creditMonth(now);
  const row = await env.RESEARCH_DB.prepare(`SELECT EXISTS (SELECT 1 FROM research_credit_ledger WHERE id = ?1) AS done, ${towerPoolSql} AS given`)
    .bind(towerId(account, month), month).first();
  return { credits: towerReward.credits, stars: towerReward.stars, top: towerReward.top, pool: towerReward.pool,
    state: Number(row?.done) ? "done" : Number(row?.given) + towerReward.credits > towerReward.pool ? "paused" : "open",
    renews: Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth() + 1, 1) };
}

/** Pase firmado para una partida: dice de quién es y cuándo empezó. No sirve como sesión: no lleva correo ni caducidad de sesión. */
async function towerPass(env, account, now) {
  const body = researchBase64(new TextEncoder().encode(JSON.stringify({ use: "torre", sub: account, at: now, id: crypto.randomUUID() })));
  return body + "." + researchBase64(await crypto.subtle.sign("HMAC", await researchSessionKey(env), new TextEncoder().encode(body)));
}
async function towerReadPass(env, text) {
  const [body, signature, extra] = typeof text === "string" && text.length < 600 ? text.split(".") : [];
  if (!body || !signature || extra !== undefined) return null;
  try {
    if (!await crypto.subtle.verify("HMAC", await researchSessionKey(env), researchUnbase64(signature), new TextEncoder().encode(body))) return null;
    const pass = JSON.parse(new TextDecoder().decode(researchUnbase64(body)));
    return pass.use === "torre" && typeof pass.sub === "string" && Number.isFinite(pass.at) && typeof pass.id === "string" ? pass : null;
  } catch { return null; }
}

async function towerPlay(request, env, user, data, now = Date.now()) {
  const status = await towerStatus(request, env, user.id, now);
  if (!status) return researchReply(404, { error: "closed" });
  if (data.action === "tower-start") {
    if (data.adult !== true) return researchReply(403, { error: "adult" });
    if (status.state !== "open") return researchReply(409, { error: status.state });
    return researchReply(200, { pass: await towerPass(env, user.id, now), stars: towerReward.stars });
  }
  const pass = await towerReadPass(env, data.pass);
  if (!pass || pass.sub !== user.id || pass.at > now || now - pass.at > towerReward.days * 86_400_000) return researchReply(403, { error: "pass" });
  if (!Number.isInteger(data.stars) || data.stars > towerReward.top || data.stars < towerReward.stars) return researchReply(422, { error: "stars" });
  if (now - pass.at < towerReward.minutes * 60_000) return researchReply(425, { error: "early" });
  // Todo se decide en una sola escritura: una vez por cuenta y mes, pase sin usar y tope general.
  const month = creditMonth(now);
  const saved = await env.RESEARCH_DB.prepare(`INSERT OR IGNORE INTO research_credit_ledger (id, account, at, month, delta, free_part, kind, item, ref)
    SELECT ?1, ?3, ?4, ?2, ?5, 0, 'adjust', 'torre', ?6 WHERE ${towerPoolSql} + ?5 <= ?7
      AND NOT EXISTS (SELECT 1 FROM research_credit_ledger WHERE item = 'torre' AND ref = ?6)`)
    .bind(towerId(user.id, month), month, user.id, now, towerReward.credits, pass.id, towerReward.pool).run();
  if (saved.meta.changes) return researchReply(200, { earned: towerReward.credits });
  const after = await towerStatus(request, env, user.id, now);
  return researchReply(409, { error: after.state === "open" ? "pass" : after.state });
}

// ---------- Ruta educativa personalizada ----------
// La pide un adulto con cuenta. La cuenta guarda solo la elección (país, meta, para quién y plazo): ningún dato de menores. Solo en homologación.
// Cobro y entrega son una sola escritura: si algo falla, no queda ni el cobro ni el pedido. Una misma ruta se cobra una sola vez por cuenta.
const routeOrder = { credits: 30, countries: ["co", "mx", "pe", "cl", "ar", "br", "us", "ca", "es"], goals: ["cercano", "viaje", "estudios", "negocio", "futuro"],
  who: ["kid", "teen", "adult"], months: [3, 6, 12, 24, 36, 60, 120] };

async function routeStatus(request, env, account) {
  if (!towerOpen(request)) return null;
  await creditReady(env.RESEARCH_DB);
  const { results } = await env.RESEARCH_DB.prepare("SELECT details AS code, created_at AS at FROM research_credit_orders WHERE account = ?1 AND item = 'ruta' ORDER BY created_at DESC, id LIMIT 60").bind(account).all();
  return { credits: routeOrder.credits, orders: results };
}

async function routeBuy(request, env, user, data, now = Date.now()) {
  if (!towerOpen(request)) return researchReply(404, { error: "closed" });
  if (data.adult !== true) return researchReply(403, { error: "adult" });
  const { country, goal, who, months } = data;
  if (!routeOrder.countries.includes(country) || !routeOrder.goals.includes(goal) || !routeOrder.who.includes(who) || !routeOrder.months.includes(months)) return researchReply(422, { error: "choice" });
  const db = env.RESEARCH_DB, code = [country, goal, who, months].join("."), id = "ruta:" + user.id + ":" + code;
  await creditReady(db);
  const [spent] = await db.batch([
    creditSpendStatement(db, { account: user.id, item: "ruta", cost: routeOrder.credits, id, ref: id, now }),
    db.prepare(`INSERT OR IGNORE INTO research_credit_orders (id, account, email, item, credits, details, status, created_at, updated_at)
      SELECT ?1, ?2, ?3, 'ruta', ?4, ?5, 'delivered', ?6, ?6 WHERE EXISTS (SELECT 1 FROM research_credit_ledger WHERE id = ?1)`)
      .bind(id, user.id, user.email, routeOrder.credits, code, now),
  ]);
  if (spent.meta.changes) return researchReply(200, { code, charged: routeOrder.credits });
  const mine = await db.prepare("SELECT 1 AS yes FROM research_credit_orders WHERE id = ?1").bind(id).first();
  return mine ? researchReply(200, { code, charged: 0 }) : researchReply(402, { error: "credits" });
}
