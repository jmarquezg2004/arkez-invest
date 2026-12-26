import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import vm from "node:vm";

const origin = "https://staging.example";
const stripeSecret = "test_webhook_secret";
function setup({ published = "2099-12-25" } = {}) {
  const sql = new DatabaseSync(":memory:");
  for (const file of ["0001.sql", "0002.sql", "0003.sql", "0006.sql", "0007.sql"]) sql.exec(readFileSync(new URL("../deployment/research/" + file, import.meta.url), "utf8"));
  const sent = [];
  const overrides = {};
  const db = {
    prepare(query) {
      const statement = sql.prepare(query);
      return { bind(...params) {
        return {
          query,
          first: async () => statement.get(...params),
          all: async () => ({ results: statement.all(...params) }),
          run: async () => ({ meta: statement.run(...params) }),
        };
      } };
    },
    async batch(statements) {
      sql.exec("BEGIN");
      try {
        const results = [];
        for (const statement of statements) results.push(/^SELECT /.test(statement.query) ? await statement.all() : await statement.run());
        sql.exec("COMMIT");
        return results;
      } catch (error) { sql.exec("ROLLBACK"); throw error; }
    },
  };
  const sandbox = {
    Date: class extends Date {}, Response, Request, Headers, URL, URLSearchParams, TextEncoder, TextDecoder, AbortSignal, crypto, btoa, atob,
    normalizeSecSymbol: (value) => value.trim().toUpperCase().replaceAll(".", "-"),
    async fetch(url, options) {
      if (url.endsWith("/v1/customers")) {
        assert.equal(options.body.get("email"), "user@example.com");
        return Response.json({ livemode: false, id: "cus_test", email: "user@example.com" });
      }
      if (url.endsWith("/v1/checkout/sessions") && options.body.get("mode") === "subscription") {
        assert.equal(options.body.get("invoice_creation[enabled]"), null);
        assert.match(options.body.get("subscription_data[metadata][arkez_reference]"), /^[0-9a-f-]{36}$/);
        const price = options.body.get("line_items[0][price]");
        assert.equal(options.body.get("subscription_data[metadata][arkez_cycle]"), price === "price_anual" ? "anual" : null);
        return Response.json({ livemode: false, id: "cs_test_sub", mode: "subscription", currency: "usd", amount_total: price === "price_anual" ? 49000 : price === "price_plus" ? 4900 : 2000,
          url: "https://checkout.stripe.com/c/pay/cs_test_sub" });
      }
      if (url.endsWith("/v1/billing_portal/sessions")) {
        assert.equal(options.body.get("customer"), "cus_test");
        return Response.json({ livemode: false, url: "https://billing.stripe.com/p/session/test" });
      }
      if (url.endsWith("/v1/checkout/sessions")) {
        assert.equal(options.body.get("mode"), "payment");
        assert.equal(options.body.get("invoice_creation[enabled]"), "true");
        assert.equal(options.body.get("customer"), "cus_test");
        assert.equal(options.body.get("success_url"), origin + "/prototipos/arkez-integrado/research/cuenta/?pedido=stripe");
        assert.equal(options.body.get("line_items[0][price]"), "price_product");
        return Response.json({ livemode: false, id: "cs_test_123", mode: "payment", currency: "usd", amount_total: 4900,
          url: "https://checkout.stripe.com/c/pay/cs_test_123", invoice_creation: { enabled: true } });
      }
      if (url.endsWith("/v1/invoices/in_y1")) {
        return Response.json({ livemode: false, status: "paid", currency: "usd", amount_paid: 49000, hosted_invoice_url: "https://invoice.stripe.com/i/anual" });
      }
      if (url.endsWith("/v1/invoices/in_plus1")) {
        return Response.json({ livemode: false, status: "paid", currency: "usd", amount_paid: 4900, hosted_invoice_url: "https://invoice.stripe.com/i/plus" });
      }
      if (url.endsWith("/v1/invoices/in_test")) {
        return Response.json({ livemode: false, status: "paid", currency: "usd", amount_paid: 4900, hosted_invoice_url: "https://invoice.stripe.com/i/test" });
      }
      if (url === "https://api.resend.com/emails") {
        sent.push({ ...JSON.parse(options.body), key: options.headers["Idempotency-Key"] });
        return Response.json({ id: "delivery-test" });
      }
      assert.equal(url, "https://oauth2.googleapis.com/token");
      assert.equal(options.body.get("client_secret"), "google-secret-test");
      assert.match(options.body.get("code_verifier"), /^[A-Za-z0-9_-]{43}$/);
      assert.equal(options.body.get("redirect_uri"), origin + "/api/research/cuenta/google");
      const claims = { iss: "https://accounts.google.com", aud: "123-test.apps.googleusercontent.com", sub: "1001",
        email: "User@Example.com", email_verified: true, exp: Math.floor(Date.now() / 1000) + 3600, ...overrides.claims };
      const part = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
      return Response.json({ id_token: part({ alg: "RS256" }) + "." + part(claims) + ".firma" });
    },
  };
  const handlers = vm.runInNewContext(readFileSync(new URL("../scripts/research-account.mjs", import.meta.url), "utf8") +
    "\n" + readFileSync(new URL("../scripts/research-credits.mjs", import.meta.url), "utf8") +
    "\nconst radarFullData = { asOf: '" + published + "', weeks: ['" + published + "'], prices: { SPY: [1] }, levels: {} };\n" + readFileSync(new URL("../scripts/research-radar.mjs", import.meta.url), "utf8") +
    "\n" + readFileSync(new URL("../scripts/research-delivery.mjs", import.meta.url), "utf8") +
    "\n" + readFileSync(new URL("../scripts/research-consult.mjs", import.meta.url), "utf8") +
    "\n" + readFileSync(new URL("../scripts/research-admin.mjs", import.meta.url), "utf8") +
    "\n" + readFileSync(new URL("../scripts/research-library.mjs", import.meta.url), "utf8") +
    "\n" + readFileSync(new URL("../scripts/research-policy.mjs", import.meta.url), "utf8") +
    "\n({ researchPolicy, researchLibrary, researchAccount, researchGoogle, researchPayment, researchStoryAccess, researchConsult, researchAdmin, researchIsaCharge, researchSpendCredits, researchRadarData, radarBuild, radarFree, radarRefresh, radarCurrent, radarLastFriday })", sandbox);
  return { sql, sent, overrides, ...handlers, sandboxFetch: sandbox.fetch, setFetch: (fn) => { sandbox.fetch = fn; }, setClock: (fn) => { sandbox.Date.now = fn; }, env: {
    RESEARCH_DB: db, ARKEZ_GOOGLE_CLIENT_ID: "123-test.apps.googleusercontent.com", ARKEZ_GOOGLE_CLIENT_SECRET: "google-secret-test",
    ARKEZ_SESSION_SECRET: "s".repeat(40),
    ARKEZ_STRIPE_PRODUCT_TEST_PRICE: "price_product", ARKEZ_STRIPE_BASICO_TEST_PRICE: "price_basico", ARKEZ_STRIPE_PLUS_TEST_PRICE: "price_plus", ARKEZ_STRIPE_PLUS_ANUAL_TEST_PRICE: "price_anual", ARKEZ_CONSULT_NOTIFY_TO: "equipo@example.com", ARKEZ_STRIPE_TEST_KEY: "sk_test_abc123",
    ARKEZ_RESEND_KEY: "mail-test", ARKEZ_DELIVERY_FROM: "research@example.com",
    ASSETS: { fetch: async (request) => {
      if (request.url.endsWith("/recursos/privado/biblioteca.json")) return new Response(readFileSync(new URL("../deployment/research/privado/biblioteca.json", import.meta.url)));
      assert.match(request.url, /\/recursos\/(?:privado\/(?:guia-premium-arkez|guia-de-comparacion|biblioteca\/radar-arkez-\d{4}-\d{2})\.pdf|archivos\/(?:lectura-de-mercados\.pdf|laboratorio-financiero\.xlsx|bienvenida-a-arkez-research\.pdf))$/);
      return new Response("%PDF-1.7");
    } },
    ARKEZ_STRIPE_TEST_WEBHOOK_SECRET: stripeSecret,
  } };
}

