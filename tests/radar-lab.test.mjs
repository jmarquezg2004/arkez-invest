import assert from "node:assert/strict";
import test from "node:test";
import { backtest, flows, quadrant, radar, rotationPoint, sectors, strategies } from "../app/prototipos/arkez-integrado/radar-lab.ts";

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
