// La Torre del Ahorro: textos y cifras del juego. Original de Arkez; sin cuentas ni datos personales.

export type Mode = "kids" | "teens" | "adults";
/** Velocidad de cada nivel: mismas reglas, menos tiempo para responder. */
export const pace: Record<Mode, number> = { kids: 1, teens: 1.15, adults: 1.3 };
/** Cuánto más dinero pide cada estrella. */
export const rigor: Record<Mode, number> = { kids: 1, teens: 1.12, adults: 1.2 };
export type Text = { es: string; en: string };

const T = (es: string, en: string): Text => ({ es, en });

/** Gastos de una semana y tamaño del colchón: 3 semanas. Todo es dinero de juego. */
export const weeklyCost = 20;
export const weeks = 3;
export const vaultTarget = weeklyCost * weeks;
/** Un reto jugable por semana. */
export type Challenge = { kind: "rain" | "tunnel" | "boss" | "carts" | "climb" | "magic" | "belt" | "serve" | "plan" | "stack" | "swing" | "guard" | "spread" | "surf" | "beam" | "water" | "bridge" | "field"; name: Text; how: Text; teens?: Text; adults?: Text; seek?: Text; prize: Text; loss: Text; keys: readonly (readonly [string, Text])[] };
const sides = "◀ ▶", go = T("Muévete", "Move");
export const weekPlan: readonly Challenge[] = [
  { kind: "rain", name: T("Lluvia de monedas", "Coin storm"), how: T("Atrapa monedas para la bóveda. Cada antojo que toques te cuesta $3.", "Catch coins for the vault. Every craving you touch costs $3."),
    prize: T("Moneda: +$1", "Coin: +$1"), loss: T("Antojo: −$3", "Craving: −$3"), keys: [[sides, go], ["▲", T("Salta", "Jump")]] },
  { kind: "tunnel", name: T("Túnel de emergencias", "Emergency tunnel"), how: T("Choca con lo urgente para arreglarlo a tiempo. Esquiva los antojos.", "Crash into what's urgent to fix it in time. Dodge the cravings."),
    prize: T("Urgencia arreglada: +$2 · Moneda: +$1", "Emergency fixed: +$2 · Coin: +$1"), loss: T("Urgencia sin arreglar o antojo: −$3", "Emergency missed or craving: −$3"), keys: [[sides, go], ["▲", T("Salta", "Jump")]] },
  { kind: "boss", name: T("El Imprevisto", "The Unexpected"), how: T("Tu ahorro es tu fuerza: lánzale monedas y esquiva sus facturas.", "Your savings are your strength: throw coins at it and dodge its bills."),
    prize: T("Moneda: +$1 · Vencerlo: lluvia de monedas", "Coin: +$1 · Beat it: a shower of coins"), loss: T("Factura que te toque: −$2 · Si se escapa, se lleva parte", "Bill that hits you: −$2 · If it escapes, it takes some"), keys: [[sides, go], ["▲", T("Lanza una moneda", "Throw a coin")]] },
];

/** Piso 1: se empieza sin nada ahorrado y cada buena compra suma. */
export const purseStart = 0;
export const purseGoal = 30;
export const marketPlan: readonly Challenge[] = [
  { kind: "carts", name: T("Carrera de carritos", "Cart dash"), how: T("Llena tu lista: los productos te esperan en el pasillo. Esquiva los antojos y salta las cajas.", "Fill your list: grab each item in the aisle. Dodge the cravings and jump the boxes."),
    prize: T("Producto de la lista: +$2 · Moneda: +$1", "Item on the list: +$2 · Coin: +$1"), loss: T("Antojo: −$3 · Producto que falte: −$2 · Caja: −$1", "Craving: −$3 · Missing item: −$2 · Box: −$1"), keys: [[sides, go], ["▲", T("Salta", "Jump")]] },
  { kind: "climb", name: T("Montaña de precios", "Price mountain"), how: T("Mira los dos precios y salta al más bajo. Tienes 2 segundos por escalón: si se acaban, pagas el caro.", "Look at both prices and jump to the lower one. You have 2 seconds per step: if time runs out, you pay the higher price."),
    adults: T("Salta a la oferta más barata por unidad: divide el precio entre las unidades. Tienes 2 segundos por escalón: si se acaban, pagas el caro.", "Jump to the offer with the lowest price per unit: divide the price by the units. You have 2 seconds per step: if time runs out, you pay the higher price."),
    prize: T("Precio más bajo: + lo que ahorras", "Lower price: + what you save"), loss: T("Precio más alto o tiempo agotado: − lo que pagas de más", "Higher price or time out: − what you overpay"), keys: [["◀", T("Salta a la izquierda", "Jump left")], ["▶", T("Salta a la derecha", "Jump right")]] },
  { kind: "magic", name: T("Magia de precios", "Price magic"), how: T("Mira cuál de las tres cajas cuesta menos. Síguela con los ojos mientras se mueven y ábrela.", "See which of the three boxes costs the least. Keep your eyes on it while they move, then open it."),
    adults: T("Calcula cuál cuesta menos después del descuento. Síguela con los ojos mientras se mueven y ábrela.", "Work out which one costs the least after the discount. Keep your eyes on it while they move, then open it."),
    prize: T("Abrir la más barata: +$6", "Open the cheapest: +$6"), loss: T("Abrir otra caja: −$3", "Open another box: −$3"), keys: [[sides, T("Escoge una caja", "Choose a box")], ["▲", T("Ábrela", "Open it")]] },
];

