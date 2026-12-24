// La Torre del Ahorro: textos y cifras del juego. Original de Arkez; sin cuentas ni datos personales.

export type Mode = "kids" | "teens";
export type Text = { es: string; en: string };

const T = (es: string, en: string): Text => ({ es, en });

/** Gastos de una semana y tamaño del colchón: 3 semanas. Todo es dinero de juego. */
export const weeklyCost = 20;
export const weeks = 3;
export const vaultTarget = weeklyCost * weeks;
/** Un reto jugable por semana. */
export type Challenge = { kind: "rain" | "tunnel" | "boss" | "carts" | "climb" | "seller"; name: Text; how: Text; teens?: Text; hint: Text };
export const weekPlan: readonly Challenge[] = [
  { kind: "rain", name: T("Lluvia de monedas", "Coin storm"), how: T("Atrapa monedas para la bóveda. Cada antojo que toques te cuesta $3.", "Catch coins for the vault. Every craving you touch costs $3."),
    hint: T("Muévete: desliza, ratón o flechas · Salta: toca o espacio", "Move: drag, mouse or arrows · Jump: tap or space") },
  { kind: "tunnel", name: T("Túnel de emergencias", "Emergency tunnel"), how: T("Choca con lo urgente para arreglarlo a tiempo. Esquiva los antojos.", "Crash into what's urgent to fix it in time. Dodge the cravings."),
    hint: T("Muévete: desliza, ratón o flechas · Salta: toca o espacio", "Move: drag, mouse or arrows · Jump: tap or space") },
  { kind: "boss", name: T("El Imprevisto", "The Unexpected"), how: T("Tu ahorro es tu fuerza: lánzale monedas y esquiva sus facturas.", "Your savings are your strength: throw coins at it and dodge its bills."),
    hint: T("Muévete: desliza, ratón o flechas · Lanza: toca o espacio", "Move: drag, mouse or arrows · Throw: tap or space") },
];

/** Piso 1: dinero del mercado y lo que conviene que sobre para la meta. */
export const purseStart = 50;
export const purseGoal = 20;
export const marketPlan: readonly Challenge[] = [
  { kind: "carts", name: T("Carrera de carritos", "Cart dash"), how: T("Llena tu lista: cada producto cuesta $2. Esquiva los antojos y salta las cajas.", "Fill your list: each item costs $2. Dodge the cravings and jump the boxes."),
    hint: T("Muévete: desliza, ratón o flechas · Salta: toca o espacio", "Move: drag, mouse or arrows · Jump: tap or space") },
  { kind: "climb", name: T("Montaña de precios", "Price mountain"), how: T("Donde caes, compras. Cae siempre en el precio más bajo.", "Where you land, you buy. Always land on the lowest price."),
    teens: T("Donde caes, compras. Divide: gana el precio más bajo por unidad.", "Where you land, you buy. Do the math: the lowest price per unit wins."),
    hint: T("Muévete: desliza, ratón o flechas · Impulso extra: toca o espacio", "Move: drag, mouse or arrows · Extra boost: tap or space") },
  { kind: "seller", name: T("Don Ofertón", "Mr. Megadeal"), how: T("Di «No, gracias» y devuélvele sus ofertas. Las verdes sí sirven: atrápalas.", "Say “No, thanks” and send his offers back. The green ones do help: catch them."),
    hint: T("Muévete: desliza, ratón o flechas · No, gracias: toca o espacio", "Move: drag, mouse or arrows · No, thanks: tap or space") },
];
export const plans = [weekPlan, marketPlan] as const;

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