let cookie = "";
async function login({ env, researchGoogle }, consent = false) {
  const back = "/prototipos/arkez-integrado/research/?ticker=MU";
  const start = await researchGoogle(new Request(origin + "/api/research/cuenta/google?consent=" + (consent ? 1 : 0) + "&volver=" + encodeURIComponent(back)), env);
  assert.equal(start.status, 302);
  const google = new URL(start.headers.get("Location"));
  assert.equal(google.origin + google.pathname, "https://accounts.google.com/o/oauth2/v2/auth");
  assert.equal(google.searchParams.get("code_challenge_method"), "S256");
  assert.equal(google.searchParams.get("scope"), "openid email");
  const oauth = start.headers.get("Set-Cookie").split(";")[0];
  const done = await researchGoogle(new Request(origin + "/api/research/cuenta/google?code=abc&state=" + google.searchParams.get("state"),
    { headers: { Cookie: oauth } }), env);
  assert.equal(done.status, 302);
  const session = done.headers.getSetCookie().find((value) => value.startsWith("__Host-arkez_research="));
  if (session) cookie = session.split(";")[0];
  return { done, session, location: done.headers.get("Location"), oauth, state: google.searchParams.get("state") };
}
function accountPost(body, authenticated = false) {
  return new Request(origin + "/api/research/cuenta", {
    method: "POST", headers: { Origin: origin, "Content-Type": "application/json", ...(authenticated && { Cookie: cookie }) },
    body: JSON.stringify(body),
  });
}

test("verifica el correo y conserva la consulta gratuita ante fallos o relecturas", async () => {
  const h = setup();
  const { env, researchAccount, researchStoryAccess, sql } = h;
  const first = await login(h);
  assert.match(first.session, /Secure; HttpOnly; SameSite=Lax/);
  assert.equal(first.location, "/prototipos/arkez-integrado/research/?ticker=MU&acceso=ok");
  assert.equal((await login(h)).done.status, 302);

  const lookup = (ticker, status, authenticated = true) => researchStoryAccess(new Request(origin + "/api/mercados/historia?ticker=" + ticker,
    { headers: authenticated ? { Cookie: cookie } : {} }), env, {}, () => Response.json({}, { status }));
  assert.equal((await lookup("MU", 200, false)).status, 401);
  assert.equal((await lookup("NVDA", 429)).status, 429);
  assert.equal((await lookup("MU", 200)).status, 200);
  assert.equal((await lookup("MU", 200)).headers.get("Cache-Control"), "private, no-store");
  // 20 créditos gratis = 6 Visual Stories (3 c/u); releer MU no cobra; la séptima se rechaza.
  for (const ticker of ["V", "KO", "PEP", "AAPL", "MSFT"]) assert.equal((await lookup(ticker, 200)).status, 200, ticker);
  assert.equal((await lookup("WMT", 200)).status, 402);
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM research_claims WHERE expires IS NULL").get().n, 6);
  const account = await (await researchAccount(new Request(origin + "/api/research/cuenta", { headers: { Cookie: cookie } }), env)).json();
  assert.deepEqual({ ...account, wallet: undefined, isa: undefined }, { email: "user@example.com", stories: ["AAPL", "KO", "MSFT", "MU", "PEP", "V"], payments: [], subscription: null,
    wallet: undefined, isa: undefined, remaining: 0, guideSent: true, marketingConsent: false });
  // Sin preguntas a Isa todavía (la tabla ni existe): 22 preguntas gratis al día, todas disponibles.
  assert.deepEqual({ ...account.isa, resets: undefined }, { tier: "free", questions: 22, left: 22, resets: undefined });
  assert.ok(account.isa.resets > Date.now() && account.isa.resets <= Date.now() + 86_400_000);
  const userId = sql.prepare("SELECT account FROM research_claims LIMIT 1").get().account;
  sql.exec("CREATE TABLE isa_usage (day TEXT NOT NULL, who TEXT NOT NULL, tokens INTEGER NOT NULL, PRIMARY KEY (day, who))");
  sql.prepare("INSERT INTO isa_usage VALUES (?, ?, ?)").run(new Date().toISOString().slice(0, 10), "u:" + userId, 9_000);
  const afterIsa = await (await researchAccount(new Request(origin + "/api/research/cuenta", { headers: { Cookie: cookie } }), env)).json();
  assert.equal(afterIsa.isa.left, 17);
  assert.equal(account.wallet.available, 2);
  assert.equal(account.wallet.freeLeft, 2);
  assert.deepEqual(account.wallet.usage, { story: { count: 6, credits: 18 } });
});

test("un pago de prueba genera factura y envía el material una sola vez al correo verificado", async () => {
  const h = setup();
  const { env, researchAccount, researchPayment, sql, sent } = h;
  await login(h);
  sent.length = 0;
  assert.equal((await researchAccount(accountPost({ action: "checkout", plan: "guia" }, true), env)).status, 503);
  const checkout = await researchAccount(accountPost({ action: "checkout", plan: "taller" }, true), env);
  assert.equal((await checkout.json()).checkout, "https://checkout.stripe.com/c/pay/cs_test_123");
  const { reference } = sql.prepare("SELECT reference FROM research_checkout_refs").get();
  assert.ok(reference);
  const timestamp = Math.floor(Date.now() / 1000);
  const data = JSON.stringify({
    type: "checkout.session.completed", livemode: false,
    data: { object: { id: "cs_test_123", livemode: false, mode: "payment", payment_status: "paid", currency: "usd",
      created: timestamp, amount_total: 4900, invoice: "in_test", customer_details: { email: "untrusted@example.com" }, client_reference_id: reference } },
  });
  const { createHmac } = await import("node:crypto");
  const signature = createHmac("sha256", stripeSecret).update(timestamp + "." + data).digest("hex");
  const post = (hash) => researchPayment(new Request(origin + "/api/research/pago", {
    method: "POST", headers: { "Stripe-Signature": `t=${timestamp},v1=${hash}` }, body: data,
  }), env);
  assert.equal((await post("0".repeat(64))).status, 400);
  assert.equal((await post(signature)).status, 200);
  assert.equal((await post(signature)).status, 200);
  assert.deepEqual({ ...sql.prepare("SELECT account, plan FROM research_payments").get() }, { account: "1001", plan: "taller" });
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM research_payments").get().n, 1);
  assert.equal(sent.length, 1);
  assert.deepEqual(sent[0].to, ["user@example.com"]);
  assert.deepEqual(sent[0].attachments.map(({ filename }) => filename), ["guia-premium-arkez.pdf", "lectura-de-mercados.pdf", "laboratorio-financiero.xlsx", "bienvenida-a-arkez-research.pdf"]);
  assert.match(sent[0].subject, /Taller Arkez \+ Guía Premium/);
  assert.match(sent[0].text, /no constituye asesoría de inversión personalizada/);
  assert.ok(sent[0].text.includes(origin + "/prototipos/arkez-integrado/research/cuenta/"));
  assert.match(sent[0].text, /https:\/\/invoice\.stripe\.com\/i\/test/);
  assert.equal(sent[0].key, "research-order/cs_test_123");
  assert.equal(sql.prepare("SELECT email_id FROM research_deliveries").get().email_id, "delivery-test");
});