/** Piso 2: con cuánto se abre el negocio y a cuánto debe haber crecido después del mal mes. */
export const shopStart = 20;
export const shopGoal = 70;
export const shopPlan: readonly Challenge[] = [
  { kind: "belt", name: T("Fábrica de limonada", "Lemonade factory"), how: T("Oprime la flecha ▼ para tapar cada botella amarilla cuando pase bajo el sello: suma $2. Deja pasar las rotas.", "Press the ▼ arrow to cap each yellow bottle as it passes under the stamp: it adds $2. Let the broken ones go by."),
    prize: T("Botella buena tapada: +$2", "Good bottle capped: +$2"), loss: T("Tapar una botella rota: −$1", "Capping a broken bottle: −$1"), keys: [[sides, T("Cambia de banda", "Switch belts")], ["▼", T("Tapa la botella", "Cap the bottle")]] },
  { kind: "serve", name: T("Hora pico", "Rush hour"), how: T("Hacer un vaso cuesta $1 y se vende a $3: ganas $2. No despaches a quien no va a pagar.", "A cup costs $1 to make and sells for $3: you earn $2. Don't serve anyone who won't pay."),
    prize: T("Cliente que paga: +$2", "Paying customer: +$2"), loss: T("Despachar a quien no paga: −$1", "Serving someone who won’t pay: −$1"), keys: [[sides, T("Cambia de fila", "Switch lines")], ["▲", T("Despacha", "Serve")]] },
  { kind: "plan", name: T("El mal mes", "The bad month"), how: T("Reparte lo que ganas: cuentas, ahorro e inversión. Cuando no entre dinero, tu ahorro pagará las cuentas.", "Split what you earn: bills, savings and investment. When no money comes in, your savings will pay the bills."),
    prize: T("Moneda: +$1 · Cuenta pagada a tiempo: +$2", "Coin: +$1 · Bill paid on time: +$2"), loss: T("Cuenta sin pagar: −$4", "Unpaid bill: −$4"), keys: [[sides, T("Escoge un frasco", "Choose a jar")], ["▲", T("Mal mes: usa tu ahorro", "Bad month: use savings")]] },
];

