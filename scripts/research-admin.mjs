// Panel del dueño: cifras del negocio leídas de D1 y descargas en CSV.
// Acceso: sesión de Google verificada + correo incluido en el secreto ARKEZ_ADMIN_EMAILS (lista separada por comas).
// Para cualquier otra persona la ruta responde 404: no revela que existe.
const adminRoot = "/api/admin";
const adminDay = 86_400_000;
const adminPlanPrices = { guia: 0, taller: 49, basico: 20, plus: 49 };

async function adminIdentity(request, env) {
  const allowed = (env.ARKEZ_ADMIN_EMAILS ?? "").split(",").map((value) => value.trim().toLowerCase()).filter(Boolean);
  if (!allowed.length || !env.RESEARCH_DB || !researchAuthConfig(env)) return null;
  const user = await researchIdentity(request, env);
  return user && allowed.includes(user.email.toLowerCase()) ? user : null;
}

/** Evita que Excel o Sheets ejecuten fórmulas escondidas en lo que escribió un visitante. */
function adminCsvCell(value) {
  if (value === null || value === undefined) return "";
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return /[",\n\r;]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}
const adminIso = (ms) => (Number.isFinite(ms) && ms > 0 ? new Date(ms).toISOString().slice(0, 16).replace("T", " ") : "");
function adminCsv(name, header, rows) {
  const body = "\ufeff" + [header, ...rows].map((row) => row.map(adminCsvCell).join(",")).join("\r\n") + "\r\n";
  return new Response(body, { headers: {
    "Content-Type": "text/csv; charset=utf-8", "Cache-Control": "no-store",
    "Content-Disposition": `attachment; filename="arkez-${name}-${new Date().toISOString().slice(0, 10)}.csv"`,
  } });
}

async function adminSafe(promise, fallback) {
  try { return await promise; } catch { return fallback; }
}

async function researchAdmin(request, env, now = Date.now) {
  if (request.method !== "GET" && request.method !== "POST") return researchReply(405, { error: "method" }, { Allow: "GET, POST" });
  const user = await adminIdentity(request, env);
  if (!user) return researchReply(404, { error: "not_found" });
  const db = env.RESEARCH_DB;
  // Único cambio que hace el dueño desde el panel: cerrar un pedido con créditos (entregado) o devolverlos.
  await adminSafe(creditReady(db), null);
  if (request.method === "POST") {
    if (request.headers.get("Origin") !== new URL(request.url).origin) return researchReply(403, { error: "origin" });
    const data = await researchReadText(request, 512).then(JSON.parse).catch(() => null);
    if (data?.action === "radar-refresh") {
      try { return researchReply(200, { asOf: await radarRefresh(env, { force: true }), radar: await radarStatus(env) }); }
      catch (error) { return researchReply(502, { error: "radar", detail: String(error?.message ?? error), radar: await adminSafe(radarStatus(env), null) }); }
    }
    if (data?.action !== "order" || typeof data.id !== "string" || !["delivered", "refunded"].includes(data.status)) return researchReply(422, { error: "action" });
    const at = now();
    const order = await db.prepare("SELECT account FROM research_credit_orders WHERE id = ? AND status = 'pending'").bind(data.id).first();
    if (!order) return researchReply(409, { error: "not-pending" });
    await db.batch([
      db.prepare("UPDATE research_credit_orders SET status = ?, updated_at = ? WHERE id = ? AND status = 'pending'").bind(data.status, at, data.id),
      ...(data.status === "refunded" ? [db.prepare(`INSERT OR IGNORE INTO research_credit_ledger (id, account, at, month, delta, free_part, kind, item, ref)
        SELECT 'refund:' || id, account, ?, ?, -delta, 0, 'refund', item, id FROM research_credit_ledger WHERE id = ? AND kind = 'spend' AND delta < 0`)
        .bind(at, new Date(at).toISOString().slice(0, 7), data.id)] : []),
    ]);
    return researchReply(200, { id: data.id, status: data.status });
  }
  const all = async (query, ...params) => (await db.prepare(query).bind(...params).all()).results ?? [];
  const url = new URL(request.url);
  const download = url.searchParams.get("csv");

  if (download === "leads") {
    const rows = await all("SELECT email, marketing_consent, created_at, guide_sent_at FROM research_leads ORDER BY created_at DESC");
    return adminCsv("leads", ["correo", "acepta_novedades", "registro_utc", "guia_enviada_utc"],
      rows.map((row) => [row.email, row.marketing_consent ? "si" : "no", adminIso(row.created_at), adminIso(row.guide_sent_at)]));
  }
  if (download === "consultas") {
    const rows = await all("SELECT created_at, name, email, company, project_type, budget, description FROM consult_requests ORDER BY created_at DESC");
    return adminCsv("consultas", ["fecha_utc", "nombre", "correo", "empresa", "tipo", "presupuesto", "descripcion"],
      rows.map((row) => [adminIso(row.created_at), row.name, row.email, row.company, row.project_type, row.budget, row.description]));
  }
  if (download === "pagos") {
    const rows = await all(`SELECT p.created_at, p.plan, p.checkout_session, l.email FROM research_payments p
      LEFT JOIN research_leads l ON l.account = p.account ORDER BY p.created_at DESC`);
    return adminCsv("pagos", ["fecha_utc", "plan", "valor_usd", "referencia_stripe", "correo"],
      rows.map((row) => [adminIso(row.created_at), row.plan, adminPlanPrices[row.plan] ?? "", row.checkout_session, row.email]));
  }
  if (download) return researchReply(400, { error: "csv" });

  const today = now();
  const since = today - 30 * adminDay;
  const [leads, payments, consults, stories, accounts, isa] = await Promise.all([
    all("SELECT created_at, marketing_consent, guide_sent_at FROM research_leads"),
    all("SELECT p.created_at, p.plan, p.account, l.email FROM research_payments p LEFT JOIN research_leads l ON l.account = p.account ORDER BY p.created_at DESC"),
    all("SELECT created_at, name, email, company, project_type, budget, description FROM consult_requests ORDER BY created_at DESC"),
    all("SELECT ticker, COUNT(*) AS n FROM research_claims WHERE expires IS NULL GROUP BY ticker ORDER BY n DESC LIMIT 10"),
    all(`SELECT COUNT(*) AS n FROM (SELECT account FROM research_leads UNION SELECT account FROM research_payments
      UNION SELECT account FROM research_claims)`),
    adminSafe(all("SELECT day, who, tokens FROM isa_usage WHERE who <> '*shared'"), []),
  ]);
  const [orders, spent] = await Promise.all([
    adminSafe(all("SELECT id, email, item, credits, details, status, created_at FROM research_credit_orders ORDER BY status = 'pending' DESC, created_at DESC LIMIT 40"), []),
    adminSafe(all("SELECT item, COUNT(*) AS n, -SUM(delta) AS credits FROM research_credit_ledger WHERE kind = 'spend' AND at >= ? GROUP BY item ORDER BY credits DESC", since), []),
  ]);
  const days = Array.from({ length: 30 }, (_, index) => new Date(since + (index + 1) * adminDay).toISOString().slice(0, 10));
  const series = (rows) => {
    const counts = Object.fromEntries(days.map((day) => [day, 0]));
    for (const row of rows) {
      const day = new Date(row.created_at).toISOString().slice(0, 10);
      if (day in counts) counts[day] += 1;
    }
    return days.map((day) => counts[day]);
  };
  const recent = (rows) => rows.filter((row) => row.created_at >= since);
  const plans = {};
  for (const row of payments) plans[row.plan] = (plans[row.plan] ?? 0) + 1;
  const isaToday = isa.filter((row) => row.day === new Date(today).toISOString().slice(0, 10));
  const lastMonth = recent(payments);
  const radar = await adminSafe(radarStatus(env, today), null);
  return researchReply(200, {
    generatedAt: today,
    radar,
    totals: {
      accounts: accounts[0]?.n ?? 0,
      leads: leads.length,
      consent: leads.filter((row) => row.marketing_consent).length,
      guides: leads.filter((row) => row.guide_sent_at).length,
      payments: payments.length,
      revenue30: lastMonth.reduce((sum, row) => sum + (adminPlanPrices[row.plan] ?? 0), 0),
      subscribers: new Set(payments.filter((row) => row.plan === "basico" || row.plan === "plus").map((row) => row.account)).size,
      consults: consults.length,
      stories: stories.reduce((sum, row) => sum + row.n, 0),
      isaPeople: isaToday.length,
      isaTokens: isaToday.reduce((sum, row) => sum + row.tokens, 0),
      pendingOrders: orders.filter((row) => row.status === "pending").length,
    },
    plans,
    days,
    series: { leads: series(leads), payments: series(payments), consults: series(consults) },
    topStories: stories,
    consults: consults.slice(0, 25).map((row) => ({ ...row, description: String(row.description).slice(0, 280) })),
    orders, creditsSpent30: spent,
    payments: payments.slice(0, 25).map((row) => ({ created_at: row.created_at, plan: row.plan, email: row.email ?? "" })),
  });
}
