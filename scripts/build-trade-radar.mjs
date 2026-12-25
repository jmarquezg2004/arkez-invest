// Radar de comercio: quién compra y quién vende cada producto, cuánto creció en 5 años y qué arancel general paga.
// Fuentes públicas sin clave: ONU Comtrade (vista pública de la API) y Banco Mundial WITS (TRAINS).
// Uso: node scripts/build-trade-radar.mjs   → escribe app/prototipos/arkez-integrado/trade-radar-data.json
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = new URL("../", import.meta.url);
const map = JSON.parse(readFileSync(new URL("app/prototipos/arkez-integrado/world-map.json", root), "utf8"));
const out = new URL("app/prototipos/arkez-integrado/trade-radar-data.json", root);
const year = 2025, base = 2019, top = 12, tariffTop = 6;

// hs: código para Comtrade (4 o 6 dígitos); tariff: línea de 6 dígitos que representa el producto en WITS.
// group: "mundo" = los 15 productos con más comercio en 2025 (calculado entre unos 40 candidatos);
// "latam" = productos donde Latinoamérica compite. tariff: líneas de 6 dígitos que lo representan en WITS, en orden.
export const products = [
  { id: "chips", hs: "8542", tariff: ["854231"], es: "Chips y circuitos", en: "Chips and circuits", icon: "💾", groups: ["mundo", "latam"] },
  { id: "petroleo", hs: "2709", tariff: ["270900"], es: "Petróleo crudo", en: "Crude oil", icon: "🛢️", groups: ["mundo", "latam"] },
  { id: "autos", hs: "8703", tariff: ["870323"], es: "Autos", en: "Cars", icon: "🚗", groups: ["mundo"] },
  { id: "oro", hs: "7108", tariff: ["710812"], es: "Oro", en: "Gold", icon: "🥇", groups: ["mundo", "latam"] },
  { id: "computadores", hs: "8471", tariff: ["847130"], es: "Computadores", en: "Computers", icon: "💻", groups: ["mundo"] },
  { id: "combustibles", hs: "2710", tariff: ["271019", "271012"], es: "Combustibles refinados", en: "Refined fuels", icon: "⛽", groups: ["mundo"] },
  { id: "celulares", hs: "8517", tariff: ["851713", "851712"], es: "Celulares y equipos de red", en: "Phones and network equipment", icon: "📱", groups: ["mundo"] },
  { id: "medicamentos", hs: "3004", tariff: ["300490"], es: "Medicamentos", en: "Medicines", icon: "💊", groups: ["mundo", "latam"] },
  { id: "gas", hs: "2711", tariff: ["271111"], es: "Gas natural", en: "Natural gas", icon: "🔥", groups: ["mundo"] },
  { id: "autopartes", hs: "8708", tariff: ["870899"], es: "Autopartes", en: "Car parts", icon: "⚙️", groups: ["mundo"] },
  { id: "vacunas", hs: "3002", tariff: ["300215", "300210"], es: "Vacunas y biológicos", en: "Vaccines and biologics", icon: "💉", groups: ["mundo"] },
  { id: "turbinas", hs: "8411", tariff: ["841191"], es: "Turbinas y motores de avión", en: "Turbines and jet engines", icon: "✈️", groups: ["mundo"] },
  { id: "partes-pc", hs: "8473", tariff: ["847330"], es: "Partes de computador", en: "Computer parts", icon: "🖥️", groups: ["mundo"] },
  { id: "equipo-medico", hs: "9018", tariff: ["901890"], es: "Equipo médico", en: "Medical equipment", icon: "🩺", groups: ["mundo"] },
  { id: "camiones", hs: "8704", tariff: ["870421"], es: "Camiones", en: "Trucks", icon: "🚚", groups: ["mundo"] },
  { id: "cafe", hs: "0901", tariff: ["090111"], es: "Café", en: "Coffee", icon: "☕", groups: ["latam"] },
  { id: "cacao", hs: "1801", tariff: ["180100"], es: "Cacao en grano", en: "Cocoa beans", icon: "🍫", groups: ["latam"] },
  { id: "aguacate", hs: "080440", tariff: ["080440"], es: "Aguacate", en: "Avocado", icon: "🥑", groups: ["latam"] },
  { id: "banano", hs: "0803", tariff: ["080390"], es: "Banano", en: "Bananas", icon: "🍌", groups: ["latam"] },
  { id: "flores", hs: "0603", tariff: ["060311"], es: "Flores frescas", en: "Cut flowers", icon: "💐", groups: ["latam"] },
  { id: "soya", hs: "1201", tariff: ["120190"], es: "Soya", en: "Soybeans", icon: "🌱", groups: ["latam"] },
  { id: "carne", hs: "0202", tariff: ["020230"], es: "Carne de res congelada", en: "Frozen beef", icon: "🥩", groups: ["latam"] },
  { id: "camaron", hs: "0306", tariff: ["030617"], es: "Camarón y crustáceos", en: "Shrimp and crustaceans", icon: "🦐", groups: ["latam"] },
  { id: "vino", hs: "2204", tariff: ["220421"], es: "Vino", en: "Wine", icon: "🍷", groups: ["latam"] },
  { id: "cobre", hs: "7403", tariff: ["740311"], es: "Cobre refinado", en: "Refined copper", icon: "🟠", groups: ["latam"] },
  { id: "litio", hs: "283691", tariff: ["283691"], es: "Carbonato de litio", en: "Lithium carbonate", icon: "🔋", groups: ["latam"] },
];