/** Piso 3: con cuánto se abre la cuenta y a cuánto debe llegar. */
export const bankStart = 30;
export const bankGoal = 80;
/** Cuotas del préstamo de la bici. */
export const payments = 10;
export const bankPlan: readonly Challenge[] = [
  { kind: "stack", name: T("Torre de intereses", "Interest tower"), how: T("Suelta los bloques de ahorro cuando brillen en verde. Cada 3 bloques pasa un año y el banco te paga intereses.", "Drop the savings blocks when they glow green. Every 3 blocks a year goes by and the bank pays you interest."),
    prize: T("Bloque: +$2 · Cada año: intereses", "Block: +$2 · Each year: interest"), loss: T("Fallar no quita dinero", "Missing never costs money"), keys: [["▼", T("Suelta el bloque", "Drop the block")]] },
  { kind: "swing", name: T("Cuotas a tiempo", "Payments on time"), how: T("Cada cuerda es una cuota de tu bici. Espera a que se ponga verde y salta: así pagas a tiempo.", "Each rope is a payment on your bike. Wait until it turns green and jump: that means you paid on time."),
    prize: T("Cuota a tiempo: +$3 · La última: +$5", "On-time payment: +$3 · The last one: +$5"), loss: T("Fallar no quita dinero", "Missing never costs money"), keys: [["▲", T("Salta a la otra cuerda", "Jump to the next rope")]] },
  { kind: "guard", name: T("Ahorro a salvo", "Safe savings"), how: T("Lleva tu ahorro a la cuenta. Luz encendida: espera. Luz apagada: pasa. El ahorro se recoge y se guarda solo.", "Take your savings to your account. Light on: wait. Light off: go. You pick up and drop off the savings just by getting there."),
    prize: T("Cada viaje: +$5 · Tu cuenta paga intereses", "Each trip: +$5 · Your account pays interest"), loss: T("Fallar no quita dinero", "Missing never costs money"), keys: [["▶", T("Lleva el ahorro", "Carry the savings")], ["◀", T("Vuelve por más", "Go back for more")]] },
];
/** Dinero ganado en un reto para llegar a 2 y a 3 estrellas. */
export const starAt: Record<Challenge["kind"], readonly [number, number]> = { rain: [7, 13], tunnel: [20, 45], boss: [12, 26], carts: [8, 20], climb: [8, 15], magic: [6, 15], belt: [14, 28], serve: [9, 20], plan: [14, 28], stack: [11, 24], swing: [12, 26], guard: [10, 30], spread: [10, 20], surf: [10, 19], beam: [10, 19], water: [10, 19], bridge: [9, 18], field: [14, 28] };
/** Piso 4: con cuánto se abre la cartera y cuánto debe quedar. Repartir, no soltarse en una caída y reconocer una estafa. */
export const folioStart = 40, folioGoal = 85;
export const viewPlan: readonly Challenge[] = [
  { kind: "spread", name: T("No todo en una canasta", "Not all in one basket"), how: T("Reparte tus huevos entre las tres canastas. La tormenta tumba la más cargada: los demás huevos se salvan.", "Split your eggs among the three baskets. The storm knocks down the heaviest one: the other eggs are safe."),
    prize: T("Cada huevo a salvo: +$2", "Each safe egg: +$2"), loss: T("Fallar no resta: el huevo que cae no paga", "Mistakes cost nothing: a fallen egg just doesn't pay"), keys: [[sides, T("Cambia de canasta", "Change basket")], ["▲", T("Lanza un huevo", "Throw an egg")]] },
  { kind: "surf", name: T("La ola del mercado", "The market wave"), how: T("La tabla se mece con el mercado y cada noticia la sacude. Camina con ◀ y ▶ para volver siempre al centro verde.", "The board rocks with the market and every news flash shakes it. Walk with ◀ and ▶ to get back to the green center."),
    prize: T("Moneda desde el centro verde: +$1 · Aguantar una caída: +$2", "Coin from the green center: +$1 · Holding through a drop: +$2"), loss: T("Llegar a la punta y caer al agua: −$2", "Reaching the tip and falling in: −$2"), keys: [["◀", T("Camina a la izquierda", "Walk left")], ["▶", T("Camina a la derecha", "Walk right")]] },
  { kind: "beam", name: T("Faro antiestafas", "Scam lighthouse"), how: T("Alumbra cada barco y lee su vela. Si promete dinero fácil o te apura, ¡suena la bocina! Si habla claro, déjalo llegar.", "Light up each boat and read its sail. If it promises easy money or rushes you, sound the horn! If it speaks plainly, let it in."),
    prize: T("Barco honesto en el puerto: +$3 · Estafa espantada: +$2", "Honest boat in port: +$3 · Scam scared off: +$2"), loss: T("Estafa en el puerto: −$3 · Espantar a un honesto: −$1", "Scam in port: −$3 · Scaring off an honest boat: −$1"), keys: [[sides, T("Mueve la luz", "Move the light")], ["▲", T("Bocina: ¡fuera!", "Horn: go away!")]] },
];
/** Azotea: con cuánto se abre la huerta y a cuánto debe llegar. Aportar seguido, ponerle número a la meta, cosechar y volver a sembrar. */
export const gardenStart = 40, gardenGoal = 85;
export const gardenPlan: readonly Challenge[] = [
  { kind: "water", name: T("Riego constante", "Steady watering"), how: T("Cada árbol es un ahorro. Párate frente al que tenga sed y oprime ▼ para regarlo. Poquito y seguido: así crece y da frutos.", "Each tree is savings. Stand in front of a thirsty one and press ▼ to water it. A little, often: that's how it grows and bears fruit."),
    prize: T("Cada cosecha de un árbol grande: +$2", "Each harvest from a full-grown tree: +$2"), loss: T("Árbol que se seca: −$1", "Tree that dries out: −$1"), keys: [[sides, T("Cambia de árbol", "Change tree")], ["▼", T("Riega", "Water")]] },
  { kind: "bridge", name: T("Puente a la meta", "Bridge to the goal"), how: T("Tu meta está al otro lado. Cada mes de ahorro es un tablón. Con ◀ ▶ cambias cuánto guardas al mes: cuando los tablones lleguen justo a la meta, oprime ▼ y cruza.", "Your goal is on the other side. Each month of saving is one plank. Use ◀ ▶ to change how much you save a month: when the planks just reach the goal, press ▼ and cross."),
    teens: T("Tu meta está al otro lado y cada mes de ahorro es un tablón. Divide el precio entre los meses, pon esa cifra con ◀ ▶ y oprime ▼ para cruzar.", "Your goal is on the other side and each month of saving is one plank. Divide the price by the months, set that amount with ◀ ▶ and press ▼ to cross."),
    adults: T("Tu meta está al otro lado y cada mes de ahorro es un tablón. Divide el precio entre los meses, pon esa cifra con ◀ ▶ y oprime ▼ para cruzar.", "Your goal is on the other side and each month of saving is one plank. Divide the price by the months, set that amount with ◀ ▶ and press ▼ to cross."),
    prize: T("Llegar justo: +$6 · Llegar con de sobra: +$3", "Exact: +$6 · Reaching it with extra: +$3"), loss: T("Quedarte corto: −$2", "Falling short: −$2"), keys: [[sides, T("Menos o más al mes", "Less or more a month")], ["▼", T("Pon el puente", "Lay the bridge")]] },
  { kind: "field", name: T("Cosecha y siembra", "Harvest and replant"), how: T("Maneja el tractor y acércate a los árboles para cosechar. Con cada semilla, siembra un hueco: así cada vez cosechas más. Esquiva a la cabra Antojo.", "Drive the tractor up to the trees to harvest. Use each seed to plant an empty plot: you'll harvest more each time. Dodge Craving the goat."),
    prize: T("Cada fruto: +$1 · 3 frutos: una semilla", "Each fruit: +$1 · 3 fruits: one seed"), loss: T("Chocar con la cabra Antojo: −$2", "Bumping into Craving the goat: −$2"), keys: [["◀ ▶ ▲ ▼", T("Maneja el tractor", "Drive the tractor")]] },
];
export const plans = [weekPlan, marketPlan, shopPlan, bankPlan, viewPlan, gardenPlan] as const;
/** Billetera del mercado, caja del taller y cuenta del banco: con cuánto se empieza, cuánto debe quedar y hasta dónde llega la barra. */
export const wallets = [null, { icon: "👛", start: purseStart, goal: purseGoal, top: 80 }, { icon: "🧰", start: shopStart, goal: shopGoal, top: 100 }, { icon: "🏦", start: bankStart, goal: bankGoal, top: 180 }, { icon: "🧺", start: folioStart, goal: folioGoal, top: 130 }, { icon: "🌳", start: gardenStart, goal: gardenGoal, top: 130 }] as const;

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
export type Item = { id: string; teens?: boolean; adults?: boolean; name: Text; why: Text };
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
  { id: "huevos", icon: "🥚", name: T("Huevos", "Eggs"), why: T("Mira el precio, no el tamaño del cartel.", "Check the price, not the size of the sign.") },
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

