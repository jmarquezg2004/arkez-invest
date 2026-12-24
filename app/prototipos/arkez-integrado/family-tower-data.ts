// La Torre del Ahorro: textos y cifras del juego. Original de Arkez; sin cuentas ni datos personales.

export type Mode = "kids" | "teens";
export type Text = { es: string; en: string };
export type Station = "vault" | "treat" | "work";

const T = (es: string, en: string): Text => ({ es, en });

/** Cada semana entran $25, $10 pagan los gastos fijos y quedan 3 monedas de $5 para decidir. */
export const income = 25;
export const weeklyCost = 10;
export const coinValue = 5;
export const coinsPerWeek = (income - weeklyCost) / coinValue;
/** El piso dura exactamente 3 semanas. Cada una trae algo distinto. */
export const weeks = 3;
export const vaultTarget = weeklyCost * weeks;
export const weekPlan: readonly { icon: string; name: Text }[] = [
  { icon: "🪙", name: T("Guarda", "Save") },
  { icon: "🧠", name: T("Reto", "Challenge") },
  { icon: "☔", name: T("Sorpresa", "Surprise") },
];

export type Species = "zorro" | "panda" | "conejo" | "tigre" | "rana" | "pinguino" | "gato" | "dino";
/** Avatares animales a propósito: cada niño escoge por gusto, sin tonos de piel ni rasgos de personas. */
export type Avatar = { id: Species; name: string; kind: Text; fur: string; light: string; detail: string; top: string; bottom: string; accent: string };
/** El nombre viene con el avatar: así ningún niño escribe el suyo. El orden es el de los retratos en torre-avatares.webp. */
export const avatars: readonly Avatar[] = [
  { id: "zorro", name: "Tizo", kind: T("Zorro", "Fox"), fur: "#f07c2e", light: "#fff3e0", detail: "#5a2a18", top: "#fff3d6", bottom: "#2f64a8", accent: "#f2b632" },
  { id: "panda", name: "Bambú", kind: T("Panda", "Panda"), fur: "#fbf7ee", light: "#ffffff", detail: "#2b2f36", top: "#7edb9f", bottom: "#1f7a4d", accent: "#f2b632" },
  { id: "conejo", name: "Lila", kind: T("Conejo", "Bunny"), fur: "#c3a8ee", light: "#ffffff", detail: "#f59bb0", top: "#ffd766", bottom: "#e8604c", accent: "#fff3d6" },
  { id: "tigre", name: "Roco", kind: T("Tigre", "Tiger"), fur: "#fbb32c", light: "#fff3e0", detail: "#3a2a22", top: "#d9483b", bottom: "#27424f", accent: "#fff3d6" },
  { id: "rana", name: "Nilo", kind: T("Rana", "Frog"), fur: "#62c457", light: "#dff5ae", detail: "#f59bb0", top: "#ff8a5c", bottom: "#4b3f8f", accent: "#ffd766" },
  { id: "pinguino", name: "Pipo", kind: T("Pingüino", "Penguin"), fur: "#2f64a8", light: "#ffffff", detail: "#f7a02c", top: "#e8604c", bottom: "#f2b632", accent: "#fff3d6" },
  { id: "gato", name: "Kira", kind: T("Gato", "Cat"), fur: "#9aa6ba", light: "#fbf7ee", detail: "#f59bb0", top: "#ee5f9f", bottom: "#4b3f8f", accent: "#ffd766" },
  { id: "dino", name: "Tino", kind: T("Dino", "Dino"), fur: "#28aaa2", light: "#d9f5d3", detail: "#f2b632", top: "#8467dd", bottom: "#27424f", accent: "#ff7a6b" },
];

export const goals: readonly { id: string; name: Text; icon: string }[] = [
  { id: "cercano", name: T("Algo cercano", "Something soon"), icon: "🚲" },
  { id: "viaje", name: T("Viaje en familia", "Family trip"), icon: "🏖️" },
  { id: "estudios", name: T("Mis estudios", "My studies"), icon: "🎓" },
  { id: "negocio", name: T("Mi negocio", "My business"), icon: "🍋" },
  { id: "futuro", name: T("Mi futuro", "My future"), icon: "🌳" },
];

