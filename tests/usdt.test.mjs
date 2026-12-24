import assert from "node:assert/strict";
import test from "node:test";
import { createUsdtQuotes, usdtRoot } from "../scripts/preview-usdt.mjs";

const reply = (body, status = 200) => new Response(JSON.stringify(body), { status });
const t0 = 1_798_000_000_000;

function fakeLoad(calls, fail = false) {
  return async (url) => {
    calls.push(url);
    if (fail) return reply({}, 503);
    if (url.includes("datos.gov.co")) return reply([{ valor: "3450.9", vigenciadesde: "2026-12-24T00:00:00.000" }]);
    if (url.includes("open.er-api.com")) return reply({ time_last_update_unix: t0 / 1000, rates: { MXN: 19.93, PEN: 3.48 } });
    const now = t0 / 1000;
    if (url.includes("/pen/")) return reply({ buda: { totalBid: 3.44, time: now } });
    return reply({
      buda: { totalBid: 3353.8, time: now },
      binancep2p: { totalBid: 3376.7, time: now },
      viejo: { totalBid: 3440, time: now - 24 * 3600 },
      absurdo: { totalBid: 2000, time: now },
    });
  };
}

test("USDT: ordena de mayor a menor, quita ofertas viejas y absurdas y usa la TRM en Colombia", async () => {
  const calls = [];
  const quotes = createUsdtQuotes({ load: fakeLoad(calls), now: () => t0 });
  const response = await quotes(new URL(`https://x${usdtRoot}?pais=co`));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(body.quotes.map((q) => q.id), ["binancep2p", "buda"]);
  assert.equal(body.quotes[0].p2p, true);
  assert.equal(body.reference.label, "TRM oficial");
  assert.equal(body.reference.rate, 3450.9);
  assert.ok(body.quotes[0].gap < 0);
  await quotes(new URL(`https://x${usdtRoot}?pais=co`));
  assert.equal(calls.length, 2, "la segunda consulta sale de la caché");
});

test("USDT: rechaza países sin datos y responde 503 si la fuente falla sin caché", async () => {
  const quotes = createUsdtQuotes({ load: fakeLoad([], true), now: () => t0 });
  assert.equal((await quotes(new URL(`https://x${usdtRoot}?pais=gt`))).status, 400);
  assert.equal((await quotes(new URL(`https://x${usdtRoot}?pais=todos`))).status, 503);
  assert.equal((await quotes(new URL(`https://x${usdtRoot}?pais=mx`))).status, 503);
});

test("USDT: si la fuente falla después, sirve el último dato marcado como viejo", async () => {
  let time = t0, fail = false;
  const load = async (url, init) => fail ? reply({}, 503) : fakeLoad([])(url, init);
  const quotes = createUsdtQuotes({ load, now: () => time });
  await quotes(new URL(`https://x${usdtRoot}?pais=pe`));
  time += 10 * 60_000; fail = true;
  const body = await (await quotes(new URL(`https://x${usdtRoot}?pais=pe`))).json();
  assert.equal(body.stale, true);
});

test("USDT: el resumen de todos los países trae el mejor precio de cada uno", async () => {
  const quotes = createUsdtQuotes({ load: fakeLoad([]), now: () => t0 });
  const body = await (await quotes(new URL(`https://x${usdtRoot}?pais=todos`))).json();
  assert.equal(body.countries.length, 10);
  const co = body.countries.find((c) => c.country === "co");
  assert.equal(co.best.id, "binancep2p");
  assert.equal(body.countries.find((c) => c.country === "ar").ok, false, "sin tasa de referencia no se inventa el dato");
});