/** El Taller: cuentas del mal mes, clientes y excusas para no pagar. */
export const bills: readonly Item[] = [
  { id: "arriendo", name: T("Arriendo", "Rent"), why: T("El arriendo llega cada mes, aunque vendas poco.", "Rent comes every month, even when sales are slow.") },
  { id: "luz", name: T("Luz", "Power"), why: T("Pagar la luz a tiempo sale más barato que pagarla con recargo.", "Paying the power bill on time is cheaper than paying it late.") },
  { id: "repuesto", name: T("Repuesto", "Spare part"), why: T("Las máquinas se dañan: guarda una parte de cada venta.", "Machines break: set aside part of every sale.") },
  { id: "limones", name: T("Limones", "Lemons"), why: T("Los materiales se pagan antes de vender: por eso hace falta caja.", "You pay for supplies before you sell: that's why you need cash.") },
  { id: "comision", teens: true, name: T("Comisión por cobrar", "Payment fee"), why: T("Recibir pagos con tarjeta suele costar una comisión: cuéntala en el precio.", "Taking card payments usually has a fee: include it in your price.") },
  { id: "impuesto", teens: true, name: T("Impuestos", "Taxes"), why: T("Los impuestos se apartan de cada venta, no al final.", "Set taxes aside with every sale, not at the end.") },
];
export const guests = ["pollito", "oso", "cerdito", "hipo"] as const;
export const tricks: readonly Item[] = [
  { id: "luego", name: T("Te pago luego", "I'll pay later"), why: T("Fiar sin acordar una fecha puede dejarte sin caja.", "Giving credit with no agreed date can leave you without cash.") },
  { id: "gratis", name: T("¿Me lo regalas?", "Is it free?"), why: T("Regalar un vaso también cuesta: tú pagaste los materiales.", "Giving a cup away costs money too: you paid for the supplies.") },
  { id: "comprobante", teens: true, name: T("Mira mi comprobante", "See my receipt"), why: T("Un comprobante se puede falsificar: revisa que el dinero haya llegado.", "A receipt can be faked: check that the money actually arrived.") },
  { id: "docecuotas", teens: true, name: T("Te pago en 12 cuotas", "12 installments, OK?"), why: T("Vender a cuotas es prestar: sin un acuerdo claro puedes quedarte sin caja.", "Selling in installments is lending: without a clear agreement you can run out of cash.") },
  { id: "fama", teens: true, name: T("Te pago con fama", "Paid in exposure"), why: T("La fama no paga el arriendo: tu trabajo tiene precio.", "Exposure doesn't pay the rent: your work has a price.") },
];
/** Lo que enseña equivocarse en la magia de precios. */
export const saleTrap: Item = { id: "barato", name: T("El más barato", "The cheapest"), why: T("Antes de pagar, compara: el mismo producto puede costar mucho menos al lado.", "Compare before you pay: the same product may cost much less right next to it.") };
/** Rótulos de la montaña de precios y de la magia. */
export const priceWords: readonly { id: string; name: Text }[] = [
  { id: "ahorras", name: T("¡Ahorras!", "You save!") }, { id: "caro", name: T("Era el más caro", "That one cost more") }, { id: "sintiempo", name: T("¡Tiempo! Pagaste el caro", "Time's up! You paid more") }, { id: "este", name: T("¡Este cuesta menos!", "This one costs less!") }, { id: "tapa", name: T("▼ ¡Tapa!", "▼ Cap it!") }, { id: "rotabotella", name: T("Rota", "Broken") },
];
/** Errores del taller que no son un objeto con nombre. */
export const slips: readonly Item[] = [
  { id: "rota", name: T("Botella rota", "Broken bottle"), why: T("Vender algo dañado sale caro: pierdes el material y la confianza.", "Selling something broken is costly: you lose the material and the trust.") },
  { id: "limonada", name: T("Limonada", "Lemonade"), why: T("Lo que no se sella a tiempo no se puede vender.", "What isn't sealed in time can't be sold.") },
  { id: "afan", name: T("Venta con afán", "Rushed sale"), why: T("Vender una inversión con afán suele salir caro: para eso está el ahorro.", "Selling an investment in a rush is usually costly: that's what savings are for.") },
  { id: "cliente", name: T("Cliente", "Customer"), why: T("Un cliente que espera demasiado compra en otra parte.", "A customer who waits too long buys somewhere else.") },
];

/** Rótulos del plan: los tres frascos y sus avisos. */
export const planWords: readonly { id: string; name: Text }[] = [
  { id: "cuentas", name: T("Cuentas", "Bills") }, { id: "ahorro", name: T("Ahorro", "Savings") }, { id: "inversion", name: T("Inversión", "Investment") },
  { id: "malmes", name: T("¡Llegó el mal mes!", "The bad month is here!") }, { id: "usa", name: T("¡Usa tu ahorro!", "Use your savings!") }, { id: "vende", name: T("Vender: pierdes la mitad", "Sell: you lose half") },
  { id: "crece", name: T("¡Crece!", "It grows!") }, { id: "sefue", name: T("Se cansó de esperar", "Got tired of waiting") }, { id: "paga", name: T("Paga $3", "Pays $3") },
];

