import { asksIsaForTradeAdvice, isaLinkSections, isaTradeBoundary, isaVerifiedIssuerAnswer, isaSystemPrompt, screenIsaAnswer } from "../lib/isa-policy.mjs";

export const isaRoot = "/api/isa";
const requestLimit = 2_048;
export const isaModel = "@cf/meta/llama-3.1-8b-instruct-fp8-fast";
// Tokens por día (entrada + salida). Una pregunta abierta usa unos 1.500-2.000 tokens.
export const isaDailyTokens = { visitor: 20_000, free: 40_000, member: 400_000 };
// Tope diario para todos los visitantes y cuentas gratis juntos: mantiene el consumo dentro del cupo gratis de Workers AI.
export const isaDailySharedTokens = 1_500_000;
const isaMemberPlans = ["basico", "plus", "taller"];
const isaPlanDays = 31;

const isaDay = (now) => new Date(now).toISOString().slice(0, 10);
async function isaHash(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].slice(0, 12).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

// Cuenta tokens por persona y por día en D1. Sin texto de las preguntas: solo una clave anónima y un número.
function createIsaQuota(identify, now) {
  let ready;
  const prepare = (db) => ready ??= db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS isa_usage (day TEXT NOT NULL, who TEXT NOT NULL, tokens INTEGER NOT NULL, PRIMARY KEY (day, who))"),
    db.prepare("DELETE FROM isa_usage WHERE day < ?").bind(isaDay(now() - 2 * 86_400_000)),
  ]).catch((error) => { ready = undefined; throw error; });
  return {
    async check(request, env) {
      const db = env.RESEARCH_DB;
      if (!db) return null;
      await prepare(db);
      const day = isaDay(now());
      const user = await identify(request, env).catch(() => null);
      let tier = "visitor";
      if (user) {
        const paid = await db.prepare(`SELECT 1 FROM research_payments WHERE account = ? AND plan IN (${isaMemberPlans.map(() => "?").join(", ")}) AND created_at > ? LIMIT 1`)
          .bind(user.id, ...isaMemberPlans, now() - isaPlanDays * 86_400_000).first().catch(() => null);
        tier = paid ? "member" : "free";
      }
      const who = user ? "u:" + user.id : "ip:" + await isaHash(day + (request.headers.get("CF-Connecting-IP") ?? "unknown"));
      const rows = await db.prepare("SELECT who, tokens FROM isa_usage WHERE day = ? AND who IN (?, '*shared')").bind(day, who).all();
      const used = (key) => rows.results?.find((row) => row.who === key)?.tokens ?? 0;
      const limit = isaDailyTokens[tier];
      const blocked = used(who) >= limit || (tier !== "member" && used("*shared") >= isaDailySharedTokens);
      return { db, day, who, tier, used: used(who), limit, blocked };
    },
    async spend(quota, tokens) {
      if (!quota) return;
      const add = "INSERT INTO isa_usage (day, who, tokens) VALUES (?, ?, ?) ON CONFLICT (day, who) DO UPDATE SET tokens = tokens + excluded.tokens";
      await quota.db.batch([quota.db.prepare(add).bind(quota.day, quota.who, tokens),
        ...(quota.tier === "member" ? [] : [quota.db.prepare(add).bind(quota.day, "*shared", tokens)])]);
    },
  };
}

async function isaPayload(request) {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let count = 0;
  let json = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      count += value.byteLength;
      if (count > requestLimit) {
        await reader.cancel();
        return null;
      }
      json += decoder.decode(value, { stream: true });
    }
    const data = JSON.parse(json + decoder.decode());
    if (!["es", "en"].includes(data?.locale)
      || typeof data.question !== "string" || !data.question.trim() || data.question.length > 360
      || typeof data.heading !== "string" || data.heading.length > 130
      || typeof data.excerpt !== "string" || data.excerpt.length > 360) return null;
    return data;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export function createIsaHandler({ identify = async () => null, charge = async () => null, now = Date.now } = {}) {
  const quota = createIsaQuota(identify, now);
  let minute = 0;
  let usage = new Map();
  let total = 0;
  const reply = (status, data) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
  return async (request, env) => {
    if (request.method !== "POST") return reply(405, { error: "method" });
    if (request.headers.get("Origin") !== new URL(request.url).origin) return reply(403, { error: "origin" });
    if (request.headers.get("Content-Type")?.split(";")[0] !== "application/json") return reply(415, { error: "format" });
    const data = await isaPayload(request);
    if (!data) return reply(422, { error: "question" });
    const verified = isaVerifiedIssuerAnswer(data.question, data.locale);
    if (asksIsaForTradeAdvice(data.question)) {
      const boundary = isaTradeBoundary(data.locale);
      return reply(200, verified ? { answer: boundary + " " + verified.message, sources: verified.sources } : { answer: boundary });
    }
    if (verified) return reply(200, { answer: verified.message, sources: verified.sources });
    if (!env.AI?.run) return reply(503, { error: "inactive" });
    // Cloudflare provides this header. Keep counters in memory and never store question text.
    const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
    const current = Math.floor(Date.now() / 60_000);
    if (minute !== current) { minute = current; usage = new Map(); total = 0; }
    const calls = usage.get(ip) ?? 0;
    if (calls >= 5 || total >= 60) return reply(429, { error: "limit" });
    usage.set(ip, calls + 1);
    total += 1;
    let allowance = null;
    try { allowance = await quota.check(request, env); } catch { allowance = null; }
    // Pasado el límite diario, quien tiene cuenta sigue preguntando con 1 crédito por pregunta; si falla el modelo, se devuelve.
    let paidWith = null;
    if (allowance?.blocked) {
      paidWith = allowance.tier === "visitor" ? null : await charge(request, env).catch(() => null);
      if (!paidWith) return reply(429, { error: "daily-limit", tier: allowance.tier });
    }
    let answered = false;
    try {
      const messages = [
        { role: "system", content: isaSystemPrompt(data.locale) },
        { role: "user", content: JSON.stringify({ heading: data.heading, excerpt: data.excerpt, question: data.question }) },
      ];
      const result = await env.AI.run(isaModel, { messages, max_tokens: 260 });
      const text = result?.response ?? result?.choices?.[0]?.message?.content;
      const tokens = Number(result?.usage?.total_tokens) || Math.ceil((JSON.stringify(messages).length + String(text ?? "").length) / 4);
      await quota.spend(allowance, tokens).catch(() => {});
      const screened = screenIsaAnswer(text, data.locale);
      // Si el modelo se corta por el tope de tokens, la respuesta termina en la última oración completa.
      const cut = screened && !/[.!?…)»"]\s*$/.test(screened) ? screened.slice(0, Math.max(...[".", "!", "?", "…"].map((mark) => screened.lastIndexOf(mark))) + 1) : screened;
      const { message: answer, href } = isaLinkSections(cut && cut.length > 40 ? cut : screened);
      if (!answer) return reply(502, { error: "model" });
      answered = true;
      return reply(200, { answer, ...(href && { href }), ...(paidWith && { charged: 1 }),
        ...(allowance && { tier: allowance.tier, remaining: Math.max(0, Math.floor((allowance.limit - allowance.used - tokens) / 1_800)) }) });
    } catch {
      return reply(502, { error: "model" });
    } finally {
      if (paidWith && !answered) await paidWith.refund?.().catch(() => {});
    }
  };
}