/** Lo que vuela en los retos. «why» se muestra al final si el jugador se equivocó con ese objeto. */
export type Item = { id: string; teens?: boolean; name: Text; why: Text };
export const dangers: readonly Item[] = [
  { id: "nevera", name: T("Nevera dañada", "Broken fridge"), why: T("La nevera era urgente: si esperas, la comida se pierde.", "The fridge was urgent: wait and the food spoils.") },
  { id: "gotera", name: T("Gotera", "Roof leak"), why: T("La gotera era urgente: si esperas, el arreglo sale más caro.", "The leak was urgent: wait and the repair costs more.") },
  { id: "gafas", name: T("Gafas rotas", "Broken glasses"), why: T("Las gafas eran urgentes: sin ellas no puedes estudiar.", "The glasses were urgent: you can't study without them.") },
  { id: "botiquin", name: T("Medicina", "Medicine"), why: T("La medicina no puede esperar.", "Medicine can't wait.") },
  { id: "empleo", teens: true, name: T("Sin empleo", "Lost job"), why: T("Quedarse sin empleo es justo para lo que existe el colchón.", "Losing a job is exactly what the cushion is for.") },
];
export const wants: readonly Item[] = [
  { id: "helado", name: T("Helado gigante", "Giant ice cream"), why: T("El helado era un gusto: rico, pero no urgente.", "The ice cream was a treat: tasty, not urgent.") },
  { id: "consola", name: T("Videojuego nuevo", "New video game"), why: T("El videojuego se ahorra aparte, sin tocar la bóveda.", "Save for the video game separately and leave the vault alone.") },
  { id: "tenis", name: T("Tenis en oferta", "Sneakers on sale"), why: T("Una oferta no convierte un deseo en emergencia.", "A sale doesn't turn a want into an emergency.") },
  { id: "regalo", name: T("Regalos", "Gifts"), why: T("Los regalos de diciembre se planean: llegan todos los años.", "December gifts can be planned: they come every year.") },
  { id: "duplica", teens: true, name: T("¡Duplica hoy!", "Double it today!"), why: T("Prisa y ganancia garantizada son señales de estafa.", "Rush and guaranteed gains are signs of a scam.") },
  { id: "entrada", teens: true, name: T("Últimas entradas", "Last tickets"), why: T("Que se acabe pronto no lo hace necesario.", "Selling out fast doesn't make it necessary.") },
];

/** Lista del mercado. «why» explica por qué comparar o llevar lista ayudó. */
export const groceries: readonly (Item & { icon: string })[] = [
  { id: "leche", icon: "🥛", name: T("Leche", "Milk"), why: T("Comparar el mismo producto es ahorrar sin dejar de comprarlo.", "Comparing the same product saves money without giving it up.") },
  { id: "pan", icon: "🍞", name: T("Pan", "Bread"), why: T("El mismo pan puede costar el doble en otro estante.", "The same bread can cost twice as much on another shelf.") },
  { id: "huevos", icon: "🥚", name: T("Huevos", "Eggs"), why: T("Mira el precio de cada huevo, no el tamaño del cartel.", "Check the price per egg, not the size of the sign.") },
  { id: "fruta", icon: "🍎", name: T("Fruta", "Fruit"), why: T("La fruta de temporada suele costar menos.", "Fruit in season usually costs less.") },
  { id: "arroz", icon: "🍚", name: T("Arroz", "Rice"), why: T("Un cartel de oferta no siempre es el precio más bajo.", "A sale sign isn't always the lowest price.") },
  { id: "jabon", icon: "🧼", name: T("Jabón", "Soap"), why: T("Un empaque bonito no limpia más.", "Prettier packaging doesn't clean better.") },
  { id: "zanahoria", icon: "🥕", name: T("Zanahoria", "Carrots"), why: T("Lo que falta a última hora se compra más caro.", "Last-minute shopping costs more.") },
];
export const marketWants: readonly Item[] = [
  { id: "papas", name: T("Papitas", "Chips"), why: T("No estaban en la lista: así crece la cuenta sin darse cuenta.", "They weren't on the list: that's how the bill quietly grows.") },
  { id: "dulces", name: T("Dulces de la caja", "Checkout candy"), why: T("Los dulces están junto a la caja para que los compres sin pensar.", "Candy sits by the checkout so you buy it without thinking.") },
  { id: "gaseosa", name: T("Gaseosa", "Soda"), why: T("Era un antojo: se puede planear, pero no estaba en la lista.", "It was a craving: you can plan for it, but it wasn't on the list.") },
  { id: "robot", name: T("Juguete sorpresa", "Surprise toy"), why: T("El juguete estaba a la altura de tus ojos a propósito.", "The toy was placed at your eye level on purpose.") },
  { id: "cuotas", teens: true, name: T("Llévalo en cuotas", "Pay in installments"), why: T("Pagar en cuotas no lo hace gratis: suma todas las cuotas antes.", "Installments don't make it free: add them all up first.") },
  { id: "premio", teens: true, name: T("¡Ganaste un premio!", "You won a prize!"), why: T("Si te piden pagar para recibir un premio, es señal de estafa.", "Being asked to pay to get a prize is a sign of a scam.") },
];