test("la guía gratuita se envía una sola vez y el consentimiento empieza desmarcado", async () => {
  const h = setup();
  const { env, researchAccount, sql, sent } = h;
  const verify = (extra = {}) => login(h, extra.marketingConsent === true);
  await verify();
  await verify();
  assert.equal(sent.length, 1);
  assert.equal(sent[0].key, "research-guide/1001");
  assert.deepEqual(sent[0].to, ["user@example.com"]);
  assert.deepEqual(sent[0].attachments.map(({ filename }) => filename), ["guia-de-comparacion.pdf"]);
  assert.match(sent[0].text, /USD 49/);
  assert.match(sent[0].text, /planes\//);
  assert.match(sent[0].text, /laboratorio-financiero\.xlsx/);
  assert.doesNotMatch(sent[0].text, /pago único/);
  assert.match(sent[0].text, /no constituye asesoría de inversión personalizada/);
  const lead = () => ({ ...sql.prepare("SELECT email, marketing_consent, consent_at IS NOT NULL AS dated FROM research_leads").get() });
  assert.deepEqual(lead(), { email: "user@example.com", marketing_consent: 0, dated: 0 });
  await verify({ marketingConsent: true });
  assert.deepEqual(lead(), { email: "user@example.com", marketing_consent: 1, dated: 1 });
  await verify();
  assert.equal(lead().marketing_consent, 1, "un acceso sin marcar la casilla no retira el consentimiento");
  const withdraw = await researchAccount(accountPost({ action: "consent", consent: false }, true), env);
  assert.equal(withdraw.status, 200);
  assert.deepEqual(lead(), { email: "user@example.com", marketing_consent: 0, dated: 0 });
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM research_leads").get().n, 1);
});

test("sin Resend el acceso con Google funciona y el lead queda guardado", async () => {
  const h = setup();
  const { env, sql, sent } = h;
  delete env.ARKEZ_RESEND_KEY;
  const { session } = await login(h);
  assert.ok(session);
  assert.equal(sent.length, 0);
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM research_leads WHERE guide_sent_at IS NULL").get().n, 1);
});

test("el acceso con Google rechaza estados, correos y sesiones no válidos", async () => {
  const h = setup();
  const { env, researchAccount, researchGoogle, overrides } = h;
  const accountGet = (value) => researchAccount(new Request(origin + "/api/research/cuenta", { headers: { Cookie: value } }), env);
  const { oauth } = await login(h);
  const wrongState = await researchGoogle(new Request(origin + "/api/research/cuenta/google?code=abc&state=otro", { headers: { Cookie: oauth } }), env);
  assert.equal(wrongState.headers.get("Location"), "/prototipos/arkez-integrado/research/cuenta/?acceso=error");
  assert.equal(wrongState.headers.getSetCookie().some((value) => value.startsWith("__Host-arkez_research=")), false);
  for (const claims of [{ email_verified: false }, { aud: "otro.apps.googleusercontent.com" }, { iss: "https://evil.example" }, { exp: 1 }]) {
    overrides.claims = claims;
    assert.equal((await login(h)).location, "/prototipos/arkez-integrado/research/cuenta/?acceso=error");
  }
  overrides.claims = {};
  const evil = await researchGoogle(new Request(origin + "/api/research/cuenta/google?volver=" + encodeURIComponent("//evil.example/x")), env);
  const saved = evil.headers.get("Set-Cookie").split(";")[0].split("=")[1].split(".")[3];
  assert.equal(Buffer.from(saved, "base64url").toString(), "/prototipos/arkez-integrado/research/cuenta/");
  await login(h);
  assert.equal((await accountGet(cookie)).status, 200);
  const [body, signature] = cookie.split("=")[1].split(".");
  const forged = Buffer.from(JSON.stringify({ sub: "999", email: "otro@example.com", exp: Date.now() + 1e6 })).toString("base64url");
  assert.equal((await accountGet("__Host-arkez_research=" + forged + "." + signature)).status, 401);
  assert.equal((await accountGet("__Host-arkez_research=" + body + "." + signature.slice(0, -2) + "AA")).status, 401);
  delete env.ARKEZ_SESSION_SECRET;
  assert.equal((await accountGet(cookie)).status, 503);
});

test("la solicitud de consultoría se guarda, avisa por correo y frena el spam", async () => {
  const { env, researchConsult, sql, sent } = setup();
  const valid = { name: "Ana Pérez", email: "Ana@Example.com", company: "Importadora Andina", projectType: "consultoria",
    budget: "1000-5000", description: "Necesitamos estructurar pagos internacionales a proveedores.", website: "" };
  const post = (body, ip = "203.0.113.7", headers = {}) => researchConsult(new Request(origin + "/api/consultoria", {
    method: "POST", headers: { Origin: origin, "Content-Type": "application/json", "CF-Connecting-IP": ip, ...headers }, body: JSON.stringify(body),
  }), env);
  const count = () => sql.prepare("SELECT COUNT(*) AS n FROM consult_requests").get().n;

  assert.equal((await post(valid, "203.0.113.7", { Origin: "https://evil.example" })).status, 403);
  assert.equal((await post({ ...valid, website: "https://spam.example" })).status, 200);
  assert.equal(count(), 0, "el campo trampa descarta el envío sin guardarlo");
  const invalid = await post({ ...valid, budget: "1M", description: "corto" });
  assert.equal(invalid.status, 422);
  assert.deepEqual((await invalid.json()).fields, ["budget", "description"]);

  assert.equal((await post(valid)).status, 200);
  const row = { ...sql.prepare("SELECT name, email, company, project_type, budget, notify_email_id, length(ip_hash) AS hash FROM consult_requests").get() };
  assert.deepEqual(row, { name: "Ana Pérez", email: "ana@example.com", company: "Importadora Andina", project_type: "consultoria",
    budget: "1000-5000", notify_email_id: "delivery-test", hash: 24 });
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM consult_requests WHERE ip_hash LIKE '%203%'").get().n, 0);
  assert.deepEqual(sent[0].to, ["equipo@example.com"]);
  assert.equal(sent[0].reply_to, "ana@example.com");
  assert.match(sent[0].subject, /Consultoría de negocio\/fintech · USD 1\.000–5\.000/);
  assert.match(sent[0].key, /^consult\//);

  assert.equal((await post(valid)).status, 200);
  assert.equal((await post(valid)).status, 200);
  const limited = await post(valid);
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get("Retry-After"), "3600");
  assert.equal(count(), 3);
  assert.equal((await post(valid, "198.51.100.4")).status, 200, "otra IP no queda bloqueada");
  assert.equal(count(), 4);
});

test("la Guía Premium pagada no está en la exportación pública y el worker la bloquea", async () => {
  const { existsSync, readFileSync: read } = await import("node:fs");
  const root = new URL("../", import.meta.url);
  assert.ok(existsSync(new URL("deployment/research/privado/guia-premium-arkez.pdf", root)));
  assert.equal(existsSync(new URL("public/recursos/privado", root)), false);
  assert.equal(existsSync(new URL("public/recursos/archivos/guia-premium-arkez.pdf", root)), false);
  assert.equal(existsSync(new URL("public/recursos/archivos/guia-de-comparacion.pdf", root)), false);
  const worker = read(new URL("deployment/arkez-staging-worker.mjs", root), "utf8");
  assert.match(worker, /decodeURIComponent\(url\.pathname\)/);
  assert.ok(worker.indexOf("researchPrivatePrefix") < worker.indexOf("env.ASSETS.fetch(request)"));
  assert.match(read(new URL("scripts/package-staging.mjs", root), "utf8"), /"recursos", "privado"/);
});

test("Básico y Plus: suscripción mensual, cada cobro suma créditos y Plus entrega el material una vez", async () => {
  const h = setup();
  const { env, researchAccount, researchPayment, sql, sent } = h;
  await login(h);
  sent.length = 0;
  const { createHmac } = await import("node:crypto");
  const deliver = (event) => {
    const timestamp = Math.floor(Date.now() / 1000);
    const data = JSON.stringify(event);
    const signature = createHmac("sha256", stripeSecret).update(timestamp + "." + data).digest("hex");
    return researchPayment(new Request(origin + "/api/research/pago", { method: "POST", headers: { "Stripe-Signature": `t=${timestamp},v1=${signature}` }, body: data }), env);
  };
  const invoice = (id, reference, amount, reason) => ({ type: "invoice.paid", livemode: false, data: { object: {
    id, livemode: false, status: "paid", currency: "usd", amount_paid: amount, billing_reason: reason,
    parent: { subscription_details: { metadata: { arkez_reference: reference } } } } } });
  const account = async () => (await researchAccount(new Request(origin + "/api/research/cuenta", { headers: { Cookie: cookie } }), env)).json();

  // Sin suscripción no hay portal.
  assert.equal((await researchAccount(accountPost({ action: "billing" }, true), env)).status, 404);

  assert.equal((await (await researchAccount(accountPost({ action: "checkout", plan: "basico" }, true), env)).json()).checkout, "https://checkout.stripe.com/c/pay/cs_test_sub");
  const basico = sql.prepare("SELECT reference, customer FROM research_checkout_refs WHERE plan = 'basico'").get();
  assert.equal(basico.customer, "cus_test");
  // Monto equivocado o evento en vivo: se ignoran.
  assert.equal((await deliver(invoice("in_bad", basico.reference, 100, "subscription_create"))).status, 200);
  assert.equal((await deliver({ ...invoice("in_live", basico.reference, 2000, "subscription_create"), livemode: true })).status, 200);
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM research_payments").get().n, 0);
  // Primer cobro y una renovación; el reenvío del mismo evento no duplica.
  await deliver(invoice("in_b1", basico.reference, 2000, "subscription_create"));
  await deliver(invoice("in_b1", basico.reference, 2000, "subscription_create"));
  assert.equal((await account()).remaining, Math.floor((20 + 200) / 3));
  await deliver(invoice("in_b2", basico.reference, 2000, "subscription_cycle"));
  assert.equal((await account()).remaining, Math.floor((20 + 400) / 3));
  assert.equal(sent.length, 0);

  const portal = await researchAccount(accountPost({ action: "billing" }, true), env);
  assert.equal((await portal.json()).portal, "https://billing.stripe.com/p/session/test");

  await researchAccount(accountPost({ action: "checkout", plan: "plus" }, true), env);
  const plus = sql.prepare("SELECT reference FROM research_checkout_refs WHERE plan = 'plus'").get();
  await deliver(invoice("in_plus1", plus.reference, 4900, "subscription_create"));
  await deliver(invoice("in_plus2", plus.reference, 4900, "subscription_cycle"));
  assert.equal(sent.length, 1);
  assert.equal(sent[0].key, "research-order/in_plus1");
  assert.deepEqual(sent[0].attachments.map(({ filename }) => filename).slice(0, 1), ["guia-premium-arkez.pdf"]);
  assert.equal((await account()).remaining, Math.floor((20 + 1600) / 3));
  assert.deepEqual(sql.prepare("SELECT plan FROM research_payments ORDER BY checkout_session").all().map(({ plan }) => plan), ["basico", "basico", "plus", "plus"]);
});

test("el panel de administración solo abre con el correo autorizado y exporta CSV sin fórmulas", async () => {
  const h = setup();
  const { env, researchAdmin, sql } = h;
  const get = (query = "", withCookie = true) => researchAdmin(new Request(origin + "/api/admin" + query, { headers: withCookie ? { Cookie: cookie } : {} }), env);
  await login(h);
  assert.equal((await get()).status, 404, "sin ARKEZ_ADMIN_EMAILS nadie entra");
  env.ARKEZ_ADMIN_EMAILS = "otra@example.com";
  assert.equal((await get()).status, 404, "otro correo no entra");
  env.ARKEZ_ADMIN_EMAILS = " otra@example.com , USER@example.com ";
  assert.equal((await get("", false)).status, 404, "sin sesión no entra");
  assert.equal((await researchAdmin(new Request(origin + "/api/admin", { method: "PUT", headers: { Cookie: cookie } }), env)).status, 405);
  // Cerrar pedidos: sin Origin propio se rechaza; devolver suma los créditos y no se repite.
  const adminPost = (body, sameOrigin = true) => researchAdmin(new Request(origin + "/api/admin", { method: "POST",
    headers: { Cookie: cookie, "Content-Type": "application/json", ...(sameOrigin && { Origin: origin }) }, body: JSON.stringify(body) }), env);
  const ordered = await (await h.researchAccount(accountPost({ action: "order", item: "unboxing", details: "NVDA" }, true), env)).json();
  assert.equal((await adminPost({ action: "order", id: ordered.order.id, status: "refunded" }, false)).status, 403);
  assert.equal((await adminPost({ action: "order", id: ordered.order.id, status: "borrado" })).status, 422);
  assert.equal((await adminPost({ action: "order", id: ordered.order.id, status: "refunded" })).status, 200);
  assert.equal((await adminPost({ action: "order", id: ordered.order.id, status: "delivered" })).status, 409);
  assert.equal(sql.prepare("SELECT SUM(delta) AS n FROM research_credit_ledger").get().n, 0);
  sql.exec("DELETE FROM research_credit_orders; DELETE FROM research_credit_ledger;");

  const now = Date.now();
  sql.prepare("INSERT INTO research_payments (checkout_session, account, plan, created_at) VALUES (?, ?, ?, ?)").run("in_1", "1001", "plus", now);
  sql.prepare("INSERT INTO research_payments (checkout_session, account, plan, created_at) VALUES (?, ?, ?, ?)").run("in_old", "1001", "basico", now - 40 * 86_400_000);
  sql.prepare(`INSERT INTO consult_requests (id, created_at, ip_hash, name, email, company, project_type, budget, description)
    VALUES ('c1', ?, 'h', '=HYPERLINK("x")', 'a@b.co', '', 'consultoria', '<1000', 'Hola, "quiero" ayuda')`).run(now);
  const response = await get();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  const data = await response.json();
  assert.equal(data.totals.leads, 1);
  assert.equal(data.totals.payments, 2);
  assert.equal(data.totals.revenue30, 49, "solo cuenta lo de los últimos 30 días");
  assert.equal(data.totals.subscribers, 1);
  assert.equal(data.totals.consults, 1);
  assert.equal(data.days.length, 30);
  assert.equal(data.series.payments.reduce((a, b) => a + b, 0), 1);
  assert.equal(data.payments[0].email, "user@example.com");

  const csv = await get("?csv=consultas");
  assert.match(csv.headers.get("Content-Disposition"), /^attachment; filename="arkez-consultas-\d{4}-\d{2}-\d{2}\.csv"$/);
  const text = await csv.text();
  assert.ok(text.includes(`"'=HYPERLINK(""x"")"`), "neutraliza fórmulas");
  assert.ok(text.includes(`"Hola, ""quiero"" ayuda"`));
  assert.match(await (await get("?csv=pagos")).text(), /plus,49,in_1,user@example\.com/);
  assert.match(await (await get("?csv=leads")).text(), /user@example\.com,no,/);
  assert.equal((await get("?csv=otra")).status, 400);
});

test("sin Resend se puede pagar Básico y Plus; el Taller suelto no se vende y los archivos de Plus quedan para reintento", async () => {
  const h = setup();
  const { env, researchAccount, researchPayment, sql } = h;
  delete env.ARKEZ_RESEND_KEY;
  await login(h);
  const checkout = (plan) => researchAccount(accountPost({ action: "checkout", plan }, true), env);
  assert.equal((await (await checkout("basico")).json()).checkout, "https://checkout.stripe.com/c/pay/cs_test_sub");
  assert.equal((await checkout("taller")).status, 503);
  await checkout("plus");
  const { createHmac } = await import("node:crypto");
  const plus = sql.prepare("SELECT reference FROM research_checkout_refs WHERE plan = 'plus'").get();
  const data = JSON.stringify({ type: "invoice.paid", livemode: false, data: { object: { id: "in_plus1", livemode: false, status: "paid",
    currency: "usd", amount_paid: 4900, billing_reason: "subscription_create", parent: { subscription_details: { metadata: { arkez_reference: plus.reference } } } } } });
  const timestamp = Math.floor(Date.now() / 1000);
  const response = await researchPayment(new Request(origin + "/api/research/pago", { method: "POST",
    headers: { "Stripe-Signature": `t=${timestamp},v1=${createHmac("sha256", stripeSecret).update(timestamp + "." + data).digest("hex")}` }, body: data }), env);
  assert.equal(response.status, 503, "Stripe reintenta la entrega hasta que haya correo");
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM research_payments WHERE plan = 'plus'").get().n, 1, "los créditos ya cuentan");
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM research_deliveries").get().n, 0);
});

test("si Stripe rechaza el pedido, la respuesta trae un código de diagnóstico sin secretos", async () => {
  const h = setup();
  const { env, researchAccount } = h;
  await login(h);
  const checkout = async () => {
    const response = await researchAccount(accountPost({ action: "checkout", plan: "basico" }, true), env);
    return { status: response.status, body: await response.json() };
  };
  env.ARKEZ_STRIPE_BASICO_TEST_PRICE = "price_basico ";
  assert.deepEqual(await checkout(), { status: 503, body: { error: "checkout-unavailable", detail: "config-price" } });
  env.ARKEZ_STRIPE_BASICO_TEST_PRICE = "price_basico";
  env.ARKEZ_STRIPE_TEST_KEY = "sk_live_abc";
  assert.deepEqual((await checkout()).body.detail, "config-key");
  env.ARKEZ_STRIPE_TEST_KEY = "sk_test_bad";
  const realFetch = h.sandboxFetch;
  assert.ok(realFetch);
  h.setFetch(async () => Response.json({ error: { type: "invalid_request_error", code: "api_key_invalid" } }, { status: 401 }));
  const failed = await checkout();
  assert.equal(failed.status, 502);
  assert.equal(failed.body.detail, "stripe-customers-401-api_key_invalid");
  assert.doesNotMatch(JSON.stringify(failed.body), /sk_test/);
});

test("el enlace de pago acepta /g/pay/ de Stripe y rechaza cualquier otro dominio", async () => {
  const h = setup();
  const { env, researchAccount } = h;
  await login(h);
  const original = h.sandboxFetch;
  const withUrl = (checkoutUrl) => h.setFetch(async (url, options) => url.endsWith("/v1/checkout/sessions")
    ? Response.json({ livemode: false, id: "cs_test_sub", mode: "subscription", currency: "usd", amount_total: 2000, url: checkoutUrl })
    : original(url, options));
  const checkout = async () => {
    const response = await researchAccount(accountPost({ action: "checkout", plan: "basico" }, true), env);
    return { status: response.status, body: await response.json() };
  };
  withUrl("https://checkout.stripe.com/g/pay/cs_test_sub#fid");
  assert.deepEqual(await checkout(), { status: 200, body: { checkout: "https://checkout.stripe.com/g/pay/cs_test_sub#fid" } });
  withUrl("https://checkout.evil.example/c/pay/cs_test_sub");
  assert.deepEqual(await checkout(), { status: 502, body: { error: "checkout-failed", detail: "check-url-checkout.evil.example-c" } });
});

test("Mi cuenta muestra el estado de la suscripción leído de Stripe y no se rompe si Stripe falla", async () => {
  const h = setup();
  const { env, researchAccount, sql } = h;
  await login(h);
  const id = sql.prepare("SELECT account FROM research_leads").get().account;
  sql.prepare("INSERT INTO research_checkout_refs (reference, account, plan, expires, customer) VALUES ('r1', ?, 'basico', 1, 'cus_dash')").run(id);
  sql.prepare("INSERT INTO research_payments VALUES ('in_1', ?, 'basico', 1)").run(id);
  const original = h.sandboxFetch;
  let asked = "";
  h.setFetch(async (url, options) => {
    if (!String(url).includes("/v1/subscriptions?")) return original(url, options);
    asked = String(url);
    return Response.json({ livemode: false, data: [{ status: "active", cancel_at_period_end: true, cancel_at: 1798000000, start_date: 1795000000,
      pause_collection: null, items: { data: [{ price: { id: env.ARKEZ_STRIPE_BASICO_TEST_PRICE }, current_period_start: 1795000000, current_period_end: 1798000000 }] } }] });
  });
  const read = async () => (await researchAccount(new Request(origin + "/api/research/cuenta", { headers: { Cookie: cookie } }), env)).json();
  const body = await read();
  assert.match(asked, /customer=cus_dash/);
  assert.deepEqual(body.subscription, { plan: "basico", annual: false, status: "active", periodStart: 1795000000000, periodEnd: 1798000000000,
    cancelAtPeriodEnd: true, cancelAt: 1798000000000, endedAt: null, resumesAt: null, startedAt: 1795000000000 });
  assert.equal(body.wallet.granted, 200);
  h.setFetch(async () => Response.json({ error: { type: "api_error" } }, { status: 500 }));
  const failed = await read();
  assert.equal(failed.subscription, null);
  assert.equal(failed.remaining, Math.floor(220 / 3));
});

test("libro de créditos: gasta primero lo gratis, los pedidos descuentan y se devuelven, Isa cobra pasado el límite", async () => {
  const h = setup();
  const { env, researchAccount, researchIsaCharge, sql } = h;
  await login(h);
  const id = sql.prepare("SELECT account FROM research_leads").get().account;
  const wallet = async () => (await (await researchAccount(new Request(origin + "/api/research/cuenta", { headers: { Cookie: cookie } }), env)).json()).wallet;
  const order = async (body) => {
    const response = await researchAccount(accountPost({ action: "order", ...body }, true), env);
    return { status: response.status, body: await response.json() };
  };
  // Sin plan: 20 gratis. Un unboxing (5) sale de lo gratis.
  assert.equal((await order({ item: "unboxing", details: "NVDA" })).status, 200);
  assert.equal((await wallet()).freeLeft, 15);
  assert.equal((await order({ item: "dd", details: "Nubank completo" })).status, 402);
  assert.equal((await order({ item: "nada", details: "x" })).status, 422);
  assert.equal((await order({ item: "unboxing", details: "" })).status, 422);
  assert.equal((await order({ item: "sesion", details: "Hablar de ETF" })).status, 403);
  // Con Básico (+200): la due diligence de 40 usa 15 gratis y 25 pagados.
  sql.prepare("INSERT INTO research_payments VALUES ('in_b', ?, 'basico', ?)").run(id, Date.now());
  const dd = await order({ item: "dd", details: "Nubank completo" });
  assert.equal(dd.status, 200);
  let w = await wallet();
  assert.equal(w.freeLeft, 0);
  assert.equal(w.paid, 175);
  assert.equal(w.available, 175);
  // Sesión: Básico paga 120 y solo una al mes.
  assert.equal((await order({ item: "sesion", details: "Revisar mi portafolio" })).body.order.credits, 120);
  assert.equal((await order({ item: "sesion", details: "Otra más" })).status, 409);
  // Isa: un crédito por pregunta extra; si el modelo falla se devuelve.
  const ask = new Request(origin + "/api/isa", { headers: { Cookie: cookie } });
  const charged = await researchIsaCharge(ask, env);
  assert.ok(charged?.id);
  assert.equal((await wallet()).available, 54);
  await charged.refund();
  w = await wallet();
  assert.equal(w.available, 55);
  assert.equal(w.usage.isa.count, 1);
  assert.equal(w.orders.length, 3);
  assert.equal(await researchIsaCharge(new Request(origin + "/api/isa"), env), null);
});

test("premio de la torre: solo adultos con cuenta, una vez al mes, con tiempo mínimo, pase propio y tope general", async (t) => {
  const h = setup(), { env, researchAccount, sql } = h; await login(h);
  const site = "https://trabajo.arkez-invest-staging.pages.dev", start = Date.UTC(2099, 0, 10); let now = start;
  t.mock.method(Date, "now", () => now);
  h.setClock(() => now);
  const call = async (body, { at = site, signed = true } = {}) => { const r = await researchAccount(new Request(at + "/api/research/cuenta", { method: "POST", headers: { Origin: at, "Content-Type": "application/json", ...(signed && { Cookie: cookie }) }, body: JSON.stringify(body) }), env); return [r.status, await r.json()]; };
  const read = async (at = site) => (await researchAccount(new Request(at + "/api/research/cuenta", { headers: { Cookie: cookie } }), env)).json();
  // La sesión de prueba se renueva con el reloj simulado.
  h.overrides.claims = { exp: Math.floor(now / 1000) + 90 * 86400 }; await login(h);
  assert.equal((await read(origin)).tower, undefined, "fuera de homologación no existe"); assert.equal((await call({ action: "tower-start", adult: true }, { at: origin }))[0], 404);
  assert.equal((await call({ action: "tower-start", adult: true }, { signed: false }))[0], 401);
  assert.deepEqual(await call({ action: "tower-start" }), [403, { error: "adult" }]);
  const [ok, { pass }] = await call({ action: "tower-start", adult: true }); assert.equal(ok, 200);
  const claim = (extra = {}) => call({ action: "tower-claim", pass, stars: 41, ...extra });
  assert.deepEqual(await claim(), [425, { error: "early" }]); now += 9 * 60_000;
  for (const stars of [29, 55, 30.5, "41", null]) assert.equal((await claim({ stars }))[0], 422);
  const [body, sign] = pass.split("."), other = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(body, "base64url")), at: 0 })).toString("base64url");
  for (const bad of ["", "x.y", other + "." + sign, cookie.split("=")[1]]) assert.deepEqual(await claim({ pass: bad }), [403, { error: "pass" }]);
  const before = (await read()).wallet.available; assert.deepEqual(await claim(), [200, { earned: 5 }]);
  let me = await read(); assert.equal(me.wallet.available, before + 5); assert.equal(me.wallet.freeLeft, 20); assert.equal(me.tower.state, "done"); assert.deepEqual([me.wallet.movements[0].item, me.wallet.movements[0].delta], ["torre", 5]);
  assert.deepEqual(await claim(), [409, { error: "done" }]); assert.deepEqual(await call({ action: "tower-start", adult: true }), [409, { error: "done" }]);
  // Al mes siguiente: el pase viejo venció; uno nuevo sirve, y se guarda lo ganado antes.
  now = Date.UTC(2099, 1, 2); h.overrides.claims = { exp: Math.floor(now / 1000) + 90 * 86400 }; await login(h); assert.equal((await read()).tower.state, "open"); assert.deepEqual(await claim(), [403, { error: "pass" }]);
  const next = (await call({ action: "tower-start", adult: true }))[1].pass; now += 9 * 60_000;
  // Tope general: con 1.996 repartidos ya no caben 5.
  sql.prepare("INSERT INTO research_credit_ledger VALUES ('torre:otra', 'otra', 1, '2099-02', 1996, 0, 'adjust', 'torre', 'z')").run();
  assert.equal((await read()).tower.state, "paused"); assert.deepEqual(await claim({ pass: next }), [409, { error: "paused" }]);
  sql.prepare("UPDATE research_credit_ledger SET delta = 1995 WHERE id = 'torre:otra'").run(); assert.deepEqual(await claim({ pass: next }), [200, { earned: 5 }]);
  assert.equal((await read()).wallet.available, 30);
  // Un pase de otra cuenta no sirve, y al cambiar de mes no se puede reusar uno ya cobrado.
  now = Date.UTC(2099, 1, 28, 23, 40); h.overrides.claims = { sub: "2002", exp: Math.floor(now / 1000) + 90 * 86400 }; await login(h); const theirs = (await call({ action: "tower-start", adult: true })); assert.equal(theirs[0], 409);
  sql.prepare("UPDATE research_credit_ledger SET delta = 0 WHERE id = 'torre:otra'").run(); const mine = (await call({ action: "tower-start", adult: true }))[1].pass; now += 9 * 60_000; assert.deepEqual(await claim({ pass: next }), [403, { error: "pass" }]);
  assert.equal((await claim({ pass: mine }))[0], 200); now += 30 * 60_000; assert.deepEqual(await claim({ pass: mine }), [409, { error: "pass" }]);
});

