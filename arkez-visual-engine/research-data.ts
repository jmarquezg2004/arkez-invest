import type { Research } from "./schemas/research";

export const nubank: Research = {
  slug: "nubank", name: "Nubank", legalName: "Nu Holdings Ltd.", ticker: "NU", exchange: "NYSE",
  summary: "Un caso de estudio para entender la banca digital y su expansión en América Latina.",
  period: "Cierre del ejercicio 2025 · 31 dic 2025",
  source: { title: "Nu Holdings · Resultados oficiales de 2025", href: "https://nu.com/en/newsroom/company/nu-holdings-ltd-reports-fourth-quarter-and-full-year-2025-financial-results", published: "25 feb 2026" },
  accounts: { title: "SEC · Estados financieros auditados 2025 (20-F)", href: "https://www.sec.gov/Archives/edgar/data/1691493/000129281426002166/nuform20f_2025.htm", published: "8 abr 2026" },
  financials: [
    { year: "2024", revenue: 11517.075, gross: 5252.909, net: 1972.112, eps: .4115 },
    { year: "2025", revenue: 15774.741, gross: 6625.002, net: 2871.672, eps: .5936 },
  ],
  indicators: [
    { label: "Clientes", value: "131 M", detail: "Total al cierre de 2025" },
    { label: "Ingresos", value: "US$ 15.774,7 M", detail: "Ejercicio 2025" },
    { label: "Beneficio bruto", value: "US$ 6.625,0 M", detail: "Ejercicio 2025" },
    { label: "Beneficio neto", value: "US$ 2.871,7 M", detail: "Ejercicio 2025" },
  ],
  markets: [
    { name: "Brasil", capital: "BR", detail: "113 millones de clientes y 86 % de actividad mensual, récord según la empresa. Es la mayor institución financiera privada de Brasil por número de clientes: ahí se genera casi todo el negocio." },
    { name: "México", capital: "MX", detail: "Atiende a cerca del 15 % de la población adulta. En 2026 avanza su licencia bancaria; en el 4T de 2025 hizo un aporte único a Prosofipo, el fondo de protección de depósitos del sector." },
    { name: "Colombia", capital: "CO", detail: "Supera 4 millones de clientes. En 2025 casi triplicó la tasa de aprobación de su tarjeta de crédito. Es el mercado más pequeño y el más temprano de los tres." },
  ],
  model: [
    { title: "1. Atrae clientes sin sucursales", detail: "Todo ocurre en la app. Sumó 17 millones de clientes en 2025 y atender a cada cliente activo le cuesta US$ 0,8 al mes." },
    { title: "2. Capta depósitos baratos", detail: "Los clientes guardan US$ 41.900 M (+29 %). Le cuestan el 87 % de la tasa interbancaria: dinero más barato que el del mercado." },
    { title: "3. Presta ese dinero", detail: "La cartera de crédito llegó a US$ 32.700 M (+40 %). Tarjetas y préstamos personales pagan intereses: es la mayor fuente de ingresos." },
    { title: "4. Cobra por servicios", detail: "Comisiones de tarjeta, pagos, inversiones y seguros. Cada cliente activo dejó en promedio US$ 15 al mes en el 4T de 2025." },
  ],
  strengths: [
    "Rentabilidad alta: ROE de 33 % y beneficio neto de US$ 2.871,7 M en 2025 (+45,6 %)",
    "Costo muy bajo: US$ 0,8 al mes por cliente activo frente a un ingreso de US$ 15",
    "Eficiencia de 19,9 %: gasta menos de 20 centavos por cada dólar de ingreso",
    "Fondeo barato: depósitos al 87 % de la tasa interbancaria",
  ],
  risks: [
    "Mora: 6,6 % de la cartera lleva más de 90 días sin pagar",
    "Crecimiento rápido: la cartera creció 40 % en un año; los préstamos nuevos aún no han pasado por una crisis",
    "Concentración: 113 de sus 131 millones de clientes están en Brasil",
    "Gasto 2026: la empresa anticipa presión sobre su eficiencia por inversiones en México y EE. UU.",
  ],
  conclusion: "Nubank gana mucho porque capta depósitos baratos y presta caro a millones de clientes con un costo de atención mínimo. La pregunta que decide la inversión no es si crece, sino si la mora (hoy 6,6 % a más de 90 días) se mantiene controlada mientras la cartera sube 40 % al año.",
  about: [
    "Nu Holdings es un banco digital fundado en 2013 en São Paulo. Empezó con una tarjeta de crédito sin cuota de manejo y hoy ofrece cuenta, préstamos, inversiones y seguros desde una app, sin sucursales.",
    "Cotiza en la Bolsa de Nueva York (NYSE) con el símbolo NU. Opera en Brasil, México y Colombia, y en enero de 2026 recibió una aprobación condicional para un banco nacional en Estados Unidos.",
  ],
  operating: [
    { label: "Actividad mensual", value: "83 %", detail: "Clientes que usan la cuenta cada mes · 4T 2025" },
    { label: "Ingreso por cliente activo", value: "US$ 15 / mes", detail: "+27 % frente al 4T 2024" },
    { label: "Costo por cliente activo", value: "US$ 0,8 / mes", detail: "Promedio del 4T 2025" },
    { label: "Depósitos", value: "US$ 41.900 M", detail: "+29 % en un año" },
    { label: "Cartera de crédito", value: "US$ 32.700 M", detail: "+40 % en un año" },
    { label: "Mora a más de 90 días", value: "6,6 %", detail: "−0,1 pp frente al 3T 2025" },
    { label: "Mora de 15 a 90 días", value: "4,1 %", detail: "Indicador temprano · −0,2 pp" },
    { label: "Índice de eficiencia", value: "19,9 %", detail: "Gastos ÷ ingresos · 4T 2025" },
    { label: "Rentabilidad (ROE)", value: "33 %", detail: "Beneficio ÷ patrimonio · récord" },
  ],
  operatingSource: "Cifras operativas del comunicado de resultados del 25 de feb de 2026 (no auditadas). El comunicado reporta ingresos de US$ 16.300 M con otra presentación; arriba usamos los US$ 15.774,7 M de los estados auditados (20-F).",
  timeline: [
    { year: "2013", event: "Fundación en São Paulo; lanza su tarjeta sin cuota de manejo" },
    { year: "2019", event: "Llega a México" },
    { year: "2020", event: "Llega a Colombia" },
    { year: "2021", event: "Sale a bolsa en Nueva York (NYSE: NU)" },
    { year: "2025", event: "131 millones de clientes; solicita licencia de banco nacional en EE. UU." },
    { year: "2026", event: "Aprobación condicional del regulador de EE. UU. (OCC) en enero" },
  ],
};
