import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("las páginas antiguas borradas se redirigen en el servidor al mismo destino que dice el sitio", () => {
  const routes = read("../app/prototipos/arkez-integrado/routes.ts");
  const constants = Object.fromEntries([...routes.matchAll(/export const (\w+) = "([^"]+)";/g)].map(([, name, value]) => [name, value]));
  const block = routes.slice(routes.indexOf("export const retiredRoutes"), routes.indexOf("};", routes.indexOf("export const retiredRoutes")));
  const site = Object.fromEntries([...block.matchAll(/"([^"]+)": ([^,\n]+),/g)].map(([, from, expr]) => [from,
    expr.split("+").map((part) => part.trim()).map((part) => part.startsWith('"') ? JSON.parse(part) : constants[part]).join("")]));
  const worker = read("../deployment/arkez-staging-worker.mjs");
  const start = worker.indexOf("const integratedRetired = {");
  const server = Object.fromEntries([...worker.slice(start, worker.indexOf("};", start)).matchAll(/"([^"]+)": "([^"]+)"/g)].map(([, from, to]) => ["/" + from, "/" + to]));
  assert.equal(Object.keys(site).length, 12);
  assert.deepEqual(server, site);
});
