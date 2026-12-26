const researchAccountRoot = "/api/research/cuenta";
const researchWebhookRoot = "/api/research/pago";
const researchCookie = "__Host-arkez_research";

const researchReply = (status, body, headers = {}) => Response.json(body, {
  status, headers: { "Cache-Control": "no-store", ...headers },
});

const researchGoogleRoot = "/api/research/cuenta/google";
const researchOauthCookie = "__Host-arkez_oauth";
const researchSessionSeconds = 7 * 24 * 3600;
const researchAccountPage = "/prototipos/arkez-integrado/research/cuenta/";

// Acceso solo con Google (OpenID Connect + PKCE). La sesión es una cookie firmada con HMAC: no hay proveedor intermedio.
function researchAuthConfig(env) {
  return Boolean(env.RESEARCH_DB && /^[0-9a-z-]+\.apps\.googleusercontent\.com$/.test(env.ARKEZ_GOOGLE_CLIENT_ID ?? "")
    && typeof env.ARKEZ_GOOGLE_CLIENT_SECRET === "string" && env.ARKEZ_GOOGLE_CLIENT_SECRET.length >= 10
    && typeof env.ARKEZ_SESSION_SECRET === "string" && env.ARKEZ_SESSION_SECRET.length >= 32);
}

const researchBase64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const researchUnbase64 = (text) => Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (char) => char.charCodeAt(0));
const researchRandom = () => researchBase64(crypto.getRandomValues(new Uint8Array(32)));

function researchCookieRead(request, name) {
  return request.headers.get("Cookie")?.match(new RegExp("(?:^|;\\s*)" + name + "=([A-Za-z0-9._~-]{1,3800})(?:;|$)"))?.[1];
}

const researchSessionKey = (env) => crypto.subtle.importKey("raw", new TextEncoder().encode(env.ARKEZ_SESSION_SECRET),
  { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);

async function researchSessionToken(env, user) {
  const body = researchBase64(new TextEncoder().encode(JSON.stringify({ sub: user.id, email: user.email, exp: Date.now() + researchSessionSeconds * 1000 })));
  const signature = await crypto.subtle.sign("HMAC", await researchSessionKey(env), new TextEncoder().encode(body));
  return body + "." + researchBase64(signature);
}

async function researchIdentity(request, env) {
  const [body, signature, extra] = researchCookieRead(request, researchCookie)?.split(".") ?? [];
  if (!body || !signature || extra !== undefined) return null;
  try {
    const valid = await crypto.subtle.verify("HMAC", await researchSessionKey(env), researchUnbase64(signature), new TextEncoder().encode(body));
    if (!valid) return null;
    const { sub, email, exp } = JSON.parse(new TextDecoder().decode(researchUnbase64(body)));
    return typeof sub === "string" && typeof email === "string" && Number.isFinite(exp) && exp > Date.now() ? { id: sub, email } : null;
  } catch { return null; }
}

const researchCookieValue = (token, duration) =>
  `${researchCookie}=${token}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${duration}`;
const researchOauthValue = (value, duration) =>
  `${researchOauthCookie}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${duration}`;

function researchRedirect(location, cookies = []) {
  const headers = new Headers({ Location: location, "Cache-Control": "no-store" });
  for (const cookie of cookies) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 302, headers });
}

