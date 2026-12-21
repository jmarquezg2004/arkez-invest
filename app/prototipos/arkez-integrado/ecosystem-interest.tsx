"use client";

import { useState } from "react";

export function EcosystemInterest() {
  const [plan, setPlan] = useState("");
  const [confirmedPlan, setConfirmedPlan] = useState("");
  return <details className="ai-eco-demo">
    <summary>Probar solicitud de información</summary>
    <form onSubmit={(event) => { event.preventDefault(); if (plan) setConfirmedPlan(plan); }}>
      <p>Demostración con datos de ejemplo. Tu selección se queda en esta página.</p>
      <label htmlFor="ecosystem-plan">Plan de interés</label>
      <select id="ecosystem-plan" value={plan} required onChange={(event) => { setPlan(event.target.value); setConfirmedPlan(""); }}>
        <option value="">Elige un plan</option>
        <option>Plan Gratis · USD 0</option>
        <option>Plan Básico · USD 20 al mes</option>
        <option>Plan Plus · USD 49 al mes</option>
      </select>
      <button type="submit" className="ve-cta">Simular solicitud</button>
      {confirmedPlan && <p role="status">Solicitud de prueba completada para {confirmedPlan}. Sin envío ni cobro.</p>}
    </form>
  </details>;
}
