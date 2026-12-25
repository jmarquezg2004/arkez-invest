// Radar de estrechos y puertos: barcos por día y por tipo (FMI PortWatch, datos públicos con cita de la fuente).
const straitsRoot = "/api/radar/estrechos";
const portwatchBase = "https://services9.arcgis.com/weJ1QsnbMYJlCHdG/arcgis/rest/services";
const shipTypes = ["tanker", "container", "dry_bulk", "general_cargo", "roro"];
// Países de Latinoamérica con puertos en PortWatch; se toman sus 2 puertos con más barcos al año.
const latamPorts = ["MEX", "GTM", "SLV", "HND", "NIC", "CRI", "PAN", "COL", "VEN", "ECU", "PER", "CHL", "ARG", "URY", "BRA", "DOM", "CUB", "JAM", "TTO", "GUY"];
const straitsViews = {
  estrechos: { meta: "PortWatch_chokepoints_database", daily: "Daily_Chokepoints_Data", prefix: "n_", where: "1=1", perCountry: 0 },
  puertos: { meta: "PortWatch_ports_database", daily: "Daily_Ports_Data", prefix: "portcalls_", where: `ISO3 IN (${latamPorts.map((c) => `'${c}'`).join(",")})`, perCountry: 2 },
};

function straitsJson(status, body, maxAge) {
  return new Response(JSON.stringify(body), { status, headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": maxAge ? `public, max-age=${maxAge}` : "no-store",
  } });
}

const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);
const dayMs = 86_400_000;
const round1 = (value) => Math.round((value ?? 0) * 10) / 10;

export function createStraitsRadar({ load = fetch, now = Date.now, ttl = 6 * 3_600_000 } = {}) {
  const cache = new Map();
  async function query(service, params) {
    const url = new URL(`${portwatchBase}/${service}/FeatureServer/0/query`);
    for (const [key, value] of Object.entries({ f: "json", ...params })) url.searchParams.set(key, value);
    const response = await load(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(20_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const body = await response.json();
    if (body.error || !Array.isArray(body.features)) throw new Error("PortWatch sin datos");
    return body.features.map((feature) => feature.attributes);
  }
  // Promedio diario por lugar (y por mes si se pide) de cada tipo de barco.
  function stats(view, where, groupBy) {
    const fields = [["total", view.prefix === "n_" ? "n_total" : "portcalls"], ...shipTypes.map((t) => [t, view.prefix + t])];
    return query(view.daily, {
      where, groupByFieldsForStatistics: groupBy,
      outStatistics: JSON.stringify([...fields.map(([name, field]) => ({ statisticType: "avg", onStatisticField: field, outStatisticFieldName: name })),
        { statisticType: "count", onStatisticField: fields[0][1], outStatisticFieldName: "days" }]),
    });
  }
  const pick = (row) => row ? Object.fromEntries(["total", ...shipTypes].map((k) => [k, round1(row[k])])) : null;

  async function build(name) {
    const view = straitsViews[name];
    const meta = await query(view.meta, { where: view.where, outFields: "portid,portname,country,ISO3,lat,lon,vessel_count_total,industry_top1,industry_top2,industry_top3", orderByFields: "vessel_count_total DESC" });
    const kept = [];
    const perCountry = new Map();
    for (const place of meta) {
      if (!(place.vessel_count_total > 0)) continue;
      if (view.perCountry) {
        const count = perCountry.get(place.ISO3) ?? 0;
        if (count >= view.perCountry) continue;
        perCountry.set(place.ISO3, count + 1);
      }
      kept.push(place);
    }
    const ids = kept.map((p) => `'${p.portid}'`).join(",");
    const [latestRow] = await query(view.daily, { where: `portid = '${kept[0].portid}'`, outFields: "date", orderByFields: "date DESC", resultRecordCount: "1" }); // con un solo lugar la consulta es rápida
    const latest = typeof latestRow?.date === "number" ? latestRow.date : Date.parse(latestRow?.date);
    if (!Number.isFinite(latest)) throw new Error("PortWatch sin fecha");
    const window = (end) => `portid IN (${ids}) AND date >= '${isoDay(end - 6 * dayMs)}' AND date <= '${isoDay(end)}'`;
    const yearAgo = latest - 364 * dayMs; // mismo día de la semana, un año antes
    const firstMonth = new Date(latest); firstMonth.setUTCDate(1); firstMonth.setUTCMonth(firstMonth.getUTCMonth() - 12);
    const [recent, before, months] = await Promise.all([
      stats(view, window(latest), "portid"),
      stats(view, window(yearAgo), "portid"),
      stats(view, `portid IN (${ids}) AND date >= '${isoDay(firstMonth.getTime())}'`, "portid,year,month"),
    ]);
    const byId = (rows) => new Map(rows.map((r) => [r.portid, r]));
    const recentById = byId(recent), beforeById = byId(before);
    const places = kept.map((p) => {
      const nowAvg = pick(recentById.get(p.portid)), pastAvg = pick(beforeById.get(p.portid));
      const series = months.filter((m) => m.portid === p.portid).sort((a, b) => a.year - b.year || a.month - b.month)
        .map((m) => ({ month: `${m.year}-${String(m.month).padStart(2, "0")}`, total: round1(m.total), tanker: round1(m.tanker), days: m.days }));
      return {
        id: p.portid, name: p.portname, country: p.country ?? null, iso3: p.ISO3 ?? null, lat: Math.round(p.lat * 100) / 100, lon: Math.round(p.lon * 100) / 100,
        industries: [p.industry_top1, p.industry_top2, p.industry_top3].filter(Boolean),
        now: nowAvg, yearAgo: pastAvg,
        change: nowAvg && pastAvg?.total > 0 ? Math.round((nowAvg.total / pastAvg.total - 1) * 1000) / 10 : null,
        months: series,
      };
    }).filter((p) => p.now);
    if (!places.length) throw new Error("PortWatch sin lugares");
    return { view: name, latest: isoDay(latest), from: isoDay(latest - 6 * dayMs), yearAgo: isoDay(yearAgo), places,
      source: "FMI PortWatch (portwatch.imf.org), con datos AIS procesados por el FMI y la Universidad de Oxford" };
  }

  async function cached(name) {
    const hit = cache.get(name);
    if (hit?.value && now() - hit.at < ttl) return hit.value;
    if (hit?.pending) return hit.pending;
    const pending = build(name).then((value) => {
      cache.set(name, { value, at: now() });
      return value;
    }).catch((error) => {
      if (hit?.value) { cache.set(name, { ...hit, pending: undefined }); return { ...hit.value, stale: true }; }
      cache.delete(name);
      throw error;
    });
    cache.set(name, { ...hit, pending });
    return pending;
  }

  return async function straitsRadar(url) {
    const name = url.searchParams.get("vista") ?? "estrechos";
    if (!Object.hasOwn(straitsViews, name)) return straitsJson(400, { ok: false, error: "Vista no disponible" });
    try {
      const body = await cached(name);
      return straitsJson(200, { ok: true, ...body }, body.stale ? 300 : 3600);
    } catch {
      return straitsJson(503, { ok: false, error: "PortWatch no responde ahora" });
    }
  };
}

export { straitsRoot };
