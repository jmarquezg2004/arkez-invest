import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import vm from "node:vm";

const origin = "https://staging.example";
const stripeSecret = "test_webhook_secret";
function setup() {
  const sql = new DatabaseSync(":memory:");
  for (const file of ["0001.sql", "0002.sql"]) sql.exec(readFileSync(new URL("../deployment/research/" + file, import.meta.url), "utf8"));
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
      return Promise.all(statements.map((statement) => /^SELECT /.test(statement.query) ? statement.all() : statement.run()));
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
        assert.equal(options.body.get("line_items[0][price]"), "price_guide");
        return Response.json({ livemode: false, id: "cs_test_123", currency: "usd", amount_total: 500,
          url: "https://checkout.stripe.com/c/pay/cs_test_123", invoice_creation: { enabled: true } });
      }
      if (url.endsWith("/v1/invoices/in_test")) {
        return Response.json({ livemode: false, status: "paid", currency: "usd", amount_paid: 500, hosted_invoice_url: "https://invoice.stripe.com/i/test" });
      }
      if (url === "https://api.resend.com/emails") {
        sent.push({ ...JSON.parse(options.body), key: options.headers["Idempotency-Key"] });
        return Response.json({ id: "delivery-test" });
      }
      if (url.endsWith("/otp")) return Response.json({});
      if (url.endsWith("/verify")) return Response.json({ access_token: "test.session.token", expires_in: 3600 });
      assert.equal(options.headers.Authorization, "Bearer test.session.token");
      return Response.json({ id: "account-1", email: "user@example.com" });
    },
  };
  const handlers = vm.runInNewContext(readFileSync(new URL("../scripts/research-account.mjs", import.meta.url), "utf8") +
    "\n" + readFileSync(new URL("../scripts/research-delivery.mjs", import.meta.url), "utf8") +
    "\n({ researchAccount, researchPayment, researchStoryAccess })", sandbox);
  return { sql, sent, ...handlers, env: {
    RESEARCH_DB: db, ARKEZ_AUTH_URL: "https://test.supabase.co", ARKEZ_AUTH_KEY: "test",
    ARKEZ_STRIPE_GUIDE_TEST_PRICE: "price_guide", ARKEZ_STRIPE_TEST_KEY: "sk_test_abc123",
    ARKEZ_RESEND_KEY: "mail-test", ARKEZ_DELIVERY_FROM: "research@example.com",
    ASSETS: { fetch: async (request) => {
      assert.match(request.url, /(?:primeros-pasos-para-invertir|bienvenida-a-arkez-research)\.pdf$/);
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

  const lookup = (ticker, status, authenticated = true) => researchStoryAccess(new Request(origin + "/api/mercados/historia?ticker=" + ticker,
    { headers: authenticated ? { Cookie: cookie } : {} }), env, {}, () => Response.json({}, { status }));
  assert.equal((await lookup("MU", 200, false)).status, 401);
  assert.equal((await lookup("NVDA", 429)).status, 429);
  assert.equal((await lookup("MU", 200)).status, 200);
  assert.equal((await lookup("MU", 200)).headers.get("Cache-Control"), "private, no-store");
  assert.equal((await lookup("V", 200)).status, 402);
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM research_claims WHERE expires IS NULL").get().n, 1);
  const account = await researchAccount(new Request(origin + "/api/research/cuenta", { headers: { Cookie: cookie } }), env);
  assert.deepEqual(await account.json(), { email: "user@example.com", stories: ["MU"], payments: [], remaining: 0 });
});

test("un pago de prueba genera factura y envía el material una sola vez al correo verificado", async () => {
  const { env, researchAccount, researchPayment, sql, sent } = setup();
  const checkout = await researchAccount(accountPost({ action: "checkout", plan: "guia" }, true), env);
  assert.equal((await checkout.json()).checkout, "https://checkout.stripe.com/c/pay/cs_test_123");
  const { reference } = sql.prepare("SELECT reference FROM research_checkout_refs").get();
  assert.ok(reference);
  const timestamp = Math.floor(Date.now() / 1000);
  const data = JSON.stringify({
    type: "checkout.session.completed", livemode: false,
    data: { object: { id: "cs_test_123", livemode: false, mode: "payment", payment_status: "paid", currency: "usd",
      created: timestamp, amount_total: 500, invoice: "in_test", customer_details: { email: "untrusted@example.com" }, client_reference_id: reference } },
  });
  const { createHmac } = await import("node:crypto");
  const signature = createHmac("sha256", stripeSecret).update(timestamp + "." + data).digest("hex");
  const post = (hash) => researchPayment(new Request(origin + "/api/research/pago", {
    method: "POST", headers: { "Stripe-Signature": `t=${timestamp},v1=${hash}` }, body: data,
  }), env);
  assert.equal((await post("0".repeat(64))).status, 400);
  assert.equal((await post(signature)).status, 200);
  assert.equal((await post(signature)).status, 200);
  assert.deepEqual({ ...sql.prepare("SELECT account, plan FROM research_payments").get() }, { account: "account-1", plan: "guia" });
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM research_payments").get().n, 1);
  assert.equal(sent.length, 1);
  assert.deepEqual(sent[0].to, ["user@example.com"]);
  assert.deepEqual(sent[0].attachments.map(({ filename }) => filename), ["primeros-pasos-para-invertir.pdf", "bienvenida-a-arkez-research.pdf"]);
  assert.ok(sent[0].text.includes(origin + "/prototipos/arkez-integrado/research/cuenta/"));
  assert.match(sent[0].text, /https:\/\/invoice\.stripe\.com\/i\/test/);
  assert.equal(sent[0].key, "research-order/cs_test_123");
  assert.equal(sql.prepare("SELECT email_id FROM research_deliveries").get().email_id, "delivery-test");
});
