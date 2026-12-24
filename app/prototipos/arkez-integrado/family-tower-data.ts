// La Torre del Ahorro: textos y cifras del juego. Original de Arkez; sin cuentas ni datos personales.

export type Mode = "kids" | "teens";
export type Text = { es: string; en: string };

const T = (es: string, en: string): Text => ({ es, en });

/** Gastos de una semana y tamaño del colchón: 3 semanas. Todo es dinero de juego. */
export const weeklyCost = 20;
export const weeks = 3;
export const vaultTarget = weeklyCost * weeks;
/** Un reto jugable por semana. */
export type Challenge = { kind: "rain" | "tunnel" | "boss" | "carts" | "climb" | "magic" | "belt" | "serve" | "plan" | "stack" | "swing" | "guard"; name: Text; how: Text; teens?: Text; hint: Text };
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
  { kind: "magic", name: T("Magia de precios", "Price magic"), how: T("Mira los precios antes de que los tapen con «¡OFERTA!». Sigue la caja más barata y ábrela.", "Look at the prices before “SALE!” covers them. Follow the cheapest box and open it."),
    teens: T("Mira los precios antes de que los tapen con «¡OFERTA!». Divide y sigue la caja con el precio más bajo por unidad.", "Look at the prices before “SALE!” covers them. Do the math and follow the box with the lowest price per unit."),
    hint: T("Párate frente a la caja: desliza, ratón o flechas · Ábrela: toca o espacio", "Stand in front of the box: drag, mouse or arrows · Open it: tap or space") },
];

/** Piso 2: con cuánto se abre el negocio y a cuánto debe haber crecido después del mal mes. */
export const shopStart = 20;
export const shopGoal = 50;
export const shopPlan: readonly Challenge[] = [
  { kind: "belt", name: T("Fábrica de limonada", "Lemonade factory"), how: T("Cada botella sellada es ganancia. ¿Invertir $5 en la máquina? Desde ahí ganas el doble.", "Every stamped bottle earns money. Invest $5 in the machine? From then on you earn double."),
    hint: T("Cambia de banda: desliza, ratón o flechas · Sella: toca o espacio", "Switch belts: drag, mouse or arrows · Stamp: tap or space") },
  { kind: "serve", name: T("Hora pico", "Rush hour"), how: T("Hacer un vaso cuesta $1 y se vende a $3: ganas $2. No despaches a quien no va a pagar.", "A cup costs $1 to make and sells for $3: you earn $2. Don't serve anyone who won't pay."),
    hint: T("Muévete: desliza, ratón o flechas · Despacha: toca o espacio", "Move: drag, mouse or arrows · Serve: tap or space") },
  { kind: "plan", name: T("El mal mes", "The bad month"), how: T("Reparte lo que ganas: cuentas, ahorro e inversión. Cuando no entre dinero, tu ahorro pagará las cuentas.", "Split what you earn: bills, savings and investment. When no money comes in, your savings will pay the bills."),
    hint: T("Párate frente a un frasco para llenarlo · En el mal mes, toca para pasar tu ahorro a las cuentas", "Stand in front of a jar to fill it · In the bad month, tap to move your savings to the bills") },
];

/** Piso 3: con cuánto se abre la cuenta y a cuánto debe llegar. */
export const bankStart = 30;
export const bankGoal = 100;
export const bankPlan: readonly Challenge[] = [
  { kind: "stack", name: T("Torre de intereses", "Interest tower"), how: T("Cada bloque es ahorro. Cada 3 bloques pasa un año y el banco te paga intereses: más torre, más intereses.", "Every block is savings. Every 3 blocks a year goes by and the bank pays you interest: more tower, more interest."),
    hint: T("Suelta el bloque justo encima de la torre: toca o espacio", "Drop the block right on top of the tower: tap or space") },
  { kind: "swing", name: T("Cuotas a tiempo", "Payments on time"), how: T("Un préstamo compró tu bici de reparto: gana $5 y la cuota es $2. Suéltate en lo verde y pagas a tiempo.", "A loan bought your delivery bike: it earns $5 and each payment is $2. Let go in the green and you pay on time."),
    hint: T("Suéltate cuando estés en la zona verde: toca o espacio", "Let go when you're in the green zone: tap or space") },
  { kind: "guard", name: T("Guarda tu clave", "Guard your PIN"), how: T("Lleva tu ahorro a la cuenta. Las luces espías quieren ver tu clave: espéralas o tápala.", "Take your savings to your account. The spy lights want to see your PIN: wait for them or cover it."),
    hint: T("Camina: desliza, ratón o flechas · Tapa tu clave: toca o espacio", "Walk: drag, mouse or arrows · Cover your PIN: tap or space") },
];
export const plans = [weekPlan, marketPlan, shopPlan, bankPlan] as const;
/** Billetera del mercado, caja del taller y cuenta del banco: con cuánto se empieza, cuánto debe quedar y hasta dónde llega la barra. */
export const wallets = [null, { icon: "👛", start: purseStart, goal: purseGoal, top: purseStart }, { icon: "🧰", start: shopStart, goal: shopGoal, top: 100 }, { icon: "🏦", start: bankStart, goal: bankGoal, top: 180 }] as const;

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
  { id: "cuotas", teens: true, name: T("Te pago en 12 cuotas", "12 installments, OK?"), why: T("Vender a cuotas es prestar: sin un acuerdo claro puedes quedarte sin caja.", "Selling in installments is lending: without a clear agreement you can run out of cash.") },
  { id: "fama", teens: true, name: T("Te pago con fama", "Paid in exposure"), why: T("La fama no paga el arriendo: tu trabajo tiene precio.", "Exposure doesn't pay the rent: your work has a price.") },
];
/** Lo que enseña equivocarse en la magia de precios. */
export const saleTrap: Item = { id: "oferta", name: T("¡OFERTA!", "SALE!"), why: T("Un cartel de oferta no dice si es barato: recuerda el precio de antes y compara.", "A sale sign doesn't tell you it's cheap: remember the earlier price and compare.") };
/** Errores del taller que no son un objeto con nombre. */
export const slips: readonly Item[] = [
  { id: "rota", name: T("Botella rota", "Broken bottle"), why: T("Vender algo dañado sale caro: pierdes el material y la confianza.", "Selling something broken is costly: you lose the material and the trust.") },
  { id: "limonada", name: T("Limonada", "Lemonade"), why: T("Lo que no se sella a tiempo no se puede vender.", "What isn't sealed in time can't be sold.") },
  { id: "mejora", name: T("Invertir $5", "Invest $5"), why: T("Invertir en tu negocio cuesta hoy y puede pagar muchas veces después.", "Investing in your business costs money today and can pay off many times later.") },
  { id: "afan", name: T("Venta con afán", "Rushed sale"), why: T("Vender una inversión con afán suele salir caro: para eso está el ahorro.", "Selling an investment in a rush is usually costly: that's what savings are for.") },
  { id: "cliente", name: T("Cliente", "Customer"), why: T("Un cliente que espera demasiado compra en otra parte.", "A customer who waits too long buys somewhere else.") },
];

