import { asksIsaForTradeAdvice, isaTradeBoundary, isaVerifiedIssuerAnswer, isaSystemPrompt, screenIsaAnswer } from "../lib/isa-policy.mjs";

export const isaRoot = "/api/isa";
const requestLimit = 2_048;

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

export function createIsaHandler() {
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
    try {
      const result = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
        messages: [
          { role: "system", content: isaSystemPrompt(data.locale) },
          { role: "user", content: JSON.stringify({ heading: data.heading, excerpt: data.excerpt, question: data.question }) },
        ],
        max_tokens: 200,
      });
      const answer = screenIsaAnswer(result?.response ?? result?.choices?.[0]?.message?.content, data.locale);
      return answer ? reply(200, { answer }) : reply(502, { error: "model" });
    } catch {
      return reply(502, { error: "model" });
    }
  };
}
