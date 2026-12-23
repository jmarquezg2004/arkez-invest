// Radar completo (semana más reciente e historia de 10 años): solo para Básico o Plus vigentes.
// La página pública trae la foto gratuita (cierre del mes anterior, 1 año); esto la reemplaza para quien paga.
// radarFullData lo inserta el empaquetado desde deployment/radar/radar-full.json.
const radarRoot = "/api/radar/datos";

async function researchRadarData(request, env, now = Date.now()) {
  if (request.method !== "GET") return researchReply(405, { error: "method" }, { Allow: "GET" });
  if (!researchAuthConfig(env) || !env.RESEARCH_DB) return researchReply(503, { error: "accounts-unavailable" });
  const user = await researchIdentity(request, env);
  if (!user) return researchReply(401, { error: "account-required" });
  const plan = await researchActivePlan(env.RESEARCH_DB, user.id, now);
  if (!plan) return researchReply(403, { error: "plan-required" });
  return new Response(JSON.stringify({ ...radarFullData, tier: plan }), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "private, no-store" },
  });
}