/** Rótulos del plan: los tres frascos y sus avisos. */
export const planWords: readonly { id: string; name: Text }[] = [
  { id: "cuentas", name: T("Cuentas", "Bills") }, { id: "ahorro", name: T("Ahorro", "Savings") }, { id: "inversion", name: T("Inversión", "Investment") },
  { id: "malmes", name: T("¡Llegó el mal mes!", "The bad month is here!") }, { id: "usa", name: T("¡Usa tu ahorro!", "Use your savings!") }, { id: "vende", name: T("Vender: pierdes la mitad", "Sell: you lose half") },
  { id: "doble", name: T("¡Ganas el doble!", "You earn double!") }, { id: "crece", name: T("¡Crece!", "It grows!") }, { id: "paga", name: T("Paga $3", "Pays $3") },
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
  { id: "retiro", name: T("Retiro", "Withdrawal"), why: T("Cada retiro recorta tu ahorro y también los intereses que vienen.", "Every withdrawal cuts your savings and the interest still to come.") },
  { id: "recargo", name: T("Recargo", "Late fee"), why: T("Pagar tarde suma recargos: anota la fecha de cada cuota.", "Paying late adds fees: write down each payment date.") },
  { id: "impago", name: T("Cuota sin pagar", "Missed payment"), why: T("Dejar una cuota sin pagar daña tu historial, y otro préstamo puede salir más caro.", "Missing a payment hurts your credit history, and another loan can cost you more.") },
];
/** Rótulos del banco. */
export const bankWords: readonly { id: string; name: Text }[] = [
  { id: "anio", name: T("Año", "Year") }, { id: "intereses", name: T("de intereses", "in interest") }, { id: "exacto", name: T("¡Exacto!", "Perfect!") },
  { id: "cuota", name: T("Cuota", "Payment") }, { id: "atiempo", name: T("¡A tiempo!", "On time!") }, { id: "tarde", name: T("Tarde", "Late") }, { id: "bicitua", name: T("¡La bici es tuya!", "The bike is yours!") },
  { id: "tuahorro", name: T("Tu ahorro", "Your savings") }, { id: "tucuenta", name: T("Tu cuenta", "Your account") }, { id: "tevieron", name: T("¡Te vieron la clave!", "They saw your PIN!") }, { id: "amanece", name: T("¡Cuenta segura!", "Account secured!") },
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

export type Badge = "paciencia" | "interes" | "puntual" | "clave" | "plazo" | "emprendedor" | "sello" | "clientes" | "tormenta" | "liquidar" | "comprador" | "lista" | "comparar" | "firme" | "devolver" | "colchon" | "sorpresa" | "cabeza" | "medida" | "rescate";
export const badges: Record<Badge, { icon: string; name: Text; text: Text }> = {
  paciencia: { icon: "🏆", name: T("Paciencia de oro", "Golden patience"), text: T("Dejó crecer su ahorro hasta la meta", "Let the savings grow all the way to the goal") },
  interes: { icon: "🏗️", name: T("Interés sobre interés", "Interest on interest"), text: T("Levantó una torre casi sin recortes", "Built a tower with hardly any cuts") },
  puntual: { icon: "📅", name: T("Pago puntual", "Always on time"), text: T("Pagó casi todas las cuotas en la fecha", "Made nearly every payment on the due date") },
  clave: { icon: "🔐", name: T("Clave segura", "Safe PIN"), text: T("Guardó su ahorro sin mostrar la clave", "Put the savings away without showing the PIN") },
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
  { id: "mirador", name: T("Piso 4 · El Mirador", "Floor 4 · The Lookout") },
  { id: "huerta", name: T("Azotea · La Huerta", "Rooftop · The Garden") },
];
