// Empieza aquí, Due diligence, Unboxing y Aliados: contenido educativo, sin recomendaciones de compra o venta.

export const startSteps = [
  { n: "01", title: "Haz el diagnóstico", text: "Cinco preguntas para saber desde dónde partes y qué ruta te sirve.", href: "#cuestionario" },
  { n: "02", title: "Ordena la base", text: "Encuentra tu gasto hormiga, arma un fondo de emergencia de 3 a 6 meses y ordena las deudas caras antes de invertir.", href: "#base" },
  { n: "03", title: "Aprende cinco conceptos", text: "Interés compuesto, riesgo, liquidez, costos e inflación. Con eso entiendes cualquier producto.", href: "bases" },
  { n: "04", title: "Recorre el mapa", text: "Cada tipo de inversión en una ficha: cómo ganas, qué puede salir mal y qué verificar.", href: "mapa" },
  { n: "05", title: "Elige una estrategia", text: "Compara cómo invierten cinco grandes inversionistas y arma la tuya por escrito.", href: "guia" },
  { n: "06", title: "Verifica y prueba en pequeño", text: "Due diligence de 6 pasos y un unboxing con un monto que puedas perder.", href: "dd" },
  { n: "07", title: "Revisa cada trimestre", text: "Un diario de decisiones y una revisión de 30 minutos cada tres meses.", href: "monitor" },
] as const;

export const shortcuts = [
  "No inviertas dinero que vas a necesitar en los próximos 12 meses.",
  "Si te prometen una rentabilidad fija alta y sin riesgo, es una señal de fraude.",
  "Paga primero las deudas que cobran más de lo que esperas ganar invirtiendo.",
  "El costo importa: 1 % anual de comisión puede llevarse una cuarta parte del resultado en 30 años.",
  "Diversificar es repartir entre cosas que no caen al mismo tiempo, no tener diez productos parecidos.",
  "Antes de aumentar una inversión, haz un retiro de prueba.",
  "Escribe por qué entras y qué te haría salir. Si no lo puedes escribir, no lo entiendes todavía.",
  "Invertir una cantidad fija cada mes te protege de intentar adivinar el mejor momento.",
] as const;

export type QuizKey = "base" | "deuda" | "horizonte" | "caida" | "objetivo";
export const quiz: { id: QuizKey; question: string; options: [string, string][] }[] = [
  { id: "base", question: "¿Tienes ahorrado un fondo de emergencia de al menos 3 meses de gastos?",
    options: [["si", "Sí, 3 meses o más"], ["parcial", "Tengo algo, menos de 3 meses"], ["no", "Todavía no"]] },
  { id: "deuda", question: "¿Tienes deudas de tarjeta de crédito o créditos de consumo que no pagas completas cada mes?",
    options: [["no", "No"], ["poca", "Sí, pero son pequeñas"], ["si", "Sí, y me pesan"]] },
  { id: "horizonte", question: "¿Cuándo vas a necesitar el dinero que quieres invertir?",
    options: [["corto", "En menos de 2 años"], ["medio", "Entre 2 y 7 años"], ["largo", "En más de 7 años"]] },
  { id: "caida", question: "Si tu inversión cae 20 % en un mes, ¿qué harías?",
    options: [["vendo", "Vendería para no perder más"], ["espero", "Esperaría con nervios"], ["compro", "Aportaría más si nada cambió en el fondo"]] },
  { id: "objetivo", question: "¿Qué quieres lograr primero?",
    options: [["proteger", "Proteger mi dinero de la inflación"], ["ingresos", "Recibir ingresos periódicos"], ["crecer", "Hacer crecer mi patrimonio"], ["negocio", "Construir un negocio o activo propio"]] },
];

export type Route = { id: string; name: string; summary: string; steps: [string, string][]; note?: string };

