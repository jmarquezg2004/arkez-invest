import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import * as lab from "../app/prototipos/arkez-integrado/radar-lab.ts";

// Los cálculos se prueban sobre los datos completos que el servidor entrega a Básico y Plus.
lab.setRadarData(JSON.parse(readFileSync(new URL("../deployment/radar/radar-full.json", import.meta.url), "utf8")));
const { backtest, flows, industries, quadrant, radar, rotationPoint, sectors, strategies } = lab;
const end = radar.weeks.length - 1;

test("Radar usa diez años de semanas completas y fechadas", () => {
  assert.ok(radar.weeks.length >= 500);
  assert.equal(radar.asOf, radar.weeks.at(-1));
  assert.ok(new Date(radar.asOf).getUTCDay() === 5, "cada semana se rotula con su viernes");
  for (const id of ["SPY", "QQQ", "GLD", "TLT", "BTC"]) assert.ok(radar.prices[id].every((v) => v > 0));
});

test("el laboratorio da resultados finitos para cada estrategia y periodo", () => {
  for (const [strategy] of strategies) for (const years of [1, 3, 5, 10]) {
    const r = backtest("SPY", strategy, years);
    assert.ok(r, `${strategy} ${years}`);
    for (const key of ["finalValue", "totalReturn", "cagr", "maxDrawdown", "benchmark"]) assert.ok(Number.isFinite(r[key]), `${strategy} ${years} ${key}`);
    assert.ok(r.maxDrawdown <= 0 && r.exposure >= 0 && r.exposure <= 100);
  }
});

test("comprar y mantener reproduce el precio menos el costo de entrada", () => {
  const r = backtest("QQQ", "hold", 5, 10_000);
  assert.ok(Math.abs(r.totalReturn - r.benchmark) < 0.2);
});

test("la señal de la media de 30 semanas no mira el futuro", () => {
  // Si cambiamos precios futuros, la curva hasta ese punto no cambia.
  const before = backtest("SPY", "ma30", 3).equity.slice(0, 60);
  const saved = radar.prices.SPY.slice();
  for (let i = end - 50; i <= end; i += 1) radar.prices.SPY[i] *= 3;
  const after = backtest("SPY", "ma30", 3).equity.slice(0, 60);
  radar.prices.SPY.splice(0, saved.length, ...saved);
  assert.deepEqual(after, before);
});

test("rotación y flujos cubren los once sectores", () => {
  for (const [id] of sectors) {
    const p = rotationPoint(id, end);
    assert.ok(p && Number.isFinite(p.x) && Number.isFinite(p.y), id);
    assert.ok(["Liderando", "Debilitándose", "Rezagado", "Mejorando"].includes(quadrant(p)));
  }
  const rows = flows(end, 13);
  assert.equal(rows.length, 17);
  assert.ok(rows.every((row, i) => i === 0 || rows[i - 1].change >= row.change));
});

test("cada industria del drill-down tiene datos y punto de rotación en la última semana", () => {
  for (const list of Object.values(industries)) for (const [id] of list) {
    assert.ok(radar.prices[id], `${id} sin precios`);
    assert.ok(rotationPoint(id, end), `${id} sin punto de rotación`);
  }
  assert.ok(Object.values(industries).flat().length >= 20);
});

test("Simulador Plus: los costos restan y comprar y mantener es la referencia", async () => {
  const { simulate, simStrategies } = await import("../app/prototipos/arkez-integrado/simulator-lab.ts");
  for (const [s] of simStrategies) {
    const free = simulate("SPY", s, 5, 0, 0);
    const paid = simulate("SPY", s, 5, 0.2, 0.1);
    assert.ok(free && paid);
    assert.ok(paid.netReturn <= free.netReturn + 1e-9, `${s}: los costos no pueden mejorar el resultado`);
    assert.ok(Math.abs(free.grossReturn - free.netReturn) < 1e-9);
    if (s !== "hold") assert.ok(paid.costPaid > 0 && paid.trades > 1);
  }
  const hold = simulate("SPY", "hold", 5, 0, 0);
  assert.ok(Math.abs(hold.netReturn - hold.holdReturn) < 1e-9);
});
