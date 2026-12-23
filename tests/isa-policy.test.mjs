import assert from "node:assert/strict";
import test from "node:test";
import { asksIsaForTradeAdvice, isaTradeBoundary, screenIsaAnswer, isaLinkSections } from "../lib/isa-policy.mjs";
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

// D1 mínimo para el límite diario: solo las sentencias que usa ISA.
function fakeDb({ paid = [] } = {}) {
  const usage = new Map();
  const statement = (sql, args = []) => ({
    sql, args, bind: (...values) => statement(sql, values),
    async run() {
      if (sql.startsWith("INSERT INTO isa_usage")) {
        const [day, who, tokens] = args;
        usage.set(day + "|" + who, (usage.get(day + "|" + who) ?? 0) + tokens);
      }
      return {};
    },
    async first() { return sql.includes("research_payments") && paid.includes(args[0]) ? { 1: 1 } : null; },
    async all() {
      const [day, who] = args;
      return { results: [who, "*shared"].filter((key) => usage.has(day + "|" + key)).map((key) => ({ who: key, tokens: usage.get(day + "|" + key) })) };
    },
  });
  return { usage, prepare: (sql) => statement(sql), batch: async (list) => Promise.all(list.map((item) => item.run())) };
}

function askFrom(ip, question = "¿Qué es un ETF?") {
  const request = ask(question);
  request.headers.set("CF-Connecting-IP", ip);
  return request;
}

test("ISA usa el modelo rápido y aplica un límite diario de tokens por persona", async () => {
  const db = fakeDb({ paid: ["miembro"] });
  const models = [];
  const AI = { run: async (name) => { models.push(name); return { response: "Un ETF es un fondo que cotiza en bolsa.", usage: { total_tokens: 9_000 } }; } };
  const handler = createIsaHandler({ identify: async (request) => {
    const user = request.headers.get("X-Test-User");
    return user ? { id: user, email: user + "@example.com" } : null;
  } });
  const memberHandler = createIsaHandler({ identify: async () => ({ id: "miembro", email: "miembro@example.com" }) });
  const env = { AI, RESEARCH_DB: db };
  // Visitante sin cuenta: 20.000 tokens al día.
  for (const expected of [200, 200, 200, 429]) assert.equal((await handler(askFrom("203.0.113.5"), env)).status, expected);
  const blocked = await handler(askFrom("203.0.113.5"), env);
  assert.deepEqual(await blocked.json(), { error: "daily-limit", tier: "visitor" });
  // Otra persona no hereda el consumo del primero.
  assert.equal((await handler(askFrom("198.51.100.7"), env)).status, 200);
  // Un plan pagado pregunta mucho más.
  // (Cada instancia también limita 5 preguntas por minuto e IP, así que se reparten entre instancias.)
  for (let index = 0; index < 10; index += 1) {
    const request = askFrom("192.0.2.9");
    request.headers.set("X-Test-User", "miembro");
    const response = await (index < 5 ? handler : memberHandler)(request, env);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).tier, "member");
  }
  assert.ok(models.every((name) => name === "@cf/meta/llama-3.1-8b-instruct-fp8-fast"));
  // No se guardan IP ni preguntas: solo claves anónimas.
  assert.ok([...db.usage.keys()].every((key) => !key.includes("203.0.113.5") && !key.includes("ETF")));
  // El consumo del plan pagado no descuenta del tope compartido de visitantes y cuentas gratis.
  assert.equal([...db.usage].find(([key]) => key.endsWith("|u:miembro"))[1], 90_000);
  assert.equal([...db.usage].find(([key]) => key.endsWith("|*shared"))[1], 36_000);
});

test("ISA no entrega respuestas cortadas a mitad de frase", async () => {
  const response = await createIsaHandler()(ask("¿Qué es un fondo indexado?"), { AI: {
    run: async () => ({ response: "Un fondo indexado replica un índice. Sus costos suelen ser bajos. Para calcular deudas, retiro y com" }),
  } });
  assert.deepEqual(await response.json(), { answer: "Un fondo indexado replica un índice. Sus costos suelen ser bajos." });
});

test("ISA nombra la sección en palabras y la ofrece como enlace", async () => {
  const response = await createIsaHandler()(ask("¿Qué cuesta más, un fondo indexado o uno activo?"), { AI: {
    run: async () => ({ response: "Un fondo indexado suele costar menos que uno activo. Puedes revisar la sección /herramientas/calculadoras/ de Arkez Invest.\n\n/herramientas/calculadoras/" }),
  } });
  assert.deepEqual(await response.json(), {
    answer: "Un fondo indexado suele costar menos que uno activo. Puedes revisar la sección «Deudas, retiro y comisiones» de Arkez Invest.",
    href: "/herramientas/calculadoras/",
  });
});

test("ISA corrige rutas inventadas y quita cifras sin fuente", () => {
  assert.deepEqual(isaLinkSections("Aprende sobre ETF en la sección /ruta."), { message: "Aprende sobre ETF en la sección «Ruta para empezar».", href: "/empieza-aqui/" });
  assert.deepEqual(isaLinkSections("Un fondo indexado suele cobrar menos. Cobran del 0,1% al 0,3% anual. Revisa /herramientas/calculadoras/ (deudas, retiro y comisiones)."), {
    message: "Un fondo indexado suele cobrar menos. Revisa «Deudas, retiro y comisiones».", href: "/herramientas/calculadoras/",
  });
  assert.equal(isaLinkSections("Usa y/o compara 1/2 de esto.").message, "Usa y/o compara 1/2 de esto.");
});

test("ISA pasado el límite diario cobra 1 crédito a quien tiene cuenta y lo devuelve si el modelo falla", async () => {
  const db = fakeDb({ paid: [] });
  let fail = false;
  const AI = { run: async () => { if (fail) throw new Error("caído"); return { response: "Un ETF es un fondo que cotiza en bolsa.", usage: { total_tokens: 50_000 } }; } };
  const charges = [];
  const refunds = [];
  let credits = 2;
  const handler = createIsaHandler({ identify: async () => ({ id: "ana", email: "ana@example.com" }),
    charge: async () => { if (credits < 1) return null; credits -= 1; const id = "c" + charges.length; charges.push(id); return { id, refund: async () => { credits += 1; refunds.push(id); } }; } });
  const env = { AI, RESEARCH_DB: db };
  assert.equal((await handler(askFrom("192.0.2.40"), env)).status, 200);
  assert.equal(charges.length, 0, "dentro del límite no cobra");
  const extra = await handler(askFrom("192.0.2.40"), env);
  assert.equal(extra.status, 200);
  assert.equal((await extra.json()).charged, 1);
  fail = true;
  assert.equal((await handler(askFrom("192.0.2.40"), env)).status, 502);
  assert.deepEqual(refunds, ["c1"]);
  fail = false;
  assert.equal((await handler(askFrom("192.0.2.40"), env)).status, 200);
  assert.equal((await handler(askFrom("192.0.2.41"), env)).status, 429, "sin créditos vuelve el límite diario");
});
