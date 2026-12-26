"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, Check, LockKeyhole } from "lucide-react";
import { base, researchAccountPath } from "./routes";
import { researchNotice, researchPlans } from "./research-plan-data";

export function ResearchCheckout() {
  const [selection, setSelection] = useState<(typeof researchPlans)[number]>(researchPlans[0]);
  const [checkoutStatus, setCheckoutStatus] = useState<"loading" | "ready" | "signed-out" | "demo" | "error" | "simulated">("loading");
  const [opening, setOpening] = useState(false);
  const [detail, setDetail] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/research/cuenta", { signal: controller.signal }).then((response) => {
      setCheckoutStatus(response.ok ? "ready" : response.status === 401 ? "signed-out" : "demo");
    }).catch(() => { if (!controller.signal.aborted) setCheckoutStatus("demo"); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const restore = () => {
      const plan = new URLSearchParams(window.location.search).get("plan");
      setSelection(researchPlans.find(({ id }) => id === plan) ?? researchPlans[0]);
    };
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  async function startCheckout() {
    setOpening(true);
    try {
      const response = await fetch("/api/research/cuenta", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "checkout", plan: selection.id }),
      });
      if (response.status === 401) { setCheckoutStatus("signed-out"); return; }
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setDetail(typeof body?.detail === "string" ? body.detail.slice(0, 60) : String(response.status));
        throw new Error();
      }
      const { checkout } = await response.json();
      const url = typeof checkout === "string" ? URL.parse(checkout) : null;
      if (url?.origin !== "https://checkout.stripe.com" || !/^\/[a-z]{1,3}\/pay\/cs_test_/.test(url.pathname)) { setDetail("check-url-page"); throw new Error(); }
      window.location.assign(url.href);
    } catch {
      setCheckoutStatus("error");
    } finally {
      setOpening(false);
    }
  }

  return <main className="ai-checkout">
    <div className="container-shell">
      <a className="ai-checkout-back" href={base + "/planes/#planes"}><ArrowLeft size={18} aria-hidden="true" /> Volver a los planes</a>
      <header className="ai-checkout-header">
        <p className="eyebrow">Arkez Invest</p>
        <h1>Elige tu <em>plan.</em></h1>
        <p>Revisa el contenido y el precio antes de continuar. Suscripción mensual o anual: puedes cancelar la renovación cuando quieras desde Mi cuenta.</p>
        <a href={researchAccountPath}>Iniciar sesión en Mi cuenta <ArrowUpRight size={15} aria-hidden="true" /></a>
      </header>
      <div className="ai-checkout-layout">
        <fieldset className="ai-checkout-options">
          <legend>Tu pedido</legend>
          {researchPlans.map((plan) => <label key={plan.id}>
            <input type="radio" name="research-plan" checked={selection.id === plan.id} onChange={() => {
              setSelection(plan);
              setCheckoutStatus(status => status === "simulated" ? "demo" : status);
              const next = new URL(window.location.href);
              next.searchParams.set("plan", plan.id);
              window.history.replaceState(window.history.state, "", next);
            }} />
            <span><strong>{plan.name}</strong><small>{plan.description}</small></span>
            <b>{plan.price}</b>
          </label>)}
        </fieldset>
        <section className="ai-checkout-summary" aria-labelledby="checkout-summary-title">
          <h2 id="checkout-summary-title">Resumen del pedido</h2>
          <div aria-live="polite">
            <h3>{selection.name}</h3>
            <ul>{selection.points.map((point) => <li key={point}><Check size={16} aria-hidden="true" />{point}</li>)}</ul>
            <dl><div><dt>Total</dt><dd>{selection.price}</dd></div><div><dt>Modalidad</dt><dd>{selection.id === "anual" ? "Anual, un cobro; cancela la renovación cuando quieras" : selection.id === "basico" || selection.id === "plus" ? "Mensual, cancela cuando quieras" : "Pago único"}</dd></div></dl>
          </div>
          {checkoutStatus === "signed-out" ? <a className="nx-button nx-button-learning" href={researchAccountPath + "?plan=" + selection.id}>Entrar a mi cuenta <ArrowUpRight size={17} aria-hidden="true" /></a>
            : checkoutStatus === "ready" || checkoutStatus === "error" ? <button className="nx-button nx-button-learning" type="button" disabled={opening} onClick={() => void startCheckout()}>
              <LockKeyhole size={18} aria-hidden="true" /> {opening ? "Preparando el pago…" : "Continuar a Stripe de prueba"}
            </button> : checkoutStatus !== "loading" && <button className="nx-button nx-button-learning" type="button" onClick={() => setCheckoutStatus("simulated")}>Simular el pago</button>}
          <p role="status">{checkoutStatus === "simulated" ? "Simulación completada. No hubo ningún cargo ni se acreditaron consultas."
            : checkoutStatus === "signed-out" ? "Entra a tu cuenta para asociar el pago de prueba a tus consultas."
              : checkoutStatus === "ready" ? "Stripe solo admite pagos de prueba en esta vista."
                : checkoutStatus === "error" ? `El pago de prueba aún no está disponible. Puedes volver a intentarlo.${detail ? ` (código: ${detail})` : ""}`
                  : checkoutStatus === "loading" ? "Comprobando el acceso al pago…" : "Vista previa. El pago asociado a cuentas aún no está configurado."}</p>
          <p className="ai-plan-notice">{researchNotice}</p>
          {checkoutStatus === "simulated" && <a href={researchAccountPath + "?pedido=simulado"}>Ir a Mi cuenta <ArrowUpRight size={15} aria-hidden="true" /></a>}
        </section>
      </div>
    </div>
  </main>;
}