test("ruta educativa: 30 créditos una sola vez, solo adultos con cuenta, en homologación, y si falla no se cobra", async () => {
  const h = setup(), { env, researchAccount, sql } = h; await login(h); const site = "https://trabajo.arkez-invest-staging.pages.dev", pick = { country: "co", goal: "viaje", who: "kid", months: 24 };
  const call = async (body, { at = site, signed = true } = {}) => { const r = await researchAccount(new Request(at + "/api/research/cuenta", { method: "POST", headers: { Origin: at, "Content-Type": "application/json", ...(signed && { Cookie: cookie }) }, body: JSON.stringify({ action: "route-buy", adult: true, ...body }) }), env); return [r.status, await r.json()]; };
  const read = async (at = site) => (await researchAccount(new Request(at + "/api/research/cuenta", { headers: { Cookie: cookie } }), env)).json();
  assert.equal((await read(origin)).route, undefined); assert.deepEqual(await call(pick, { at: origin }), [404, { error: "closed" }]); assert.equal((await call(pick, { signed: false }))[0], 401);
  assert.deepEqual(await call({ ...pick, adult: false }), [403, { error: "adult" }]);
  for (const bad of [{ country: "xx" }, { goal: "otro" }, { who: "todos" }, { months: 7 }, { months: "24" }, { country: ["co"] }]) assert.deepEqual(await call({ ...pick, ...bad }), [422, { error: "choice" }]);
  // Con los 20 gratis no alcanza: ni cobro ni pedido.
  assert.deepEqual(await call(pick), [402, { error: "credits" }]); let me = await read(); assert.equal(me.wallet.available, 20); assert.deepEqual(me.route, { credits: 30, orders: [] });
  sql.prepare("INSERT INTO research_payments VALUES ('in_b', (SELECT account FROM research_leads LIMIT 1), 'basico', ?)").run(Date.now()); assert.equal((await read()).wallet.available, 220);
  // Si el pedido no se puede guardar, el cobro tampoco queda.
  sql.exec("CREATE TRIGGER roto BEFORE INSERT ON research_credit_orders BEGIN SELECT RAISE(ABORT, 'falla'); END"); await assert.rejects(call(pick)); sql.exec("DROP TRIGGER roto"); assert.equal((await read()).wallet.available, 220);
  assert.deepEqual(await call(pick), [200, { code: "co.viaje.kid.24", charged: 30 }]); assert.deepEqual(await call(pick), [200, { code: "co.viaje.kid.24", charged: 0 }]);
  me = await read(); assert.equal(me.wallet.available, 190); assert.deepEqual(me.route.orders.map((o) => o.code), ["co.viaje.kid.24"]); assert.equal(me.wallet.movements[0].item, "ruta");
  assert.deepEqual(await call({ ...pick, months: 36 }), [200, { code: "co.viaje.kid.36", charged: 30 }]); assert.equal((await read()).wallet.available, 160);
});

