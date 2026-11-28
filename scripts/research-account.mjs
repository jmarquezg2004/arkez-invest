const researchAccountRoot = "/api/research/cuenta";
const researchWebhookRoot = "/api/research/pago";
const researchCookie = "__Host-arkez_research";

const researchReply = (status, body, headers = {}) => Response.json(body, {
  status, headers: { "Cache-Control": "no-store", ...headers },
});

function researchAuthConfig(env) {
  const url = URL.parse(env.ARKEZ_AUTH_URL ?? "");
  return env.RESEARCH_DB && env.ARKEZ_AUTH_KEY && url?.protocol === "https:"
    && /^[a-z0-9-]+\.supabase\.co$/.test(url.hostname) && url.href === url.origin + "/" ? url.origin : null;
}

function researchAuthRequest(env, path, options) {
  return fetch(researchAuthConfig(env) + "/auth/v1/" + path, {
    ...options, redirect: "error", signal: AbortSignal.timeout(8000),
    headers: { apikey: env.ARKEZ_AUTH_KEY, "Content-Type": "application/json", ...options.headers },
  });
}

function researchToken(request) {
  return request.headers.get("Cookie")?.match(new RegExp("(?:^|;\\s*)" + researchCookie + "=([A-Za-z0-9._-]{1,3800})(?:;|$)"))?.[1];
}

async function researchIdentity(request, env) {
  const token = researchToken(request);
  if (!token) return null;
  const response = await researchAuthRequest(env, "user", { headers: { Authorization: "Bearer " + token } });
  if (response.status === 401 || response.status === 403) return null;
  if (!response.ok) throw new Error("Research identity unavailable");
  const { id, email } = await response.json();
  return typeof id === "string" && typeof email === "string" ? { id, email } : null;
}

const researchCookieValue = (token, duration) =>
  `${researchCookie}=${token}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${duration}`;

async function researchAccount(request, env) {
  if (!researchAuthConfig(env)) return researchReply(503, { error: "accounts-unavailable" });
  if (request.method === "GET") {
    const user = await researchIdentity(request, env);
    if (!user) return researchReply(401, { error: "account-required" });
    const db = env.RESEARCH_DB;
    const [{ results: stories }, { results: payments }] = await db.batch([
      db.prepare("SELECT ticker FROM research_claims WHERE account = ? AND expires IS NULL ORDER BY ticker").bind(user.id),
      db.prepare("SELECT plan, created_at FROM research_payments WHERE account = ? ORDER BY created_at DESC").bind(user.id),
    ]);
    return researchReply(200, { email: user.email, stories: stories.map(({ ticker }) => ticker), payments, remaining: Math.max(0, 1 + payments.length - stories.length) });
  }
  if (request.method !== "POST") return researchReply(405, { error: "method" });
  if (request.headers.get("Origin") !== new URL(request.url).origin) return researchReply(403, { error: "origin" });
  if (request.headers.get("Content-Type")?.split(";")[0] !== "application/json") return researchReply(415, { error: "format" });
  const data = await researchReadText(request, 2048).then(JSON.parse).catch(() => null);
  if (data?.action === "logout") return researchReply(200, {}, { "Set-Cookie": researchCookieValue("", 0) });
  if (data?.action === "checkout") {
    const user = await researchIdentity(request, env);
    if (!user) return researchReply(401, { error: "account-required" });
    const offers = researchStripeOffers(env);
    const offer = offers[data.plan];
    if (!Object.hasOwn(offers, data.plan) || !offer?.url || !offer.link || !env.ARKEZ_STRIPE_TEST_WEBHOOK_SECRET) {
      return researchReply(503, { error: "checkout-unavailable" });
    }
    const reference = crypto.randomUUID();
    await env.RESEARCH_DB.prepare("INSERT INTO research_checkout_refs VALUES (?, ?, ?, ?)")
      .bind(reference, user.id, data.plan, Date.now() + 24 * 3600_000).run();
    offer.url.searchParams.set("client_reference_id", reference);
    return researchReply(200, { checkout: offer.url.href });
  }
  const email = typeof data?.email === "string" ? data.email.trim().toLowerCase() : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return researchReply(422, { error: "email" });
  if (data.action === "start") {
    const response = await researchAuthRequest(env, "otp", { method: "POST", body: JSON.stringify({ email, create_user: true }) });
    return researchReply(response.ok ? 200 : response.status === 429 ? 429 : 502, { sent: response.ok });
  }
  if (data.action !== "verify" || typeof data.code !== "string" || !/^\d{6,10}$/.test(data.code)) return researchReply(422, { error: "code" });
  const response = await researchAuthRequest(env, "verify", { method: "POST", body: JSON.stringify({ email, token: data.code, type: "email" }) });
  if (!response.ok) return researchReply(response.status === 429 ? 429 : 401, { error: "code" });
  const { access_token: token, expires_in: expires } = await response.json();
  if (typeof token !== "string" || !/^[A-Za-z0-9._-]{1,3800}$/.test(token) || !Number.isInteger(expires) || expires <= 0) {
    return researchReply(502, { error: "session" });
  }
  return researchReply(200, {}, { "Set-Cookie": researchCookieValue(token, Math.min(expires, 3600)) });
}

