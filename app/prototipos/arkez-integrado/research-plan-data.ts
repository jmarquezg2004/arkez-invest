export const researchNotice = "Contenido educativo; no constituye asesoría de inversión personalizada.";

// Recurso gratuito: se entrega por correo al verificar la cuenta con el código.
export const freeGuide = {
  id: "guia-gratis", name: "Guía de comparación", price: "Gratis",
  description: "Aprende a ordenar información antes de comparar dos alternativas.",
  points: ["Guía en PDF enviada a tu correo", "Lista de criterios para comparar costos, riesgo y liquidez", "Una consulta de Research incluida en tu cuenta"],
} as const;

// Único producto de pago.
export const researchPlans = [
  { id: "taller", name: "Taller Arkez + Guía Premium", price: "USD 49",
    description: "Pon a prueba tus hipótesis con casos de práctica y un laboratorio financiero.",
    points: ["Guía Premium (PDF, 57 páginas): método de fases de Weinstein, Radar del inversionista (tasas, rotación, 13F, insiders, lock-ups y 10 años de pruebas históricas), 5 grandes inversionistas, 7 carteras modelo, cripto paso a paso y plan de 90 días", "Cuaderno de casos: cómo leer un movimiento de mercado (PDF)", "Laboratorio financiero (plantilla Excel)", "Consulta adicional de Research"] },
] as const;

export const consultOffer = {
  name: "Consultoría y proyectos a medida", price: "Por cotización",
  points: ["Consultoría de negocio y fintech", "Estructuración de proyectos", "Proyectos grandes y a medida con alcance definido"],
} as const;
