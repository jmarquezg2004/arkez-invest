import type { StaticImageData } from "next/image";
import cuentas from "./visual-stories/escenas/cuentas.webp";
import depositos from "./visual-stories/escenas/depositos.webp";
import fondos from "./visual-stories/escenas/fondos.webp";
import pensiones from "./visual-stories/escenas/pensiones.webp";
import bolsa from "./visual-stories/escenas/bolsa.webp";
import inmuebles from "./visual-stories/escenas/inmuebles.webp";
import inmueble from "./visual-stories/escenas/inmueble.webp";
import fiduciarios from "./visual-stories/escenas/fiduciarios.webp";
import venture from "./visual-stories/escenas/venture.webp";
import crowdfunding from "./visual-stories/escenas/crowdfunding.webp";
import cripto from "./visual-stories/escenas/cripto.webp";
import bonos from "./mapa/bonos.webp";
import etf from "./mapa/etf.webp";
import seguros from "./mapa/seguros.webp";
import prestamos from "./mapa/prestamos.webp";
import semovientes from "./mapa/semovientes.webp";
import agricultura from "./mapa/agricultura.webp";
import stablecoins from "./mapa/stablecoins.webp";
import defi from "./mapa/defi.webp";
import opciones from "./mapa/opciones.webp";
import futuros from "./mapa/futuros.webp";
import forex from "./mapa/forex.webp";
import tienda from "./mapa/tienda.webp";
import marketplace from "./mapa/marketplace.webp";
import startups from "./mapa/startups.webp";

export type Family = "ahorro" | "fondos" | "bolsa" | "raiz" | "proteccion" | "privados" | "cripto" | "online" | "derivados";

export const families: { id: Family; name: string; line: string }[] = [
  { id: "ahorro", name: "Ahorro y renta fija", line: "Prestas tu dinero a un banco, un gobierno o una empresa a cambio de un interés conocido." },
  { id: "fondos", name: "Fondos", line: "Juntas tu dinero con el de otras personas y un gestor o un índice decide qué se compra." },
  { id: "bolsa", name: "Bolsa", line: "Compras una parte de empresas listadas y participas de sus utilidades y de su precio." },
  { id: "raiz", name: "Finca raíz", line: "Inmuebles directos o vehículos que reúnen muchos inmuebles y reparten arriendos." },
  { id: "proteccion", name: "Patrimonio y protección", line: "Estructuras que ordenan, protegen o heredan un patrimonio. No buscan la mayor rentabilidad." },
  { id: "privados", name: "Empresas privadas y economía real", line: "Negocios que no cotizan: más potencial, menos información y dinero inmovilizado por años." },
  { id: "cripto", name: "Nueva finanza: cripto", line: "Activos digitales y contratos en blockchain. Abiertos las 24 horas, muy volátiles y con reglas en construcción." },
  { id: "online", name: "Negocios en línea", line: "No es un activo financiero: es un negocio que tú operas. El retorno depende de tu trabajo." },
  { id: "derivados", name: "Derivados · solo con formación", line: "Contratos sobre otro activo. Sirven para cubrir riesgos o para apalancarse; un error puede costar más de lo invertido." },
];

export type Investment = {
  id: string; name: string; family: Family; image: StaticImageData;
  risk: 1 | 2 | 3 | 4 | 5; liquidity: "Alta" | "Media" | "Baja"; horizon: string;
  what: string; earn: string; risks: string[]; check: string; first: string; advanced?: boolean;
};