function researchStripeOffers(env) {
  const validate = (value) => {
    const url = URL.parse(value ?? "");
    return url?.origin === "https://buy.stripe.com" && /^\/test_[A-Za-z0-9]+\/?$/.test(url.pathname)
      && !url.username && !url.password && !url.search && !url.hash ? url : undefined;
  };
  return {
    guia: { url: validate(env.ARKEZ_STRIPE_GUIDE_TEST_URL), link: env.ARKEZ_STRIPE_GUIDE_TEST_LINK, amount: 500 },
    taller: { url: validate(env.ARKEZ_STRIPE_WORKSHOP_TEST_URL), link: env.ARKEZ_STRIPE_WORKSHOP_TEST_LINK, amount: 1000 },
  };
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
  const event = JSON.parse(payload);
  const session = event.data?.object;
  if (!["checkout.session.completed", "checkout.session.async_payment_succeeded"].includes(event.type)
    || session?.livemode !== false || event.livemode !== false || session.mode !== "payment" || session.payment_status !== "paid"
    || session.currency !== "usd" || !/^cs_test_[a-zA-Z0-9]+$/.test(session.id ?? "")
    || typeof session.client_reference_id !== "string") return researchReply(200, { received: true });
  const db = env.RESEARCH_DB;
  const ref = await db.prepare("SELECT account, plan, expires FROM research_checkout_refs WHERE reference = ?").bind(session.client_reference_id).first();
  const offer = ref && researchStripeOffers(env)[ref.plan];
  if (offer?.link && session.payment_link === offer.link && session.amount_total === offer.amount
    && Number.isSafeInteger(session.created) && session.created * 1000 <= ref.expires) {
    await db.prepare("INSERT OR IGNORE INTO research_payments VALUES (?, ?, ?, ?)").bind(session.id, ref.account, ref.plan, Date.now()).run();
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
  const [, inserted, claim] = await db.batch([
    db.prepare("DELETE FROM research_claims WHERE account = ? AND expires <= ?").bind(account, now),
    db.prepare(`INSERT OR IGNORE INTO research_claims (account, ticker, reservation, expires)
      SELECT ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM research_claims WHERE account = ?) <
      1 + (SELECT COUNT(*) FROM research_payments WHERE account = ?)`).bind(account, ticker, reservation, now + 300_000, account, account),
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
      const result = await db.prepare("UPDATE research_claims SET expires = NULL WHERE account = ? AND ticker = ? AND reservation = ?")
        .bind(account, ticker, reservation).run();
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
