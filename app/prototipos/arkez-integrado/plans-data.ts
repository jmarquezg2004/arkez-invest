// Planes y créditos de Arkez Invest. Una sola fuente para Planes, Research, Plataformas y la portada.
// Regla: lo que ya está hecho no cuesta créditos; solo cuesta lo que se hace a pedido (IA, informe nuevo o tiempo humano).

export const creditValue = "1 crédito = USD 0,10";

export type PlanId = "gratis" | "basico" | "plus";

export const plans: readonly {
  id: PlanId; name: string; price: string; period: string; credits: number; rollover: string; points: readonly string[]; cta: string; featured?: boolean;
}[] = [
  {
    id: "gratis", name: "Gratis", price: "USD 0", period: "Con cuenta de Google", credits: 20,
    rollover: "Se renuevan cada mes; no se acumulan",
    points: ["Todo el contenido público sin límite", "Guía de comparación en PDF", "20 créditos al mes para preguntar a Isa o pedir un unboxing", "Ejemplo completo de Nubank"],
    cta: "Crear cuenta gratis",
  },
  {
    id: "basico", name: "Básico", price: "USD 20", period: "al mes", credits: 200,
    rollover: "Se acumulan sin tope mientras la cuenta exista",
    points: ["200 créditos al mes", "Informes Research y modelos en Excel del catálogo incluidos", "Sesión en vivo opcional: no incluida, se paga con 120 créditos (máx. 1 al mes)", "Bonos del 15 % cada 3 recargas"],
    cta: "Elegir Básico",
  },
  {
    id: "plus", name: "Plus", price: "USD 49", period: "al mes", credits: 600, featured: true,
    rollover: "Se acumulan sin tope mientras la cuenta exista",
    points: ["600 créditos al mes", "1 sesión en vivo de 30 min incluida cada mes, sin gastar créditos", "Taller Arkez + Guía Premium (65 páginas) incluidos", "Biblioteca del suscriptor: Radar mensual en PDF y cada versión nueva de la guía", "Opción anual: USD 490 al año (2 meses gratis), con los 600 créditos cada mes", "Rutina de estudio y seguimiento adaptada a tu perfil", "Respuesta prioritaria", "Todo lo del plan Básico"],
    cta: "Elegir Plus",
  },
];

/** Siempre gratis, sin cuenta. */
export const alwaysFree = [
  "Artículos, guías y Visual Stories", "Calculadoras y simuladores", "Biblioteca de libros y fuentes",
  "Radar Arkez (rotación y flujos), Monitor y FX", "Diagnóstico Empieza aquí", "Catálogo Explore y cadena de valor de la IA",
  "Fichas PDF ya publicadas", "Ejemplo de due diligence de Nubank",
] as const;

/** Ya hecho: incluido en Básico y Plus, sin gastar créditos. */
export const includedPaid = [
  "Informes Research del catálogo", "Modelos en Excel de las empresas publicadas", "Fichas premium y cuadernos de casos",
] as const;

/** A pedido: cuesta créditos porque se produce para ti. */
export type CreditItem = "isa" | "backtest" | "story" | "unboxing" | "alerta" | "plataforma" | "dd" | "revision" | "sesion" | "guia";
// Los precios cobrados los fija el servidor (scripts/research-credits.mjs); esta lista debe coincidir y una prueba lo comprueba.
export const creditPrices: readonly { id: CreditItem; item: string; credits: number; note?: string; order?: boolean }[] = [
  { id: "isa", item: "Pregunta a Isa (asistente con IA)", credits: 1, note: "Solo pasado tu límite diario gratis" },
  { id: "backtest", item: "Prueba en el laboratorio de backtesting", credits: 2, note: "Se descuenta al ejecutar cada prueba" },
  { id: "story", item: "Visual Story de una empresa nueva", credits: 3, note: "Generada con IA a partir de su informe oficial" },
  { id: "unboxing", item: "Unboxing de una empresa a pedido", credits: 5, order: true },
  { id: "alerta", item: "Alerta personalizada en el Radar", credits: 5, note: "Por mes", order: true },
  { id: "plataforma", item: "Plataforma explicada a tu medida", credits: 30, note: "Guía escrita sobre la plataforma que elijas", order: true },
  { id: "dd", item: "Due diligence a pedido, con modelo", credits: 40, order: true },
  { id: "revision", item: "Revisión de tu propia due diligence", credits: 60, order: true },
  { id: "sesion", item: "Sesión en vivo de 30 minutos", credits: 120, note: "Básico: máximo 1 al mes · Plus: 1 incluida", order: true },
  { id: "guia", item: "Guía Premium en PDF", credits: 150, note: "Incluida en Plus", order: true },
];

export const creditRules = [
  { title: "Bono del 15 %", text: "En la 3.ª recarga, la 6.ª, la 9.ª y así cada 3. Cuentan la renovación mensual y las recargas extra." },
  { title: "Adelanto de créditos", text: "Desde la 6.ª recarga puedes pedir por adelantado hasta un mes de créditos de tu plan; se descuentan en el siguiente cobro." },
  { title: "Regala créditos", text: "Genera un código o enlace de un solo uso para pasar créditos a otra cuenta." },
  { title: "Cancela cuando quieras", text: "Sin cargo de salida. Tus créditos de pago siguen disponibles hasta que los uses." },
] as const;

export const plansNotice = "Contenido educativo; no constituye asesoría de inversión personalizada. Las rutinas son de estudio y seguimiento, no recomendaciones de compra o venta.";
export const plansStatus = "Básico y Plus se cobran en modo de prueba (Stripe Sandbox): ninguna tarjeta real recibe cargos. Hoy los créditos se usan en Visual Stories (3 cada una); el resto de la tabla se activa en la siguiente fase.";