async function researchGoogle(request, env) {
  const url = new URL(request.url);
  if (request.method !== "GET") return researchReply(405, { error: "method" });
  if (!researchAuthConfig(env)) return researchReply(503, { error: "accounts-unavailable" });
  const redirectUri = url.origin + researchGoogleRoot;
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!code && !state && !url.searchParams.has("error")) {
    const back = url.searchParams.get("volver") ?? "";
    const target = /^\/prototipos\/arkez-integrado\/[A-Za-z0-9/_.?=&%-]{0,300}$/.test(back) && !back.includes("//") ? back : researchAccountPage;
    const verifier = researchRandom();
    const nonce = researchRandom();
    const challenge = researchBase64(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
    const login = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    for (const [name, value] of Object.entries({ client_id: env.ARKEZ_GOOGLE_CLIENT_ID, redirect_uri: redirectUri, response_type: "code",
      scope: "openid email", state: nonce, code_challenge: challenge, code_challenge_method: "S256", prompt: "select_account" })) {
      login.searchParams.set(name, value);
    }
    const saved = [nonce, verifier, url.searchParams.get("consent") === "1" ? "1" : "0", researchBase64(new TextEncoder().encode(target))].join(".");
    return researchRedirect(login.href, [researchOauthValue(saved, 600)]);
  }
  const clear = researchOauthValue("", 0);
  const failed = () => researchRedirect(researchAccountPage + "?acceso=error", [clear]);
  const [nonce, verifier, consent, target] = researchCookieRead(request, researchOauthCookie)?.split(".") ?? [];
  if (!code || !state || !nonce || state !== nonce || !verifier || !target) return failed();
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", redirect: "manual", signal: AbortSignal.timeout(8000),
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, code_verifier: verifier, client_id: env.ARKEZ_GOOGLE_CLIENT_ID,
      client_secret: env.ARKEZ_GOOGLE_CLIENT_SECRET, redirect_uri: redirectUri, grant_type: "authorization_code" }),
  }).catch(() => null);
  if (!response?.ok) return failed();
  let claims;
  try {
    // El id_token llega directamente de Google por HTTPS a cambio del secreto del cliente; se validan emisor, audiencia, caducidad y correo.
    const { id_token: idToken } = await response.json();
    claims = JSON.parse(new TextDecoder().decode(researchUnbase64(idToken.split(".")[1])));
  } catch { return failed(); }
  const email = typeof claims?.email === "string" ? claims.email.trim().toLowerCase() : "";
  if (!["https://accounts.google.com", "accounts.google.com"].includes(claims?.iss) || claims.aud !== env.ARKEZ_GOOGLE_CLIENT_ID
    || !(claims.exp * 1000 > Date.now()) || claims.email_verified !== true || typeof claims.sub !== "string"
    || !/^[0-9]{1,64}$/.test(claims.sub) || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return failed();
  const user = { id: claims.sub, email };
  // La guía gratuita nunca bloquea el acceso: si el correo falla, el lead queda guardado y se reintenta en el próximo acceso.
  await researchGrantGuide(request, env, user, consent === "1").catch(() => false);
  const destination = new TextDecoder().decode(researchUnbase64(target));
  return researchRedirect(destination + (destination.includes("?") ? "&" : "?") + "acceso=ok",
    [clear, researchCookieValue(await researchSessionToken(env, user), researchSessionSeconds)]);
}

// Visual Stories por cuenta: cada una nueva cuesta 3 créditos del libro (ver research-credits.mjs). Releer una ya pagada es gratis.
const researchSubscriptionCredits = { basico: 200, plus: 600 };
const researchStoryCredits = 3;

// Preguntas a Isa que le quedan hoy a la cuenta. Debe coincidir con isaDailyTokens de preview-isa.mjs (lo comprueba una prueba).
const researchIsaDailyTokens = { free: 40_000, member: 400_000 };
const researchIsaQuestionTokens = 1_800;
const researchIsaMemberPlans = ["basico", "plus", "taller"];
async function researchIsaSummary(db, accountId, payments, now = Date.now()) {
  const member = payments.some(({ plan, created_at }) => researchIsaMemberPlans.includes(plan) && created_at > now - 31 * 86_400_000);
  const day = new Date(now).toISOString().slice(0, 10);
  // La tabla la crea Isa con su primera pregunta: si aún no existe, la cuenta no ha usado nada hoy.
  let row = null;
  try { row = await db.prepare("SELECT tokens FROM isa_usage WHERE day = ? AND who = ?").bind(day, "u:" + accountId).first(); } catch { row = null; }
  const limit = researchIsaDailyTokens[member ? "member" : "free"];
  const used = Number(row?.tokens ?? 0);
  const midnight = new Date(now); midnight.setUTCHours(24, 0, 0, 0);
  return { tier: member ? "member" : "free", questions: Math.floor(limit / researchIsaQuestionTokens),
    left: Math.max(0, Math.floor((limit - used) / researchIsaQuestionTokens)), resets: midnight.getTime() };
}

