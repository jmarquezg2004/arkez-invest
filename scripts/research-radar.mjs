// Radar Arkez en el servidor. Se actualiza solo: cuando alguien abre el Radar y ya cerró una semana
// nueva (viernes), descarga los cierres semanales de Yahoo Finance, arma el Radar completo y lo guarda
// en D1. Básico y Plus reciben el completo; el plan gratis, la foto al cierre del mes anterior con 1 año.
// radarFullData (los datos de la última publicación) lo inserta el empaquetado: es el respaldo si Yahoo falla.
const radarRoot = "/api/radar/datos";
const radarAssets = ["SPY", "QQQ", "IWM", "GLD", "TLT", "BTC-USD", "XLK", "XLF", "XLE", "XLV", "XLI", "XLY", "XLP", "XLU", "XLB", "XLRE", "XLC",
  "SMH", "IGV", "CIBR", "KRE", "KBE", "IAI", "KIE", "XOP", "OIH", "XBI", "IHI", "PPH", "ITA", "IYT", "PAVE", "XHB", "XRT", "GDX", "XME", "ICLN"];
const radarLevels = [["^TNX", "us10y"], ["^IRX", "us3m"], ["DX-Y.NYB", "dxy"], ["MXN=X", "usdmxn"], ["COP=X", "usdcop"]];
const radarRetryMs = 3 * 3600_000;
const radarFreeWeeks = 52 + 45; // 52 visibles + el arranque del cálculo de rotación
let radarMemo = null;

const radarDay = (ms) => new Date(ms).toISOString().slice(0, 10);
/** Último viernes cuyo cierre ya es definitivo (desde el sábado 00:00 UTC). */
function radarLastFriday(now) {
  const day = new Date(now);
  const back = (day.getUTCDay() + 2) % 7 || 7; // sábado → 1 día atrás … viernes → 7
  return radarDay(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate() - back));
}

/** Serie semanal de Yahoo con cada semana rotulada con su viernes, solo semanas cerradas. */
function radarSeries(chart, adjusted, lastFriday) {
  const result = chart?.chart?.result?.[0];
  const values = adjusted ? result?.indicators?.adjclose?.[0]?.adjclose : result?.indicators?.quote?.[0]?.close;
  if (!Array.isArray(result?.timestamp) || !Array.isArray(values)) throw new Error("radar-chart");
  const out = new Map();
  result.timestamp.forEach((stamp, i) => {
    if (values[i] == null) return;
    const day = new Date(stamp * 1000);
    const monday = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
    const friday = radarDay(monday + 4 * 86_400_000);
    if (friday <= lastFriday) out.set(friday, values[i]);
  });
  return out;
}

