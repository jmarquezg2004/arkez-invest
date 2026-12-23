"use client";

import { useState } from "react";
import { Pause, Play } from "lucide-react";
import { radar } from "./radar-lab";
import { useLanguage } from "./language";

// Cinta de contexto: cierres semanales reales del Radar (no precios en vivo), con fecha y fuente visibles.
type Item = { label: string; en: string; kind: "price" | "level"; key: string; unit?: "%" | "pb" | "" ; digits?: number };
const items: readonly Item[] = [
  { label: "S&P 500 (SPY)", en: "S&P 500 (SPY)", kind: "price", key: "SPY", digits: 2 },
  { label: "Nasdaq 100 (QQQ)", en: "Nasdaq 100 (QQQ)", kind: "price", key: "QQQ", digits: 2 },
  { label: "Bono EE. UU. 10 años", en: "US 10-year yield", kind: "level", key: "us10y", unit: "pb", digits: 2 },
  { label: "Índice del dólar", en: "Dollar index", kind: "level", key: "dxy", digits: 1 },
  { label: "Oro (GLD)", en: "Gold (GLD)", kind: "price", key: "GLD", digits: 2 },
  { label: "Bitcoin", en: "Bitcoin", kind: "price", key: "BTC", digits: 0 },
  { label: "Dólar / peso mexicano", en: "USD / Mexican peso", kind: "level", key: "usdmxn", digits: 2 },
  { label: "Dólar / peso colombiano", en: "USD / Colombian peso", kind: "level", key: "usdcop", digits: 0 },
];

function lastTwo(row: (number | null)[] | undefined) {
  const values = (row ?? []).filter((v): v is number => v !== null);
  return [values.at(-2), values.at(-1)] as const;
}

export function ContextTicker() {
  const { locale } = useLanguage();
  const es = locale === "es";
  const [paused, setPaused] = useState(false);
  const fmt = (n: number, d = 2) => new Intl.NumberFormat(es ? "es-CO" : "en-US", { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
  const date = new Intl.DateTimeFormat(es ? "es-CO" : "en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(radar.asOf + "T00:00:00Z"));
  const cells = items.flatMap((item) => {
    const [prev, last] = lastTwo(item.kind === "price" ? radar.prices[item.key] : radar.levels[item.key]);
    if (prev === undefined || last === undefined) return [];
    const bp = item.unit === "pb";
    const change = bp ? (last - prev) * 100 : (last / prev - 1) * 100;
    const value = bp ? `${fmt(last, 2)} %` : fmt(last, item.digits);
    const delta = bp ? `${change > 0 ? "+" : ""}${fmt(change, 0)} pb` : `${change > 0 ? "+" : ""}${fmt(change, 1)} %`;
    return [{ id: item.key, label: es ? item.label : item.en, value, delta, up: change > 0, flat: Math.abs(change) < .05 }];
  });
  const row = cells.map((c) => <li key={c.id}><span>{c.label}</span><b>{c.value}</b><i data-dir={c.flat ? "flat" : c.up ? "up" : "down"}>{c.flat ? "=" : c.up ? "▲" : "▼"} {c.delta}</i></li>);
  return <aside className="ctx" aria-label={es ? "Contexto de mercado de la última semana" : "Market context for the last week"} data-paused={paused || undefined}>
    <p className="ctx-note">{es ? `Cierre semanal · ${date}` : `Weekly close · ${date}`}<small>{es ? "Yahoo Finance · no son precios en vivo" : "Yahoo Finance · not live prices"}</small></p>
    <div className="ctx-track"><ul className="ctx-row">{row}</ul><ul className="ctx-row" aria-hidden="true">{row}</ul></div>
    <button type="button" className="ctx-pause" onClick={() => setPaused((p) => !p)} aria-label={paused ? (es ? "Reanudar la cinta" : "Resume ticker") : (es ? "Pausar la cinta" : "Pause ticker")}>{paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}</button>
  </aside>;
}
