const researchDeliveryGuide = "bienvenida-a-arkez-research.pdf";
const researchNotice = "Contenido educativo; no constituye asesoría de inversión personalizada.";
const researchFreeGuide = { title: "Guía de comparación", files: ["guia-de-comparacion.pdf"] };
// Único producto de pago. El id "taller" se conserva por compatibilidad con la restricción de D1.
const researchTallerFiles = ["guia-premium-arkez.pdf", "lectura-de-mercados.pdf", "laboratorio-financiero.xlsx"];
const researchProducts = {
  taller: { title: "Taller Arkez + Guía Premium", priceVariable: "ARKEZ_STRIPE_PRODUCT_TEST_PRICE", amount: 4900, files: researchTallerFiles },
  // Suscripciones mensuales: cada factura pagada (invoice.paid) suma los créditos del mes.
  basico: { title: "Plan Básico", priceVariable: "ARKEZ_STRIPE_BASICO_TEST_PRICE", amount: 2000, subscription: true, files: [] },
  plus: { title: "Plan Plus", priceVariable: "ARKEZ_STRIPE_PLUS_TEST_PRICE", amount: 4900, subscription: true, files: researchTallerFiles },
  // Plus anual: un cobro de USD 490 al año. En D1 cuenta como Plus y los 600 créditos se liberan uno por mes (12 filas en research_payments).
  anual: { title: "Plan Plus anual", priceVariable: "ARKEZ_STRIPE_PLUS_ANUAL_TEST_PRICE", amount: 49000, subscription: true, files: researchTallerFiles,
    storedAs: "plus", months: 12 },
};

function researchMailConfigured(env) {
  return Boolean(env.ARKEZ_RESEND_KEY && env.ARKEZ_DELIVERY_FROM);
}

// Paid files are copied only into the staging bundle and the worker refuses public requests to them.
const researchPrivatePrefix = "/recursos/privado/";
const researchAttachmentMaxBytes = 12_000_000;
const researchPrivateFiles = new Set(["guia-premium-arkez.pdf", "guia-de-comparacion.pdf"]);
async function researchAttachments(request, env, files) {
  const origin = new URL(request.url).origin;
  return Promise.all(files.map(async (filename) => {
    const folder = researchPrivateFiles.has(filename) ? researchPrivatePrefix : "/recursos/archivos/";
    const file = await env.ASSETS.fetch(new Request(origin + folder + filename));
    if (!file.ok) throw new Error("Research attachment unavailable");
    const bytes = new Uint8Array(await file.arrayBuffer());
    // La Guía Premium pesa ~9 MB; el tope deja margen y mantiene el correo bajo el límite de Resend (40 MB tras base64).
    if (!bytes.length || bytes.length > researchAttachmentMaxBytes) throw new Error("Unexpected research attachment");
    let binary = "";
    for (let i = 0; i < bytes.length; i += 4096) binary += String.fromCharCode(...bytes.subarray(i, i + 4096));
    return { filename, content: btoa(binary) };
  }));
}

async function researchSendMail(env, idempotencyKey, message) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST", redirect: "manual", signal: AbortSignal.timeout(10_000),
    headers: { Authorization: "Bearer " + env.ARKEZ_RESEND_KEY, "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
    body: JSON.stringify({ from: env.ARKEZ_DELIVERY_FROM, ...message }),
  });
  if (!response.ok) return null;
  const { id } = await response.json();
  return typeof id === "string" && id ? id : null;
}

function researchStripeConfigured(env) {
  // El cobro no depende del correo: Básico no envía archivos. Lo que se entrega por correo exige además Resend.
  return /^(?:sk|rk)_test_[A-Za-z0-9]+$/.test(env.ARKEZ_STRIPE_TEST_KEY ?? "")
    && Boolean(env.ARKEZ_STRIPE_TEST_WEBHOOK_SECRET);
}

