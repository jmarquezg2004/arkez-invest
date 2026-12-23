export const researchNotice = "Contenido educativo; no constituye asesoría de inversión personalizada.";

// Recurso gratuito: se entrega por correo al entrar por primera vez con Google.
export const freeGuide = {
  id: "guia-gratis", name: "Guía de comparación", price: "Gratis",
  description: "Aprende a ordenar información antes de comparar dos alternativas.",
  points: ["Guía en PDF enviada a tu correo", "Lista de criterios para comparar costos, riesgo y liquidez", "Una consulta de Research incluida en tu cuenta"],
} as const;

// Productos de pago: dos suscripciones mensuales y el Taller como pago único.
export const researchPlans = [
  { id: "basico", name: "Plan Básico", price: "USD 20 al mes",
    description: "200 créditos al mes que se acumulan. Cancela cuando quieras desde Mi cuenta.",
    points: ["200 créditos al mes", "Informes Research y modelos en Excel del catálogo incluidos", "Más preguntas diarias a Isa"] },
  { id: "plus", name: "Plan Plus", price: "USD 49 al mes",
    description: "600 créditos al mes, Taller Arkez + Guía Premium y una sesión en vivo al mes.",
    points: ["600 créditos al mes", "Taller Arkez + Guía Premium por correo con el primer cobro", "1 sesión en vivo de 30 min al mes", "Más preguntas diarias a Isa"] },
  { id: "taller", name: "Taller Arkez + Guía Premium", price: "USD 49",
    description: "Pon a prueba tus hipótesis con casos de práctica y el Laboratorio Arkez.",
    points: ["Guía Premium (PDF, 61 páginas): método de fases de Weinstein, Radar del inversionista (tasas, rotación, 13F, insiders, lock-ups y 10 años de pruebas históricas), 5 grandes inversionistas, 7 carteras modelo, cripto paso a paso y plan de 90 días", "Cuaderno de casos: cómo leer un movimiento de mercado (PDF)", "Laboratorio Arkez en 6 pasos (Excel)", "Consulta adicional de Research"] },
] as const;

export const consultOffer = {
  name: "Consultoría y proyectos a medida", price: "Por cotización",
  points: ["Consultoría de negocio y fintech", "Estructuración de proyectos", "Proyectos grandes y a medida con alcance definido"],
} as const;
