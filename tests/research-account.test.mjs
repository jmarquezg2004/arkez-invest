import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import vm from "node:vm";

const origin = "https://staging.example";
const stripeSecret = "test_webhook_secret";
function setup() {
  const sql = new DatabaseSync(":memory:");
  for (const file of ["0001.sql", "0002.sql", "0003.sql"]) sql.exec(readFileSync(new URL("../deployment/research/" + file, import.meta.url), "utf8"));
  const sent = [];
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
    Response, Request, Headers, URL, URLSearchParams, TextEncoder, TextDecoder, AbortSignal, crypto, btoa,
    normalizeSecSymbol: (value) => value.trim().toUpperCase().replaceAll(".", "-"),
    async fetch(url, options) {
      if (url.endsWith("/v1/customers")) {
        assert.equal(options.body.get("email"), "user@example.com");
        return Response.json({ livemode: false, id: "cus_test", email: "user@example.com" });
      }
      if (url.endsWith("/v1/checkout/sessions")) {
        assert.equal(options.body.get("invoice_creation[enabled]"), "true");
        assert.equal(options.body.get("customer"), "cus_test");
        assert.equal(options.body.get("success_url"), origin + "/prototipos/arkez-integrado/research/cuenta/?pedido=stripe");
        assert.equal(options.body.get("line_items[0][price]"), "price_product");
        return Response.json({ livemode: false, id: "cs_test_123", currency: "usd", amount_total: 4900,
          url: "https://checkout.stripe.com/c/pay/cs_test_123", invoice_creation: { enabled: true } });
      }
      if (url.endsWith("/v1/invoices/in_test")) {
        return Response.json({ livemode: false, status: "paid", currency: "usd", amount_paid: 4900, hosted_invoice_url: "https://invoice.stripe.com/i/test" });
      }
      if (url === "https://api.resend.com/emails") {
        sent.push({ ...JSON.parse(options.body), key: options.headers["Idempotency-Key"] });
        return Response.json({ id: "delivery-test" });
      }
      if (url.endsWith("/otp")) return Response.json({});
      if (url.endsWith("/verify")) return Response.json({ access_token: "test.session.token", expires_in: 3600, user: { id: "account-1", email: "user@example.com" } });
      assert.equal(options.headers.Authorization, "Bearer test.session.token");
      return Response.json({ id: "account-1", email: "user@example.com" });
    },
  };
  const handlers = vm.runInNewContext(readFileSync(new URL("../scripts/research-account.mjs", import.meta.url), "utf8") +
    "\n" + readFileSync(new URL("../scripts/research-delivery.mjs", import.meta.url), "utf8") +
    "\n" + readFileSync(new URL("../scripts/research-consult.mjs", import.meta.url), "utf8") +
    "\n({ researchAccount, researchPayment, researchStoryAccess, researchConsult })", sandbox);
  return { sql, sent, ...handlers, env: {
    RESEARCH_DB: db, ARKEZ_AUTH_URL: "https://test.supabase.co", ARKEZ_AUTH_KEY: "test",
    ARKEZ_STRIPE_PRODUCT_TEST_PRICE: "price_product", ARKEZ_CONSULT_NOTIFY_TO: "equipo@example.com", ARKEZ_STRIPE_TEST_KEY: "sk_test_abc123",
    ARKEZ_RESEND_KEY: "mail-test", ARKEZ_DELIVERY_FROM: "research@example.com",
    ASSETS: { fetch: async (request) => {
      assert.match(request.url, /\/recursos\/(?:privado\/(?:guia-premium-arkez|guia-de-comparacion)\.pdf|archivos\/(?:lectura-de-mercados\.pdf|laboratorio-financiero\.xlsx|bienvenida-a-arkez-research\.pdf))$/);
      return new Response("%PDF-1.7");
    } },
    ARKEZ_STRIPE_TEST_WEBHOOK_SECRET: stripeSecret,
  } };
}

const cookie = "__Host-arkez_research=test.session.token";
function accountPost(body, authenticated = false) {
  return new Request(origin + "/api/research/cuenta", {
    method: "POST", headers: { Origin: origin, "Content-Type": "application/json", ...(authenticated && { Cookie: cookie }) },
    body: JSON.stringify(body),
  });
}

test("verifica el correo y conserva la consulta gratuita ante fallos o relecturas", async () => {
  const { env, researchAccount, researchStoryAccess, sql } = setup();
  const start = await researchAccount(accountPost({ action: "start", email: "user@example.com" }), env);
  assert.equal(start.status, 200);
  const verification = await researchAccount(accountPost({ action: "verify", email: "user@example.com", code: "123456" }), env);
  assert.match(verification.headers.get("Set-Cookie"), /Secure; HttpOnly/);
  assert.deepEqual(await verification.json(), { guideSent: true });
  assert.equal((await researchAccount(accountPost({ action: "verify", email: "user@example.com", code: "123456" }), env)).status, 200);

  const lookup = (ticker, status, authenticated = true) => researchStoryAccess(new Request(origin + "/api/mercados/historia?ticker=" + ticker,
    { headers: authenticated ? { Cookie: cookie } : {} }), env, {}, () => Response.json({}, { status }));
  assert.equal((await lookup("MU", 200, false)).status, 401);
  assert.equal((await lookup("NVDA", 429)).status, 429);
  assert.equal((await lookup("MU", 200)).status, 200);
  assert.equal((await lookup("MU", 200)).headers.get("Cache-Control"), "private, no-store");
  assert.equal((await lookup("V", 200)).status, 402);
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM research_claims WHERE expires IS NULL").get().n, 1);
  const account = await researchAccount(new Request(origin + "/api/research/cuenta", { headers: { Cookie: cookie } }), env);
  assert.deepEqual(await account.json(), { email: "user@example.com", stories: ["MU"], payments: [], remaining: 0, guideSent: true, marketingConsent: false });
});

test("un pago de prueba genera factura y envía el material una sola vez al correo verificado", async () => {
  const { env, researchAccount, researchPayment, sql, sent } = setup();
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
  assert.deepEqual({ ...sql.prepare("SELECT account, plan FROM research_payments").get() }, { account: "account-1", plan: "taller" });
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
  const { env, researchAccount, sql, sent } = setup();
  const verify = (extra = {}) => researchAccount(accountPost({ action: "verify", email: "user@example.com", code: "123456", ...extra }), env);
  assert.equal((await verify()).status, 200);
  assert.equal((await verify()).status, 200);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].key, "research-guide/account-1");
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

test("sin Resend la verificación funciona y el lead queda guardado", async () => {
  const { env, researchAccount, sql, sent } = setup();
  delete env.ARKEZ_RESEND_KEY;
  const response = await researchAccount(accountPost({ action: "verify", email: "user@example.com", code: "123456" }), env);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { guideSent: false });
  assert.equal(sent.length, 0);
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM research_leads WHERE guide_sent_at IS NULL").get().n, 1);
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