export const routes: Record<string, Route> = {
  base: { id: "base", name: "Ruta 0 · Ordena la base", summary: "Tu mejor rentabilidad ahora es no pagar intereses caros y tener un colchón. Invertir sin base te obliga a vender en el peor momento.",
    steps: [["Calcula tus gastos mensuales reales y la meta de 3 a 6 meses", "#atajos"], ["Abre una cuenta de alto rendimiento o un fondo del mercado monetario para el colchón", "mapa#cuentas-alto-rendimiento"],
      ["Paga primero la deuda con la tasa más alta", "bases"], ["Mientras tanto, aprende los cinco conceptos básicos", "bases"], ["Vuelve al cuestionario cuando completes el colchón", "#cuestionario"]] },
  proteger: { id: "proteger", name: "Ruta Protección", summary: "Prioridad: que el dinero no pierda poder de compra, con poca volatilidad y liquidez razonable.",
    steps: [["CDs escalonados y cuentas de alto rendimiento", "mapa#cdt"], ["Bonos de gobierno o fondos de renta fija de corto plazo", "mapa#bonos"],
      ["Fondo del mercado monetario para el dinero de uso próximo", "mapa#fic"], ["Compara tasa efectiva contra inflación cada trimestre", "monitor"], ["Due diligence de la entidad antes de abrir", "dd"]] },
  ingresos: { id: "ingresos", name: "Ruta Ingresos", summary: "Prioridad: flujos periódicos. Aprende a distinguir un ingreso sostenible de uno que se come el capital.",
    steps: [["Bonos y CDs con pago de intereses periódico", "mapa#bonos"], ["REIT y fondos inmobiliarios: revisa FFO y ocupación", "mapa#fondos-inmobiliarios"],
      ["ETF de dividendos: mira el costo y la concentración", "mapa#fondos-mutuos-etf"], ["Prueba del 5 % mensual: por qué casi siempre es una alerta", "guia"], ["Unboxing con monto pequeño antes de escalar", "unboxing"]] },
  crecer: { id: "crecer", name: "Ruta Crecimiento", summary: "Prioridad: patrimonio a largo plazo. Tu mejor aliado es el tiempo y tu peor enemigo, el costo y el pánico.",
    steps: [["ETF amplios de bajo costo con aporte mensual fijo", "mapa#fondos-mutuos-etf"], ["Acciones individuales solo con tamaño de posición limitado", "mapa#acciones"],
      ["Compara las estrategias de cinco grandes inversionistas", "guia"], ["Cripto, si quieres, como porcentaje pequeño", "mapa#bitcoin-cripto"], ["Revisión trimestral y rebalanceo anual", "monitor"]] },
  negocio: { id: "negocio", name: "Ruta Activos propios", summary: "Prioridad: construir algo que generes tú. Más control y más trabajo; el riesgo principal es operativo.",
    steps: [["Tienda propia o marketplaces: haz la cuenta por unidad", "mapa#tienda-propia"], ["Finca raíz: rentabilidad neta real antes de comprar", "mapa#finca-raiz"],
      ["Semovientes, agricultura y préstamos: solo con garantías", "mapa#semovientes"], ["Due diligence del operador o socio", "dd"], ["Consultoría de estructuración si el proyecto es grande", "consultoria"]] },
};

export type Answers = Partial<Record<QuizKey, string>>;

export function routeFor(a: Answers): { route: Route; notes: string[] } {
  const notes: string[] = [];
  if (a.base === "no" || a.deuda === "si") return { route: routes.base, notes };
  if (a.base === "parcial") notes.push("Completa el fondo de emergencia en paralelo: destina una parte de cada aporte a terminarlo.");
  if (a.deuda === "poca") notes.push("Liquida las deudas pequeñas primero; cuestan más que lo que rinde casi cualquier inversión prudente.");
  if (a.horizonte === "corto") {
    notes.push("Con menos de 2 años de horizonte, la renta variable no tiene tiempo de recuperarse de una caída.");
    return { route: routes.proteger, notes };
  }
  if (a.caida === "vendo") notes.push("Tu reacción ante caídas pide más renta fija en la mezcla. Una cartera que no puedes sostener no sirve, aunque rinda más en teoría.");
  const route = a.objetivo === "ingresos" ? routes.ingresos : a.objetivo === "crecer" ? routes.crecer : a.objetivo === "negocio" ? routes.negocio : routes.proteger;
  if (route === routes.crecer && a.horizonte === "medio") notes.push("Con 2 a 7 años, combina crecimiento con una parte en renta fija que cubra lo que vas a necesitar.");
  return { route, notes };
}

