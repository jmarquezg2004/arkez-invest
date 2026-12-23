// La Ciudad del Ahorro: juego de mesa familiar, original de Arkez.
// Sin cuentas ni datos personales: la partida vive solo en el navegador.

export type Mode = "kids" | "teens";
export type Text = { es: string; en: string };
export type SquareKind = "start" | "event" | "treat" | "business" | "work" | "bank" | "rest" | "market";

export type Business = { id: string; name: Text; cost: number; pays: number; icon: string };
export const businesses: readonly Business[] = [
  { id: "limonada", name: { es: "Puesto de limonada", en: "Lemonade stand" }, cost: 20, pays: 4, icon: "🍋" },
  { id: "huerta", name: { es: "Huerta del barrio", en: "Neighborhood garden" }, cost: 25, pays: 5, icon: "🥕" },
  { id: "lavado", name: { es: "Lavado de carros", en: "Car wash" }, cost: 30, pays: 6, icon: "🧽" },
  { id: "panaderia", name: { es: "Panadería", en: "Bakery" }, cost: 45, pays: 9, icon: "🥐" },
];

export type Square = { kind: SquareKind; label: Text; icon: string; business?: string };
const event: Square = { kind: "event", label: { es: "Sorpresa", en: "Surprise" }, icon: "✉️" };
const treat: Square = { kind: "treat", label: { es: "Antojo", en: "Treat" }, icon: "🍦" };
const work: Square = { kind: "work", label: { es: "Trabajo extra", en: "Extra job" }, icon: "🧰" };
const biz = (id: string): Square => {
  const b = businesses.find((item) => item.id === id)!;
  return { kind: "business", label: b.name, icon: b.icon, business: id };
};

/** 20 casillas en anillo, en el sentido de las agujas del reloj desde la esquina superior izquierda. */
export const board: readonly Square[] = [
  { kind: "start", label: { es: "Día de pago", en: "Payday" }, icon: "💵" },
  biz("limonada"), event, treat, work,
  { kind: "bank", label: { es: "Banco", en: "Bank" }, icon: "🏦" },
  event, biz("huerta"), treat, event,
  { kind: "rest", label: { es: "Parque", en: "Park" }, icon: "🌳" },
  biz("lavado"), event, work, treat,
  { kind: "market", label: { es: "Mercado de la ciudad", en: "City market" }, icon: "📈" },
  event, biz("panaderia"), treat, event,
];

export type Card = {
  id: string; teens?: boolean; title: Text; text: Text; talk: Text;
  /** Dinero que entra (positivo) o que hay que pagar (negativo). */
  amount?: number;
  /** Tentación: se puede aceptar o rechazar. */
  choice?: { yes: Text; no: Text; yesAmount: number; yesStar?: boolean };
  /** Afecta a los negocios del jugador en el próximo día de pago. */
  businessPause?: string;
};

