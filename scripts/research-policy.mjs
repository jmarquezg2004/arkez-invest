// Mi política de inversión: el cliente escribe sus propias reglas. Arkez no las evalúa ni recomienda nada.
// Gratis guarda 1 versión (se reemplaza); Básico y Plus guardan el historial. Sin plan y con historial: solo lectura.
const researchPolicyRoot = "/api/research/politica";
const researchPolicyMaxVersions = 60;
const researchPolicyChoices = {
  goal: ["retiro", "vivienda", "educacion", "libertad", "patrimonio", "otro"],
  rebalance: ["anual", "semestral", "trimestral", "umbral"],
  drawdown: ["mantener", "aportar", "revisar", "reducir"],
};
let researchPolicyTable;
function researchPolicyReady(db) {
  // En orden: el índice necesita la tabla ya creada.
  return researchPolicyTable ??= db.prepare("CREATE TABLE IF NOT EXISTS research_policies (id TEXT PRIMARY KEY, account TEXT NOT NULL, created_at INTEGER NOT NULL, data TEXT NOT NULL)").bind().run()
    .then(() => db.prepare("CREATE INDEX IF NOT EXISTS research_policies_account ON research_policies(account, created_at)").bind().run()).catch((error) => { researchPolicyTable = undefined; throw error; });
}

/** Devuelve la política limpia o null. Solo números enteros en rango, opciones conocidas y textos cortos. */
function researchPolicyClean(input) {
  const int = (value, min, max) => Number.isInteger(value) && value >= min && value <= max ? value : null;
  const text = (value, max) => typeof value === "string" && value.trim().length <= max ? value.trim().replace(/\s+/g, " ") : null;
  const pick = (value, key) => researchPolicyChoices[key].includes(value) ? value : null;
  const policy = {
    goal: pick(input?.goal, "goal"), goalNote: text(input?.goalNote ?? "", 120),
    years: int(input?.years, 1, 50), cushionMonths: int(input?.cushionMonths, 0, 24),
    contributionPct: int(input?.contributionPct, 0, 80), corePct: int(input?.corePct, 0, 100),
    maxStockPct: int(input?.maxStockPct, 1, 25), rebalance: pick(input?.rebalance, "rebalance"),
    thresholdPct: input?.rebalance === "umbral" ? int(input?.thresholdPct, 1, 20) : 0,
    drawdown: pick(input?.drawdown, "drawdown"), drawdownNote: text(input?.drawdownNote ?? "", 200),
  };
  return Object.values(policy).every((value) => value !== null) ? policy : null;
}

async function researchPolicy(request, env) {
  if (!researchAuthConfig(env)) return researchReply(503, { error: "accounts-unavailable" });
  const user = await researchIdentity(request, env);
  if (!user) return researchReply(401, { error: "account-required" });
  const db = env.RESEARCH_DB;
  await researchPolicyReady(db);
  const now = Date.now();
  const plan = await researchActivePlan(db, user.id, now);
  const list = async () => (await db.prepare("SELECT id, created_at, data FROM research_policies WHERE account = ? ORDER BY created_at DESC LIMIT ?")
    .bind(user.id, researchPolicyMaxVersions).all()).results.map(({ id, created_at, data }) => ({ id, created_at, policy: JSON.parse(data) }));
  if (request.method === "GET") {
    const versions = await list();
    return researchReply(200, { versions, history: Boolean(plan), canEdit: Boolean(plan) || versions.length <= 1 });
  }
  if (!["POST", "DELETE"].includes(request.method)) return researchReply(405, { error: "method" });
  if (request.headers.get("Origin") !== new URL(request.url).origin) return researchReply(403, { error: "origin" });
  if (request.method === "DELETE") {
    await db.prepare("DELETE FROM research_policies WHERE account = ?").bind(user.id).run();
    return researchReply(200, { versions: [], history: Boolean(plan), canEdit: true });
  }
  if (request.headers.get("Content-Type")?.split(";")[0] !== "application/json") return researchReply(415, { error: "format" });
  const body = await researchReadText(request, 4096).then(JSON.parse).catch(() => null);
  if (body?.consent !== true) return researchReply(422, { error: "consent" });
  const policy = researchPolicyClean(body?.policy);
  if (!policy) return researchReply(422, { error: "policy" });
  const count = (await db.prepare("SELECT COUNT(*) AS n FROM research_policies WHERE account = ?").bind(user.id).first())?.n ?? 0;
  if (!plan && count > 1) return researchReply(403, { error: "plan-required" });
  const insert = db.prepare("INSERT INTO research_policies (id, account, created_at, data) VALUES (?, ?, ?, ?)")
    .bind(crypto.randomUUID(), user.id, now, JSON.stringify(policy));
  // Gratis: la versión nueva reemplaza la anterior. Con plan: se agrega y se recorta lo más viejo pasado el tope.
  await db.batch(plan ? [insert, db.prepare(`DELETE FROM research_policies WHERE account = ?1 AND id NOT IN
      (SELECT id FROM research_policies WHERE account = ?1 ORDER BY created_at DESC LIMIT ?2)`).bind(user.id, researchPolicyMaxVersions)]
    : [db.prepare("DELETE FROM research_policies WHERE account = ?").bind(user.id), insert]);
  const versions = await list();
  return researchReply(200, { versions, history: Boolean(plan), canEdit: true });
}
