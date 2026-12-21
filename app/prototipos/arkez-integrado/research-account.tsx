"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight } from "lucide-react";
import { base, researchCheckoutPath } from "./routes";
import { useLanguage } from "./language";
import { researchPlans } from "./research-plan-data";

type Account = { email: string; remaining: number; guideSent?: boolean; marketingConsent?: boolean; stories: string[]; payments: { plan: string; created_at: number; invoice_url: string | null; sent_at: number | null }[] };

const copy = {
  es: {
    title: "Mi cuenta", intro: "Consulta tus Visual Stories y revisa los pagos asociados a tu cuenta.",
    unavailable: "El registro aún no está habilitado en esta vista de prueba.", loading: "Cargando tu cuenta…",
    email: "Correo electrónico", code: "Código recibido por correo", send: "Enviar código",
    signIn: "Entrar o crear cuenta", instructions: "Enviaremos un código para verificar tu correo.",
    codeSent: "Si puedes recibir el código en ese correo, introdúcelo aquí.", change: "Usar otro correo",
    error: "No pudimos completar la operación. Comprueba los datos o intenta de nuevo.",
    simulated: "El pedido simulado no aparece en el historial de pagos.",
    returned: "Si acabas de pagar, usa el mismo correo con el que iniciaste el pedido. La factura y el material aparecen cuando Stripe confirma el pago y Arkez completa la entrega.",
    returnToStory: "Retomar la consulta", reload: "Actualizar pagos", resume: "Volver al pedido",
    credits: "Consultas disponibles", stories: "Historias consultadas", payments: "Pagos de prueba",
    invoice: "Ver factura", sent: "Material enviado por correo", pending: "Entrega pendiente", logOut: "Cerrar sesión", plans: "Ver la guía gratis y el taller", contact: "¿Dudas? Escríbenos", payer: "Cuenta",
    guideOffer: "Al verificar tu correo te enviamos gratis la Guía de comparación en PDF.",
    consent: "Quiero recibir novedades y recursos de Arkez por correo (opcional).",
    guideSent: "Guía de comparación enviada a tu correo.", guidePending: "Tu Guía de comparación está en camino. Si no llega, vuelve a entrar más tarde.",
    consentOn: "Recibes novedades de Arkez.", consentOff: "No recibes novedades de Arkez.", consentEnable: "Recibir novedades", consentDisable: "Dejar de recibir novedades",
    workshop: "Inscribirme en el Taller Arkez + Guía Premium (USD 49)",
    notice: "Contenido educativo; no constituye asesoría de inversión personalizada.",
  },
  en: {
    title: "My account", intro: "Open your Visual Stories and review payments linked to your account.",
    unavailable: "Account registration is not enabled in this preview yet.", loading: "Loading your account…",
    email: "Email address", code: "Code received by email", send: "Send code",
    signIn: "Sign in or create account", instructions: "We’ll send a code to verify your email.",
    codeSent: "Enter the code if you received it at that address.", change: "Use a different email",
    error: "We couldn't complete the request. Check your details or try again.",
    simulated: "The simulated order does not appear in your payment history.",
    returned: "If you just paid, use the same email you used to start the order. The invoice and materials appear once Stripe confirms the payment and Arkez completes delivery.",
    returnToStory: "Resume lookup", reload: "Refresh payments", resume: "Return to your order",
    credits: "Available lookups", stories: "Stories you’ve opened", payments: "Test payments",
    invoice: "View invoice", sent: "Materials emailed", pending: "Delivery pending", logOut: "Sign out", plans: "View the free guide and the workshop", contact: "Questions? Contact us", payer: "Account",
    guideOffer: "Once you verify your email, we’ll send you the Comparison Guide PDF for free.",
    consent: "I want to receive Arkez news and resources by email (optional).",
    guideSent: "Comparison Guide sent to your email.", guidePending: "Your Comparison Guide is on its way. If it doesn’t arrive, sign in again later.",
    consentOn: "You receive Arkez news.", consentOff: "You don’t receive Arkez news.", consentEnable: "Receive news", consentDisable: "Stop receiving news",
    workshop: "Join the Arkez Workshop + Premium Guide (USD 49)",
    notice: "Educational content; it does not constitute personalized investment advice.",
  },
};

export function ResearchAccount() {
  const { locale } = useLanguage();
  const text = copy[locale];
  const [account, setAccount] = useState<Account | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [consent, setConsent] = useState(false);
  const [sent, setSent] = useState(false);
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
    const selected = query.get("plan");
    const requested = query.get("ticker") ?? "";
    if (/^(?:[A-Z]{1,12}:)?[A-Z][A-Z0-9.-]{0,11}$/.test(requested)) setTicker(requested);
    if (researchPlans.some(({ id }) => id === selected)) setPlan(selected ?? "");
    void refresh(controller.signal).catch(() => { if (!controller.signal.aborted) setStatus("unavailable"); });
    return () => controller.abort();
  }, []);

  async function submit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setError(false);
    setBusy(true);
    try {
      const action = account ? "logout" : sent ? "verify" : "start";
      const response = await fetch("/api/research/cuenta", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, email, code, marketingConsent: consent }),
      });
      if (!response.ok) throw new Error();
      if (action === "start") setSent(true);
      else {
        setSent(false);
        setCode("");
        setConsent(false);
        if (action === "logout") setEmail("");
        await refresh();
      }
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
            <p><a href={researchCheckoutPath + "?plan=taller"}>{text.workshop} <ArrowUpRight size={15} aria-hidden="true" /></a></p>
            {account.stories.length > 0 && <><h3>{text.stories}</h3><ul>{account.stories.map(ticker => <li key={ticker}>
              <a href={base + "/research/?ticker=" + encodeURIComponent(ticker)}>{ticker} <ArrowUpRight size={14} aria-hidden="true" /></a>
            </li>)}</ul></>}
            {account.payments.length > 0 && <><h3>{text.payments}</h3><ul>{account.payments.map((payment, index) => <li key={index}>
              {researchPlans.find(({ id }) => id === payment.plan)?.name} · {new Intl.DateTimeFormat(locale).format(payment.created_at)}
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
            <button className="nx-button nx-button-learning" type="button" disabled={busy} onClick={() => void submit()}>{text.logOut}</button>
          </> : <form className="research-account-form" onSubmit={submit}>
            <p>{sent ? text.codeSent : text.instructions} {text.guideOffer}</p>
            <label>{text.email}<input type="email" autoComplete="email" maxLength={254} required value={email} readOnly={sent} onChange={event => setEmail(event.target.value)} /></label>
            {sent && <label>{text.code}<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}" maxLength={10} required value={code} onChange={event => setCode(event.target.value)} /></label>}
            {sent && <label className="research-consent"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} /> {text.consent}</label>}
            <button className="nx-button nx-button-learning" type="submit" disabled={busy}>{sent ? text.signIn : text.send}</button>
            {sent && <button type="button" disabled={busy} onClick={() => { setSent(false); setCode(""); setError(false); }}>{text.change}</button>}
          </form>}
        {error && <p role="status">{text.error}</p>}
        <p className="ai-plan-notice">{text.notice}</p>
        <p className="ai-account-links"><a href={base + "/servicios/#planes"}>{text.plans} <ArrowUpRight size={15} aria-hidden="true" /></a>
          <a href={base + "/contacto/"}>{text.contact} <ArrowUpRight size={15} aria-hidden="true" /></a></p>
      </section>
    </div>
  </main>;
}
