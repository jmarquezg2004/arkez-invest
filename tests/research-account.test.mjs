import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import vm from "node:vm";

const origin = "https://staging.example";
const stripeSecret = "test_webhook_secret";
function setup() {
  const sql = new DatabaseSync(":memory:");
  sql.exec(readFileSync(new URL("../deployment/research/0001.sql", import.meta.url), "utf8"));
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
    Response, Headers, URL, TextEncoder, TextDecoder, AbortSignal, crypto,
    normalizeSecSymbol: (value) => value.trim().toUpperCase().replaceAll(".", "-"),
    async fetch(url, options) {
      if (url.endsWith("/otp")) return Response.json({});
      if (url.endsWith("/verify")) return Response.json({ access_token: "test.session.token", expires_in: 3600 });
      assert.equal(options.headers.Authorization, "Bearer test.session.token");
      return Response.json({ id: "account-1", email: "user@example.com" });
    },
  };
  const handlers = vm.runInNewContext(readFileSync(new URL("../scripts/research-account.mjs", import.meta.url), "utf8") +
    "\n({ researchAccount, researchPayment, researchStoryAccess })", sandbox);
  return { sql, ...handlers, env: {
    RESEARCH_DB: db, ARKEZ_AUTH_URL: "https://test.supabase.co", ARKEZ_AUTH_KEY: "test",
    ARKEZ_STRIPE_GUIDE_TEST_URL: "https://buy.stripe.com/test_123", ARKEZ_STRIPE_GUIDE_TEST_LINK: "plink_test",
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

test("un pago de prueba con firma válida se acredita una sola vez a la cuenta", async () => {
  const { env, researchAccount, researchPayment, sql } = setup();
  const checkout = await researchAccount(accountPost({ action: "checkout", plan: "guia" }, true), env);
  const reference = new URL((await checkout.json()).checkout).searchParams.get("client_reference_id");
  assert.ok(reference);
  const timestamp = Math.floor(Date.now() / 1000);
  const data = JSON.stringify({
    type: "checkout.session.completed", livemode: false,
    data: { object: { id: "cs_test_123", livemode: false, mode: "payment", payment_status: "paid", currency: "usd",
      created: timestamp, amount_total: 500, payment_link: "plink_test", client_reference_id: reference } },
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
});