async function researchStripe(env, path, fields, idempotencyKey) {
  const response = await fetch("https://api.stripe.com/v1/" + path, {
    method: fields ? "POST" : "GET", redirect: "manual", signal: AbortSignal.timeout(10_000),
    headers: {
      Authorization: "Bearer " + env.ARKEZ_STRIPE_TEST_KEY,
      ...(fields && { "Content-Type": "application/x-www-form-urlencoded" }),
      ...(idempotencyKey && { "Idempotency-Key": idempotencyKey }),
    },
    body: fields ? new URLSearchParams(fields) : undefined,
  });
  if (!response.ok) {
    // Código de diagnóstico sin secretos: recurso, estado HTTP y código de error de Stripe (p. ej. stripe-customers-401-api_key_invalid).
    const code = await response.json().then((body) => String(body?.error?.code ?? body?.error?.type ?? "error"), () => "error");
    throw Object.assign(new Error("Stripe request failed"), { arkez: `stripe-${path.split("/")[0]}-${response.status}-${code.replace(/[^a-z0-9_]/gi, "").slice(0, 40)}` });
  }
  const result = await response.json();
  if (result.livemode !== false) throw Object.assign(new Error("Unexpected Stripe environment"), { arkez: "check-livemode" });
  return result;
}

async function researchCreateCheckout(request, env, user, requested) {
  const plan = requested ?? "taller";
  const product = researchProducts[plan];
  // Cada causa tiene su código para diagnosticar desde la página sin revelar valores.
  const missing = !Object.hasOwn(researchProducts, plan) ? "plan"
    : !/^(?:sk|rk)_test_[A-Za-z0-9]+$/.test(env.ARKEZ_STRIPE_TEST_KEY ?? "") ? "config-key"
    : !env.ARKEZ_STRIPE_TEST_WEBHOOK_SECRET ? "config-webhook"
    : !/^price_[A-Za-z0-9]+$/.test(env[product.priceVariable] ?? "") ? "config-price"
    // Un pago único con archivos solo tiene sentido si se pueden entregar. En Plus los créditos llegan igual y los archivos se reintentan.
    : !product.subscription && product.files.length && !researchMailConfigured(env) ? "config-mail" : "";
  if (missing) return researchReply(503, { error: "checkout-unavailable", detail: missing });
  try {
    return await researchOpenCheckout(request, env, user, plan, product);
  } catch (error) {
    return researchReply(502, { error: "checkout-failed", detail: error?.arkez ?? "stripe-unexpected" });
  }
}