export const ddSteps = [
  { id: "regulacion", title: "Verifica la regulación", text: "¿La entidad está vigilada por un organismo oficial del país donde opera y del tuyo?",
    checks: ["Aparece en el listado oficial de entidades vigiladas", "El nombre legal y el número de registro coinciden con los del sitio web", "El producto que te ofrecen está dentro de lo que tiene autorizado"],
    tools: [["FINRA BrokerCheck (EE. UU.)", "https://brokercheck.finra.org/"], ["SEC: Investment Adviser Public Disclosure", "https://adviserinfo.sec.gov/"], ["NFA BASIC (futuros, EE. UU.)", "https://www.nfa.futures.org/basicnet/"]],
    red: "Te dicen que no necesitan regulación porque son internacionales, digitales o un club privado." },
  { id: "modelo", title: "Revisa el modelo de negocio", text: "¿De dónde sale exactamente el dinero que te van a pagar?",
    checks: ["Puedes explicar en una frase cómo gana dinero la empresa", "La rentabilidad prometida es variable y viene con riesgos explicados", "No dependen de que entren nuevos inversionistas para pagar a los antiguos"],
    tools: [["Investor.gov: esquemas Ponzi", "https://www.investor.gov/protect-your-investments/fraud/types-fraud/ponzi-scheme"], ["CFTC: aprende y protégete", "https://www.cftc.gov/LearnAndProtect"]],
    red: "Rentabilidad fija y alta (2 %, 5 % o 10 % mensual) sin riesgo, bonos por referir a otras personas, presión para decidir hoy." },
  { id: "finanzas", title: "Audita las finanzas y el respaldo", text: "¿Hay estados financieros auditados y tu dinero está separado del de la empresa?",
    checks: ["Estados financieros con dictamen de un auditor independiente", "Custodia de tus activos separada del patrimonio del intermediario", "Trayectoria de varios años y equipo con historial verificable"],
    tools: [["SEC EDGAR: informes de empresas", "https://www.sec.gov/edgar/search/"], ["OpenCorporates: registros mercantiles de muchos países", "https://opencorporates.com/"]],
    red: "No hay auditor, o es una firma desconocida sin dirección; los directivos no aparecen con nombre y apellido." },
  { id: "advertencias", title: "Consulta listas de advertencia", text: "¿Hay alertas de reguladores, demandas o sanciones contra la empresa o sus directivos?",
    checks: ["No aparece en listas de advertencia de reguladores", "No hay demandas o sanciones relevantes contra la empresa", "Buscaste el nombre de cada directivo junto con «fraude», «demanda» y «sanción»"],
    tools: [["IOSCO I-SCAN: alertas de reguladores del mundo", "https://www.iosco.org/i-scan/"], ["FINRA BrokerCheck: historial de asesores", "https://brokercheck.finra.org/"]],
    red: "Cambió de nombre varias veces, tiene alertas en otros países o los directivos estuvieron en proyectos que colapsaron." },
  { id: "activo", title: "Entiende el tipo de activo", text: "¿Qué compras realmente: un título, un contrato, un token, una participación?",
    checks: ["Sabes qué derecho legal recibes y en qué documento consta", "Conoces la liquidez: cuánto tarda en volver tu dinero", "Lo comparaste con la ficha del mismo tipo de inversión en el mapa"],
    tools: [], red: "No te entregan contrato, o el contrato dice algo distinto a lo que te explicaron." },
  { id: "plataforma", title: "Investiga la plataforma o empresa", text: "¿Quién está detrás, desde cuándo y qué dicen quienes ya invirtieron?",
    checks: ["Encontraste la razón social, la dirección y a los fundadores", "El dominio web tiene antigüedad acorde con la historia que cuentan", "Leíste opiniones fuera de su sitio, incluidas las negativas, y probaste un retiro"],
    tools: [["OpenCorporates: registros de empresas", "https://opencorporates.com/"], ["RUES: Cámara de Comercio", "https://www.rues.org.co/"]],
    red: "Solo hay testimonios en su propio sitio o en grupos de mensajería; los retiros tardan o piden un pago para liberarlos." },
] as const;

