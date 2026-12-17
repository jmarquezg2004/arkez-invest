// Cifras de ejemplo para la maqueta de Arkez Monitor y FX.
// No son cotizaciones en vivo: el usuario las edita y la página lo dice en cada bloque.

export const demoMarket = {
  trm: 3900,
  p2pBuy: 3965,
  p2pSell: 3940,
  exchangeFee: 0.1,
  bankSpread: 1.2,
};

export type Route = {
  id: string;
  name: string;
  how: string;
  spread: number | "p2pBuy" | "exchange";
  fixed: number;
  time: string;
  risk: "Bajo" | "Medio" | "Alto";
  watch: string;
};

export const routes: Route[] = [
  { id: "banco", name: "Banco tradicional", how: "Compra de divisas y giro al exterior", spread: 3, fixed: 120000, time: "1 a 3 días hábiles", risk: "Bajo", watch: "La tasa del banco suele estar lejos de la TRM y el giro tiene costo fijo." },
  { id: "casa", name: "Casa de cambio", how: "Compra de dólares en efectivo", spread: 2.5, fixed: 0, time: "Inmediato", risk: "Bajo", watch: "Sirve para efectivo, no para mover dinero a una cuenta en el exterior." },
  { id: "neo", name: "Cuenta digital en dólares", how: "Fintech regulada con cuenta en USD", spread: 1.2, fixed: 0, time: "Minutos a 1 día", risk: "Bajo", watch: "Revisa quién custodia el dinero y si está protegido por un seguro de depósitos." },
  { id: "exchange", name: "Exchange con depósito en pesos", how: "Depósito por PSE y compra de USDT en el libro de órdenes", spread: "exchange", fixed: 0, time: "Minutos", risk: "Medio", watch: "Riesgo de custodia: el exchange guarda tus fondos hasta que los retiras." },
  { id: "p2p", name: "P2P de USDT", how: "Compra directa a otra persona dentro de una plataforma", spread: "p2pBuy", fixed: 0, time: "Minutos", risk: "Alto", watch: "Riesgo de contraparte y de bloqueo de tu cuenta bancaria por fondos de origen dudoso." },
];

export const gateways = [
  { name: "Banco con cuenta de compensación", who: "Importadores y exportadores con volumen alto", cost: "Spread de cambio + comisión SWIFT", watch: "Trámite inicial largo; da trazabilidad ante el Banco de la República." },
  { name: "Fintech de cobros multimoneda", who: "Exportadores de servicios y pymes", cost: "Spread bajo, comisión por cobro", watch: "Verifica que monetice en Colombia como intermediario del mercado cambiario o con un aliado que lo sea." },
  { name: "Plataforma de pagos a proveedores", who: "Importadores que pagan a Asia o EE. UU.", cost: "Tarifa por pago + spread", watch: "Pide el soporte de la operación para tu declaración de cambio." },
  { name: "Rieles con stablecoins", who: "Empresas con contrapartes que ya usan cripto", cost: "Comisión de red baja", watch: "Zona gris cambiaria: consulta a un abogado antes de pagar mercancías así." },
];

export const dianSteps = [
  { title: "Inventario al 31 de diciembre", text: "Lista cada activo digital, la cantidad, dónde está y su valor en pesos a esa fecha." },
  { title: "Patrimonio", text: "Los criptoactivos se declaran como activos en la declaración de renta, con su costo fiscal." },
  { title: "Ventas y permutas", text: "Si los tuviste dos años o más, la utilidad suele ir a ganancia ocasional; si fue menos, a renta ordinaria." },
  { title: "Soportes", text: "Guarda extractos del exchange, comprobantes P2P y el precio de cada operación. La DIAN cruza información con los proveedores." },
];

export const llcTips = [
  { title: "Cuándo puede tener sentido", text: "Ingresos en dólares de clientes del exterior, cuentas de bróker en EE. UU. o un negocio digital con clientes globales." },
  { title: "Cuándo no", text: "Si solo quieres invertir unos pocos miles de dólares: un bróker internacional a tu nombre es más simple y barato." },
  { title: "Obligaciones que no se ven", text: "Una LLC de un solo dueño extranjero presenta cada año los formularios 5472 y 1120 ante el IRS. Las multas por omitirlo son altas." },
  { title: "En Colombia", text: "Si la controlas desde aquí, aplica el régimen de Entidades Controladas del Exterior y la debes declarar. No es una forma de esconder ingresos." },
];
