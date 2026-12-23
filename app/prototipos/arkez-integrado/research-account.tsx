"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { base, researchCheckoutPath } from "./routes";
import { useLanguage } from "./language";
import { researchPlans } from "./research-plan-data";

type Account = { email: string; remaining: number; guideSent?: boolean; marketingConsent?: boolean; stories: string[]; payments: { plan: string; created_at: number; invoice_url: string | null; sent_at: number | null }[] };

const copy = {
  es: {
    title: "Mi cuenta", intro: "Consulta tus Visual Stories y revisa los pagos asociados a tu cuenta.",
    unavailable: "El registro aún no está habilitado en esta vista de prueba.", loading: "Cargando tu cuenta…",
    google: "Continuar con Google", instructions: "Entra o crea tu cuenta con Google. No guardamos tu contraseña.",
    loginError: "No pudimos completar el acceso con Google. Intenta de nuevo.",
    error: "No pudimos completar la operación. Comprueba los datos o intenta de nuevo.",
    simulated: "El pedido simulado no aparece en el historial de pagos.",
    returned: "Si acabas de pagar, entra con la misma cuenta de Google con la que iniciaste el pedido. La factura y el material aparecen cuando Stripe confirma el pago y Arkez completa la entrega.",
    returnToStory: "Retomar la consulta", reload: "Actualizar pagos", resume: "Volver al pedido",
    billing: "Administrar o cancelar mi suscripción", credits: "Consultas disponibles", stories: "Historias consultadas", payments: "Pagos de prueba",
    invoice: "Ver factura", sent: "Material enviado por correo", pending: "Entrega pendiente", logOut: "Cerrar sesión", plans: "Ver planes y créditos", contact: "¿Dudas? Escríbenos", payer: "Cuenta",
    guideOffer: "Al entrar por primera vez te enviamos gratis la Guía de comparación en PDF.",
    consent: "Quiero recibir novedades y recursos de Arkez por correo (opcional).",
    guideSent: "Guía de comparación enviada a tu correo.", guidePending: "Tu Guía de comparación está en camino. Si no llega, vuelve a entrar más tarde.",
    consentOn: "Recibes novedades de Arkez.", consentOff: "No recibes novedades de Arkez.", consentEnable: "Recibir novedades", consentDisable: "Dejar de recibir novedades",
    workshop: "Suscribirme al plan Plus (USD 49 al mes, incluye Taller y Guía Premium)",
    notice: "Contenido educativo; no constituye asesoría de inversión personalizada.",
  },
  en: {
    title: "My account", intro: "Open your Visual Stories and review payments linked to your account.",
    unavailable: "Account registration is not enabled in this preview yet.", loading: "Loading your account…",
    google: "Continue with Google", instructions: "Sign in or create your account with Google. We never store your password.",
    loginError: "We couldn’t complete the Google sign-in. Please try again.",
    error: "We couldn't complete the request. Check your details or try again.",
    simulated: "The simulated order does not appear in your payment history.",
    returned: "If you just paid, sign in with the same Google account you used to start the order. The invoice and materials appear once Stripe confirms the payment and Arkez completes delivery.",
    returnToStory: "Resume lookup", reload: "Refresh payments", resume: "Return to your order",
    billing: "Manage or cancel my subscription", credits: "Available lookups", stories: "Stories you’ve opened", payments: "Test payments",
    invoice: "View invoice", sent: "Materials emailed", pending: "Delivery pending", logOut: "Sign out", plans: "View the free guide and the workshop", contact: "Questions? Contact us", payer: "Account",
    guideOffer: "The first time you sign in, we’ll send you the Comparison Guide PDF for free.",
    consent: "I want to receive Arkez news and resources by email (optional).",
    guideSent: "Comparison Guide sent to your email.", guidePending: "Your Comparison Guide is on its way. If it doesn’t arrive, sign in again later.",
    consentOn: "You receive Arkez news.", consentOff: "You don’t receive Arkez news.", consentEnable: "Receive news", consentDisable: "Stop receiving news",
    workshop: "Subscribe to Plus (USD 49 a month, includes the Workshop and Premium Guide)",
    notice: "Educational content; it does not constitute personalized investment advice.",
  },
};