async function radarBuild(fetcher = fetch, now = Date.now()) {
  const lastFriday = radarLastFriday(now);
  const charts = new Map();
  const symbols = [...radarAssets, ...radarLevels.map(([symbol]) => symbol)];
  for (let i = 0; i < symbols.length; i += 8) {
    await Promise.all(symbols.slice(i, i + 8).map(async (symbol) => {
      const response = await fetcher(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=10y&interval=1wk`,
        { headers: { "User-Agent": "Mozilla/5.0 (compatible; ArkezRadar/1.0)", Accept: "application/json" } });
      if (!response.ok) throw new Error(`radar-${symbol}-${response.status}`);
      charts.set(symbol, await response.json());
    }));
  }
  const spy = radarSeries(charts.get("SPY"), true, lastFriday);
  const weeks = [...spy.keys()].sort();
  if (weeks.length < 500) throw new Error("radar-short");
  const data = { source: "Yahoo Finance, cierres semanales ajustados", asOf: weeks.at(-1), weeks, prices: {}, levels: {} };
  for (const symbol of radarAssets) {
    const s = radarSeries(charts.get(symbol), true, lastFriday);
    data.prices[symbol.replace("-USD", "")] = weeks.map((w) => s.has(w) ? Math.round(s.get(w) * 100) / 100 : null);
  }
  for (const [symbol, key] of radarLevels) {
    const s = radarSeries(charts.get(symbol), false, lastFriday);
    let last = null;
    data.levels[key] = weeks.map((w) => { if (s.has(w)) last = s.get(w); return last == null ? null : Math.round(last * 1000) / 1000; });
  }
  if (data.prices.SPY.some((v) => v == null)) throw new Error("radar-spy-gaps");
  return data;
}

/** Foto gratuita: cierre del mes anterior al de los datos, con lo justo para ver 1 año. */
function radarFree(full) {
  const monthStart = full.asOf.slice(0, 8) + "01";
  let cut = full.weeks.length - 1;
  while (cut > 0 && full.weeks[cut] >= monthStart) cut -= 1;
  const start = Math.max(0, cut + 1 - radarFreeWeeks);
  const trim = (series) => Object.fromEntries(Object.entries(series).map(([key, values]) => [key, values.slice(start, cut + 1)]));
  return { source: full.source, asOf: full.weeks[cut], tier: "free", weeks: full.weeks.slice(start, cut + 1), prices: trim(full.prices), levels: trim(full.levels) };
}

let radarTableReady = null;
function radarReady(db) {
  radarTableReady ??= db.prepare("CREATE TABLE IF NOT EXISTS radar_state (key TEXT PRIMARY KEY, value TEXT, at INTEGER NOT NULL)").bind().run().catch((error) => { radarTableReady = null; throw error; });
  return radarTableReady;
}

/** Descarga y guarda una semana nueva. Devuelve la fecha de los datos o lanza el motivo del fallo. */
async function radarRefresh(env, { fetcher = fetch, now = Date.now(), force = false } = {}) {
  const db = env.RESEARCH_DB;
  await radarReady(db);
  const attempt = await db.prepare("SELECT at FROM radar_state WHERE key = 'attempt'").bind().first();
  if (!force && attempt && now - attempt.at < radarRetryMs) return null;
  await db.prepare("INSERT OR REPLACE INTO radar_state (key, value, at) VALUES ('attempt', NULL, ?)").bind(now).run();
  try {
    const data = await radarBuild(fetcher, now);
    const current = await radarCurrent(env, { now, refresh: false });
    if (data.asOf < current.asOf) throw new Error("radar-older");
    await db.prepare("INSERT OR REPLACE INTO radar_state (key, value, at) VALUES ('full', ?, ?)").bind(JSON.stringify(data), now).run();
    await db.prepare("INSERT OR REPLACE INTO radar_state (key, value, at) VALUES ('error', NULL, ?)").bind(now).run();
    radarMemo = { asOf: data.asOf, data };
    return data.asOf;
  } catch (error) {
    await db.prepare("INSERT OR REPLACE INTO radar_state (key, value, at) VALUES ('error', ?, ?)").bind(String(error?.message ?? error).slice(0, 200), now).run();
    throw error;
  }
}

/** Datos más recientes: D1 si tiene algo más nuevo que lo publicado; si no, lo publicado. */
async function radarCurrent(env, { now = Date.now(), ctx, refresh = true, fetcher } = {}) {
  let data = radarFullData;
  const db = env.RESEARCH_DB;
  if (db) {
    try {
      await radarReady(db);
      const row = await db.prepare("SELECT value FROM radar_state WHERE key = 'full'").bind().first();
      if (row?.value) {
        if (radarMemo?.raw !== row.value) radarMemo = { raw: row.value, data: JSON.parse(row.value) };
        if (radarMemo.data.asOf > data.asOf) data = radarMemo.data;
      }
      if (refresh && data.asOf < radarLastFriday(now)) {
        const job = radarRefresh(env, { now, fetcher }).catch(() => null);
        // Con contexto de Cloudflare se descarga en segundo plano y esta visita recibe lo que había.
        if (ctx?.waitUntil) ctx.waitUntil(job);
        else if (await job && radarMemo?.data?.asOf > data.asOf) data = radarMemo.data;
      }
    } catch { /* sin D1 se sirve lo publicado */ }
  }
  return data;
}

async function researchRadarData(request, env, ctx, now = Date.now()) {
  if (request.method !== "GET") return researchReply(405, { error: "method" }, { Allow: "GET" });
  const data = await radarCurrent(env, { now, ctx });
  // La foto gratuita es pública: cualquiera la puede pedir y se guarda en caché una hora.
  if (new URL(request.url).searchParams.get("nivel") === "gratis") {
    return new Response(JSON.stringify(radarFree(data)), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
  }
  if (!researchAuthConfig(env) || !env.RESEARCH_DB) return researchReply(503, { error: "accounts-unavailable" });
  const user = await researchIdentity(request, env);
  if (!user) return researchReply(401, { error: "account-required" });
  const plan = await researchActivePlan(env.RESEARCH_DB, user.id, now);
  if (!plan) return researchReply(403, { error: "plan-required" });
  return new Response(JSON.stringify({ ...data, tier: plan }), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "private, no-store" },
  });
}

/** Estado para el panel del dueño. */
async function radarStatus(env, now = Date.now()) {
  const data = await radarCurrent(env, { now, refresh: false });
  const rows = (await env.RESEARCH_DB.prepare("SELECT key, value, at FROM radar_state").bind().all()).results ?? [];
  const get = (key) => rows.find((row) => row.key === key);
  return { asOf: data.asOf, freeAsOf: radarFree(data).asOf, expected: radarLastFriday(now), updatedAt: get("full")?.at ?? null,
    lastAttempt: get("attempt")?.at ?? null, lastError: get("error")?.value ?? null };
}