test("ruta educativa: el servidor ofrece lo mismo que la página, y toda combinación da un calendario con fuentes", async () => {
  const server = readFileSync(new URL("../scripts/research-credits.mjs", import.meta.url), "utf8"), path = "../app/prototipos/arkez-integrado/", data = await import(path + "family-routes-data.ts"), plan = await import(path + "family-route-plan.ts");
  const sold = vm.runInNewContext("(" + server.match(/const routeOrder = (\{[\s\S]*?\});/)[1] + ")"), list = (x) => [...x];
  assert.equal(sold.credits, data.routeCredits); assert.deepEqual(list(sold.countries), data.countries.map((c) => c.id)); assert.deepEqual(list(sold.goals), Object.keys(data.goalPlans)); assert.deepEqual(list(sold.who), data.audiences.map((a) => a.id)); assert.deepEqual(list(sold.months), [...plan.routeMonths]);
  for (const country of sold.countries) for (const goal of sold.goals) for (const who of sold.who) for (const months of sold.months) {
    const choice = { country, goal, who, months }, code = plan.routeCode(choice), made = plan.routePlan(choice); assert.deepEqual(plan.readRouteCode(code), choice); assert.ok(made, code); assert.equal(made.stops[0].from, 1); assert.equal(made.stops.at(-1).from, months);
    made.stops.forEach((s, i) => { assert.ok(s.from <= months && (!i || s.from >= made.stops[i - 1].from), code); if (s.step) { assert.ok(s.step.source.url.startsWith("https://") && s.step.source.date); assert.ok(data.guide[s.step.kind].risk <= plan.riskFor(months)); } });
  }
  for (const bad of ["", "co", "co.viaje.kid.7", "co.viaje.kid.24.x", "xx.viaje.kid.24", "co.toString.kid.24"]) assert.equal(plan.readRouteCode(bad), null, bad);
  assert.equal(plan.perMonth(1000, 100, 12), 75); assert.equal(plan.perMonth(100, 200, 12), 0);
});

