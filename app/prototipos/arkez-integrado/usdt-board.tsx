"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "./language";
import { DollarRadar, radarCountries as countries, type RadarCountry } from "./dollar-radar";

// Dónde te pagan más moneda local por cada USDT hoy. Datos en vivo de CriptoYa, servidos por /api/monitor/usdt (caché de 5 minutos).
type Quote = { id: string; name: string; p2p: boolean; bid: number; gap: number };
type Board = { ok: true; currency: string; reference: { rate: number; label: string; source: string; date: string }; quotes: Quote[]; asOf: string; stale?: boolean };


export function UsdtBoard() {
  const { locale } = useLanguage();
  const es = locale === "es";
  const [country, setCountry] = useState<RadarCountry>("co");
  const [state, setState] = useState<{ country: string; board?: Board; error?: boolean }>({ country: "" });
  useEffect(() => {
    let alive = true;
    fetch(`/api/monitor/usdt?pais=${country}`)
      .then((r) => r.ok ? r.json() : Promise.reject(new Error(String(r.status))))
      .then((board: Board) => { if (alive) setState({ country, board }); })
      .catch(() => { if (alive) setState({ country, error: true }); });
    return () => { alive = false; };
  }, [country]);
  const loading = state.country !== country;
  const board = loading ? undefined : state.board;
  const n = (v: number, d = 2) => v.toLocaleString(es ? "es-CO" : "en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  const best = board?.quotes[0];
  const amount = 300;
  const lost = best && board ? (board.reference.rate - best.bid) * amount : 0;
  const time = board ? new Date(board.asOf).toLocaleTimeString(es ? "es-CO" : "en-US", { hour: "2-digit", minute: "2-digit" }) : "";
  return <section className="ub" aria-labelledby="ub-title">
    <p className="rm-kicker">{es ? "En vivo · radar del dólar en Latinoamérica" : "Live · Latin America dollar radar"}</p>
    <h2 id="ub-title">{es ? "¿Dónde te pagan más por tu dólar hoy?" : "Where do you get the most for your dollar today?"}</h2>
    <p className="ub-lede">{es
      ? "Cada punto es un país. Pasa el cursor (o toca en el celular) para ver cuánto te pagan hoy por cada dólar digital (USDT), ya con comisiones, frente a la tasa de referencia. Al tocarlo, abajo aparecen todas sus plataformas. Se actualiza solo cada 5 minutos."
      : "Each dot is a country. Hover (or tap on your phone) to see how much you get today for each digital dollar (USDT), after fees, versus the reference rate. Tap it to list all its platforms below. It refreshes itself every 5 minutes."}</p>
    <DollarRadar selected={country} onSelect={setCountry} />
    <h3 className="ub-sub" id="ub-detalle">{es ? "Todas las plataformas de " : "Every platform in "}{(countries.find((c) => c.id === country) ?? countries[0])[es ? "es" : "en"]}</h3>
    <div className="ub-tabs" role="group" aria-label={es ? "País" : "Country"}>
      {countries.map((c) => <button key={c.id} type="button" aria-pressed={country === c.id} onClick={() => setCountry(c.id)}>{es ? c.es : c.en}</button>)}
    </div>
    {loading && <p className="ub-status" role="status">{es ? "Consultando precios…" : "Fetching prices…"}</p>}
    {!loading && state.error && <p className="ub-status" role="status">{es ? "Los precios no están disponibles en este momento. Vuelve a intentarlo en unos minutos." : "Prices are not available right now. Try again in a few minutes."}</p>}
    {board && best && <div className="ub-body">
      <div className="ub-side"><div className="ub-ref">
        <p>{board.reference.label === "TRM oficial" ? (es ? "TRM oficial de hoy" : "Today's official TRM") : (es ? "Tasa de referencia de hoy" : "Today's reference rate")}</p>
        <strong>{n(board.reference.rate)} <small>{board.currency}</small></strong>
        <p className="ub-best">{es
          ? <>Lo mejor que pagan hoy: <b>{n(best.bid)}</b> por USDT. Al cambiar US$ {amount} {lost > 0 ? "dejas de recibir" : "recibes"} unos <b>{n(Math.abs(lost), 0)} {board.currency}</b> {lost > 0 ? "frente a" : "más que con"} la tasa {board.reference.label === "TRM oficial" ? "oficial" : "de referencia"}.</>
          : <>The best price today: <b>{n(best.bid)}</b> per USDT. Changing US${amount}, you get about <b>{n(Math.abs(lost), 0)} {board.currency}</b> {lost > 0 ? "less" : "more"} than at the {board.reference.label === "TRM oficial" ? "official" : "reference"} rate.</>}</p>
      </div>
      <div className="ub-how">
        <h3>{es ? "Cómo hacerlo, en 3 pasos" : "How to do it, in 3 steps"}</h3>
        <ol>
          <li>{es ? "Abre cuenta y verifica tu identidad en la plataforma, en tu país. Hazlo antes de necesitar el dinero: la verificación puede tardar días." : "Open an account and verify your identity on the platform, in your country. Do it before you need the money: verification can take days."}</li>
          <li>{es ? "Recibe los USDT en tu dirección de esa plataforma. Revisa la red (por ejemplo TRON o Ethereum): si la red no coincide, el dinero se pierde." : "Receive the USDT at your address on that platform. Check the network (for example TRON or Ethereum): if the network does not match, the money is lost."}</li>
          <li>{es ? "Vende los USDT por pesos y pásalos a tu cuenta bancaria. Haz primero una prueba con poco dinero." : "Sell the USDT for local currency and move it to your bank account. Do a small test first."}</li>
        </ol>
        <p className="ub-warn">{es
          ? "P2P es otra persona, no la plataforma: paga solo dentro de la app y nunca liberes los USDT antes de ver el dinero en tu banco. La venta de cripto puede tener impuestos en tu país."
          : "P2P means another person, not the platform: pay only inside the app and never release the USDT before you see the money in your bank. Selling crypto may be taxed in your country."}</p>
      </div>
      </div>
      <ol className="ub-list">
        {board.quotes.map((q, i) => <li key={q.id} data-best={i === 0 || undefined}>
          <span className="ub-name"><span translate="no">{q.name}</span><small>{q.p2p ? (es ? "P2P: vendes a otra persona" : "P2P: you sell to another person") : (es ? "Exchange: vendes a la plataforma" : "Exchange: you sell to the platform")}</small></span>
          <b>{n(q.bid)}</b>
          <span className="ub-gap" data-neg={q.gap < 0 || undefined}>{q.gap > 0 ? "+" : ""}{n(q.gap, 1)} %</span>
        </li>)}
      </ol>
      <p className="ub-source">{es
        ? <>Precios de CriptoYa (criptoya.com), venta de 100 USDT con comisiones incluidas, actualizados a las {time}{board.stale ? " (último dato disponible)" : ""}. Referencia: {board.reference.source}, {board.reference.date}. Son precios publicados, no garantizados, y no son una recomendación de ninguna plataforma.</>
        : <>Prices from CriptoYa (criptoya.com), selling 100 USDT with fees included, updated at {time}{board.stale ? " (latest available)" : ""}. Reference: {board.reference.source}, {board.reference.date}. These are published prices, not guaranteed, and not a recommendation of any platform.</>}</p>
    </div>}
  </section>;
}
