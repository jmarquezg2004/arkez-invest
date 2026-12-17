export const researchNotice = "Contenido educativo; no constituye asesoría de inversión personalizada.";

// Recurso gratuito: se entrega por correo al verificar la cuenta con el código.
export const freeGuide = {
  id: "guia-gratis", name: "Guía de comparación", price: "Gratis",
  description: "Aprende a ordenar información antes de comparar dos alternativas.",
  points: ["Guía en PDF enviada a tu correo", "Lista de criterios para comparar costos, riesgo y liquidez", "Una consulta de Research incluida en tu cuenta"],
} as const;

// Único producto de pago.
export const researchPlans = [
  { id: "taller", name: "Taller Arkez + Guía avanzada", price: "USD 49",
    description: "Pon a prueba tus hipótesis con casos de práctica y un laboratorio financiero.",
    points: ["Guía avanzada: 9 casos sobre rentabilidad real, costos, riesgo y promesas de rendimiento (PDF)", "Cuaderno de casos: cómo leer un movimiento de mercado (PDF)", "Laboratorio financiero (plantilla Excel)", "Consulta adicional de Research"] },
] as const;

export const consultOffer = {
  name: "Consultoría y proyectos a medida", price: "Por cotización",
  points: ["Consultoría de negocio y fintech", "Estructuración de proyectos", "Proyectos grandes y a medida con alcance definido"],
} as const;