export type Surprise = { id: string; teens?: boolean; icon: string; title: Text; cost: number; talk: Text };
export const surprises: readonly Surprise[] = [
  { id: "bici", icon: "🚲", title: T("Se pinchó la bici", "Your bike got a flat"), cost: 12,
    talk: T("¿Para qué sirve tener un colchón guardado?", "Why is it useful to keep a cushion?") },
  { id: "dentista", icon: "🦷", title: T("Visita al dentista", "Dentist visit"), cost: 16,
    talk: T("¿Qué gastos de la casa llegan sin avisar?", "Which household expenses arrive without warning?") },
  { id: "mascota", icon: "🐶", title: T("La mascota se enfermó", "Your pet got sick"), cost: 14,
    talk: T("¿Qué pasaría si no hubiera nada guardado?", "What would happen with nothing saved?") },
  { id: "celular", teens: true, icon: "📱", title: T("Se rompió la pantalla del celular", "Your phone screen cracked"), cost: 24,
    talk: T("¿Reparar o reemplazar? ¿Cómo lo decidimos?", "Repair or replace? How do we decide?") },
  { id: "suscripcion", teens: true, icon: "🧾", title: T("Cobraron una suscripción olvidada", "A forgotten subscription was charged"), cost: 18,
    talk: T("¿Qué suscripciones pagamos y no usamos?", "Which subscriptions do we pay for but not use?") },
];

export type Badge = "comprador" | "lista" | "comparar" | "firme" | "devolver" | "colchon" | "sorpresa" | "cabeza" | "medida" | "rescate";
export const badges: Record<Badge, { icon: string; name: Text; text: Text }> = {
  comprador: { icon: "👁️", name: T("Ojo de comprador", "Shopper's eye"), text: T("Hizo la compra y le sobró para su meta", "Did the shopping with money left for the goal") },
  lista: { icon: "📝", name: T("Lista en mano", "List in hand"), text: T("Compró toda la lista en la primera vuelta", "Bought the whole list in one run") },
  comparar: { icon: "🔎", name: T("Compara y gana", "Compare and win"), text: T("Llegó a la cima con casi todos los precios bajos", "Reached the top with nearly all the low prices") },
  firme: { icon: "✋", name: T("No, gracias", "No, thanks"), text: T("Venció a Don Ofertón sin caer en sus trucos", "Beat Mr. Megadeal without falling for his tricks") },
  devolver: { icon: "↩️", name: T("Devolución a tiempo", "Returned in time"), text: T("Devolvió compras para que sobrara algo", "Returned purchases to have something left") },
  colchon: { icon: "🛡️", name: T("Colchón listo", "Cushion ready"), text: T("Llenó la bóveda sin ayuda extra", "Filled the vault with no extra help") },
  sorpresa: { icon: "☔", name: T("A prueba de sorpresas", "Surprise-proof"), text: T("Venció al Imprevisto con sus ahorros", "Beat the Unexpected with savings") },
  cabeza: { icon: "🧠", name: T("Cabeza fría", "Cool head"), text: T("Atendió todas las urgencias del túnel", "Handled every emergency in the tunnel") },
  rescate: { icon: "🧸", name: T("Rescate a tiempo", "Just in time"), text: T("Vendió juguetes para completar la bóveda", "Sold toys to finish filling the vault") },
  medida: { icon: "🍦", name: T("Gusto con medida", "Treats in moderation"), text: T("Uno o dos antojos y la meta cumplida", "One or two treats and the goal still met") },
};

export const floors: readonly { id: string; name: Text; ready?: boolean }[] = [
  { id: "boveda", name: T("Sótano · La Bóveda", "Basement · The Vault"), ready: true },
  { id: "mercado", name: T("Piso 1 · El Mercado", "Floor 1 · The Market"), ready: true },
  { id: "taller", name: T("Piso 2 · El Taller", "Floor 2 · The Workshop") },
  { id: "banco", name: T("Piso 3 · El Banco", "Floor 3 · The Bank") },
  { id: "mirador", name: T("Piso 4 · El Mirador", "Floor 4 · The Lookout") },
  { id: "huerta", name: T("Azotea · La Huerta", "Rooftop · The Garden") },
];
