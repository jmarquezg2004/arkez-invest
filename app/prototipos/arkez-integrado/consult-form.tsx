"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight } from "lucide-react";
import { base } from "./routes";
import { consultOffer, researchNotice } from "./research-plan-data";

const projectTypes = [
  ["personas", "Consultoría educativa para personas"],
  ["empresas", "Finanzas para empresas"],
  ["consultoria", "Consultoría de negocio/fintech"],
  ["estructuracion", "Estructuración"],
  ["a-medida", "Proyecto a medida"],
  ["aliado", "Alianza o publicidad en Arkez"],
] as const;
const budgets = [
  ["<1000", "Menos de USD 1.000"],
  ["1000-5000", "USD 1.000–5.000"],
  ["5000+", "Más de USD 5.000"],
] as const;

type Status = "idle" | "sending" | "sent" | "invalid" | "rate" | "unavailable" | "error";
const messages: Record<Exclude<Status, "idle" | "sending">, string> = {
  sent: "Recibimos tu solicitud. Te escribiremos al correo que indicaste con los siguientes pasos y una propuesta de alcance.",
  invalid: "Revisa los campos marcados: la descripción necesita al menos 20 caracteres.",
  rate: "Recibimos varias solicitudes desde tu conexión. Intenta de nuevo en una hora.",
  unavailable: "El formulario aún no está habilitado en esta vista previa. Puedes escribirnos desde Contacto.",
  error: "No pudimos enviar la solicitud. Intenta de nuevo en unos minutos.",
};

export function ConsultRequest() {
  const [status, setStatus] = useState<Status>("idle");
  const [initialType, setInitialType] = useState<string>(projectTypes[0][0]);
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("tipo");
    if (wanted && projectTypes.some(([value]) => value === wanted)) setInitialType(wanted);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    setStatus("sending");
    try {
      const response = await fetch("/api/consultoria", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(["name", "email", "company", "projectType", "budget", "description", "website"]
          .map((key) => [key, String(form.get(key) ?? "")]))),
      });
      setStatus(response.ok ? "sent" : response.status === 422 ? "invalid" : response.status === 429 ? "rate"
        : [404, 405, 503].includes(response.status) ? "unavailable" : "error");
      if (response.ok) element.reset();
    } catch {
      setStatus("unavailable");
    }
  }

  return <main className="ai-checkout">
    <div className="container-shell">
      <header className="ai-checkout-header">
        <p className="eyebrow">Arkez Invest</p>
        <h1>{consultOffer.name}</h1>
        <p>Para proyectos más grandes y consultorías profesionales personalizadas. Cuéntanos qué necesitas: no hay pago en línea, preparamos una propuesta de alcance y un precio por cotización.</p>
      </header>
      <div className="ai-consult-layout">
        <aside className="ai-consult-aside">
          <h2>Qué podemos hacer</h2>
          <ul>{consultOffer.points.map((point) => <li key={point}>{point}</li>)}</ul>
          <p>Respondemos por correo con preguntas de diagnóstico, alcance, tiempos y cotización.</p>
          <p>La consultoría cubre negocio, fintech y estructuración. No incluye recomendaciones de compra o venta de activos.</p>
          <p className="ai-plan-notice">{researchNotice}</p>
          <p><a href={base + "/servicios/#planes"}>Ver la guía gratis y el taller <ArrowUpRight size={15} aria-hidden="true" /></a></p>
        </aside>
        <form className="ai-consult-form" onSubmit={submit} noValidate={false}>
          <div className="ai-consult-row">
            <label htmlFor="consult-name">Nombre<input id="consult-name" name="name" autoComplete="name" required minLength={2} maxLength={120} /></label>
            <label htmlFor="consult-email">Correo<input id="consult-email" name="email" type="email" autoComplete="email" required maxLength={254} /></label>
          </div>
          <label htmlFor="consult-company">Empresa (opcional)<input id="consult-company" name="company" autoComplete="organization" maxLength={160} /></label>
          <fieldset>
            <legend>Tipo de proyecto</legend>
            <div className="ai-consult-options" key={initialType}>{projectTypes.map(([value, label]) =>
              <label key={value}><input type="radio" name="projectType" value={value} required defaultChecked={value === initialType} />{label}</label>)}</div>
          </fieldset>
          <fieldset>
            <legend>Rango de presupuesto</legend>
            <div className="ai-consult-options">{budgets.map(([value, label]) =>
              <label key={value}><input type="radio" name="budget" value={value} required />{label}</label>)}</div>
          </fieldset>
          <label htmlFor="consult-description">Descripción del proyecto<textarea id="consult-description" name="description" required minLength={20} maxLength={4000}
            placeholder="Objetivo, contexto, plazos y lo que ya tienes." /></label>
          <div className="ai-consult-trap" aria-hidden="true">
            <label htmlFor="consult-website">No completes este campo<input id="consult-website" name="website" tabIndex={-1} autoComplete="off" /></label>
          </div>
          <button className="nx-button nx-button-learning" type="submit" disabled={status === "sending"}>
            {status === "sending" ? "Enviando…" : "Solicitar cotización"}
          </button>
          <p role="status" aria-live="polite">{status !== "idle" && status !== "sending" ? messages[status] : ""}</p>
        </form>
      </div>
    </div>
  </main>;
}