async function researchOpenCheckout(request, env, user, plan, product) {
  const origin = new URL(request.url).origin;
  const reference = crypto.randomUUID();
  const customer = await researchStripe(env, "customers", { email: user.email }, "research-customer-" + reference);
  if (!/^cus_[A-Za-z0-9]+$/.test(customer.id ?? "") || customer.email !== user.email) throw Object.assign(new Error("Unexpected Stripe customer"), { arkez: "check-customer" });
  const returnUrl = origin + "/prototipos/arkez-integrado/research/cuenta/?pedido=stripe";
  const session = await researchStripe(env, "checkout/sessions", {
    mode: product.subscription ? "subscription" : "payment",
    customer: customer.id,
    "line_items[0][price]": env[product.priceVariable],
    "line_items[0][quantity]": "1",
    // Las suscripciones ya generan factura; la referencia viaja en la suscripción para reconocer cada cobro mensual.
    ...(product.subscription ? { "subscription_data[metadata][arkez_reference]": reference } : { "invoice_creation[enabled]": "true" }),
    ...(product.months && { "subscription_data[metadata][arkez_cycle]": plan }),
    client_reference_id: reference,
    success_url: returnUrl,
    cancel_url: origin + "/prototipos/arkez-integrado/research/pedido/?plan=" + plan,
  }, "research-checkout-" + reference);
  const url = URL.parse(session.url ?? "");
  const failed = session.currency !== "usd" ? "check-currency" : session.amount_total !== product.amount ? "check-amount"
    : session.mode !== (product.subscription ? "subscription" : "payment") ? "check-mode"
    : !product.subscription && session.invoice_creation?.enabled !== true ? "check-invoice"
    : !/^cs_test_[A-Za-z0-9]+$/.test(session.id ?? "") ? "check-session"
    // Stripe usa /c/pay/ y /g/pay/ según la cuenta: se exige su dominio y la sesión de prueba, no una letra concreta.
    : url?.origin !== "https://checkout.stripe.com" || !/^\/[a-z]{1,3}\/pay\/cs_test_/.test(url.pathname)
      ? "check-url-" + String(url?.host ?? "none").replace(/[^a-z0-9.-]/gi, "").slice(0, 40) + "-" + String(url?.pathname.split("/")[1] ?? "").replace(/[^a-z0-9]/gi, "").slice(0, 10) : "";
  if (failed) throw Object.assign(new Error("Unexpected Stripe checkout"), { arkez: failed });
  await env.RESEARCH_DB.prepare(`INSERT INTO research_checkout_refs
    (reference, account, plan, expires, email, checkout_session, customer) VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .bind(reference, user.id, product.storedAs ?? plan, Date.now() + 24 * 3600_000, user.email, session.id, customer.id).run();
  return researchReply(200, { checkout: url.href });
}

// Cobro mensual de Básico o Plus. Stripe firma el evento y la referencia la puso este servidor en la suscripción.
async function researchSubscriptionPaid(request, env, event) {
  const invoice = event.data?.object;
  const metadata = invoice?.parent?.subscription_details?.metadata ?? invoice?.subscription_details?.metadata;
  const reference = metadata?.arkez_reference;
  if (event.livemode !== false || invoice?.livemode !== false || invoice.status !== "paid" || invoice.currency !== "usd"
    || !/^in_[A-Za-z0-9]+$/.test(invoice.id ?? "") || typeof reference !== "string") return researchReply(200, { received: true });
  const db = env.RESEARCH_DB;
  const ref = await db.prepare("SELECT account, plan, email FROM research_checkout_refs WHERE reference = ?").bind(reference).first();
  // El ciclo anual viaja en la metadata de la suscripción (la puso este servidor); en D1 la referencia queda como Plus.
  const product = ref && (metadata?.arkez_cycle === "anual" && ref.plan === "plus" ? researchProducts.anual : researchProducts[ref.plan]);
  if (!product?.subscription || !ref.email || invoice.amount_paid !== product.amount) return researchReply(200, { received: true });
  const now = Date.now();
  // Una fila por mes: la primera hoy (con el id de la factura) y las demás cada 30 días. Los créditos de cada mes se suman al llegar su fecha.
  await db.batch(Array.from({ length: product.months ?? 1 }, (_, month) => db.prepare("INSERT OR IGNORE INTO research_payments VALUES (?, ?, ?, ?)")
    .bind(month ? invoice.id + ":m" + (month + 1) : invoice.id, ref.account, ref.plan, now + month * 30 * 86_400_000)));
  // Plus entrega el Taller y la Guía Premium con el primer cobro, no en cada renovación.
  if (product.files.length && invoice.billing_reason === "subscription_create") {
    return researchDeliverOrder(request, env, { id: invoice.id, invoice: invoice.id }, ref, product);
  }
  return researchReply(200, { received: true });
}

// Portal de Stripe para cancelar o cambiar la tarjeta. Usa el cliente del último pedido de suscripción de la cuenta.
async function researchBillingPortal(request, env, user) {
  if (!researchStripeConfigured(env)) return researchReply(503, { error: "billing-unavailable" });
  const ref = await env.RESEARCH_DB.prepare(`SELECT r.customer FROM research_checkout_refs r
    WHERE r.account = ? AND r.plan IN ('basico', 'plus') AND r.customer IS NOT NULL
    AND EXISTS (SELECT 1 FROM research_payments p WHERE p.account = r.account AND p.plan = r.plan)
    ORDER BY r.expires DESC LIMIT 1`).bind(user.id).first();
  if (!/^cus_[A-Za-z0-9]+$/.test(ref?.customer ?? "")) return researchReply(404, { error: "no-subscription" });
  const portal = await researchStripe(env, "billing_portal/sessions", {
    customer: ref.customer, return_url: new URL(request.url).origin + "/prototipos/arkez-integrado/research/cuenta/",
  });
  const url = URL.parse(portal.url ?? "");
  if (url?.origin !== "https://billing.stripe.com") throw new Error("Unexpected Stripe portal");
  return researchReply(200, { portal: url.href });
}

// Resumen de la suscripción para el tablero de Mi cuenta. Se lee de Stripe en cada visita (fuente de verdad:
// cancelaciones y pausas hechas en el portal no pasan por Arkez). Si Stripe falla, la cuenta carga sin el resumen.
async function researchSubscriptionSummary(env, user) {
  if (!researchStripeConfigured(env)) return null;
  const ref = await env.RESEARCH_DB.prepare(`SELECT r.customer FROM research_checkout_refs r
    WHERE r.account = ? AND r.plan IN ('basico', 'plus') AND r.customer IS NOT NULL
    AND EXISTS (SELECT 1 FROM research_payments p WHERE p.account = r.account AND p.plan = r.plan)
    ORDER BY r.expires DESC LIMIT 1`).bind(user.id).first();
  if (!/^cus_[A-Za-z0-9]+$/.test(ref?.customer ?? "")) return null;
  const list = await researchStripe(env, "subscriptions?" + new URLSearchParams({ customer: ref.customer, status: "all", limit: "5" }));
  const annualPrice = env.ARKEZ_STRIPE_PLUS_ANUAL_TEST_PRICE;
  const prices = { [env.ARKEZ_STRIPE_BASICO_TEST_PRICE]: "basico", [env.ARKEZ_STRIPE_PLUS_TEST_PRICE]: "plus", ...(annualPrice && { [annualPrice]: "plus" }) };
  const known = (list.data ?? []).filter((sub) => prices[sub.items?.data?.[0]?.price?.id]);
  // La vigente primero; si no hay, la más reciente (cancelada) para mostrar cuándo cerró.
  const sub = known.find((item) => !["canceled", "incomplete_expired"].includes(item.status)) ?? known[0];
  if (!sub) return null;
  const item = sub.items.data[0];
  const seconds = (value) => Number.isFinite(value) ? value * 1000 : null;
  const status = sub.pause_collection ? "paused" : sub.status === "trialing" ? "active" : sub.status;
  return {
    plan: prices[item.price.id], annual: Boolean(annualPrice) && item.price.id === annualPrice, status: ["active", "paused", "past_due", "unpaid", "canceled", "incomplete"].includes(status) ? status : "other",
    // Desde la API 2025-03 el periodo vive en cada ítem; antes, en la suscripción.
    periodStart: seconds(item.current_period_start ?? sub.current_period_start),
    periodEnd: seconds(item.current_period_end ?? sub.current_period_end),
    cancelAtPeriodEnd: sub.cancel_at_period_end === true || Number.isFinite(sub.cancel_at),
    cancelAt: seconds(sub.cancel_at), endedAt: seconds(sub.ended_at), resumesAt: seconds(sub.pause_collection?.resumes_at),
    startedAt: seconds(sub.start_date),
  };
}

async function researchDeliverOrder(request, env, session, ref, product) {
  if (!researchStripeConfigured(env) || !researchMailConfigured(env) || !env.ASSETS?.fetch) return researchReply(503, { error: "delivery-unavailable" });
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
  const attachments = await researchAttachments(request, env, [...product.files, researchDeliveryGuide]);
  const id = await researchSendMail(env, "research-order/" + session.id, {
    to: [ref.email],
    subject: "Pedido de prueba de Arkez Research · " + product.title,
    text: `Adjuntamos el material de tu pedido de prueba. Puedes ver o descargar tu factura de prueba en ${delivery.invoice_url}\n\nTu consulta adicional está disponible en Mi cuenta. Entra con el mismo correo del pedido: ${origin}/prototipos/arkez-integrado/research/cuenta/\n\nEmpieza por la Guía Premium (PDF, 65 páginas): diagnóstico, estrategias de cinco grandes inversionistas, el método de fases, el radar del inversionista, gestión de riesgo, carteras modelo y plan de 90 días, y usa el laboratorio para repetir los cálculos con tus propios supuestos. La guía de bienvenida explica cómo organizar el material.\n\n${researchNotice}\nArkez Research`,
    attachments,
  });
  if (!id) return researchReply(503, { error: "delivery-retry" });
  await db.prepare("UPDATE research_deliveries SET sent_at = ?, email_id = ? WHERE checkout_session = ? AND sent_at IS NULL")
    .bind(Date.now(), id, session.id).run();
  return researchReply(200, { received: true });
}

// Guía gratuita: se registra el lead y se envía una sola vez por cuenta, aunque se repita el acceso.
async function researchGrantGuide(request, env, user, consent) {
  const db = env.RESEARCH_DB;
  const now = Date.now();
  await db.batch([
    db.prepare("INSERT OR IGNORE INTO research_leads (account, email, marketing_consent, consent_at, created_at) VALUES (?, ?, ?, ?, ?)")
      .bind(user.id, user.email, consent ? 1 : 0, consent ? now : null, now),
    db.prepare("UPDATE research_leads SET email = ?, consent_at = CASE WHEN ? = 1 AND marketing_consent = 0 THEN ? ELSE consent_at END, marketing_consent = MAX(marketing_consent, ?) WHERE account = ?")
      .bind(user.email, consent ? 1 : 0, now, consent ? 1 : 0, user.id),
  ]);
  if (!researchMailConfigured(env) || !env.ASSETS?.fetch) return false;
  const lead = await db.prepare("SELECT guide_first_attempt, guide_sent_at FROM research_leads WHERE account = ?").bind(user.id).first();
  if (lead.guide_sent_at) return true;
  if (lead.guide_first_attempt && now - lead.guide_first_attempt >= 23 * 3600_000) return false;
  if (!lead.guide_first_attempt) await db.prepare("UPDATE research_leads SET guide_first_attempt = ? WHERE account = ? AND guide_first_attempt IS NULL").bind(now, user.id).run();
  const origin = new URL(request.url).origin;
  const product = researchProducts.taller;
  const id = await researchSendMail(env, "research-guide/" + user.id, {
    to: [user.email],
    subject: "Tu " + researchFreeGuide.title + " de Arkez Research",
    text: `Gracias por verificar tu correo. Adjuntamos la ${researchFreeGuide.title} en PDF: seis preguntas para comparar antes de invertir, con el caso de Isa.\n\nHaz los mismos cálculos con tus números en el Laboratorio Arkez (Excel gratis): ${origin}/recursos/archivos/laboratorio-financiero.xlsx\n\nSi quieres ir más a fondo, el plan Plus (USD 49 al mes) incluye el ${product.title}, 600 créditos y una sesión en vivo al mes. Compara los planes: ${origin}/prototipos/arkez-integrado/planes/\n\n${researchNotice}\nArkez Research`,
    attachments: await researchAttachments(request, env, researchFreeGuide.files),
  });
  if (!id) return false;
  await db.prepare("UPDATE research_leads SET guide_sent_at = ?, guide_email_id = ? WHERE account = ? AND guide_sent_at IS NULL").bind(Date.now(), id, user.id).run();
  return true;
}