/** Reto de la semana 2: ¿esto se paga con la bóveda? */
export type Quiz = { id: string; teens?: boolean; ask: Text; emergency: boolean; why: Text };
export const quizzes: readonly Quiz[] = [
  { id: "nevera", ask: T("Se dañó la nevera y la comida se va a perder.", "The fridge broke and the food will spoil."), emergency: true,
    why: T("Es urgente, necesario y nadie lo planeó.", "It's urgent, necessary and nobody planned it.") },
  { id: "videojuego", ask: T("Salió un videojuego nuevo y todos lo quieren.", "A new video game came out and everyone wants it."), emergency: false,
    why: T("Es un deseo. Se ahorra aparte, sin tocar la bóveda.", "It's a want. Save for it separately and leave the vault alone.") },
  { id: "gafas", ask: T("Se rompieron las gafas que necesitas para leer.", "The glasses you need for reading broke."), emergency: true,
    why: T("Sin gafas no puedes estudiar: no puede esperar.", "You can't study without them, so it can't wait.") },
  { id: "navidad", ask: T("Llega diciembre y hay que comprar regalos.", "December is coming and there are gifts to buy."), emergency: false,
    why: T("Diciembre llega todos los años: eso se planea.", "December comes every year, so you can plan for it.") },
  { id: "gotera", ask: T("Hay una gotera sobre tu cama.", "The roof is leaking over your bed."), emergency: true,
    why: T("Si esperas, el daño crece y sale más caro.", "If you wait, the damage grows and costs more.") },
  { id: "tenis", ask: T("Tus tenis sirven, pero hay unos más bonitos en oferta.", "Your sneakers are fine, but nicer ones are on sale."), emergency: false,
    why: T("Una oferta no convierte un deseo en emergencia.", "A sale doesn't turn a want into an emergency.") },
  { id: "empleo", teens: true, ask: T("En casa alguien se quedó sin trabajo este mes.", "Someone at home lost their job this month."), emergency: true,
    why: T("Para eso existe el colchón: compra tiempo mientras vuelve el ingreso.", "That's what a cushion is for: it buys time until income returns.") },
  { id: "duplica", teens: true, ask: T("Un perfil promete duplicar tu dinero, pero solo hoy.", "A profile promises to double your money, today only."), emergency: false,
    why: T("La prisa y la ganancia garantizada son señales de estafa.", "Rush and guaranteed gains are signs of a scam.") },
  { id: "concierto", teens: true, ask: T("Quedan las últimas entradas para el concierto.", "The last concert tickets are selling out."), emergency: false,
    why: T("Que se acabe pronto no lo hace necesario.", "Selling out fast doesn't make it necessary.") },
];

export type Surprise = { id: string; teens?: boolean; icon: string; title: Text; cost: number; talk: Text };
export const surprises: readonly Surprise[] = [
  { id: "bici", icon: "🚲", title: T("Se pinchó la bici", "Your bike got a flat"), cost: 6,
    talk: T("¿Para qué sirve tener un colchón guardado?", "Why is it useful to keep a cushion?") },
  { id: "dentista", icon: "🦷", title: T("Visita al dentista", "Dentist visit"), cost: 8,
    talk: T("¿Qué gastos de la casa llegan sin avisar?", "Which household expenses arrive without warning?") },
  { id: "mascota", icon: "🐶", title: T("La mascota se enfermó", "Your pet got sick"), cost: 7,
    talk: T("¿Qué pasaría si no hubiera nada guardado?", "What would happen with nothing saved?") },
  { id: "celular", teens: true, icon: "📱", title: T("Se rompió la pantalla del celular", "Your phone screen cracked"), cost: 12,
    talk: T("¿Reparar o reemplazar? ¿Cómo lo decidimos?", "Repair or replace? How do we decide?") },
  { id: "suscripcion", teens: true, icon: "🧾", title: T("Cobraron una suscripción olvidada", "A forgotten subscription was charged"), cost: 9,
    talk: T("¿Qué suscripciones pagamos y no usamos?", "Which subscriptions do we pay for but not use?") },
];

export type Badge = "colchon" | "sorpresa" | "cabeza" | "medida" | "rescate";
export const badges: Record<Badge, { icon: string; name: Text; text: Text }> = {
  colchon: { icon: "🛡️", name: T("Colchón listo", "Cushion ready"), text: T("Llenó la bóveda sin ayuda extra", "Filled the vault with no extra help") },
  sorpresa: { icon: "☔", name: T("A prueba de sorpresas", "Surprise-proof"), text: T("La bóveda pagó el imprevisto completo", "The vault covered the whole surprise") },
  cabeza: { icon: "🧠", name: T("Cabeza fría", "Cool head"), text: T("Supo reconocer una emergencia", "Knew what counts as an emergency") },
  rescate: { icon: "🧸", name: T("Rescate a tiempo", "Just in time"), text: T("Vendió juguetes para completar la bóveda", "Sold toys to finish filling the vault") },
  medida: { icon: "🍦", name: T("Gusto con medida", "Treats in moderation"), text: T("Un antojo y la meta cumplida", "One treat and the goal still met") },
};

export const floors: readonly { id: string; name: Text; ready?: boolean }[] = [
  { id: "boveda", name: T("Sótano · La Bóveda", "Basement · The Vault"), ready: true },
  { id: "mercado", name: T("Piso 1 · El Mercado", "Floor 1 · The Market") },
  { id: "taller", name: T("Piso 2 · El Taller", "Floor 2 · The Workshop") },
  { id: "banco", name: T("Piso 3 · El Banco", "Floor 3 · The Bank") },
  { id: "mirador", name: T("Piso 4 · El Mirador", "Floor 4 · The Lookout") },
  { id: "huerta", name: T("Azotea · La Huerta", "Rooftop · The Garden") },
];
