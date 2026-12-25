// Datos por país para el Radar de comercio (fase 3): población (Banco Mundial) e impuesto general
// al consumo (IVA o similar). Escribe app/prototipos/arkez-integrado/trade-radar-countries.json.
// Uso: node scripts/build-trade-countries.mjs
import { readFileSync, writeFileSync } from "node:fs";

const dir = new URL("../app/prototipos/arkez-integrado/", import.meta.url);
const trade = JSON.parse(readFileSync(new URL("trade-radar-data.json", dir), "utf8"));
const isos = [...new Set(trade.products.flatMap((p) => [...p.buyers, ...p.sellers].map((r) => r.iso)))].sort();

// Tasa general del impuesto al consumo vigente en 2026, según la autoridad tributaria de cada país.
// rate: null cuando no hay una tasa nacional única. note: matiz que se muestra en la tarjeta.
const consumptionTax = {
  ARE: { rate: 5, name: "IVA" }, ARG: { rate: 21, name: "IVA" }, AUS: { rate: 10, name: "GST" },
  AUT: { rate: 20, name: "IVA" }, BEL: { rate: 21, name: "IVA" },
  BRA: { rate: null, name: "ICMS, IPI, PIS y COFINS", note: "Brasil cobra varios impuestos que cambian por estado y producto, y está en transición a un IVA dual (CBS e IBS)." },
  CAN: { rate: 5, name: "GST", note: "Más el impuesto de cada provincia: el total llega hasta el 15 %." },
  CHE: { rate: 8.1, name: "IVA" }, CHL: { rate: 19, name: "IVA" }, CHN: { rate: 13, name: "IVA" },
  CZE: { rate: 21, name: "IVA" }, DEU: { rate: 19, name: "IVA" }, EGY: { rate: 14, name: "IVA" },
  ESP: { rate: 21, name: "IVA" }, FRA: { rate: 20, name: "IVA" }, GBR: { rate: 20, name: "VAT" },
  HKG: { rate: 0, name: "sin IVA", note: "Hong Kong no cobra IVA ni impuesto general al consumo." },
  IDN: { rate: 12, name: "IVA", note: "Para la mayoría de bienes la tasa efectiva es 11 %; el 12 % pleno aplica a bienes de lujo." },
  IND: { rate: 18, name: "GST", note: "India tiene tasas de 5 %, 18 % y 40 % según el producto; 18 % es la general." },
  IRL: { rate: 23, name: "IVA" }, ISR: { rate: 18, name: "IVA" }, ITA: { rate: 22, name: "IVA" },
  JPN: { rate: 10, name: "impuesto al consumo" }, KOR: { rate: 10, name: "IVA" }, MEX: { rate: 16, name: "IVA" },
  MYS: { rate: 10, name: "impuesto a las ventas (SST)", note: "Algunos bienes pagan 5 % y otros están exentos." },
  NLD: { rate: 21, name: "IVA" }, PAK: { rate: 18, name: "impuesto a las ventas" }, POL: { rate: 23, name: "IVA" },
  RUS: { rate: 22, name: "IVA" }, SAU: { rate: 15, name: "IVA" }, SGP: { rate: 9, name: "GST" },
  SVK: { rate: 23, name: "IVA" }, SWE: { rate: 25, name: "IVA" }, THA: { rate: 7, name: "IVA" },
  TUR: { rate: 20, name: "IVA" }, TWN: { rate: 5, name: "impuesto al valor agregado" },
  USA: { rate: null, name: "sin IVA federal", note: "Estados Unidos no tiene IVA: cada estado cobra impuesto a las ventas, de 0 % a cerca de 10 %." },
  VNM: { rate: 10, name: "IVA", note: "Muchos bienes tienen una rebaja temporal al 8 %." },
};
// Taiwán no está en el Banco Mundial: población de la Dirección General de Presupuesto (DGBAS), 2025.
const extraPopulation = { TWN: { value: 23_400_000, year: 2025, source: "DGBAS de Taiwán" } };

async function get(url) {
  for (let i = 1; i <= 5; i++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (response.ok) return await response.json();
    } catch { /* reintento */ }
    await new Promise((r) => setTimeout(r, 2000 * i));
  }
  throw new Error("No respondió " + url);
}

const population = {};
const codes = isos.filter((iso) => !extraPopulation[iso]);
const body = await get(`https://api.worldbank.org/v2/country/${codes.join(";")}/indicator/SP.POP.TOTL?format=json&mrv=1&per_page=500`);
for (const row of body[1] ?? []) if (row.value) population[row.countryiso3code] = { value: row.value, year: Number(row.date), source: "Banco Mundial" };
Object.assign(population, extraPopulation);

const countries = {};
for (const iso of isos) {
  countries[iso] = { population: population[iso] ?? null, tax: consumptionTax[iso] ?? null };
}
const missing = isos.filter((iso) => !population[iso]);
const buyers = new Set(trade.products.flatMap((p) => p.buyers.map((r) => r.iso)));
const noTax = [...buyers].filter((iso) => !consumptionTax[iso]);
writeFileSync(new URL("trade-radar-countries.json", dir), JSON.stringify({ built: new Date().toISOString().slice(0, 10), taxYear: 2026, countries }, null, 1) + "\n");
console.log(`${isos.length} países · sin población: ${missing.join(", ") || "ninguno"} · compradores sin impuesto: ${noTax.join(", ") || "ninguno"}`);