/** El Banco: lo que dicen las luces espías para sacarte la clave. */
export const spies: readonly Item[] = [
  { id: "pideclave", name: T("¿Me das tu clave?", "What's your PIN?"), why: T("Tu clave es solo tuya: un banco serio no te la pide por chat ni por teléfono.", "Your PIN is yours alone: a real bank won't ask for it by chat or phone.") },
  { id: "pidecodigo", name: T("Dime el código", "Tell me the code"), why: T("El código que llega al celular abre tu cuenta: no se lo des a nadie.", "The code sent to your phone opens your account: don't give it to anyone.") },
  { id: "esbanco", name: T("Soy del banco, créeme", "I'm from the bank, trust me"), why: T("Cualquiera puede decir que es del banco: cuelga y llama tú al número oficial.", "Anyone can say they're from the bank: hang up and call the official number yourself.") },
  { id: "doblar", teens: true, name: T("Dobla tu dinero hoy", "Double your money today"), why: T("Si promete ganancias rápidas y sin riesgo, desconfía: así empiezan muchas estafas.", "If it promises fast, risk-free gains, be wary: that's how many scams start.") },
  { id: "enlace", teens: true, name: T("Abre este enlace", "Open this link"), why: T("Un enlace puede llevar a una página falsa: escribe tú la dirección del banco.", "A link can lead to a fake page: type the bank's address yourself.") },
];
/** Errores del banco que no son un objeto con nombre. */
export const stumbles: readonly Item[] = [
  { id: "retiro", name: T("Retiro", "Withdrawal"), why: T("Mientras más tiempo dejas quieto tu ahorro, más intereses te paga.", "The longer you leave your savings alone, the more interest they earn.") },
  { id: "recargo", name: T("Recargo", "Late fee"), why: T("Pagar a tiempo evita recargos: anota la fecha de cada cuota.", "Paying on time avoids late fees: write down each payment date.") },
  { id: "impago", name: T("Cuota sin pagar", "Missed payment"), why: T("Prepara la cuota y págala en su fecha: así cuidas tu historial.", "Set the payment aside and pay it on its due date: that protects your credit history.") },
];
/** Rótulos del banco. */
export const bankWords: readonly { id: string; name: Text }[] = [
  { id: "anio", name: T("Año", "Year") }, { id: "intereses", name: T("de intereses", "in interest") }, { id: "exacto", name: T("¡Exacto!", "Perfect!") },
  { id: "cuota", name: T("Cuota", "Payment") }, { id: "atiempo", name: T("¡A tiempo!", "On time!") }, { id: "tarde", name: T("Tarde", "Late") }, { id: "bicitua", name: T("¡La bici es tuya!", "The bike is yours!") },
  { id: "tuahorro", name: T("Tu ahorro", "Your savings") }, { id: "tucuenta", name: T("Tu cuenta", "Your account") }, { id: "tevieron", name: T("¡Te vio la luz!", "The light saw you!") },
  { id: "suelta", name: T("▼ ¡Suelta!", "▼ Drop!") }, { id: "salta", name: T("▲ ¡Salta!", "▲ Jump!") }, { id: "espera", name: T("Espera…", "Wait…") }, { id: "corre", name: T("▶ ¡Pasa!", "▶ Go!") }, { id: "toma", name: T("◀ Ve por tu ahorro", "◀ Get your savings") }, { id: "vuelve", name: T("◀ Vuelve por más", "◀ Go back for more") }, { id: "amanece", name: T("¡Cuenta segura!", "Account secured!") },
];

/** El Mirador: lo que se lee en las velas. Las honestas hablan de riesgo y de tiempo; las estafas prometen o apuran. */
export const boatsGood: readonly Item[] = [
  { id: "registro", adults: true, name: T("Búscame en el registro oficial", "Look me up in the register"), why: T("Quien está autorizado te invita a comprobarlo.", "An authorized firm invites you to check.") },
  { id: "costoclaro", adults: true, name: T("Este es el costo total", "This is the total cost"), why: T("Mostrar todos los costos juntos es buena señal.", "Showing all the costs together is a good sign.") },
  { id: "riesgo", name: T("Puedes ganar o perder", "You may gain or lose"), why: T("Quien habla claro del riesgo te está ayudando a decidir.", "Someone who is clear about risk is helping you decide.") },
  { id: "lee", name: T("Lee antes de firmar", "Read before you sign"), why: T("Leer sin afán es parte de invertir.", "Reading without rushing is part of investing.") },
  { id: "tiempo", name: T("Toma tiempo", "It takes time"), why: T("Invertir se mide en años, no en días.", "Investing is measured in years, not days.") },
  { id: "pregunta", name: T("Pregunta lo que quieras", "Ask anything you like"), why: T("Un sitio serio responde todas tus preguntas.", "A serious place answers all your questions.") },
];
export const boatsBad: readonly Item[] = [
  { id: "fijomensual", adults: true, name: T("5% fijo cada mes", "A steady 5% every month"), why: T("Nadie puede fijar una ganancia alta todos los meses: es la frase clásica de una pirámide.", "Nobody can lock in a high gain every month: it is the classic pyramid line.") },
  { id: "cuentapersonal", adults: true, name: T("Deposita a mi cuenta", "Pay into my own account"), why: T("El dinero va a una cuenta a tu nombre en una entidad autorizada, nunca a la de una persona.", "Money goes to an account in your name at an authorized firm, never to a person's account.") },
  { id: "paguepararetirar", adults: true, name: T("Paga para poder retirar", "Pay a fee to withdraw"), why: T("Pedir otro pago para devolver tu dinero es señal de estafa.", "Asking for another payment to return your money is a sign of a scam.") },
  { id: "dobleya", name: T("¡Gana el doble mañana!", "Double it by tomorrow!"), why: T("Nadie puede prometer que ganarás el doble: si suena demasiado bueno, desconfía.", "Nobody can promise to double your money: if it sounds too good, be wary.") },
  { id: "solohoy", name: T("¡Solo hoy, paga ya!", "Today only, pay now!"), why: T("El afán es la trampa: una buena decisión puede esperar a mañana.", "The rush is the trap: a good decision can wait until tomorrow.") },
  { id: "sinriesgo", name: T("¡Cero riesgo, seguro!", "Zero risk, guaranteed!"), why: T("Toda inversión tiene riesgo: quien dice que no, te oculta algo.", "Every investment carries risk: anyone who says otherwise is hiding something.") },
  { id: "secreto", name: T("No le cuentes a nadie", "Don't tell anyone"), why: T("Si te piden guardar el secreto, cuéntaselo a un adulto de confianza.", "If they ask you to keep it secret, tell an adult you trust.") },
  { id: "traeamigos", teens: true, name: T("Trae 5 amigos y cobra", "Bring 5 friends, get paid"), why: T("Si la ganancia depende de traer gente, puede ser una pirámide.", "If the profit depends on bringing people in, it may be a pyramid scheme.") },
  { id: "letrapequena", teens: true, name: T("Comisión… luego te digo", "Fees… I'll tell you later"), why: T("Pregunta siempre cuánto cobran: las comisiones se comen parte de la ganancia.", "Always ask what they charge: fees eat into your gains.") },
];
/** Errores del mirador que no son un objeto con nombre. */
export const gusts: readonly Item[] = [
  { id: "canasta", name: T("Todo en una canasta", "All in one basket"), why: T("Si todo está en un solo lugar, una caída se lo lleva casi todo: reparte.", "If everything is in one place, one fall takes nearly all of it: spread it out.") },
  { id: "panico", name: T("Soltarse en la caída", "Letting go in the drop"), why: T("Vender por susto en plena caída convierte el bajón en pérdida. Por eso solo se invierte dinero que no necesitas pronto.", "Panic selling in a drop turns the dip into a loss. That's why you only invest money you won't need soon.") },
  { id: "ola", name: T("Perder el equilibrio", "Losing balance"), why: T("También en la subida hay que ir con calma: nada sube para siempre.", "Stay calm on the way up too: nothing rises forever.") },
  { id: "honesto", name: T("Barco honesto espantado", "Honest boat scared off"), why: T("No todo es estafa: lee primero y decide después.", "Not everything is a scam: read first, then decide.") },
  { id: "barco", name: T("Barco sin luz", "Unlit boat"), why: T("Sin mirar de cerca no se sabe si una oferta es buena o mala.", "Without a close look you can't tell a good offer from a bad one.") },
];
/** Rótulos del mirador. */
export const viewWords: readonly { id: string; name: Text }[] = [
  { id: "lanza", name: T("▲ Lanza un huevo", "▲ Throw an egg") }, { id: "reparte", name: T("Reparte en las otras", "Use the other baskets") }, { id: "tormenta", name: T("¡Tormenta!", "Storm!") }, { id: "asalvo", name: T("¡A salvo!", "Safe!") },
  { id: "caida", name: T("◀ ¡Camina al centro!", "◀ Walk to the center!") }, { id: "subida", name: T("▶ ¡Camina al centro!", "▶ Walk to the center!") }, { id: "noticiaizq", name: T("◀ ¡Noticia! Aguanta", "◀ News! Hold on") }, { id: "noticiader", name: T("▶ ¡Noticia! Aguanta", "▶ News! Hold on") }, { id: "centro", name: T("¡Bien! Quédate en el verde", "Nice! Stay on the green") }, { id: "aguantaste", name: T("¡Aguantaste!", "You held on!") }, { id: "alagua", name: T("¡Al agua!", "Splash!") },
  { id: "fuera", name: T("▲ ¡Es estafa, fuera!", "▲ It's a scam, out!") }, { id: "bueno", name: T("Habla claro: déjalo llegar", "It's honest: let it in") }, { id: "alumbra", name: T("◀ ▶ Alumbra otro barco", "◀ ▶ Light another boat") }, { id: "espantada", name: T("¡Estafa espantada!", "Scam scared off!") }, { id: "estafado", name: T("¡Era una estafa!", "It was a scam!") }, { id: "erahonesto", name: T("Era honesto", "It was honest") }, { id: "puerto", name: T("¡Bienvenido!", "Welcome!") },
];

