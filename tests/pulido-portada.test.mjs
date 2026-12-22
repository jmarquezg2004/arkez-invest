import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { offTopic } from "../scripts/preview-news.mjs";
import { contentPolicy } from "../scripts/pages-headers.mjs";

const home = new URL("../out/prototipos/arkez-integrado/index.html", import.meta.url);

test("actualidad descarta política y operaciones de directivos", () => {
  for (const title of ["Senate passes bill banning Chinese automakers in U.S.", "U.S. Senator wins leadership of Senate panel overseeing CFTC",
    "Ejecutivo de Jack in the Box vende acciones por 42.852 dólares", "General counsel sells $114,238 in company stock",
    "Costco executive Gary Millerchip sells $2.06M in stock", "El consejero general de Oruka Therapeutics vende 114.238 dólares en acciones"]) assert.match(title, offTopic);
  for (const title of ["Fed holds rates steady", "Nvidia sube 4 % tras resultados", "Bitcoin falls as ETF outflows grow", "US, Colombia tie up trade deal easing tariffs on key exports", "Trump tariffs hit chip stocks"]) assert.doesNotMatch(title, offTopic);
});

test("la CSP no abre conexiones a terceros para noticias", () => {
  const policy = contentPolicy([], { newsImages: true });
  assert.match(policy, /connect-src 'self'(;|$)/);
  assert.doesNotMatch(policy, /rss2json/);
});

test("la portada integrada no repite secciones", { skip: !existsSync(home) && "sin export integrado" }, () => {
  const html = readFileSync(home, "utf8");
  assert.match(html, /Decide con criterio/);
  for (const id of ["portafolio", "laboratorio", "clientes", "ecosistema"]) assert.doesNotMatch(html, new RegExp(`id="${id}"`));
  assert.doesNotMatch(html, /nx-end-title|ai-research-welcome/);
  assert.equal((html.match(/id="contacto"/g) ?? []).length, 1);
});

test("Arkez Monitor y FX marca las cifras como ejemplo y no recomienda", { skip: process.env.ARKEZ_LOCAL_PREVIEW !== "1" }, () => {
  const html = readFileSync(new URL("../out/prototipos/arkez-integrado/monitor/index.html", import.meta.url), "utf8");
  assert.match(html, /Cifras de ejemplo, no cotizaciones en vivo/);
  assert.match(html, /¿Cuánto llega de verdad a tu familia\?/);
  assert.match(html, /Vivo en Colombia/);
  assert.match(html, /impuesto de 1 % a las remesas pagadas en efectivo/);
  assert.match(html, /Tasas y tarifas de ejemplo por tipo de servicio/);
  assert.doesNotMatch(html, /style="width/);
});
