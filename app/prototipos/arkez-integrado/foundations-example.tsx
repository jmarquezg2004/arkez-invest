"use client";

import { useState } from "react";
import { useLanguage } from "./language";

export function DailyResetExample() {
  const { locale } = useLanguage();
  const [first, setFirst] = useState(10);
  const [second, setSecond] = useState(-10);
  const spanish = locale === "es";
  const format = new Intl.NumberFormat(spanish ? "es-CO" : "en-US", { maximumFractionDigits: 2 });
  const values = [1, 2].map(multiplier =>
    100 * (1 + multiplier * first / 100) * (1 + multiplier * second / 100));

  return <figure className="arkez-daily-reset" data-arkez-localized>
    <figcaption><strong>{spanish ? "Simula dos días de un índice" : "Simulate two days of an index"}</strong><br />
      {spanish ? "Valor inicial de 100. Ejemplo ficticio sin costos." : "Starting value of 100. Fictional example without costs."}</figcaption>
    <div className="arkez-daily-reset-controls">
      <label>{spanish ? "Día 1" : "Day 1"} · {first} %<input type="range" min="-25" max="25" step="1" value={first} onChange={event => setFirst(Number(event.target.value))} /></label>
      <label>{spanish ? "Día 2" : "Day 2"} · {second} %<input type="range" min="-25" max="25" step="1" value={second} onChange={event => setSecond(Number(event.target.value))} /></label>
    </div>
    <dl aria-live="polite">
      <div><dt>{spanish ? "Índice" : "Index"}</dt><dd>{format.format(values[0])}</dd></div>
      <div><dt>{spanish ? "Fondo 2× diario ideal" : "Ideal daily 2× fund"}</dt><dd>{format.format(values[1])}</dd></div>
    </dl>
  </figure>;
}