// La UE tiene un arancel externo común: WITS lo publica para el bloque (918).
const eu = new Set(["AUT", "BEL", "BGR", "HRV", "CYP", "CZE", "DNK", "EST", "FIN", "FRA", "DEU", "GRC", "HUN", "IRL", "ITA", "LVA", "LTU", "LUX", "MLT", "NLD", "POL", "PRT", "ROU", "SVK", "SVN", "ESP", "SWE"]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, parse = "json", tries = 8, timeout = 30_000) {
  for (let i = 0; i < tries; i++) {
    try {
      const response = await fetch(url, { headers: { Accept: parse === "json" ? "application/json" : "application/xml" }, signal: AbortSignal.timeout(timeout) });
      if (process.env.TRADE_DEBUG) console.error(response.status, url.slice(40, 150));
      if (response.ok) return await (parse === "json" ? response.json() : response.text());
      if (response.status === 404) return parse === "json" ? { data: [] } : ""; // sin datos para esa consulta
      if (response.status !== 429 && response.status < 500) return null;
    } catch {}
    await sleep(4000 * (i + 1));
  }
  return null;
}

// Países grandes que no reportan a la ONU (Taiwán nunca; Vietnam, Emiratos y Rusia con atraso):
// se estiman con lo que sus socios dicen que les compraron o vendieron ("espejo").
const mirrors = { TWN: 490, VNM: 704, ARE: 784, RUS: 643 };

async function query(hs, flow, period, partner = 0) {
  const url = `https://comtradeapi.un.org/public/v1/preview/C/A/HS?period=${period}&partnerCode=${partner}&cmdCode=${hs}&flowCode=${flow}&maxRecords=500&includeDesc=true`;
  // Caché local de respuestas (TRADE_CACHE=carpeta) para no repetir descargas al reconstruir.
  const dir = process.env.TRADE_CACHE ?? join(tmpdir(), "arkez-trade-cache");
  const file = join(dir, createHash("sha1").update(url).digest("hex") + ".json");
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  const data = await get(url);
  await sleep(2500);
  if (!data) { console.error("sin respuesta:", url); return []; }
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, JSON.stringify(data.data ?? []));
  return data.data ?? [];
}

async function flows(hs, flow, period) {
  const rows = new Map(), estimated = new Set();
  for (const r of await query(hs, flow, period)) {
    // Solo países con forma en el mapa (quita agregados como "Other Asia, nes").
    if (!r.reporterISO || !map[r.reporterISO] || !(r.primaryValue > 0)) continue;
    rows.set(r.reporterISO, (rows.get(r.reporterISO) ?? 0) + r.primaryValue);
  }
  for (const [iso, code] of Object.entries(mirrors)) {
    if (rows.has(iso)) continue;
    const mirror = (await query(hs, flow === "X" ? "M" : "X", period, code)).filter((r) => r.reporterISO && map[r.reporterISO]).reduce((sum, r) => sum + (r.primaryValue || 0), 0);
    if (mirror > 0) { rows.set(iso, mirror); estimated.add(iso); }
  }
  rows.estimated = estimated;
  return rows;
}

