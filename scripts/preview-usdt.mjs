// Monitor: dónde te pagan más pesos por cada USDT hoy (CriptoYa), frente a la tasa de referencia del día.
const usdtRoot = "/api/monitor/usdt";
const usdtCountries = {
  co: { fiat: "cop", currency: "COP" },
  mx: { fiat: "mxn", currency: "MXN" },
  pe: { fiat: "pen", currency: "PEN" },
};
const usdtNames = {
  binancep2p: "Binance P2P", okexp2p: "OKX P2P", bybitp2p: "Bybit P2P", bitgetp2p: "Bitget P2P", kucoinp2p: "KuCoin P2P",
  htxp2p: "HTX P2P", bingxp2p: "BingX P2P", bitso: "Bitso", cryptomktpro: "CryptoMarket Pro", mexcp2p: "MEXC P2P", eldoradop2p: "El Dorado P2P", lemoncash: "Lemon Cash", vitawallet: "Vita Wallet",
  satoshitango: "SatoshiTango", buenbit: "Buenbit", fiwind: "Fiwind", cryptomkt: "CryptoMarket", bitsoalpha: "Bitso Alpha",
};
const usdtName = (id) => usdtNames[id] ?? id.replace(/p2p$/, " P2P").replace(/^./, (c) => c.toUpperCase());

function usdtJson(status, body, maxAge) {
  return new Response(JSON.stringify(body), { status, headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": maxAge ? `public, max-age=${maxAge}` : "no-store",
  } });
}

export function createUsdtQuotes({ load = fetch, now = Date.now, ttl = 5 * 60_000 } = {}) {
  const cache = new Map();
  async function fetchJson(url) {
    const response = await load(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(4000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  }
  async function reference(country, currency) {
    // Colombia: la TRM oficial (Superfinanciera, datos.gov.co). México y Perú: tasa de mercado del día.
    if (country === "co") {
      const [row] = await fetchJson("https://www.datos.gov.co/resource/32sa-8pi3.json?$order=vigenciadesde%20DESC&$limit=1");
      const rate = Number(row?.valor);
      if (!(rate > 0)) throw new Error("TRM no disponible");
      return { rate, label: "TRM oficial", source: "Superintendencia Financiera de Colombia (datos.gov.co)", date: String(row.vigenciadesde).slice(0, 10) };
    }
    const data = await fetchJson("https://open.er-api.com/v6/latest/USD");
    const rate = Number(data?.rates?.[currency]);
    if (!(rate > 0)) throw new Error("Tasa de referencia no disponible");
    return { rate, label: "Tasa de mercado", source: "ExchangeRate-API (open.er-api.com)", date: new Date((data.time_last_update_unix ?? 0) * 1000).toISOString().slice(0, 10) };
  }
  async function build(country) {
    const { fiat, currency } = usdtCountries[country];
    const [raw, ref] = await Promise.all([fetchJson(`https://criptoya.com/api/usdt/${fiat}/100`), reference(country, currency)]);
    const fresh = now() / 1000 - 6 * 60 * 60;
    const quotes = Object.entries(raw ?? {})
      .filter(([, q]) => Number.isFinite(q?.totalBid) && q.totalBid > 0 && (q.time ?? 0) > fresh)
      // Fuera ofertas absurdas: más de 15 % lejos de la referencia.
      .filter(([, q]) => Math.abs(q.totalBid / ref.rate - 1) < 0.15)
      .map(([id, q]) => ({ id, name: usdtName(id), p2p: /p2p$/.test(id), bid: q.totalBid, gap: (q.totalBid / ref.rate - 1) * 100 }))
      .sort((a, b) => b.bid - a.bid)
      .slice(0, 8);
    if (!quotes.length) throw new Error("Sin cotizaciones");
    return { country, currency, reference: ref, quotes, asOf: new Date(now()).toISOString(), source: "CriptoYa (criptoya.com)" };
  }
  return async function usdtQuotes(url) {
    const country = url.searchParams.get("pais") ?? "";
    if (!Object.hasOwn(usdtCountries, country)) return usdtJson(400, { ok: false, error: "País no disponible" });
    const hit = cache.get(country);
    if (hit && hit.expires > now()) return usdtJson(200, { ok: true, ...hit.body }, 300);
    try {
      const body = await build(country);
      cache.set(country, { body, expires: now() + ttl });
      return usdtJson(200, { ok: true, ...body }, 300);
    } catch {
      // Si la fuente falla, sirve el último dato bueno marcado como viejo.
      if (hit) return usdtJson(200, { ok: true, stale: true, ...hit.body }, 60);
      return usdtJson(503, { ok: false, error: "Cotizaciones no disponibles ahora" });
    }
  };
}

export { usdtRoot };
