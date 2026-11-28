const researchDeliveryGuide = "bienvenida-a-arkez-research.pdf";
const researchProducts = {
  guia: { title: "Guía de comparación", priceVariable: "ARKEZ_STRIPE_GUIDE_TEST_PRICE", amount: 500,
    files: ["primeros-pasos-para-invertir.pdf"] },
  taller: { title: "Taller autoguiado", priceVariable: "ARKEZ_STRIPE_WORKSHOP_TEST_PRICE", amount: 1000,
    files: ["lectura-de-mercados.pdf", "laboratorio-financiero.xlsx"] },
};

function researchStripeConfigured(env) {
  return /^(?:sk|rk)_test_[A-Za-z0-9]+$/.test(env.ARKEZ_STRIPE_TEST_KEY ?? "")
    && Boolean(env.ARKEZ_STRIPE_TEST_WEBHOOK_SECRET && env.ARKEZ_RESEND_KEY && env.ARKEZ_DELIVERY_FROM);
}

async function researchStripe(env, path, fields, idempotencyKey) {
  const response = await fetch("https://api.stripe.com/v1/" + path, {
    method: fields ? "POST" : "GET", redirect: "error", signal: AbortSignal.timeout(10_000),
    headers: {
      Authorization: "Bearer " + env.ARKEZ_STRIPE_TEST_KEY,
      ...(fields && { "Content-Type": "application/x-www-form-urlencoded" }),
      ...(idempotencyKey && { "Idempotency-Key": idempotencyKey }),
    },
    body: fields ? new URLSearchParams(fields) : undefined,
  });
  if (!response.ok) throw new Error("Stripe request failed");
  const result = await response.json();
  if (result.livemode !== false) throw new Error("Unexpected Stripe environment");
  return result;
}

async function researchCreateCheckout(request, env, user, plan) {
  const product = researchProducts[plan];
  if (!Object.hasOwn(researchProducts, plan) || !/^price_[A-Za-z0-9]+$/.test(env[product.priceVariable] ?? "") || !researchStripeConfigured(env)) {
    return researchReply(503, { error: "checkout-unavailable" });
  }
  const origin = new URL(request.url).origin;
  const reference = crypto.randomUUID();
  const customer = await researchStripe(env, "customers", { email: user.email }, "research-customer-" + reference);
  if (!/^cus_[A-Za-z0-9]+$/.test(customer.id ?? "") || customer.email !== user.email) throw new Error("Unexpected Stripe customer");
  const returnUrl = origin + "/prototipos/arkez-integrado/research/cuenta/?pedido=stripe";
  const session = await researchStripe(env, "checkout/sessions", {
    mode: "payment",
    customer: customer.id,
    "line_items[0][price]": env[product.priceVariable],
    "line_items[0][quantity]": "1",
    "invoice_creation[enabled]": "true",
    client_reference_id: reference,
    success_url: returnUrl,
    cancel_url: origin + "/prototipos/arkez-integrado/research/pedido/?plan=" + plan,
  }, "research-checkout-" + reference);
  const url = URL.parse(session.url ?? "");
  if (session.currency !== "usd" || session.amount_total !== product.amount || session.invoice_creation?.enabled !== true
    || !/^cs_test_[A-Za-z0-9]+$/.test(session.id ?? "") || url?.origin !== "https://checkout.stripe.com" || !url.pathname.startsWith("/c/pay/cs_test_")) {
    throw new Error("Unexpected Stripe checkout");
  }
  await env.RESEARCH_DB.prepare(`INSERT INTO research_checkout_refs
    (reference, account, plan, expires, email, checkout_session) VALUES (?, ?, ?, ?, ?, ?)`)
    .bind(reference, user.id, plan, Date.now() + 24 * 3600_000, user.email, session.id).run();
  return researchReply(200, { checkout: url.href });
}

async function researchDeliverOrder(request, env, session, ref, product) {
  if (!researchStripeConfigured(env) || !env.ASSETS?.fetch) return researchReply(503, { error: "delivery-unavailable" });
  const db = env.RESEARCH_DB;
  let delivery = await db.prepare("SELECT invoice_url, first_attempt, sent_at FROM research_deliveries WHERE checkout_session = ?").bind(session.id).first();
  if (delivery?.sent_at) return researchReply(200, { received: true });
  if (!delivery) {
    const current = typeof session.invoice === "string" ? session
      : await researchStripe(env, "checkout/sessions/" + session.id);
    if (!/^in_[A-Za-z0-9]+$/.test(current.invoice ?? "")) return researchReply(503, { error: "invoice-pending" });
    const invoice = await researchStripe(env, "invoices/" + current.invoice);
    const invoiceUrl = URL.parse(invoice.hosted_invoice_url ?? "");
    if (invoice.status !== "paid" || invoice.currency !== "usd" || invoice.amount_paid !== product.amount
      || invoiceUrl?.origin !== "https://invoice.stripe.com") return researchReply(503, { error: "invoice-pending" });
    await db.prepare("INSERT OR IGNORE INTO research_deliveries (checkout_session, invoice_url, first_attempt) VALUES (?, ?, ?)")
      .bind(session.id, invoiceUrl.href, Date.now()).run();
    delivery = await db.prepare("SELECT invoice_url, first_attempt, sent_at FROM research_deliveries WHERE checkout_session = ?").bind(session.id).first();
    if (delivery.sent_at) return researchReply(200, { received: true });
  }
  // Resend guarantees idempotency for 24 hours. Avoid an automatic duplicate after that window.
  if (Date.now() - delivery.first_attempt >= 23 * 3600_000) return researchReply(503, { error: "delivery-review" });
  const origin = new URL(request.url).origin;
  const attachments = await Promise.all([...product.files, researchDeliveryGuide].map(async (filename) => {
    const file = await env.ASSETS.fetch(new Request(origin + "/recursos/archivos/" + filename));
    if (!file.ok) throw new Error("Research attachment unavailable");
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!bytes.length || bytes.length > 2_000_000) throw new Error("Unexpected research attachment");
    let binary = "";
    for (let i = 0; i < bytes.length; i += 4096) binary += String.fromCharCode(...bytes.subarray(i, i + 4096));
    return { filename, content: btoa(binary) };
  }));
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(10_000),
    headers: { Authorization: "Bearer " + env.ARKEZ_RESEND_KEY, "Content-Type": "application/json", "Idempotency-Key": "research-order/" + session.id },
    body: JSON.stringify({
      from: env.ARKEZ_DELIVERY_FROM, to: [ref.email],
      subject: "Pedido de prueba de Arkez Research · " + product.title,
      text: `Adjuntamos el material de tu pedido de prueba. Puedes ver o descargar tu factura de prueba en ${delivery.invoice_url}\n\nTu consulta adicional está disponible en Mi cuenta. Entra con el mismo correo del pedido: ${origin}/prototipos/arkez-integrado/research/cuenta/\n\nLa guía de bienvenida explica cómo empezar con el material adjunto.\nArkez Research`,
      attachments,
    }),
  });
  if (!response.ok) return researchReply(503, { error: "delivery-retry" });
  const { id } = await response.json();
  if (typeof id !== "string" || !id) return researchReply(503, { error: "delivery-retry" });
  await db.prepare("UPDATE research_deliveries SET sent_at = ?, email_id = ? WHERE checkout_session = ? AND sent_at IS NULL")
    .bind(Date.now(), id, session.id).run();
  return researchReply(200, { received: true });
}
