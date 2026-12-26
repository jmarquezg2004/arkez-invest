export const researchNotice = "Contenido educativo; no constituye asesoría de inversión personalizada.";

// Recurso gratuito: se entrega por correo al entrar por primera vez con Google.
export const freeGuide = {
  id: "guia-gratis", name: "Guía de comparación", price: "Gratis",
  description: "Aprende a ordenar información antes de comparar dos alternativas.",
  points: ["Guía en PDF enviada a tu correo", "Lista de criterios para comparar costos, riesgo y liquidez", "Una consulta de Research incluida en tu cuenta"],
} as const;

// Productos de pago: dos suscripciones mensuales. El Taller ya no se vende suelto: viene incluido en Plus.
export const researchPlans = [
  { id: "basico", name: "Plan Básico", price: "USD 20 al mes",
    description: "200 créditos al mes que se acumulan. Cancela cuando quieras desde Mi cuenta.",
    points: ["200 créditos al mes", "Informes Research y modelos en Excel del catálogo incluidos", "Más preguntas diarias a Isa"] },
  { id: "plus", name: "Plan Plus", price: "USD 49 al mes",
    description: "600 créditos al mes, Taller Arkez + Guía Premium y una sesión en vivo al mes.",
    points: ["600 créditos al mes", "Taller Arkez + Guía Premium por correo con el primer cobro", "1 sesión en vivo de 30 min al mes", "Biblioteca del suscriptor: Radar mensual en PDF y versiones nuevas de la guía", "Más preguntas diarias a Isa"] },
  { id: "anual", name: "Plan Plus anual", price: "USD 490 al año",
    description: "Todo lo de Plus con un solo cobro al año: 2 meses gratis frente al mensual. Los 600 créditos llegan cada mes.",
    points: ["600 créditos cada mes durante 12 meses", "Taller Arkez + Guía Premium por correo con el cobro", "1 sesión en vivo de 30 min al mes", "Biblioteca del suscriptor: Radar mensual en PDF y versiones nuevas de la guía", "Ahorras USD 98 frente a 12 meses de Plus"] },
] as const;

export const consultOffer = {
  name: "Consultoría y proyectos a medida", price: "Por cotización",
  points: ["Consultoría de negocio y fintech", "Estructuración de proyectos", "Proyectos grandes y a medida con alcance definido"],
} as const;