export const cards: readonly Card[] = [
  { id: "bici", title: { es: "Se rompió la bici", en: "Your bike broke" }, amount: -8,
    text: { es: "Arreglarla cuesta $8. Si no tienes efectivo, sale del banco.", en: "Fixing it costs $8. If you lack cash, it comes out of the bank." },
    talk: { es: "¿Para qué sirve tener un colchón de dinero guardado?", en: "Why is it useful to keep a money cushion?" } },
  { id: "dentista", title: { es: "Visita al dentista", en: "Dentist visit" }, amount: -10,
    text: { es: "Un gasto que nadie planeó: $10.", en: "An expense nobody planned: $10." },
    talk: { es: "¿Qué gastos de la casa llegan sin avisar?", en: "Which household expenses arrive without warning?" } },
  { id: "cumple", title: { es: "¡Cumpleaños!", en: "Birthday!" }, amount: 10,
    text: { es: "La familia te regala $10.", en: "Family gives you $10." },
    talk: { es: "Si recibes dinero de regalo, ¿qué parte guardarías?", en: "If you get money as a gift, how much would you save?" } },
  { id: "juguetes", title: { es: "Vendiste juguetes que ya no usas", en: "You sold toys you no longer use" }, amount: 6,
    text: { es: "Ganas $6 y liberas espacio.", en: "You earn $6 and free up space." },
    talk: { es: "¿Qué cosas en casa podrían tener otro dueño?", en: "What things at home could have a new owner?" } },
  { id: "comparar", title: { es: "Comparaste precios", en: "You compared prices" }, amount: 3,
    text: { es: "Encontraste lo mismo más barato y te sobraron $3.", en: "You found the same thing cheaper and kept $3." },
    talk: { es: "¿Dónde comparamos precios en casa antes de comprar?", en: "Where do we compare prices at home before buying?" } },
  { id: "oferta", title: { es: "Oferta 2x1 en dulces", en: "2-for-1 candy deal" },
    text: { es: "¿La aprovechas por $4? Es divertido, pero no te acerca a tu meta.", en: "Take it for $4? It's fun, but it won't get you closer to your goal." },
    choice: { yes: { es: "Comprar ($4)", en: "Buy ($4)" }, no: { es: "Guardar", en: "Save it" }, yesAmount: -4, yesStar: true },
    talk: { es: "¿Cuál es la diferencia entre lo que necesitamos y lo que queremos?", en: "What's the difference between needs and wants?" } },
  { id: "lluvia", title: { es: "Semana de lluvia", en: "Rainy week" }, businessPause: "limonada",
    text: { es: "Si tienes puesto de limonada, el próximo día de pago no vende.", en: "If you own the lemonade stand, it sells nothing next payday." },
    talk: { es: "¿Por qué conviene no depender de un solo negocio?", en: "Why is it smart not to rely on just one business?" } },
  { id: "vecino", title: { es: "Ayudaste a un vecino", en: "You helped a neighbor" }, amount: 5,
    text: { es: "Te paga $5 por cuidar su jardín.", en: "They pay you $5 for looking after their garden." },
    talk: { es: "¿Qué trabajos pequeños puede hacer alguien de tu edad?", en: "What small jobs can someone your age do?" } },
  { id: "perdido", title: { es: "Se te cayó dinero", en: "You dropped some money" }, amount: -3,
    text: { es: "Perdiste $3 del bolsillo. El dinero del banco estaba a salvo.", en: "You lost $3 from your pocket. Money in the bank was safe." },
    talk: { es: "¿Dónde está más seguro el dinero: en el bolsillo o en el banco?", en: "Where is money safer: in your pocket or in the bank?" } },
  { id: "juego", title: { es: "Nuevo videojuego", en: "New video game" },
    text: { es: "Todos lo tienen. Cuesta $12.", en: "Everyone has it. It costs $12." },
    choice: { yes: { es: "Comprar ($12)", en: "Buy ($12)" }, no: { es: "Esperar", en: "Wait" }, yesAmount: -12, yesStar: true },
    talk: { es: "¿Qué cosas compramos porque los demás las tienen?", en: "What do we buy because others have it?" } },
  { id: "estafa", teens: true, title: { es: "«Duplica tu dinero en una semana»", en: "\"Double your money in a week\"" },
    text: { es: "Un perfil en redes promete duplicar $10. ¿Le envías el dinero?", en: "A social media profile promises to double $10. Do you send it?" },
    choice: { yes: { es: "Enviar $10", en: "Send $10" }, no: { es: "Rechazar", en: "Decline" }, yesAmount: -10 },
    talk: { es: "¿Qué señales delatan una estafa? Nadie garantiza duplicar tu dinero.", en: "What gives a scam away? Nobody guarantees doubling your money." } },
  { id: "suscripcion", teens: true, title: { es: "Suscripción olvidada", en: "Forgotten subscription" }, amount: -6,
    text: { es: "Una app te cobró $6 que no recordabas.", en: "An app charged you $6 you forgot about." },
    talk: { es: "¿Cuántas suscripciones pagamos en casa? ¿Las usamos todas?", en: "How many subscriptions do we pay at home? Do we use them all?" } },
  { id: "credito", teens: true, title: { es: "Compra con tarjeta", en: "Card purchase" },
    text: { es: "Unos tenis de $15 «a cuotas»: pagas $20 en total. ¿Los compras?", en: "Sneakers for $15 \"in installments\": you pay $20 in total. Buy them?" },
    choice: { yes: { es: "Comprar ($20)", en: "Buy ($20)" }, no: { es: "Ahorrar primero", en: "Save first" }, yesAmount: -20, yesStar: true },
    talk: { es: "¿Por qué comprar a crédito suele costar más?", en: "Why does buying on credit usually cost more?" } },
];

/** Dado del mercado (modo jóvenes): cambio del Fondo de la ciudad en cada día de pago. */
export const marketDie = [-20, -10, 0, 10, 10, 20] as const;

export const goals: readonly { id: string; name: Text; cost: number; icon: string }[] = [
  { id: "bici", name: { es: "Bicicleta", en: "Bicycle" }, cost: 50, icon: "🚲" },
  { id: "consola", name: { es: "Consola", en: "Game console" }, cost: 80, icon: "🎮" },
  { id: "viaje", name: { es: "Paseo en familia", en: "Family trip" }, cost: 110, icon: "🏖️" },
];

export const allowance = 15;
export const bankRate = 0.1;
export const tokenColors = ["#b4282e", "#1f6f6b", "#c98a16", "#4b3f8f"] as const;
