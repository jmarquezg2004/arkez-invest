// La Torre del Ahorro: textos y cifras del juego. Original de Arkez; sin cuentas ni datos personales.

export type Mode = "kids" | "teens";
export type Text = { es: string; en: string };
export type Station = "vault" | "treat" | "work";

const T = (es: string, en: string): Text => ({ es, en });

/** Cada semana entran $20, $10 pagan los gastos fijos y quedan 2 monedas de $5 para decidir. */
export const income = 20;
export const weeklyCost = 10;
export const coinValue = 5;
export const coinsPerWeek = (income - weeklyCost) / coinValue;
export const cushionWeeks = 3;
export const vaultTarget = weeklyCost * cushionWeeks;

export type Hair = "corto" | "coleta" | "rizos" | "gorro" | "mono" | "cresta";
export type Avatar = {
  id: string; name: Text; skin: string; hair: string; style: Hair; top: string; bottom: string; accent: string; glasses?: boolean;
};
/** El apodo viene con el muñeco: así ningún niño escribe su nombre real. */
export const avatars: readonly Avatar[] = [
  { id: "cometa", name: T("Cometa", "Comet"), skin: "#c98a5e", hair: "#2b1a14", style: "cresta", top: "#d9483b", bottom: "#27424f", accent: "#f2b632" },
  { id: "nube", name: T("Nube", "Cloud"), skin: "#f1c7a3", hair: "#c9762f", style: "coleta", top: "#2f8f93", bottom: "#f3e3c3", accent: "#e8604c" },
  { id: "chispa", name: T("Chispa", "Spark"), skin: "#7d4a2f", hair: "#1c1210", style: "rizos", top: "#f2b632", bottom: "#4b3f8f", accent: "#2f8f93", glasses: true },
  { id: "menta", name: T("Menta", "Mint"), skin: "#e3ab7f", hair: "#3a2419", style: "gorro", top: "#5fae7b", bottom: "#6b3b2a", accent: "#f7f0df" },
  { id: "trueno", name: T("Trueno", "Thunder"), skin: "#a5683f", hair: "#20140f", style: "corto", top: "#4b3f8f", bottom: "#c98a16", accent: "#f7f0df", glasses: true },
  { id: "coral", name: T("Coral", "Coral"), skin: "#f4d2b5", hair: "#5a2230", style: "mono", top: "#f08a6b", bottom: "#1f6f78", accent: "#f2b632" },
];

export const goals: readonly { id: string; name: Text; icon: string }[] = [
  { id: "cercano", name: T("Algo cercano", "Something soon"), icon: "🚲" },
  { id: "viaje", name: T("Viaje en familia", "Family trip"), icon: "🏖️" },
  { id: "estudios", name: T("Mis estudios", "My studies"), icon: "🎓" },
  { id: "negocio", name: T("Mi negocio", "My business"), icon: "🍋" },
  { id: "futuro", name: T("Mi futuro", "My future"), icon: "🌳" },
];

/** Reto del taller: ¿esto se paga con la bóveda? */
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

export type Badge = "colchon" | "sorpresa" | "cabeza" | "medida";
export const badges: Record<Badge, { icon: string; name: Text; text: Text }> = {
  colchon: { icon: "🛡️", name: T("Colchón listo", "Cushion ready"), text: T("3 semanas de gastos guardadas", "3 weeks of expenses saved") },
  sorpresa: { icon: "☔", name: T("A prueba de sorpresas", "Surprise-proof"), text: T("La bóveda pagó cada imprevisto", "The vault covered every surprise") },
  cabeza: { icon: "🧠", name: T("Cabeza fría", "Cool head"), text: T("2 o más retos del taller sin fallar", "2 or more workshop challenges, no mistakes") },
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
