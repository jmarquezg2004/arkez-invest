// Solicitudes de "Consultoría y proyectos a medida": sin pago en línea, precio por cotización.
// Depende de researchReply, researchReadText y researchSendMail (research-account.mjs y research-delivery.mjs).
const consultRoot = "/api/consultoria";
const consultProjectTypes = {
  personas: "Consultoría educativa para personas",
  empresas: "Finanzas para empresas",
  consultoria: "Consultoría de negocio/fintech",
  estructuracion: "Estructuración",
  "a-medida": "Proyecto a medida",
  aliado: "Alianza o publicidad en Arkez",
};
const consultBudgets = { "<1000": "Menos de USD 1.000", "1000-5000": "USD 1.000–5.000", "5000+": "Más de USD 5.000" };
const consultLimitPerIp = 3;
const consultLimitGlobal = 30;
const consultWindow = 3600_000;

async function consultIpHash(request) {
  // Se guarda un hash truncado con sal diaria: sirve para limitar envíos sin conservar la IP.
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const day = new Date().toISOString().slice(0, 10);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("arkez-consult:" + day + ":" + ip));
  return [...new Uint8Array(digest)].slice(0, 12).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function consultText(value, min, max) {
  if (typeof value !== "string") return null;
  const text = value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim();
  return text.length >= min && text.length <= max ? text : null;
}

async function researchConsult(request, env) {
  if (request.method !== "POST") return researchReply(405, { error: "method" }, { Allow: "POST" });
  if (!env.RESEARCH_DB) return researchReply(503, { error: "consult-unavailable" });
  if (request.headers.get("Origin") !== new URL(request.url).origin) return researchReply(403, { error: "origin" });
  if (request.headers.get("Content-Type")?.split(";")[0] !== "application/json") return researchReply(415, { error: "format" });
  const data = await researchReadText(request, 8192).then(JSON.parse).catch(() => null);
  if (!data || typeof data !== "object") return researchReply(422, { error: "format" });
  // Campo trampa: las personas no lo ven. Se responde igual que un envío válido para no dar pistas al bot.
  if (typeof data.website === "string" && data.website.trim()) return researchReply(200, { received: true });
  const name = consultText(data.name, 2, 120);
  const email = consultText(data.email, 3, 254)?.toLowerCase();
  const company = data.company === undefined || data.company === "" ? "" : consultText(data.company, 1, 160);
  const description = consultText(data.description, 20, 4000);
  const type = Object.hasOwn(consultProjectTypes, data.projectType) ? data.projectType : null;
  const budget = Object.hasOwn(consultBudgets, data.budget) ? data.budget : null;
  const invalid = [!name && "name", !(email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) && "email", company === null && "company",
    !type && "projectType", !budget && "budget", !description && "description"].filter(Boolean);
  if (invalid.length) return researchReply(422, { error: "fields", fields: invalid });

  const db = env.RESEARCH_DB;
  const now = Date.now();
  const ipHash = await consultIpHash(request);
  const id = crypto.randomUUID();
  const [, inserted] = await db.batch([
    db.prepare("DELETE FROM consult_requests_rate WHERE created_at < ?").bind(now - consultWindow),
    db.prepare(`INSERT INTO consult_requests (id, created_at, ip_hash, name, email, company, project_type, budget, description)
      SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?
      WHERE (SELECT COUNT(*) FROM consult_requests_rate WHERE ip_hash = ?) < ?
        AND (SELECT COUNT(*) FROM consult_requests_rate) < ?`)
      .bind(id, now, ipHash, name, email, company, type, budget, description, ipHash, consultLimitPerIp, consultLimitGlobal),
    db.prepare("INSERT INTO consult_requests_rate (ip_hash, created_at) SELECT ?, ? WHERE EXISTS (SELECT 1 FROM consult_requests WHERE id = ?)")
      .bind(ipHash, now, id),
  ]);
  if (!inserted.meta.changes) return researchReply(429, { error: "rate-limit" }, { "Retry-After": "3600" });

  if (env.ARKEZ_CONSULT_NOTIFY_TO && researchMailConfigured(env)) {
    const notifyId = await researchSendMail(env, "consult/" + id, {
      to: [env.ARKEZ_CONSULT_NOTIFY_TO], reply_to: email,
      subject: `Nueva solicitud de consultoría · ${consultProjectTypes[type]} · ${consultBudgets[budget]}`,
      text: `Nombre: ${name}\nCorreo: ${email}\nEmpresa: ${company || "—"}\nTipo de proyecto: ${consultProjectTypes[type]}\nPresupuesto: ${consultBudgets[budget]}\n\n${description}\n\nSolicitud ${id}`,
    }).catch(() => null);
    if (notifyId) await db.prepare("UPDATE consult_requests SET notified_at = ?, notify_email_id = ? WHERE id = ?").bind(Date.now(), notifyId, id).run();
  }
  return researchReply(200, { received: true });
}