/** Las islas del puente: cada una es una meta de la familia. */
export const bridges: readonly { id: string; name: Text }[] = [
  { id: "metabici", name: T("Bici", "Bike") }, { id: "metaviaje", name: T("Viaje", "Trip") }, { id: "metalibros", name: T("Libros", "Books") }, { id: "metacompu", name: T("Computador", "Computer") }, { id: "metafiesta", name: T("Fiesta", "Party") },
];
/** Errores de la huerta: qué enseña cada uno. */
export const weeds: readonly Item[] = [
  { id: "sequia", name: T("Árbol seco", "Dried-out tree"), why: T("Ahorrar mucho un día y olvidarse después no alcanza: poquito y seguido llega más lejos.", "Saving a lot one day and then forgetting isn't enough: a little, often, goes further.") },
  { id: "corto", name: T("Puente corto", "Short bridge"), why: T("Divide el precio de la meta entre los meses que tienes: eso es lo que hay que guardar cada mes.", "Divide the price of the goal by the months you have: that's how much to save each month.") },
  { id: "sinplan", name: T("Meta sin plan", "Goal without a plan"), why: T("Una meta sin fecha ni aporte se aleja: ponle las dos cosas.", "A goal with no date and no plan drifts away: give it both.") },
  { id: "cabra", name: T("La cabra Antojo", "Craving the goat"), why: T("Los antojos se comen la semilla: cuida primero lo que va a volver a crecer.", "Cravings eat the seed: first protect what will grow back.") },
];
/** Rótulos de la huerta. */
export const gardenWords: readonly { id: string; name: Text }[] = [
  { id: "riega", name: T("▼ ¡Riega!", "▼ Water it!") }, { id: "izquierda", name: T("◀ Ese tiene sed", "◀ That one is thirsty") }, { id: "derecha", name: T("▶ Ese tiene sed", "▶ That one is thirsty") }, { id: "bienregado", name: T("¡Todos con agua!", "All watered!") }, { id: "creceelarbol", name: T("¡Creció!", "It grew!") }, { id: "seseco", name: T("Se secó", "It dried out") },
  { id: "aporta", name: T("▶ Te faltan", "▶ You need") }, { id: "quita", name: T("◀ Te pasas por", "◀ Too much by") }, { id: "pon", name: T("¡Justo! Oprime ▼", "Exact! Press ▼") }, { id: "meses", name: T("meses", "months") }, { id: "justo", name: T("¡Justo a la meta!", "Right on goal!") }, { id: "sobro", name: T("¡Llegaste y te sobró!", "You made it, with extra!") }, { id: "falto", name: T("Faltó ahorro", "Not enough saved") },
  { id: "siembra", name: T("Semilla lista: busca un hueco", "Seed ready: find an empty plot") }, { id: "cosecha", name: T("Cosecha los frutos", "Pick the fruit") }, { id: "sembraste", name: T("¡Sembraste!", "Planted!") }, { id: "antojo", name: T("¡La cabra Antojo!", "Craving the goat!") },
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

export type Badge = "constructor" | "abundancia" | "riego" | "puente" | "semilla" | "canastas" | "sangrefria" | "vigia" | "cosecha" | "repone" | "paciencia" | "interes" | "puntual" | "clave" | "plazo" | "emprendedor" | "sello" | "clientes" | "tormenta" | "liquidar" | "comprador" | "lista" | "comparar" | "firme" | "devolver" | "colchon" | "sorpresa" | "cabeza" | "medida" | "rescate";
export const badges: Record<Badge, { icon: string; name: Text; text: Text }> = {
  constructor: { icon: "🏗️", name: T("Constructor de la Torre", "Tower Builder"), text: T("Completó los seis pisos, de la bóveda a la huerta", "Completed all six floors, from the vault to the garden") },
  abundancia: { icon: "🧺", name: T("Cosecha propia", "Homegrown harvest"), text: T("Llegó a la meta de la huerta sin ayuda", "Reached the garden goal without help") },
  riego: { icon: "💧", name: T("Poquito y seguido", "A little, often"), text: T("Mantuvo sus árboles con agua hasta verlos grandes", "Kept the trees watered until they were full-grown") },
  puente: { icon: "🌉", name: T("Meta con plan", "Goal with a plan"), text: T("Calculó cuánto guardar cada mes y llegó", "Worked out how much to save each month and made it") },
  semilla: { icon: "🌱", name: T("Siempre una semilla", "Always a seed"), text: T("Dejó buena parte de la cosecha sembrada", "Left a good part of the harvest planted") },
  cosecha: { icon: "🌄", name: T("Vista de inversionista", "Investor's view"), text: T("Hizo crecer su cartera hasta la meta", "Grew the portfolio all the way to the goal") },
  canastas: { icon: "🧺", name: T("No todo en una canasta", "Not all in one basket"), text: T("Repartió bien y ninguna tormenta le quitó la mayoría", "Spread it well, and no storm took more than half") },
  sangrefria: { icon: "🏄", name: T("Sangre fría", "Nerves of steel"), text: T("Aguantó las caídas del mercado sin soltarse", "Held on through the market's drops") },
  vigia: { icon: "🔦", name: T("Vigía del puerto", "Harbor lookout"), text: T("Espantó las estafas y dejó llegar a los honestos", "Scared off the scams and let the honest ones in") },
  repone: { icon: "🌱", name: T("Volver a empezar", "Growing back"), text: T("Dio más tiempo a su cartera hasta llegar", "Gave the portfolio more time until it got there") },
  paciencia: { icon: "🏆", name: T("Paciencia de oro", "Golden patience"), text: T("Dejó crecer su ahorro hasta la meta", "Let the savings grow all the way to the goal") },
  interes: { icon: "📈", name: T("Interés sobre interés", "Interest on interest"), text: T("Levantó una torre casi sin recortes", "Built a tower with hardly any cuts") },
  puntual: { icon: "📅", name: T("Pago puntual", "Always on time"), text: T("Pagó casi todas las cuotas en la fecha", "Made nearly every payment on the due date") },
  clave: { icon: "🔐", name: T("Ahorro a salvo", "Safe savings"), text: T("Llevó su ahorro a la cuenta sin caer en trampas", "Got the savings to the account without falling for tricks") },
  plazo: { icon: "⏳", name: T("Un plazo más", "One more term"), text: T("Dejó el ahorro quieto más tiempo hasta llegar", "Left the savings alone longer until they got there") },
  emprendedor: { icon: "🚀", name: T("Emprendedor", "Entrepreneur"), text: T("Hizo crecer su negocio y aguantó el mal mes", "Grew a business and made it through the bad month") },
  sello: { icon: "🍋", name: T("Buena mano", "Steady hand"), text: T("Selló el pedido casi sin dañar botellas", "Sealed the order with hardly any broken bottles") },
  clientes: { icon: "😀", name: T("Clientes felices", "Happy customers"), text: T("Atendió casi toda la fila", "Served nearly the whole line") },
  tormenta: { icon: "⛈️", name: T("Cuentas al día", "Bills up to date"), text: T("Su ahorro pagó las cuentas del mal mes", "Savings covered the bad month's bills") },
  liquidar: { icon: "🏷️", name: T("Nuevo comienzo", "Fresh start"), text: T("Vendió lo que sobraba y volvió a abrir", "Sold leftover stock and opened again") },
  comprador: { icon: "👁️", name: T("Ojo de comprador", "Shopper's eye"), text: T("Hizo la compra y le sobró para su meta", "Did the shopping with money left for the goal") },
  lista: { icon: "📝", name: T("Lista en mano", "List in hand"), text: T("Compró toda la lista en la primera vuelta", "Bought the whole list in one run") },
  comparar: { icon: "🔎", name: T("Compara y gana", "Compare and win"), text: T("Llegó a la cima con casi todos los precios bajos", "Reached the top with nearly all the low prices") },
  firme: { icon: "🎩", name: T("Ojo con la oferta", "Sale-savvy"), text: T("Siguió el buen precio sin dejarse distraer", "Followed the good price without getting distracted") },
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
  { id: "taller", name: T("Piso 2 · El Taller", "Floor 2 · The Workshop"), ready: true },
  { id: "banco", name: T("Piso 3 · El Banco", "Floor 3 · The Bank"), ready: true },
  { id: "mirador", name: T("Piso 4 · El Mirador", "Floor 4 · The Lookout"), ready: true },
  { id: "huerta", name: T("Azotea · La Huerta", "Rooftop · The Garden"), ready: true },
];

// ---------- Final de la torre ----------
/** Cómo se cuentan los puntos: se explica en pantalla con estas mismas cifras. */
export const pointsFor = { money: 10, star: 100, ride: 10 };
/** Lo que cuesta usar la llave: es un atajo. Se descuenta del récord de cada jugador. */
export const keyCost = 500;
/** Jóvenes y adultos: con menos estrellas por jugador que estas, de las 9 del piso, se baja por el tubo al piso anterior. */
export const holdStars = 3;
export const topStars = 54;
/** Lo que paga a cada jugador el ascensor de la fiesta: fijo, algo más que un viaje normal en tren. */
export const liftPay = 40;
/** Puntos de una torre casi perfecta en cada nivel: 54 estrellas, los 18 retos muy bien jugados y los 5 viajes. Se mide jugando con los jugadores automáticos de las pruebas. */
export const perfect: Record<Mode, number> = { kids: 13500, teens: 14000, adults: 14000 };
export const ranks: readonly { from: number; icon: string; name: Text }[] = [
  { from: 0, icon: "🧱", name: T("Aprendiz de la torre", "Tower apprentice") },
  { from: 16, icon: "🔨", name: T("Constructor del ahorro", "Savings builder") },
  { from: 30, icon: "🏅", name: T("Maestro de la torre", "Tower master") },
  { from: 44, icon: "👑", name: T("Arquitecto de tu futuro", "Architect of your future") },
];
export const levelNames: Record<Mode, Text> = { kids: T("7 a 12 años", "Ages 7 to 12"), teens: T("13 a 17 años", "Ages 13 to 17"), adults: T("Adultos", "Adults") };
/** Qué estudiar después de cada piso. Niños y jóvenes: algo para hacer en casa, sin enlaces. Adultos: una página de Arkez. */
export const studies: readonly { topic: Text; kids: Text; teens: Text; adults: Text; link: string; page: Text }[] = [
  { topic: T("El colchón", "The cushion"), kids: T("Marca tres frascos: hoy, meta y por si acaso. Reparte ahí cada moneda que recibas durante un mes.", "Label three jars: today, goal and just in case. Split every coin you get among them for a month."), teens: T("Anota todo lo que gastas durante dos semanas y calcula cuánto cuesta una semana tuya.", "Write down everything you spend for two weeks and work out what one of your weeks costs."), adults: T("Suma los gastos fijos de un mes y decide cuántos meses debe cubrir tu colchón.", "Add up a month of fixed costs and decide how many months your cushion should cover."), link: "inicio", page: T("Tu ruta para invertir, paso a paso", "Your step-by-step investing route") },
  { topic: T("Comprar bien", "Smart shopping"), kids: T("En el mercado, busca dos marcas del mismo producto y di cuál cuesta menos.", "At the store, find two brands of the same product and say which one costs less."), teens: T("Compara el precio por unidad de cinco productos: a veces el paquete grande sale más caro.", "Compare the unit price of five products: sometimes the big pack costs more."), adults: T("Pon tus deudas en orden, de la más cara a la más barata, y mira cuánto ahorras si pagas primero la más cara.", "Line up your debts from most to least expensive and see what you save by paying the priciest first."), link: "calculadoras#deudas", page: T("Calculadora de deudas", "Debt calculator") },
  { topic: T("Ingresos y negocio", "Income and business"), kids: T("Monta una venta de limonada de juego: anota cuánto cuesta cada vaso y cuánto ganas.", "Set up a pretend lemonade stand: write down what each cup costs and what you earn."), teens: T("Escribe en una hoja un negocio pequeño: qué vendes, cuánto cuesta hacerlo y cuántos debes vender para no perder.", "Put a small business on one page: what you sell, what it costs to make and how many you must sell to break even."), adults: T("Aprende a leer si un negocio gana dinero antes de poner el tuyo.", "Learn to read whether a business makes money before you put yours in."), link: "bases", page: T("Bases financieras para invertir", "Financial basics for investing") },
  { topic: T("El interés y el tiempo", "Interest and time"), kids: T("Pon una moneda el lunes, dos el martes y tres el miércoles: mira cómo crece la fila.", "Put down one coin on Monday, two on Tuesday and three on Wednesday: watch the row grow."), teens: T("Haz una tabla de diez años con y sin interés sobre interés. La diferencia te va a sorprender.", "Make a ten-year table with and without interest on interest. The difference will surprise you."), adults: T("Calcula cuánto te quitan las comisiones en veinte años.", "Work out how much fees take from you over twenty years."), link: "calculadoras#comisiones", page: T("Calculadora de comisiones", "Fee calculator") },
  { topic: T("Riesgo y estafas", "Risk and scams"), kids: T("Jueguen en casa a «¿verdad o trampa?»: un adulto inventa ofertas y tú descubres cuál promete demasiado.", "Play “real or trick?” at home: an adult makes up offers and you spot the one that promises too much."), teens: T("Busca un anuncio que prometa ganancias y escribe tres preguntas que harías antes de creerle.", "Find an ad that promises profits and write three questions you'd ask before believing it."), adults: T("Verifica una entidad en seis pasos antes de poner un peso.", "Check a firm in six steps before you put in any money."), link: "dd", page: T("Verifica antes de invertir", "Check before you invest") },
  { topic: T("Metas y cosecha", "Goals and harvest"), kids: T("Dibuja tu meta, ponle precio y divide: ¿cuántas semanas te faltan?", "Draw your goal, put a price on it and divide: how many weeks to go?"), teens: T("Elige una meta de seis meses y calcula cuánto guardar cada mes. Revísala el mismo día de cada mes.", "Pick a six-month goal and work out how much to save each month. Check it on the same day every month."), adults: T("Conoce las formas de invertir y qué puede salir mal en cada una.", "Get to know the ways to invest and what can go wrong with each."), link: "mapa", page: T("Mapa de inversiones", "Investment map") },
];