export const unboxingSteps = [
  { title: "Qué es y quién está detrás", text: "Razón social, país, fundadores, regulador y producto exacto. Sale del paso 1 y 6 de la due diligence." },
  { title: "Monto de prueba", text: "Un monto que puedas perder sin afectar tu vida. Anota fecha, monto, tasa de cambio y comisiones." },
  { title: "Cómo funciona en tiempo real", text: "Cuánto tarda el depósito, qué ves en la app, cómo se calcula el rendimiento y cada cuánto se actualiza." },
  { title: "Retiro de prueba", text: "Retira una parte antes de aportar más. Mide días, costos y si te pidieron algo inesperado." },
  { title: "Veredicto", text: "Funcionó como prometían, con salvedades o no funcionó. Con evidencia: capturas y extractos." },
] as const;

export const unboxingLog = [
  ["Día 0", "Apertura y depósito de prueba", "Tiempo de verificación de identidad, monto mínimo, comisión de depósito"],
  ["Día 1", "Primer movimiento visible", "¿El saldo coincide con lo depositado menos comisiones?"],
  ["Día 7", "Primer rendimiento o variación", "¿Cómo lo calculan? ¿Coincide con la tasa anunciada?"],
  ["Día 14", "Retiro parcial", "Días hasta recibirlo, costo y pasos adicionales"],
  ["Día 30", "Veredicto", "Rentabilidad real neta y experiencia de soporte"],
] as const;

export const allyKinds = [
  { title: "Brókers", text: "Para comprar acciones, ETF y bonos." },
  { title: "Exchanges", text: "Para comprar y custodiar criptoactivos." },
  { title: "Bancos y fiduciarias", text: "Cuentas, CDs, fondos del mercado monetario y fideicomisos." },
  { title: "Plataformas de formación", text: "Cursos y certificaciones." },
] as const;

export const courses = [
  { name: "Introducción a invertir", by: "Investor.gov · SEC", level: "Inicial", cost: "Gratis", href: "https://www.investor.gov/introduction-investing" },
  { name: "Finanzas personales", by: "Khan Academy", level: "Inicial", cost: "Gratis", href: "https://www.khanacademy.org/college-careers-more/personal-finance" },
  { name: "Financial Markets", by: "Universidad de Yale en Coursera", level: "Intermedio", cost: "Gratis para auditar", href: "https://www.coursera.org/learn/financial-markets-global" },
  { name: "Investment Foundations", by: "CFA Institute", level: "Intermedio", cost: "Consulta el precio vigente", href: "https://www.cfainstitute.org/programs/investment-foundations" },
  { name: "Recursos para inversionistas", by: "FINRA", level: "Inicial", cost: "Gratis", href: "https://www.finra.org/investors" },
  { name: "Securities Industry Essentials (SIE)", by: "FINRA", level: "Profesional", cost: "Consulta el precio vigente", href: "https://www.finra.org/registration-exams-ce/qualification-exams/securities-industry-essentials-exam" },
] as const;

export const greatInvestors = [
  { name: "Warren Buffett", style: "Empresas de calidad a precio razonable, por décadas", rule: "Compra negocios que entiendes, con ventajas duraderas y administradores honestos.",
    fits: "Paciencia y tiempo para estudiar empresas", avoid: "Si quieres resultados en meses" },
  { name: "John Bogle", style: "Fondos índice de bajo costo", rule: "No busques la aguja: compra todo el pajar al menor costo y quédate.",
    fits: "Poco tiempo y deseo de simplicidad", avoid: "Si disfrutas analizar empresas una a una" },
  { name: "Benjamin Graham", style: "Margen de seguridad y valor", rule: "Paga claramente menos de lo que vale el negocio para protegerte de tus errores.",
    fits: "Perfil prudente y gusto por los números", avoid: "Si te incomoda ir contra la opinión general" },
  { name: "Peter Lynch", style: "Crecimiento a precio razonable", rule: "Invierte en lo que conoces y compara el crecimiento con lo que pagas (PEG).",
    fits: "Curiosidad por negocios cotidianos", avoid: "Si no vas a seguir los resultados de cada empresa" },
  { name: "Ray Dalio", style: "Equilibrio entre escenarios (All Weather)", rule: "Reparte el riesgo entre activos que reaccionan distinto a inflación y crecimiento.",
    fits: "Prioridad en caídas pequeñas", avoid: "Si quieres la máxima rentabilidad en mercados alcistas" },
] as const;