export const investments: Investment[] = [
  { id: "cuentas-alto-rendimiento", name: "Cuentas de alto rendimiento", family: "ahorro", image: cuentas, risk: 1, liquidity: "Alta", horizon: "Desde días",
    what: "Cuentas de ahorro o bolsillos digitales que pagan una tasa mayor que la cuenta tradicional.",
    earn: "Intereses diarios o mensuales sobre el saldo. La tasa puede cambiar cuando la entidad quiera.",
    risks: ["La tasa promocional baja con el tiempo", "Si la inflación supera la tasa, pierdes poder de compra"],
    check: "Que la entidad esté regulada y si el depósito tiene seguro: FDIC en EE. UU. (hasta USD 250.000 por depositante y banco); en Latinoamérica, el fondo de garantía de tu país.",
    first: "Usa esta cuenta para tu fondo de emergencia: 3 a 6 meses de gastos." },
  { id: "cdt", name: "CDs y depósitos a plazo", family: "ahorro", image: depositos, risk: 1, liquidity: "Baja", horizon: "1 a 24 meses",
    what: "Entregas dinero a un banco por un plazo fijo y te devuelve el capital más una tasa pactada. En EE. UU. se llama CD; en Colombia, CDT; en otros países, plazo fijo.",
    earn: "Tasa fija (o indexada a la inflación en algunos países) pagada al vencimiento o por periodos.",
    risks: ["No puedes retirar antes sin vender el título en el mercado secundario", "Los intereses pagan impuestos (en EE. UU., como ingreso ordinario)"],
    check: "Compara la tasa efectiva anual, no la nominal, y confirma el seguro de depósitos de la entidad.",
    first: "Escalona: divide el monto en varios CDs con vencimientos distintos para tener liquidez periódica." },
  { id: "bonos", name: "Bonos del Tesoro y corporativos", family: "ahorro", image: bonos, risk: 2, liquidity: "Media", horizon: "1 a 30 años",
    what: "Préstamos a gobiernos (Treasuries en EE. UU., bonos soberanos en Latinoamérica) o empresas, representados en un título negociable.",
    earn: "Cupones periódicos y la devolución del capital al vencimiento. Si vendes antes, ganas o pierdes según las tasas.",
    risks: ["Si las tasas suben, el precio del bono baja", "El emisor puede incumplir (riesgo de crédito)", "Inflación en bonos de tasa fija"],
    check: "La calificación del emisor, la duración (sensibilidad a tasas) y si compras el bono directo o por un fondo.",
    first: "Empieza por bonos de gobierno o un fondo de bonos de corto plazo antes que bonos corporativos de alto rendimiento." },
  { id: "fic", name: "Fondos del mercado monetario", family: "fondos", image: fondos, risk: 2, liquidity: "Alta", horizon: "Desde 1 mes",
    what: "Fondos que invierten en deuda de muy corto plazo y alta calidad. En EE. UU. se llaman money market funds; en Colombia, FIC del mercado monetario.",
    earn: "El valor de la unidad sube o baja según los activos del fondo, menos la comisión de administración.",
    risks: ["No tienen rentabilidad garantizada", "Algunos tienen pacto de permanencia y penalidad por retiro"],
    check: "El reglamento y la ficha técnica: comisión, política de inversión, permanencia, volatilidad histórica.",
    first: "Son una alternativa para dinero de corto plazo; compara su comisión (expense ratio) y el plazo de retiro." },
  { id: "fondos-mutuos-etf", name: "Fondos mutuos y ETF", family: "fondos", image: etf, risk: 3, liquidity: "Alta", horizon: "5 años o más",
    what: "Canastas de acciones o bonos. Un ETF cotiza en bolsa como una acción; un fondo mutuo se compra al valor del día.",
    earn: "Dividendos o intereses de los activos y la variación del precio de la canasta.",
    risks: ["Caen cuando cae el mercado que siguen", "Comisiones altas erosionan el resultado a largo plazo", "Impuestos y retenciones si son del exterior"],
    check: "Índice que replica, costo total anual (TER), tamaño, liquidez y domicilio del fondo. Si vives fuera de EE. UU., compara la versión irlandesa (UCITS): suele retener menos impuesto sobre los dividendos.",
    first: "Un ETF amplio de bajo costo con aportes mensuales es la base de muchas carteras de largo plazo." },
  { id: "pensiones-voluntarias", name: "Cuentas de retiro: 401(k), IRA y pensiones voluntarias", family: "fondos", image: pensiones, risk: 2, liquidity: "Baja", horizon: "Largo plazo",
    what: "Cuentas con ventaja de impuestos para el retiro. En EE. UU.: el 401(k) del empleador, la IRA y la Roth IRA. En Latinoamérica: fondos de pensiones voluntarias o planes personales de retiro.",
    earn: "La rentabilidad de lo que inviertas dentro (por ejemplo, ETF indexados), más el ahorro de impuestos y, en el 401(k), el aporte del empleador.",
    risks: ["Retirar antes de tiempo trae multa e impuestos (en EE. UU., 10 % antes de los 59½ años)", "Opciones de inversión limitadas o con comisiones altas en algunos planes"],
    check: "Si tu empleador iguala aportes (match), los límites anuales del IRS y el costo de los fondos disponibles dentro del plan.",
    first: "Si tu empresa ofrece match en el 401(k), aporta al menos lo que iguala antes de invertir en una cuenta normal." },
  { id: "acciones", name: "Acciones", family: "bolsa", image: bolsa, risk: 4, liquidity: "Alta", horizon: "5 años o más",
    what: "Partes de una empresa listada en bolsa.",
    earn: "Dividendos y la valorización si la empresa crece y el mercado la valora más.",
    risks: ["Caídas de 30 % a 50 % son normales en ciclos difíciles", "Una sola empresa puede ir a cero", "Comprar por noticias o por moda"],
    check: "Negocio, deuda, flujo de caja, valoración y tu tamaño de posición. Usa los informes de Arkez Research como guía.",
    first: "Ninguna acción individual debería pesar más del 5 % al 10 % de tu portafolio mientras aprendes." },
  { id: "finca-raiz", name: "Finca raíz directa", family: "raiz", image: inmuebles, risk: 3, liquidity: "Baja", horizon: "10 años o más",
    what: "Comprar una vivienda, local u oficina para arrendar o valorizar.",
    earn: "Arriendo neto (después de administración, predial, mantenimiento y vacancia) y valorización.",
    risks: ["Concentra mucho capital en un solo activo", "Vender toma meses", "Arrendatarios morosos y vacancia"],
    check: "Certificado de tradición y libertad, avalúo, estado de la copropiedad y rentabilidad neta real.",
    first: "Calcula el arriendo neto anual dividido por el precio: si es menor que un CD, la apuesta es solo la valorización." },
  { id: "fondos-inmobiliarios", name: "REIT y fondos inmobiliarios", family: "raiz", image: inmueble, risk: 3, liquidity: "Media", horizon: "5 años o más",
    what: "Vehículos que poseen muchos inmuebles (oficinas, bodegas, centros comerciales) y reparten la renta. REIT en EE. UU. y fondos o titularizaciones inmobiliarias en Latinoamérica.",
    earn: "Distribuciones periódicas y valorización de las unidades.",
    risks: ["Sensibles a las tasas de interés", "Vacancia de los inmuebles", "Algunos tienen baja liquidez en bolsa"],
    check: "FFO (flujo de operaciones), ocupación, deuda y descuento o prima frente al valor de los activos.",
    first: "Compara la distribución con el FFO: si reparten más de lo que generan, el pago no es sostenible." },
  { id: "fiducia-trust", name: "Fiducia y trust", family: "proteccion", image: fiduciarios, risk: 1, liquidity: "Media", horizon: "Según el contrato",
    what: "Entregas bienes a una fiduciaria para que los administre con una finalidad: proyectos inmobiliarios, garantías, herencias.",
    earn: "No es una inversión en sí: protege y ordena. El retorno depende de los activos dentro de la fiducia.",
    risks: ["Costos de constitución y administración", "Un contrato mal redactado no protege lo que esperabas"],
    check: "Que la fiduciaria esté vigilada y que el contrato diga quién decide, quién recibe y cuándo.",
    first: "Si compras inmueble sobre planos, verifica que el dinero entre a un encargo fiduciario del proyecto." },
  { id: "seguros-dolares", name: "Seguros de vida con ahorro en dólares", family: "proteccion", image: seguros, risk: 2, liquidity: "Baja", horizon: "10 años o más",
    what: "Pólizas que combinan protección por fallecimiento con un componente de ahorro en dólares.",
    earn: "Valor de rescate que crece a una tasa pactada o ligada a un índice, menos costos del seguro.",
    risks: ["Cancelar en los primeros años suele devolver menos de lo pagado", "Costos difíciles de comparar", "Vendedores que la presentan como inversión pura"],
    check: "Tabla de valores de rescate año a año, aseguradora y su regulador, y costo del seguro frente a uno temporal.",
    first: "Compara con la alternativa de un seguro de vida temporal más un ETF: muchas veces sale más barato." },
  { id: "startups", name: "Startups", family: "privados", image: startups, risk: 5, liquidity: "Baja", horizon: "7 a 10 años",
    what: "Participación en empresas nuevas antes de que coticen, directa o por notas convertibles (SAFE).",
    earn: "Una venta o salida a bolsa de la empresa. La mayoría no llega: el retorno viene de pocos casos.",
    risks: ["La mayoría de startups fracasa", "Dilución en cada ronda", "No hay forma de vender antes"],
    check: "Equipo, tracción real (clientes que pagan), términos del instrumento y derechos que recibes.",
    first: "Si inviertes, que sea dinero que puedes perder y repartido en varias empresas." },
  { id: "venture-capital", name: "Venture capital y private equity", family: "privados", image: venture, risk: 5, liquidity: "Baja", horizon: "10 años o más",
    what: "Fondos que invierten en muchas empresas privadas. Private equity compra empresas maduras; venture capital, empresas jóvenes.",
    earn: "Distribuciones cuando el fondo vende sus participaciones. El capital se llama por etapas.",
    risks: ["Montos mínimos altos y capital bloqueado por años", "Comisiones de 2 % y 20 % de las ganancias son comunes", "Valoraciones poco frecuentes"],
    check: "Historial del gestor en fondos anteriores (TVPI, DPI), comisiones y calendario de llamados de capital.",
    first: "Pregunta cuánto dinero devolvieron realmente los fondos anteriores (DPI), no solo cuánto 'valen'." },
  { id: "prestamos-privados", name: "Préstamos privados y crowdlending", family: "privados", image: prestamos, risk: 4, liquidity: "Baja", horizon: "6 meses a 5 años",
    what: "Prestar dinero a personas o empresas, directo o a través de plataformas, a cambio de intereses.",
    earn: "Intereses pactados. Una tasa alta paga por un riesgo alto de impago.",
    risks: ["Impago del deudor", "Cobro jurídico lento y costoso", "Plataformas sin regulación"],
    check: "Garantías reales (hipoteca, pagaré con aval), historial de pagos del deudor y regulación de la plataforma.",
    first: "Nunca prestes por encima de lo que puedes perder, y siempre con documento firmado y garantía." },
  { id: "crowdfunding", name: "Crowdfunding de inversión", family: "privados", image: crowdfunding, risk: 4, liquidity: "Baja", horizon: "2 a 7 años",
    what: "Plataformas donde muchas personas financian un proyecto o empresa con montos pequeños.",
    earn: "Intereses, participación en utilidades o acciones de la empresa financiada.",
    risks: ["Proyectos en etapa temprana", "Información limitada", "Plataformas que cierran"],
    check: "Que la plataforma esté autorizada (en EE. UU., registrada ante la SEC y FINRA; en Latinoamérica, ante el regulador de tu país) y qué pasa con tu inversión si cierra.",
    first: "Lee la ficha del proyecto como si fueras a prestarle a un amigo: ¿quién paga, con qué y cuándo?" },
  { id: "semovientes", name: "Semovientes (ganado)", family: "privados", image: semovientes, risk: 4, liquidity: "Baja", horizon: "12 a 24 meses",
    what: "Financiar la compra y engorde de ganado con un operador que lo cría y lo vende.",
    earn: "La diferencia entre el precio de compra y el de venta por kilo, menos costos y la comisión del operador.",
    risks: ["Precio del ganado, enfermedades, clima", "Operadores que prometen rentabilidad fija (señal de alerta)", "Difícil verificar que el animal existe"],
    check: "Contrato, registro de los animales (marcas, chapetas), visitas a la finca y estados financieros del operador.",
    first: "Pide ver los animales y los soportes de ventas de ciclos anteriores antes de aportar." },
  { id: "agricultura", name: "Agricultura", family: "privados", image: agricultura, risk: 4, liquidity: "Baja", horizon: "2 a 10 años",
    what: "Cultivos como café, aguacate o cacao, propios o a través de proyectos que venden participaciones.",
    earn: "Venta de cosechas y valorización de la tierra.",
    risks: ["Clima y plagas", "Precios internacionales", "Años sin producción en cultivos de tardío rendimiento"],
    check: "Titularidad de la tierra, contratos de compra de la cosecha, seguro agrícola y experiencia del operador.",
    first: "Pregunta en qué año empieza la producción y qué pasa si la cosecha falla." },
  { id: "bitcoin-cripto", name: "Bitcoin y criptoactivos", family: "cripto", image: cripto, risk: 5, liquidity: "Alta", horizon: "5 años o más",
    what: "Activos digitales escasos o tokens de redes blockchain. Bitcoin y Ether son los más grandes.",
    earn: "Solo la variación del precio, salvo que hagas staking u otras operaciones con riesgos adicionales.",
    risks: ["Caídas de 70 % u 80 % han ocurrido varias veces", "Exchanges que quiebran o congelan retiros", "Estafas y proyectos sin valor"],
    check: "Dónde se custodia (exchange o billetera propia), si el exchange está regulado y si publica prueba de reservas.",
    first: "Si entras, que sea un porcentaje pequeño del portafolio y aprende a retirar a tu propia billetera." },
  { id: "stablecoins", name: "Stablecoins", family: "cripto", image: stablecoins, risk: 3, liquidity: "Alta", horizon: "Corto plazo",
    what: "Tokens que buscan valer siempre 1 dólar, respaldados con efectivo y bonos de corto plazo.",
    earn: "Por sí solas no rinden. Los rendimientos que ofrecen plataformas vienen de prestarlas a terceros.",
    risks: ["Que las reservas no existan o no estén disponibles", "Rendimientos altos que esconden riesgo de crédito", "Congelamiento por el emisor"],
    check: "Informes de reservas auditados o atestaciones mensuales del emisor y quién paga el rendimiento que te ofrecen.",
    first: "Pregunta siempre: si esto rinde 10 %, ¿quién paga ese 10 % y qué pasa si no paga?" },
  { id: "defi", name: "DeFi (finanzas descentralizadas)", family: "cripto", image: defi, risk: 5, liquidity: "Media", horizon: "Variable", advanced: true,
    what: "Préstamos, intercambios y pools de liquidez que funcionan con contratos inteligentes, sin un banco en medio.",
    earn: "Intereses, comisiones de los pools y recompensas en tokens.",
    risks: ["Errores en el código y hackeos", "Pérdida impermanente en pools", "Recompensas pagadas en tokens que pierden valor"],
    check: "Auditorías del contrato, tiempo funcionando, valor bloqueado y de dónde sale el rendimiento.",
    first: "Practica con montos mínimos y aprende a revocar permisos de tu billetera." },
  { id: "tienda-propia", name: "Tienda online propia", family: "online", image: tienda, risk: 3, liquidity: "Baja", horizon: "1 a 3 años",
    what: "Tu marca y tu sitio con plataformas como Shopify o WooCommerce. Controlas precios, clientes y datos.",
    earn: "Margen bruto por venta menos publicidad, plataforma, pasarela de pagos y envíos.",
    risks: ["Traer tráfico cuesta: la publicidad se come el margen", "Inventario que no rota", "Devoluciones y fraude"],
    check: "Costo de adquirir un cliente contra el margen de su primera compra y cuántas veces vuelve a comprar.",
    first: "Valida con 20 ventas reales antes de comprar inventario grande." },
  { id: "marketplaces", name: "Amazon y Mercado Libre", family: "online", image: marketplace, risk: 3, liquidity: "Baja", horizon: "1 a 3 años",
    what: "Vender dentro de marketplaces que ya tienen millones de compradores y logística propia (FBA en Amazon, Full en Mercado Libre).",
    earn: "Precio de venta menos comisión por venta, logística, publicidad interna y costo del producto.",
    risks: ["Comisiones y reglas que cambia la plataforma", "Guerra de precios", "Suspensión de la cuenta"],
    check: "Tarifas vigentes por categoría en la página oficial de cada marketplace y margen neto por unidad.",
    first: "Haz la cuenta por unidad con todas las tarifas antes de importar el primer lote." },
  { id: "opciones", name: "Opciones", family: "derivados", image: opciones, risk: 5, liquidity: "Alta", horizon: "Días a meses", advanced: true,
    what: "Contratos que dan el derecho, no la obligación, de comprar (call) o vender (put) un activo a un precio hasta una fecha.",
    earn: "La prima que cobras al venderlas o la valorización de la opción si el activo se mueve a tu favor.",
    risks: ["El paso del tiempo reduce el valor de la opción comprada", "Vender opciones sin cobertura tiene pérdidas potencialmente ilimitadas", "Apalancamiento"],
    check: "Que entiendes las griegas (delta, theta, vega) y la pérdida máxima de cada estrategia antes de abrirla.",
    first: "Requiere formación específica. Practica en una cuenta de papel al menos tres meses." },
  { id: "futuros", name: "Futuros y CFD", family: "derivados", image: futuros, risk: 5, liquidity: "Alta", horizon: "Días a meses", advanced: true,
    what: "Contratos para comprar o vender un activo en una fecha futura a un precio pactado hoy. Se operan con garantía (margen).",
    earn: "La diferencia de precio multiplicada por el tamaño del contrato.",
    risks: ["Con apalancamiento puedes perder más que el margen depositado", "Llamados al margen en horas", "Los CFD están prohibidos o restringidos en varios países"],
    check: "Regulador del intermediario (en EE. UU., CFTC y NFA), tamaño del contrato y pérdida por cada punto de movimiento.",
    first: "Requiere formación específica. Calcula cuánto pierdes si el precio se mueve 5 % en contra." },
  { id: "forex", name: "Forex (divisas)", family: "derivados", image: forex, risk: 5, liquidity: "Alta", horizon: "Minutos a semanas", advanced: true,
    what: "Comprar una moneda vendiendo otra al mismo tiempo, en parejas como EUR/USD o USD/MXN. Es el mercado más grande del mundo: unos USD 9,6 billones diarios (encuesta trienal del BIS, 2025). Casi siempre se opera con apalancamiento, al contado o mediante CFD.",
    earn: "La diferencia de precio de la pareja (medida en pips) por el tamaño de la posición, más o menos el swap: el interés que pagas o cobras por mantenerla de un día para otro.",
    risks: ["Apalancamiento alto: en EE. UU. hasta 50 a 1 en las parejas principales; fuera, hay brókeres que ofrecen 500 a 1", "Muchos brókeres sin regulación y «cuentas fondeadas» que cobran por cada examen", "Tasas de interés y noticias mueven el precio en segundos; el spread se abre de noche y en los anuncios"],
    check: "En EE. UU., que el bróker esté registrado ante la CFTC como Retail Foreign Exchange Dealer y sea miembro de la NFA (consulta BASIC en nfa.futures.org); fuera, su regulador local. Costo real: spread, comisión y swap.",
    first: "Requiere formación específica. Practica en una cuenta demo al menos tres meses y calcula cuánto pierdes por pip con tu apalancamiento." },
];

export const riskWords = ["", "Muy bajo", "Bajo", "Medio", "Alto", "Muy alto"] as const;