// Aranceles: se guardan en caché por país y línea; si WITS no responde 3 veces seguidas se dejan pendientes
// y se completan después con: node scripts/build-trade-radar.mjs --solo-aranceles
const tariffCache = new Map();
let witsFailures = 0;
async function tariff(iso3, lines) {
  const code = eu.has(iso3) ? 918 : map[iso3]?.n;
  if (!code) return null;
  for (const line of lines) if (tariffCache.has(`${iso3}:${line}`)) return tariffCache.get(`${iso3}:${line}`);
  if (witsFailures >= 3) return undefined;
  for (const line of lines) for (const y of [2024, 2023, 2022, 2021]) {
    const xml = await get(`https://wits.worldbank.org/API/V1/SDMX/V21/datasource/TRN/reporter/${String(code).padStart(3, "0")}/partner/000/product/${line}/year/${y}/datatype/reported`, "text", 1, 15_000);
    if (xml === null) { if (++witsFailures >= 3) { console.error("WITS no responde: aranceles pendientes"); return undefined; } continue; }
    witsFailures = 0;
    await sleep(500);
    const value = xml?.match(/OBS_VALUE="([0-9.]+)"/)?.[1];
    if (value !== undefined) { const t = { rate: Number(value), year: y, eu: eu.has(iso3) }; tariffCache.set(`${iso3}:${line}`, t); return t; }
  }
  return null;
}

function rank(now, then) {
  const total = [...now.values()].reduce((a, b) => a + b, 0);
  return { total, rows: [...now.entries()].sort((a, b) => b[1] - a[1]).slice(0, top).map(([iso, value]) => ({
    iso, value: Math.round(value), share: value / total * 100, growth: then.get(iso) ? (value / then.get(iso) - 1) * 100 : null,
    ...(now.estimated?.has(iso) || then.estimated?.has(iso) ? { estimated: true } : {}),
  })) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let previous = null;
  try { previous = JSON.parse(readFileSync(out, "utf8")); } catch {}
  for (const p of previous?.products ?? []) for (const b of p.buyers) {
    const line = Array.isArray(p.tariff) ? p.tariff : [p.tariff];
    if (b.tariff && typeof b.tariff === "object") for (const l of line) tariffCache.set(`${b.iso}:${l}`, b.tariff);
  }
  const fill = async (result) => {
    for (const p of result.products) for (const b of p.buyers.slice(0, tariffTop)) {
      if (b.tariff === undefined || b.tariff === "pendiente") { const t = await tariff(b.iso, p.tariff); b.tariff = t === undefined ? "pendiente" : t; }
    }
    const pending = result.products.flatMap((p) => p.buyers.filter((b) => b.tariff === "pendiente")).length;
    console.log("aranceles pendientes:", pending);
  };
  if (process.argv.includes("--solo-aranceles")) {
    await fill(previous); writeFileSync(out, JSON.stringify(previous)); process.exit(0);
  }
  const result = { year, base, mirrors: Object.keys(mirrors), source: "ONU Comtrade (comtradeapi.un.org, vista pública) y Banco Mundial WITS-TRAINS", built: new Date().toISOString().slice(0, 10), products: [] };
  for (const p of products) {
    const [x, x0, m, m0] = [await flows(p.hs, "X", year), await flows(p.hs, "X", base), await flows(p.hs, "M", year), await flows(p.hs, "M", base)];
    if (!x.size || !m.size) { console.error("sin datos", p.id); continue; }
    const sellers = rank(x, x0), buyers = rank(m, m0);
    result.products.push({ ...p, sellers: sellers.rows, buyers: buyers.rows, exportTotal: Math.round(sellers.total), importTotal: Math.round(buyers.total), reporters: { sellers: x.size - x.estimated.size, buyers: m.size - m.estimated.size } });
    console.log(p.id, "vendedores", x.size, "compradores", m.size, "1.º", sellers.rows[0]?.iso, buyers.rows[0]?.iso, "estimados", [...x.estimated, ...m.estimated].join(","));
    writeFileSync(new URL("trade-radar-data.partial.json", out), JSON.stringify(result));
  }
  await fill(result);
  writeFileSync(out, JSON.stringify(result));
  console.log("listo:", result.products.length, "productos");
}