test("premio de la torre: la página muestra las mismas reglas que cobra el servidor", async () => {
  const server = readFileSync(new URL("../scripts/research-credits.mjs", import.meta.url), "utf8"), page = await import("../app/prototipos/arkez-integrado/tower-reward-data.ts");
  const rule = (name) => Number(server.match(new RegExp("towerReward = \\{[^}]*" + name + ": (\\d+)"))[1]);
  assert.equal(rule("stars"), page.rewardStars); assert.equal(rule("credits"), page.rewardCredits); assert.equal(rule("top"), 54);
  const terms = readFileSync(new URL("../lib/content.ts", import.meta.url), "utf8").match(/Premio de La Torre del Ahorro", body: "([^"]+)"/)[1];
  assert.ok(terms.includes(`ganar ${rule("credits")} créditos`) && terms.includes(`${rule("stars")} de ${rule("top")} estrellas`) && terms.includes(`${rule("pool").toLocaleString("es-CO")} créditos`) && terms.includes("18 años"));
  const game = readFileSync(new URL("../app/prototipos/arkez-integrado/family-tower.tsx", import.meta.url), "utf8"); assert.doesNotMatch(game, /fetch\(/, "el juego no se conecta a nada");
});

test("los precios en créditos de la página coinciden con los que cobra el servidor", () => {
  const server = readFileSync(new URL("../scripts/research-credits.mjs", import.meta.url), "utf8");
  const page = readFileSync(new URL("../app/prototipos/arkez-integrado/plans-data.ts", import.meta.url), "utf8");
  const catalog = vm.runInNewContext(server + "\ncreditCatalog", {});
  const listed = [...page.matchAll(/\{ id: "(\w+)", item: "[^"]+", credits: (\d+)/g)].map(([, id, credits]) => [id, Number(credits)]);
  assert.deepEqual(Object.fromEntries(listed), Object.fromEntries(Object.entries(catalog).map(([id, { credits }]) => [id, credits])));
});

test("el backtesting del Radar descuenta 2 créditos en el servidor y exige cuenta y plan pagado", async () => {
  const h = setup();
  const { env, researchAccount, sql } = h;
  const run = async (authenticated = true, item = "backtest") => {
    const response = await researchAccount(accountPost({ action: "spend", item }, authenticated), env);
    return { status: response.status, body: await response.json() };
  };
  await login(h);
  assert.equal((await run(false)).status, 401);
  assert.equal((await run(true, "dd")).status, 422, "lo que requiere trabajo humano no se cobra por esta vía");
  assert.equal((await run()).status, 403, "el plan gratis no usa el laboratorio");
  const id = sql.prepare("SELECT account FROM research_leads").get().account;
  sql.prepare("INSERT INTO research_payments VALUES ('in_lab', ?, 'basico', ?)").run(id, Date.now());
  for (let i = 0; i < 3; i += 1) assert.deepEqual(await run(), { status: 200, body: { charged: 2, available: 218 - i * 2 } });
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM research_credit_ledger WHERE item = 'backtest'").get().n, 3);
});

test("el Radar completo solo se entrega a Básico o Plus vigentes; la página pública es la foto del mes anterior", async () => {
  const h = setup();
  const { env, researchRadarData, sql } = h;
  const get = (authenticated = true) => researchRadarData(new Request(origin + "/api/radar/datos", { headers: authenticated ? { Cookie: cookie } : {} }), env);
  await login(h);
  assert.equal((await get(false)).status, 401);
  assert.equal((await get()).status, 403, "cuenta gratis");
  const id = sql.prepare("SELECT account FROM research_leads").get().account;
  sql.prepare("INSERT INTO research_payments VALUES ('in_old', ?, 'basico', ?)").run(id, Date.now() - 40 * 86_400_000);
  assert.equal((await get()).status, 403, "un cobro de hace más de 31 días no abre");
  sql.prepare("INSERT INTO research_payments VALUES ('in_new', ?, 'basico', ?)").run(id, Date.now());
  const full = await get();
  assert.equal(full.status, 200);
  assert.equal(full.headers.get("Cache-Control"), "private, no-store");
  assert.deepEqual(await full.json(), { asOf: "2099-12-25", weeks: ["2099-12-25"], prices: { SPY: [1] }, levels: {}, tier: "basico" });

  const pub = JSON.parse(readFileSync(new URL("../app/prototipos/arkez-integrado/radar-data.json", import.meta.url), "utf8"));
  const whole = JSON.parse(readFileSync(new URL("../deployment/radar/radar-full.json", import.meta.url), "utf8"));
  assert.equal(pub.tier, "free");
  assert.ok(pub.asOf < whole.asOf.slice(0, 8) + "01", "la gratuita termina antes del mes de los datos completos");
  assert.ok(pub.weeks.length <= 97, "la gratuita no trae la historia completa");
  for (const series of Object.values(pub.prices)) assert.equal(series.length, pub.weeks.length);
});

test("el Radar se actualiza solo con la semana cerrada y la foto gratis cambia una vez al mes", async () => {
  const h = setup();
  const { env, radarBuild, radarFree, radarRefresh, radarCurrent, radarLastFriday, researchRadarData } = h;
  assert.equal(radarLastFriday(Date.parse("2027-01-08T23:00:00Z")), "2027-01-01", "el viernes todavía no cuenta");
  assert.equal(radarLastFriday(Date.parse("2027-01-09T00:30:00Z")), "2027-01-08");
  // Yahoo de mentira: 530 semanas que terminan en una semana aún abierta (lunes 11-ene-2027).
  const mondays = Array.from({ length: 531 }, (_, i) => Date.parse("2016-11-28T14:30:00Z") / 1000 + i * 7 * 86400);
  let calls = 0; let broken = false;
  const fetcher = async (url) => {
    calls += 1;
    if (broken) return new Response("no", { status: 429 });
    const close = mondays.map((_, i) => 100 + i);
    return Response.json({ chart: { result: [{ timestamp: mondays, indicators: { quote: [{ close }], adjclose: [{ adjclose: close }] } }] } });
  };
  const now = Date.parse("2027-01-12T10:00:00Z");
  const data = await radarBuild(fetcher, now);
  assert.equal(calls, 42);
  assert.equal(data.asOf, "2027-01-08", "la semana abierta se descarta");
  assert.equal(data.prices.BTC.length, data.weeks.length);
  assert.equal(radarFree(data).asOf, "2026-12-25", "gratis: último viernes de diciembre");
  assert.ok(radarFree(data).weeks.length <= 97);

  // Sin datos nuevos guardados se sirve lo publicado; pasado el viernes descarga sola una vez.
  calls = 0;
  const fresh = await radarCurrent(env, { now, fetcher });
  assert.equal(fresh.asOf, "2099-12-25", "lo publicado (más nuevo en la prueba) gana");
  assert.equal(calls, 0, "no descarga si lo publicado ya está al día");
  await assert.rejects(radarRefresh(env, { now, fetcher, force: true }), /radar-older/, "nunca reemplaza por datos más viejos");
  broken = true;
  await assert.rejects(radarRefresh(env, { now, fetcher, force: true }), /radar-SPY-429|radar-/);
  assert.equal(await radarRefresh(env, { now: now + 60_000, fetcher }), null, "tras un intento espera 3 horas");

  const pub = await researchRadarData(new Request(origin + "/api/radar/datos?nivel=gratis"), env, undefined, now);
  assert.equal(pub.status, 200, "la foto gratis es pública");
  assert.equal((await pub.json()).tier, "free");
});

test("con lo publicado atrasado, el Radar descarga la semana nueva, la guarda y la sirve", async () => {
  const h = setup({ published: "2026-12-18" });
  const { env, radarCurrent, radarRefresh } = h;
  const mondays = Array.from({ length: 531 }, (_, i) => Date.parse("2016-11-28T14:30:00Z") / 1000 + i * 7 * 86400);
  let calls = 0;
  const fetcher = async () => { calls += 1; const close = mondays.map((_, i) => 100 + i); return Response.json({ chart: { result: [{ timestamp: mondays, indicators: { quote: [{ close }], adjclose: [{ adjclose: close }] } }] } }); };
  const now = Date.parse("2027-01-12T10:00:00Z");
  const data = await radarCurrent(env, { now, fetcher });
  assert.equal(calls, 42, "descarga sola al ver que hay un viernes nuevo");
  assert.equal(data.asOf, "2027-01-08");
  calls = 0;
  assert.equal((await radarCurrent(env, { now: now + 3600_000, fetcher })).asOf, "2027-01-08", "lo guardado en D1 se sirve");
  assert.equal(calls, 0, "ya al día: no vuelve a descargar");
  assert.equal(await radarRefresh(env, { now, fetcher }), null);
});

test("el contador de Isa en Mi cuenta usa los mismos límites diarios que Isa", async () => {
  const { isaDailyTokens } = await import("../scripts/preview-isa.mjs");
  const source = readFileSync(new URL("../scripts/research-account.mjs", import.meta.url), "utf8");
  const limits = vm.runInNewContext("(" + source.match(/const researchIsaDailyTokens = (\{[^}]+\})/)[1].replaceAll("_", "") + ")");
  assert.equal(limits.free, isaDailyTokens.free);
  assert.equal(limits.member, isaDailyTokens.member);
});

test("los archivos que se adjuntan caben en el tope del correo", () => {
  const files = ["deployment/research/privado/guia-premium-arkez.pdf", "deployment/research/privado/guia-de-comparacion.pdf",
    "public/recursos/archivos/lectura-de-mercados.pdf", "public/recursos/archivos/laboratorio-financiero.xlsx", "public/recursos/archivos/bienvenida-a-arkez-research.pdf"];
  const root = new URL("../", import.meta.url);
  const sizes = files.map((file) => statSync(new URL(file, root)).size);
  for (const size of sizes) assert.ok(size > 0 && size <= 12_000_000, "archivo fuera del tope: " + size);
  assert.ok(sizes.reduce((a, b) => a + b, 0) * 4 / 3 < 40_000_000, "el correo supera el límite de Resend");
});

test("la Biblioteca del suscriptor solo descarga con el Plan Plus vigente", async () => {
  const h = setup();
  const { env, researchLibrary, sql } = h;
  const get = (query = "", authenticated = true) => researchLibrary(new Request(origin + "/api/research/biblioteca" + query,
    { headers: authenticated ? { Cookie: cookie } : {} }), env);
  assert.equal((await get("", false)).status, 401);
  await login(h);
  const locked = await (await get()).json();
  assert.equal(locked.open, false);
  assert.ok(locked.items.some(({ kind }) => kind === "radar") && locked.items.some(({ kind }) => kind === "guia"));
  assert.ok(locked.items.every((item) => !("file" in item)), "la lista no expone rutas internas");
  const radar = locked.items.find(({ kind }) => kind === "radar").id;
  assert.equal((await get("?archivo=" + radar)).status, 403);
  sql.prepare("INSERT INTO research_payments (checkout_session, account, plan, created_at) VALUES (?, ?, ?, ?)").run("in_b", "1001", "basico", Date.now());
  assert.equal((await get("?archivo=" + radar)).status, 403, "Básico no incluye la biblioteca");
  sql.prepare("INSERT INTO research_payments (checkout_session, account, plan, created_at) VALUES (?, ?, ?, ?)").run("in_p", "1001", "plus", Date.now() + 1);
  assert.equal((await (await get()).json()).open, true);
  const file = await get("?archivo=" + radar);
  assert.equal(file.status, 200);
  assert.equal(file.headers.get("Content-Type"), "application/pdf");
  assert.equal(file.headers.get("Cache-Control"), "private, no-store");
  assert.match(file.headers.get("Content-Disposition"), /^attachment; filename="radar-arkez-\d{4}-\d{2}\.pdf"$/);
  assert.equal((await get("?archivo=guia-premium-arkez")).status, 200);
  for (const bad of ["../guia-de-comparacion", "guia-de-comparacion", "biblioteca.json", "nada"]) assert.equal((await get("?archivo=" + encodeURIComponent(bad))).status, 404, bad);
  sql.prepare("UPDATE research_payments SET created_at = ? WHERE plan = 'plus'").run(Date.now() - 40 * 86_400_000);
  sql.prepare("DELETE FROM research_payments WHERE plan = 'basico'").run();
  assert.equal((await get("?archivo=" + radar)).status, 403, "con Plus vencido no hay descarga nueva");
});

test("cada archivo de la biblioteca existe y es un PDF privado", () => {
  const root = new URL("../", import.meta.url);
  const { items } = JSON.parse(readFileSync(new URL("deployment/research/privado/biblioteca.json", root), "utf8"));
  assert.ok(items.length >= 2);
  for (const item of items) {
    const bytes = readFileSync(new URL("deployment/research/privado/" + item.file, root));
    assert.equal(bytes.subarray(0, 5).toString(), "%PDF-", item.file);
    assert.ok(item.title && item.summary && item.date && item.edition, item.file);
  }
});

test("Plus anual: un cobro de USD 490, cuenta como Plus y libera 600 créditos por mes", async () => {
  const h = setup();
  const { env, researchAccount, researchPayment, researchLibrary, sql, sent } = h;
  await login(h);
  sent.length = 0;
  const { createHmac } = await import("node:crypto");
  const deliver = (event) => {
    const timestamp = Math.floor(Date.now() / 1000);
    const data = JSON.stringify(event);
    const signature = createHmac("sha256", stripeSecret).update(timestamp + "." + data).digest("hex");
    return researchPayment(new Request(origin + "/api/research/pago", { method: "POST", headers: { "Stripe-Signature": `t=${timestamp},v1=${signature}` }, body: data }), env);
  };
  const invoice = (id, reference, amount, cycle) => ({ type: "invoice.paid", livemode: false, data: { object: {
    id, livemode: false, status: "paid", currency: "usd", amount_paid: amount, billing_reason: "subscription_create",
    parent: { subscription_details: { metadata: { arkez_reference: reference, ...(cycle && { arkez_cycle: cycle }) } } } } } });
  const account = async () => (await researchAccount(new Request(origin + "/api/research/cuenta", { headers: { Cookie: cookie } }), env)).json();

  const checkout = await researchAccount(accountPost({ action: "checkout", plan: "anual" }, true), env);
  assert.equal(checkout.status, 200);
  const { reference, plan } = sql.prepare("SELECT reference, plan FROM research_checkout_refs").get();
  assert.equal(plan, "plus", "en D1 la referencia anual se guarda como Plus");
  // Sin la marca anual, un cobro de 490 no coincide con Plus mensual y se ignora.
  await deliver(invoice("in_x", reference, 49000));
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM research_payments").get().n, 0);
  await deliver(invoice("in_y1", reference, 49000, "anual"));
  await deliver(invoice("in_y1", reference, 49000, "anual"));
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM research_payments WHERE plan = 'plus'").get().n, 12);
  assert.equal(sent.length, 1, "el Taller y la Guía se envían una sola vez");
  let now = await account();
  assert.equal(now.wallet.available, 20 + 600, "solo el primer mes suma hoy");
  assert.equal(now.payments.length, 1, "los meses futuros no aparecen en el historial");
  assert.equal((await (await researchLibrary(new Request(origin + "/api/research/biblioteca", { headers: { Cookie: cookie } }), env)).json()).open, true);
  // Un mes después llegan otros 600.
  sql.prepare("UPDATE research_payments SET created_at = created_at - ? ").run(30 * 86_400_000);
  now = await account();
  assert.equal(now.wallet.available, 20 + 1200);
  assert.equal(now.payments.length, 2);
});

test("Mi política: exige cuenta y consentimiento, valida sin montos, gratis guarda 1 versión y con plan el historial", async () => {
  const h = setup();
  const { env, researchPolicy, sql } = h;
  const call = (method, body, authenticated = true) => researchPolicy(new Request(origin + "/api/research/politica", { method,
    headers: { Origin: origin, "Content-Type": "application/json", ...(authenticated && { Cookie: cookie }) }, ...(body && { body: JSON.stringify(body) }) }), env);
  const policy = { goal: "retiro", goalNote: "Vivir de rentas", years: 20, cushionMonths: 6, contributionPct: 15, corePct: 80,
    maxStockPct: 5, rebalance: "umbral", thresholdPct: 5, drawdown: "mantener", drawdownNote: "Sigo aportando el día 5" };
  assert.equal((await call("GET", null, false)).status, 401);
  await login(h);
  assert.deepEqual(await (await call("GET")).json(), { versions: [], history: false, canEdit: true });
  assert.equal((await call("POST", { policy })).status, 422, "sin consentimiento no se guarda");
  for (const bad of [{ years: 0 }, { corePct: 120 }, { goal: "casino" }, { maxStockPct: 2.5 }, { drawdownNote: "x".repeat(201) }, { years: "20" }])
    assert.equal((await call("POST", { consent: true, policy: { ...policy, ...bad } })).status, 422, JSON.stringify(bad));
  const saved = await (await call("POST", { consent: true, policy: { ...policy, monto: 50000, cuenta: "123" } })).json();
  assert.equal(saved.versions.length, 1);
  assert.equal("monto" in saved.versions[0].policy || "cuenta" in saved.versions[0].policy, false, "lo que no está en la lista no se guarda");
  await call("POST", { consent: true, policy: { ...policy, corePct: 70 } });
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM research_policies").get().n, 1, "gratis reemplaza la versión");
  sql.prepare("INSERT INTO research_payments (checkout_session, account, plan, created_at) VALUES (?, ?, ?, ?)").run("in_p", "1001", "basico", Date.now());
  await call("POST", { consent: true, policy: { ...policy, corePct: 60 } });
  await call("POST", { consent: true, policy: { ...policy, corePct: 65 } });
  const withPlan = await (await call("GET")).json();
  assert.equal(withPlan.history, true);
  assert.deepEqual(withPlan.versions.map(({ policy: p }) => p.corePct).sort(), [60, 65, 70]);
  // Plan vencido con historial: se lee y se puede borrar, pero no editar.
  sql.prepare("UPDATE research_payments SET created_at = ?").run(Date.now() - 40 * 86_400_000);
  const lapsed = await (await call("GET")).json();
  assert.equal(lapsed.canEdit, false);
  assert.equal(lapsed.versions.length, 3);
  assert.equal((await call("POST", { consent: true, policy })).status, 403);
  const other = await researchPolicy(new Request(origin + "/api/research/politica", { method: "DELETE", headers: { Origin: "https://otro.example", Cookie: cookie } }), env);
  assert.equal(other.status, 403);
  assert.deepEqual(await (await call("DELETE")).json(), { versions: [], history: false, canEdit: true });
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM research_policies").get().n, 0);
});
