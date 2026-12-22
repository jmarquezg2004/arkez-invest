export type EditionSlug = "primeros-pasos-para-invertir" | "lectura-de-mercados" | "liquidez-operativa";

export const resourceCategories = [
  { id: "guia", label: "Guías" },
  { id: "plantilla", label: "Plantillas" },
  { id: "caso", label: "Casos prácticos" },
  { id: "articulo", label: "Artículos" },
] as const;

type ResourceCategory = (typeof resourceCategories)[number]["id"];

export type Resource = {
  id: string;
  title: string;
  description: string;
  category: ResourceCategory;
  terms: readonly string[];
  read: string;
  level: "Inicial" | "Intermedio";
  updated: string;
  cover?: string;
  scope: string;
  file?: { href: string; format: "PDF" | "XLSX"; mime: string };
};

const updated = "2026-11-20";
const pdf = (slug: EditionSlug) => ({
  cover: `/recursos/portadas/${slug}.webp`,
  file: { href: `/recursos/archivos/${slug}.pdf`, format: "PDF", mime: "application/pdf" } as const,
});

export const resources: readonly Resource[] = [
  {
    id: "primeros-pasos",
    title: "Antes de invertir",
    description: "Compara acciones, ETF y criptoactivos mediante ejercicios de costos, concentración y riesgo.",
    category: "guia",
    terms: ["inversión", "ahorro", "riesgo", "lista"],
    read: "/recursos/guias/primeros-pasos/",
    level: "Inicial", updated, scope: "8 páginas",
    ...pdf("primeros-pasos-para-invertir"),
  },
  {
    id: "escenarios",
    title: "Laboratorio Arkez",
    description: "Seis preguntas, una por hoja: tu caja, tu colchón, tu meta, dos opciones comparadas, un año malo y tu tablero. Trae el caso de Isa como ejemplo.",
    category: "plantilla",
    terms: ["flujo de caja", "riesgo", "hoja de cálculo", "costos", "Excel"],
    read: "/recursos/guias/#comparar-escenarios",
    level: "Intermedio", updated, scope: "6 pasos",
    cover: "/recursos/portadas/laboratorio-financiero.webp",
    file: { href: "/recursos/archivos/laboratorio-financiero.xlsx", format: "XLSX",
      mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
  },
  {
    id: "lectura-mercados",
    title: "Cómo leer un movimiento de mercado",
    description: "Distingue precio, volumen y contexto del emisor usando datos ficticios y preguntas de verificación.",
    category: "caso",
    terms: ["mercados", "análisis técnico", "análisis fundamental", "indicadores"],
    read: "/recursos/articulos/#lectura-de-mercados",
    level: "Intermedio", updated, scope: "8 páginas",
    ...pdf("lectura-de-mercados"),
  },
  {
    id: "liquidez",
    title: "Liquidez operativa bajo presión",
    description: "Calcula el saldo de caja y detecta una brecha al simular un retraso en los cobros.",
    category: "caso",
    terms: ["empresa", "tesorería", "flujo de caja", "cobros"],
    read: "/recursos/guias/#liquidez-operativa",
    level: "Intermedio", updated, scope: "8 páginas",
    ...pdf("liquidez-operativa"),
  },
  {
    id: "diversificacion",
    title: "Qué es diversificar una inversión",
    description: "Identifica concentraciones ocultas y entiende qué riesgos se mantienen al diversificar.",
    category: "articulo",
    terms: ["riesgo", "cartera", "fondos"],
    read: "/recursos/articulos/que-es-diversificar/",
    level: "Inicial", updated, scope: "Lectura web", cover: "/recursos/portadas/diversificacion.webp",
  },
  {
    id: "inflacion",
    title: "Qué es la inflación y cómo comparar precios",
    description: "Entiende qué representa el IPC y qué comprobar antes de comparar importes de períodos distintos.",
    category: "articulo",
    terms: ["IPC", "precios", "poder adquisitivo"],
    read: "/recursos/articulos/#inflacion",
    level: "Inicial", updated, scope: "Lectura web", cover: "/recursos/portadas/inflacion.webp",
  },
];

/** Entradas que enlazan rutas de la vista integrada (Aprende, Radar, Explora); el sitio público no las muestra. */
export const integratedResources: readonly Resource[] = [
  {
    id: "bases-financieras",
    title: "Bases financieras: la guía gratis de Arkez",
    description: "Presupuesto, fondo de emergencia, deudas, interés compuesto, por qué sube o baja una acción y cuánto cuesta perder. Con el caso de Isa.",
    category: "guia",
    terms: ["presupuesto", "ahorro", "deudas", "interés compuesto", "principiante"],
    read: "/research/bases-financieras/",
    level: "Inicial", updated: "2026-12-22", scope: "13 páginas", cover: "/recursos/portadas/bases-financieras.webp",
    file: { href: "/recursos/archivos/bases-financieras-arkez.pdf", format: "PDF", mime: "application/pdf" },
  },
  {
    id: "empieza-aqui",
    title: "Empieza aquí: tu ruta en 5 preguntas",
    description: "Un cuestionario corto te dice por dónde empezar según tu meta, tu plazo y cuánto aguantas una caída. Luego te lleva paso a paso.",
    category: "guia",
    terms: ["ruta", "principiante", "perfil de riesgo", "cuestionario"],
    read: "/empieza-aqui/",
    level: "Inicial", updated: "2026-12-22", scope: "Lectura web", cover: "/recursos/portadas/empieza-aqui.webp",
  },
  {
    id: "mapa-inversiones",
    title: "Mapa de inversiones: 24 opciones en 9 familias",
    description: "Ahorro, fondos, bonos, acciones, finca raíz, startups, cripto, DeFi, opciones y más: riesgo, liquidez, plazo y qué revisar en cada una.",
    category: "guia",
    terms: ["ETF", "bonos", "cripto", "fondos", "riesgo", "liquidez"],
    read: "/mapa-de-inversiones/",
    level: "Inicial", updated: "2026-12-22", scope: "Lectura web", cover: "/recursos/portadas/mapa-inversiones.webp",
  },
  {
    id: "due-diligence",
    title: "Due diligence: 18 verificaciones antes de poner dinero",
    description: "Una lista que marcas en pantalla: quién regula a la plataforma, dónde está tu dinero, qué cuesta y cómo sales. Te da un resultado al final.",
    category: "plantilla",
    terms: ["estafa", "regulación", "plataforma", "checklist", "seguridad"],
    read: "/due-diligence/",
    level: "Inicial", updated: "2026-12-22", scope: "18 pasos", cover: "/recursos/portadas/due-diligence.webp",
  },
  {
    id: "cadena-ia",
    title: "Cadena de valor de la IA: 7 fichas",
    description: "De la energía a las aplicaciones: qué hace cada etapa, cómo gana dinero, qué cifras mirar, sus riesgos y empresas de ejemplo para estudiar.",
    category: "caso",
    terms: ["inteligencia artificial", "semiconductores", "nube", "centros de datos", "energía"],
    read: "/explore/ecosistema-ia/",
    level: "Intermedio", updated: "2026-12-22", scope: "7 fichas de 2 páginas", cover: "/recursos/portadas/cadena-ia.webp",
    file: { href: "/recursos/archivos/cadena-ia/etapa-ia-1.pdf", format: "PDF", mime: "application/pdf" },
  },
  {
    id: "radar",
    title: "Radar del inversionista",
    description: "Rotación de sectores, hacia dónde fluye el dinero por sector e industria, un laboratorio de estrategias y ocho fuentes para seguir a los grandes.",
    category: "guia",
    terms: ["sectores", "rotación", "liquidez", "13F", "insiders", "backtesting"],
    read: "/radar/",
    level: "Intermedio", updated: "2026-12-22", scope: "Lectura web", cover: "/recursos/portadas/radar.webp",
  },
  {
    id: "calculadoras",
    title: "Calculadoras: deudas, retiro y comisiones",
    description: "Compara bola de nieve y avalancha para salir de deudas, proyecta tu retiro y mide cuánto te quitan las comisiones en 20 años.",
    category: "plantilla",
    terms: ["deudas", "retiro", "comisiones", "401(k)", "IRA", "calculadora"],
    read: "/herramientas/calculadoras/",
    level: "Inicial", updated: "2026-12-22", scope: "3 calculadoras", cover: "/recursos/portadas/calculadoras.webp",
  },
  {
    id: "biblioteca",
    title: "Biblioteca: libros por nivel",
    description: "Los libros que más se recomiendan para empezar, para entender empresas y para ordenar tu cabeza frente al mercado, con qué aprender de cada uno.",
    category: "guia",
    terms: ["libros", "lectura", "Buffett", "Lynch", "psicología"],
    read: "/biblioteca/",
    level: "Inicial", updated: "2026-12-22", scope: "Lectura web", cover: "/recursos/portadas/biblioteca.webp",
  },
];
