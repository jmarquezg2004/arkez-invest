// Radar de comercio: quién compra y quién vende cada producto, cuánto creció en 5 años y qué arancel general paga.
// Fuentes públicas sin clave: ONU Comtrade (vista pública de la API) y Banco Mundial WITS (TRAINS).
// Uso: node scripts/build-trade-radar.mjs   → escribe app/prototipos/arkez-integrado/trade-radar-data.json
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const map = JSON.parse(readFileSync(new URL("app/prototipos/arkez-integrado/world-map.json", root), "utf8"));
const out = new URL("app/prototipos/arkez-integrado/trade-radar-data.json", root);
const year = 2024, base = 2019, top = 12, tariffTop = 6;

// hs: código para Comtrade (4 o 6 dígitos); tariff: línea de 6 dígitos que representa el producto en WITS.
export const products = [
  { id: "cafe", hs: "0901", tariff: "090111", es: "Café", en: "Coffee", icon: "☕" },
  { id: "cacao", hs: "1801", tariff: "180100", es: "Cacao en grano", en: "Cocoa beans", icon: "🍫" },
  { id: "aguacate", hs: "080440", tariff: "080440", es: "Aguacate", en: "Avocado", icon: "🥑" },
  { id: "banano", hs: "0803", tariff: "080390", es: "Banano", en: "Bananas", icon: "🍌" },
  { id: "flores", hs: "0603", tariff: "060311", es: "Flores frescas", en: "Cut flowers", icon: "💐" },
  { id: "soya", hs: "1201", tariff: "120190", es: "Soya", en: "Soybeans", icon: "🌱" },
  { id: "carne", hs: "0202", tariff: "020230", es: "Carne de res congelada", en: "Frozen beef", icon: "🥩" },
  { id: "camaron", hs: "0306", tariff: "030617", es: "Camarón y crustáceos", en: "Shrimp and crustaceans", icon: "🦐" },
  { id: "vino", hs: "2204", tariff: "220421", es: "Vino", en: "Wine", icon: "🍷" },
  { id: "cobre", hs: "7403", tariff: "740311", es: "Cobre refinado", en: "Refined copper", icon: "🟠" },
  { id: "litio", hs: "283691", tariff: "283691", es: "Carbonato de litio", en: "Lithium carbonate", icon: "🔋" },
  { id: "oro", hs: "7108", tariff: "710812", es: "Oro", en: "Gold", icon: "🥇" },
  { id: "petroleo", hs: "2709", tariff: "270900", es: "Petróleo crudo", en: "Crude oil", icon: "🛢️" },
  { id: "chips", hs: "8542", tariff: "854231", es: "Chips y circuitos", en: "Chips and circuits", icon: "💾" },
  { id: "medicamentos", hs: "3004", tariff: "300490", es: "Medicamentos", en: "Medicines", icon: "💊" },
];

// La UE tiene un arancel externo común: WITS lo publica para el bloque (918).
const eu = new Set(["AUT", "BEL", "BGR", "HRV", "CYP", "CZE", "DNK", "EST", "FIN", "FRA", "DEU", "GRC", "HUN", "IRL", "ITA", "LVA", "LTU", "LUX", "MLT", "NLD", "POL", "PRT", "ROU", "SVK", "SVN", "ESP", "SWE"]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, parse = "json", tries = 4) {
  for (let i = 0; i < tries; i++) {
    try {
      const response = await fetch(url, { headers: { Accept: parse === "json" ? "application/json" : "application/xml" }, signal: AbortSignal.timeout(30_000) });
      if (response.ok) return parse === "json" ? response.json() : response.text();
      if (response.status !== 429 && response.status < 500) return null;
    } catch {}
    await sleep(2000 * (i + 1));
  }
  return null;
}

async function flows(hs, flow, period) {
  const url = `https://comtradeapi.un.org/public/v1/preview/C/A/HS?period=${period}&partnerCode=0&cmdCode=${hs}&flowCode=${flow}&maxRecords=500&includeDesc=true`;
  const data = await get(url);
  await sleep(1200);
  const rows = new Map();
  for (const r of data?.data ?? []) {
    // Solo países con forma en el mapa (quita agregados como "Other Asia, nes").
    if (!r.reporterISO || !map[r.reporterISO] || !(r.primaryValue > 0)) continue;
    rows.set(r.reporterISO, (rows.get(r.reporterISO) ?? 0) + r.primaryValue);
  }
  return rows;
}

async function tariff(iso3, line) {
  const code = eu.has(iso3) ? 918 : map[iso3]?.n;
  if (!code) return null;
  for (const y of [2024, 2023, 2022, 2021]) {
    const xml = await get(`https://wits.worldbank.org/API/V1/SDMX/V21/datasource/TRN/reporter/${code}/partner/000/product/${line}/year/${y}/datatype/reported`, "text", 2);
    await sleep(500);
    const value = xml?.match(/OBS_VALUE="([0-9.]+)"/)?.[1];
    if (value !== undefined) return { rate: Number(value), year: y, eu: eu.has(iso3) };
  }
  return null;
}

function rank(now, then) {
  const total = [...now.values()].reduce((a, b) => a + b, 0);
  return { total, rows: [...now.entries()].sort((a, b) => b[1] - a[1]).slice(0, top).map(([iso, value]) => ({
    iso, value: Math.round(value), share: value / total * 100, growth: then.get(iso) ? (value / then.get(iso) - 1) * 100 : null,
  })) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const result = { year, base, source: "ONU Comtrade (comtradeapi.un.org, vista pública) y Banco Mundial WITS-TRAINS", built: new Date().toISOString().slice(0, 10), products: [] };
  for (const p of products) {
    const [x, x0, m, m0] = [await flows(p.hs, "X", year), await flows(p.hs, "X", base), await flows(p.hs, "M", year), await flows(p.hs, "M", base)];
    if (!x.size || !m.size) { console.error("sin datos", p.id); continue; }
    const sellers = rank(x, x0), buyers = rank(m, m0);
    for (const b of buyers.rows.slice(0, tariffTop)) b.tariff = await tariff(b.iso, p.tariff);
    result.products.push({ ...p, sellers: sellers.rows, buyers: buyers.rows, exportTotal: Math.round(sellers.total), importTotal: Math.round(buyers.total), reporters: { sellers: x.size, buyers: m.size } });
    console.log(p.id, "vendedores", x.size, "compradores", m.size, "1.º", sellers.rows[0]?.iso, buyers.rows[0]?.iso);
  }
  writeFileSync(out, JSON.stringify(result));
  console.log("listo:", result.products.length, "productos");
}
