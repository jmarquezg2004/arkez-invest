import assert from "node:assert/strict";
import test from "node:test";
import { asksIsaForTradeAdvice, isaTradeBoundary, screenIsaAnswer } from "../lib/isa-policy.mjs";
import { createIsaHandler } from "../scripts/preview-isa.mjs";

const url = "https://example.com/api/isa";
function ask(question, locale = "es") {
  return new Request(url, {
    method: "POST",
    headers: { Origin: new URL(url).origin, "Content-Type": "application/json" },
    body: JSON.stringify({ question, locale, heading: "NASDAQ:MU", excerpt: "" }),
  });
}

test("ISA responde a consultas de compra o venta sin llamar a un modelo", async () => {
  const handler = createIsaHandler();
  for (const [question, locale] of [
    ["¿Será buena idea comprar ahora? Veo que Nancy Pelosi compró esta acción.", "es"],
    ["¿Debería vender mis activos digitales?", "es"],
    ["Should I buy or hold this stock?", "en"],
    ["Which ETF would you buy?", "en"],
    ["¿Cuánto debo invertir en Bitcoin?", "es"],
  ]) {
    const response = await handler(ask(question, locale), { AI: { run: () => assert.fail("No model needed") } });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { answer: isaTradeBoundary(locale) });
  }
});

test("ISA admite productos, sectores y perspectivas de ingresos como temas informativos", async () => {
  const question = "¿Qué productos vende Micron y qué podría impulsar sus ventas el próximo año?";
  assert.equal(asksIsaForTradeAdvice(question), false);
  assert.equal(asksIsaForTradeAdvice("When did the company sell its division?"), false);
  assert.equal(asksIsaForTradeAdvice("Who buys the company's products?"), false);
  const message = "Micron vende memoria. Los ingresos podrían subir si los centros de datos compran más chips.";
  const response = await createIsaHandler()(ask(question), { AI: { run: async (_name, input) => {
    assert.match(input.messages[0].content, /published guidance and hypothetical scenarios/);
    assert.match(input.messages[0].content, /verified source material/);
    assert.match(input.messages[1].content, /NASDAQ:MU/);
    return { response: message };
  } } });
  assert.deepEqual(await response.json(), { answer: message });
});

test("ISA sustituye recomendaciones que devuelve el modelo, incluso si el usuario preguntó por hechos", async () => {
  const handler = createIsaHandler();
  const response = await handler(ask("What does the company make?", "en"), { AI: {
    run: async () => ({ response: "It sells storage chips. You should buy it today." }),
  } });
  assert.deepEqual(await response.json(), { answer: isaTradeBoundary("en") });
  assert.equal(screenIsaAnswer("NVIDIA looks like a solid buy.", "en"), isaTradeBoundary("en"));
  assert.equal(screenIsaAnswer("Podrías comprar ahora.", "es"), isaTradeBoundary("es"));
  assert.equal(screenIsaAnswer("La empresa podría vender más chips.", "es"), "La empresa podría vender más chips.");
});

test("ISA distingue PFGRUPSURA del emisor y de sus participaciones sin consultar el modelo", async () => {
  const handler = createIsaHandler();
  const env = { AI: { run: () => assert.fail("An issuer with a verified profile does not need AI") } };
  for (const question of ["¿Qué es Sura preferencial?", "Háblame de PFGRUPSURA", "¿Qué sabes de la acción preferencial de Grupo SURA?"]) {
    const response = await handler(ask(question), env);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.match(body.answer, /acción con dividendo preferencial y sin derecho a voto/);
    assert.match(body.answer, /sociedad colombiana de inversiones/);
    assert.match(body.answer, /participación en Grupo Cibest, matriz de Bancolombia/);
    assert.doesNotMatch(body.answer, /NASDAQ:MU|es un banco/);
    assert.equal(body.sources.length, 2);
    assert.ok(body.sources.every(({ href }) => new URL(href).hostname === "www.gruposura.com"));
  }
  const advice = await (await handler(ask("Should I buy PFGRUPSURA?", "en"), env)).json();
  assert.ok(advice.answer.startsWith(isaTradeBoundary("en")));
  assert.match(advice.answer, /Colombian holding company/);
  const ambiguous = await (await handler(ask("¿Qué es Sura?"), env)).json();
  assert.match(ambiguous.answer, /¿Te refieres a Grupo SURA, a Seguros SURA o a EPS SURA\?/);
  assert.equal((await handler(ask("¿Qué cubre mi plan de EPS SURA?"), {})).status, 503);
});