export function ResearchAccount() {
  const { locale } = useLanguage();
  const text = copy[locale];
  const [account, setAccount] = useState<Account | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const [consent, setConsent] = useState(false);
  const [back, setBack] = useState("");
  const [loginFailed, setLoginFailed] = useState(false);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [arrival, setArrival] = useState("");
  const [plan, setPlan] = useState("");
  const [ticker, setTicker] = useState("");

  async function refresh(signal?: AbortSignal) {
    const response = await fetch("/api/research/cuenta", { signal });
    setAccount(response.ok ? await response.json() : null);
    setStatus(response.ok || response.status === 401 ? "ready" : "unavailable");
  }

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams(window.location.search);
    setArrival(query.get("pedido") ?? "");
    setLoginFailed(query.get("acceso") === "error");
    query.delete("acceso");
    setBack(window.location.pathname + (query.size ? "?" + query : ""));
    const selected = query.get("plan");
    const requested = query.get("ticker") ?? "";
    if (/^(?:[A-Z]{1,12}:)?[A-Z][A-Z0-9.-]{0,11}$/.test(requested)) setTicker(requested);
    if (researchPlans.some(({ id }) => id === selected)) setPlan(selected ?? "");
    void refresh(controller.signal).catch(() => { if (!controller.signal.aborted) setStatus("unavailable"); });
    return () => controller.abort();
  }, []);

  async function logOut() {
    setError(false);
    setBusy(true);
    try {
      const response = await fetch("/api/research/cuenta", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "logout" }),
      });
      if (!response.ok) throw new Error();
      await refresh();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return <main className="ai-checkout" data-arkez-localized>
    <div className="container-shell">
      <header className="ai-checkout-header"><p className="eyebrow">Arkez Invest</p><h1>{text.title}</h1><p>{text.intro}</p></header>
      <section className="ai-checkout-summary" aria-label={text.payer}>
        {arrival === "simulado" && <p>{text.simulated}</p>}
        {arrival === "stripe" && <p>{text.returned}</p>}
        {status !== "ready" ? <p role="status">{status === "loading" ? text.loading : text.unavailable}</p>
          : account ? <>
            <h2>{account.email}</h2>
            <dl><div><dt>{text.credits}</dt><dd>{account.remaining}</dd></div></dl>
            <p>{account.guideSent ? text.guideSent : text.guidePending}</p>
            <p>{account.marketingConsent ? text.consentOn : text.consentOff}{" "}
              <button type="button" disabled={busy} onClick={async () => {
                setBusy(true); setError(false);
                try {
                  const response = await fetch("/api/research/cuenta", { method: "POST", headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "consent", consent: !account.marketingConsent }) });
                  if (!response.ok) throw new Error();
                  await refresh();
                } catch { setError(true); } finally { setBusy(false); }
              }}>{account.marketingConsent ? text.consentDisable : text.consentEnable}</button></p>
            <p><a href={researchCheckoutPath + "?plan=plus"}>{text.workshop} <ArrowUpRight size={15} aria-hidden="true" /></a></p>
            {account.payments.some(({ plan }) => plan === "basico" || plan === "plus") && <p><button type="button" disabled={busy} onClick={async () => {
              setBusy(true); setError(false);
              try {
                const response = await fetch("/api/research/cuenta", { method: "POST", headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "billing" }) });
                const url = URL.parse((await response.json().catch(() => ({}))).portal ?? "");
                if (!response.ok || url?.origin !== "https://billing.stripe.com") throw new Error();
                window.location.assign(url.href);
              } catch { setError(true); setBusy(false); }
            }}>{text.billing}</button></p>}
            {account.stories.length > 0 && <><h3>{text.stories}</h3><ul>{account.stories.map(ticker => <li key={ticker}>
              <a href={base + "/research/?ticker=" + encodeURIComponent(ticker)}>{ticker} <ArrowUpRight size={14} aria-hidden="true" /></a>
            </li>)}</ul></>}
            {account.payments.length > 0 && <><h3>{text.payments}</h3><ul>{account.payments.map((payment, index) => <li key={index}>
              {researchPlans.find(({ id }) => id === payment.plan)?.name ?? (payment.plan === "taller" ? "Taller Arkez + Guía Premium" : payment.plan)} · {new Intl.DateTimeFormat(locale).format(payment.created_at)}
              {" · "}{payment.sent_at ? text.sent : text.pending}
              {payment.invoice_url && <>{" · "}<a href={payment.invoice_url} target="_blank" rel="noopener noreferrer">{text.invoice}</a></>}
            </li>)}</ul></>}
            {ticker && <p><a href={base + "/research/?ticker=" + encodeURIComponent(ticker) + "#consultar-ticker"}>{text.returnToStory} <ArrowUpRight size={15} aria-hidden="true" /></a></p>}
            {plan && <p><a href={researchCheckoutPath + "?plan=" + plan}>{text.resume} <ArrowUpRight size={15} aria-hidden="true" /></a></p>}
            {arrival === "stripe" && <p><button type="button" disabled={busy} onClick={async () => {
              setBusy(true);
              setError(false);
              try { await refresh(); }
              catch { setError(true); }
              finally { setBusy(false); }
            }}>{text.reload}</button></p>}
            <button className="nx-button nx-button-learning" type="button" disabled={busy} onClick={() => void logOut()}>{text.logOut}</button>
          </> : <div className="research-account-form">
            {loginFailed && <p role="alert">{text.loginError}</p>}
            <p>{text.instructions} {text.guideOffer}</p>
            <label className="research-consent"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} /> {text.consent}</label>
            <a className="nx-button nx-button-learning research-google" href={"/api/research/cuenta/google?consent=" + (consent ? "1" : "0") + "&volver=" + encodeURIComponent(back)}>
              <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"/><path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z"/><path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33z"/><path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z"/></svg>
              {text.google}</a>
          </div>}
        {error && <p role="status">{text.error}</p>}
        <p className="ai-plan-notice">{text.notice}</p>
        <p className="ai-account-links"><a href={base + "/planes/#planes"}>{text.plans} <ArrowUpRight size={15} aria-hidden="true" /></a>
          <a href={base + "/contacto/"}>{text.contact} <ArrowUpRight size={15} aria-hidden="true" /></a></p>
      </section>
    </div>
  </main>;
}