async function researchAccount(request, env) {
  if (!researchAuthConfig(env)) return researchReply(503, { error: "accounts-unavailable" });
  if (request.method === "GET") {
    const user = await researchIdentity(request, env);
    if (!user) return researchReply(401, { error: "account-required" });
    const db = env.RESEARCH_DB;
    const [{ results: stories }, { results: payments }, { results: leads }] = await db.batch([
      db.prepare("SELECT ticker FROM research_claims WHERE account = ? AND expires IS NULL ORDER BY ticker").bind(user.id),
      db.prepare(`SELECT p.plan, p.created_at, d.invoice_url, d.sent_at FROM research_payments p
        LEFT JOIN research_deliveries d ON d.checkout_session = p.checkout_session WHERE p.account = ? AND p.created_at <= ? ORDER BY p.created_at DESC`).bind(user.id, Date.now()),
      db.prepare("SELECT marketing_consent, guide_sent_at FROM research_leads WHERE account = ?").bind(user.id),
    ]);
    const lead = leads[0];
    const subscription = payments.some(({ plan }) => plan === "basico" || plan === "plus")
      ? await researchSubscriptionSummary(env, user).catch(() => null) : null;
    const wallet = await researchCreditSummary(env, user.id);
    const isa = await researchIsaSummary(db, user.id, payments).catch(() => null);
    const tower = await towerStatus(request, env, user.id).catch(() => null);
    const route = await routeStatus(request, env, user.id).catch(() => null);
    return researchReply(200, { email: user.email, ...(tower && { tower }), ...(route && { route }), stories: stories.map(({ ticker }) => ticker), payments, subscription, wallet, isa,
      remaining: Math.floor(wallet.available / researchStoryCredits),
      guideSent: Boolean(lead?.guide_sent_at), marketingConsent: lead?.marketing_consent === 1 });
  }
  if (request.method !== "POST") return researchReply(405, { error: "method" });
  if (request.headers.get("Origin") !== new URL(request.url).origin) return researchReply(403, { error: "origin" });
  if (request.headers.get("Content-Type")?.split(";")[0] !== "application/json") return researchReply(415, { error: "format" });
  const data = await researchReadText(request, 2048).then(JSON.parse).catch(() => null);
  if (data?.action === "logout") return researchReply(200, {}, { "Set-Cookie": researchCookieValue("", 0) });
  if (data?.action === "checkout") {
    const user = await researchIdentity(request, env);
    if (!user) return researchReply(401, { error: "account-required" });
    return researchCreateCheckout(request, env, user, data.plan);
  }
  if (data?.action === "billing") {
    const user = await researchIdentity(request, env);
    if (!user) return researchReply(401, { error: "account-required" });
    return researchBillingPortal(request, env, user);
  }
  // Servicios automáticos que se cobran al usarlos (hoy: el laboratorio de backtesting del Radar).
  if (data?.action === "spend") {
    const user = await researchIdentity(request, env);
    if (!user) return researchReply(401, { error: "account-required" });
    if (!["backtest"].includes(data.item)) return researchReply(422, { error: "item" });
    // El laboratorio es solo para Básico o Plus vigentes; el plan gratis ve la foto mensual del Radar.
    if (!await researchActivePlan(env.RESEARCH_DB, user.id, Date.now())) return researchReply(403, { error: "plan-required" });
    const id = await researchSpendCredits(env, user.id, data.item);
    if (!id) return researchReply(402, { error: "credits" });
    const wallet = await researchCreditSummary(env, user.id);
    return researchReply(200, { charged: creditCatalog[data.item].credits, available: wallet.available });
  }
  if (data?.action === "order") {
    const user = await researchIdentity(request, env);
    if (!user) return researchReply(401, { error: "account-required" });
    return researchCreditOrder(env, user, data);
  }
  if (data?.action === "tower-start" || data?.action === "tower-claim") {
    const user = await researchIdentity(request, env);
    if (!user) return researchReply(401, { error: "account-required" });
    return towerPlay(request, env, user, data);
  }
  if (data?.action === "route-buy") {
    const user = await researchIdentity(request, env);
    if (!user) return researchReply(401, { error: "account-required" });
    return routeBuy(request, env, user, data);
  }
  if (data?.action === "consent") {
    const user = await researchIdentity(request, env);
    if (!user) return researchReply(401, { error: "account-required" });
    if (typeof data.consent !== "boolean") return researchReply(422, { error: "consent" });
    await env.RESEARCH_DB.prepare("UPDATE research_leads SET marketing_consent = ?, consent_at = ? WHERE account = ?")
      .bind(data.consent ? 1 : 0, data.consent ? Date.now() : null, user.id).run();
    return researchReply(200, { marketingConsent: data.consent });
  }
  return researchReply(422, { error: "action" });
}

