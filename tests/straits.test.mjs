import assert from "node:assert/strict";
import test from "node:test";
import { createStraitsRadar, straitsRoot } from "../scripts/preview-straits.mjs";

const reply = (body, status = 200) => new Response(JSON.stringify(body), { status });
const rows = (list) => reply({ features: list.map((attributes) => ({ attributes })) });
const latest = Date.parse("2026-12-20");

function fakePortWatch(calls, { fail = false } = {}) {
  return async (url) => {
    const u = new URL(url);
    calls.push(u);
    if (fail) return reply({}, 503);
    const service = u.pathname.split("/")[5];
    const where = u.searchParams.get("where");
    if (service === "PortWatch_chokepoints_database") return rows([
      { portid: "chokepoint6", portname: "Strait of Hormuz", lat: 26.6, lon: 56.3, vessel_count_total: 30000, industry_top1: "Mineral Products" },
      { portid: "chokepoint1", portname: "Suez Canal", lat: 30.59, lon: 32.43, vessel_count_total: 19787 },
      { portid: "chokepoint99", portname: "Sin tráfico", lat: 0, lon: 0, vessel_count_total: 0 },
    ]);
    if (u.searchParams.get("orderByFields") === "date DESC") return rows([{ date: latest }]);
    const groupBy = u.searchParams.get("groupByFieldsForStatistics");
    if (groupBy === "portid,year,month") return rows([
      { portid: "chokepoint6", year: 2026, month: 2, total: 78.25, tanker: 43.4, days: 28 },
      { portid: "chokepoint6", year: 2026, month: 3, total: 3.19, tanker: 0.9, days: 31 },
    ]);
    const recent = where.includes("2026-12-20");
    return rows([
      { portid: "chokepoint6", total: recent ? 3.7 : 48.6, tanker: recent ? 1 : 25, container: 1, dry_bulk: 0.5, general_cargo: 0.2, roro: 0, days: 7 },
      { portid: "chokepoint1", total: recent ? 43 : 41.3, tanker: 17, container: 18, dry_bulk: 9, general_cargo: 5, roro: 3, days: 7 },
    ]);
  };
}

test("Estrechos: promedio de 7 días frente al mismo periodo de hace un año y serie mensual", async () => {
  const calls = [];
  const radar = createStraitsRadar({ load: fakePortWatch(calls) });
  const response = await radar(new URL(`http://x${straitsRoot}?vista=estrechos`));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.latest, "2026-12-20");
  assert.equal(body.from, "2026-12-14");
  assert.equal(body.places.length, 2, "quita los lugares sin tráfico");
  const hormuz = body.places.find((p) => p.id === "chokepoint6");
  assert.equal(hormuz.now.total, 3.7);
  assert.equal(hormuz.yearAgo.total, 48.6);
  assert.equal(hormuz.change, -92.4);
  assert.deepEqual(hormuz.months.map((m) => m.month), ["2026-02", "2026-03"]);
  assert.match(body.source, /PortWatch/);
  // La ventana de hace un año cae el mismo día de la semana (364 días antes).
  assert.ok(calls.some((u) => u.searchParams.get("where")?.includes("2025-12-21")));
});

test("Estrechos: caché de 6 horas, dato viejo si PortWatch cae y 400 para vistas desconocidas", async () => {
  let clock = latest;
  let down = false;
  const calls = [];
  const ok = fakePortWatch(calls), bad = fakePortWatch([], { fail: true });
  const radar = createStraitsRadar({ load: (url) => (down ? bad : ok)(url), now: () => clock });
  const url = new URL(`http://x${straitsRoot}?vista=estrechos`);
  assert.equal((await radar(url)).status, 200);
  const first = calls.length;
  assert.equal((await radar(url)).status, 200);
  assert.equal(calls.length, first, "la segunda consulta sale de la caché");
  clock += 7 * 3_600_000; down = true;
  const stale = await radar(url);
  assert.equal(stale.status, 200);
  assert.equal((await stale.json()).stale, true);
  assert.equal((await radar(new URL(`http://x${straitsRoot}?vista=otra`))).status, 400);
  const empty = createStraitsRadar({ load: bad });
  assert.equal((await empty(url)).status, 503);
});