async function researchReadText(request, limit) {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let text = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return text + decoder.decode();
      size += value.byteLength;
      if (size > limit) throw new Error("Research payload too large");
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

async function researchPayment(request, env) {
  if (request.method !== "POST") return researchReply(405, { error: "method" });
  if (!researchAuthConfig(env) || !env.ARKEZ_STRIPE_TEST_WEBHOOK_SECRET) return researchReply(503, { error: "checkout-unavailable" });
  const signature = request.headers.get("Stripe-Signature")?.split(",") ?? [];
  const timestamp = signature.find((part) => /^t=\d+$/.test(part))?.slice(2);
  const hashes = signature.filter((part) => /^v1=[a-f0-9]{64}$/.test(part)).map((part) => part.slice(3));
  if (!timestamp || !hashes.length || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return researchReply(400, { error: "signature" });
  const payload = await researchReadText(request, 64_000).catch(() => null);
  if (payload === null) return researchReply(413, { error: "payload" });
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(env.ARKEZ_STRIPE_TEST_WEBHOOK_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const signed = encoder.encode(timestamp + "." + payload);
  const checks = await Promise.all(hashes.map((hash) => crypto.subtle.verify("HMAC", key,
    Uint8Array.from(hash.match(/../g), (byte) => Number.parseInt(byte, 16)), signed)));
  if (!checks.includes(true)) return researchReply(400, { error: "signature" });
  let event;
  try { event = JSON.parse(payload); } catch { return researchReply(400, { error: "payload" }); }
  if (event.type === "invoice.paid") return researchSubscriptionPaid(request, env, event);
  const session = event.data?.object;
  if (!["checkout.session.completed", "checkout.session.async_payment_succeeded"].includes(event.type)
    || session?.livemode !== false || event.livemode !== false || session.mode !== "payment" || session.payment_status !== "paid"
    || session.currency !== "usd" || !/^cs_test_[a-zA-Z0-9]+$/.test(session.id ?? "")
    || typeof session.client_reference_id !== "string") return researchReply(200, { received: true });
  const db = env.RESEARCH_DB;
  const ref = await db.prepare("SELECT account, plan, expires, email, checkout_session FROM research_checkout_refs WHERE reference = ?")
    .bind(session.client_reference_id).first();
  const product = ref && researchProducts[ref.plan];
  if (product && ref.email && ref.checkout_session === session.id && session.amount_total === product.amount
    && Number.isSafeInteger(session.created) && session.created * 1000 <= ref.expires) {
    await db.prepare("INSERT OR IGNORE INTO research_payments VALUES (?, ?, ?, ?)").bind(session.id, ref.account, ref.plan, Date.now()).run();
    return researchDeliverOrder(request, env, session, ref, product);
  }
  return researchReply(200, { received: true });
}

async function researchStoryAccess(request, env, ctx, getStory) {
  if (request.method !== "GET" || !env.RESEARCH_DB) return getStory(request, env, ctx);
  if (!researchAuthConfig(env)) return researchReply(503, { error: "accounts-unavailable" });
  if (["cross-site", "same-site"].includes(request.headers.get("Sec-Fetch-Site"))) return researchReply(403, { error: "origin" });
  const ticker = normalizeSecSymbol(new URL(request.url).searchParams.get("ticker") ?? "");
  if (!/^[A-Z][A-Z0-9-]{0,11}$/.test(ticker)) return getStory(request, env, ctx);
  const user = await researchIdentity(request, env);
  if (!user) return researchReply(401, { error: "account-required" });
  const db = env.RESEARCH_DB;
  const account = user.id;
  const now = Date.now();
  const reservation = crypto.randomUUID();
  await creditReady(db);
  // Reserva la consulta solo si el saldo alcanza, descontando las reservas en curso (dos pestañas a la vez no gastan de más).
  const [, inserted, claim] = await db.batch([
    db.prepare("DELETE FROM research_claims WHERE account = ? AND expires <= ?").bind(account, now),
    db.prepare(`INSERT OR IGNORE INTO research_claims (account, ticker, reservation, expires)
      SELECT ?1, ?3, ?4, ?5 WHERE ${creditAvailableSql}
        - ${researchStoryCredits} * (SELECT COUNT(*) FROM research_claims WHERE account = ?1 AND expires IS NOT NULL) >= ${researchStoryCredits}`)
      .bind(account, creditMonth(now), ticker, reservation, now + 300_000, null, null, null, now),
    db.prepare("SELECT expires FROM research_claims WHERE account = ? AND ticker = ?").bind(account, ticker),
  ]);
  const reserved = inserted.meta.changes > 0;
  const previous = claim.results[0];
  if (!reserved && !previous) return researchReply(402, { error: "account-quota" });
  if (!reserved && previous.expires !== null) return researchReply(409, { error: "story-pending" });
  let delivered = false;
  try {
    const response = await getStory(request, env, ctx);
    if (response.ok && reserved) {
      const [result] = await db.batch([
        db.prepare("UPDATE research_claims SET expires = NULL WHERE account = ? AND ticker = ? AND reservation = ?").bind(account, ticker, reservation),
        // La reserva ya comprobó el saldo: el cobro es incondicional para no regalar una historia entregada.
        creditSpendStatement(db, { account, item: "story", cost: researchStoryCredits, id: "story:" + account + ":" + ticker, ref: ticker, now: Date.now(), reserved: -1e9 }),
      ]);
      if (!result.meta.changes) return researchReply(409, { error: "story-pending" });
    }
    delivered = response.ok;
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", "private, no-store");
    return new Response(response.body, { status: response.status, headers });
  } finally {
    if (reserved && !delivered) {
      await db.prepare("DELETE FROM research_claims WHERE account = ? AND ticker = ? AND reservation = ? AND expires IS NOT NULL")
        .bind(account, ticker, reservation).run();
    }
  }
}
