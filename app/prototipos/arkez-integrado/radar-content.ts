// Radar Arkez: fuentes públicas para seguir el dinero. Contenido educativo; no son recomendaciones de inversión.
export type Tracker = { id: string; tag: string; title: string; what: string; lag: string; trap: string; use: string; links: readonly [string, string][] };

export const trackers: readonly Tracker[] = [
  {
    id: "13f", tag: "Fondos > USD 100 M", title: "Formulario 13F: qué tienen los grandes fondos",
    what: "Todo gestor institucional con USD 100 millones o más en acciones de EE. UU. debe reportar cada trimestre sus posiciones largas ante la SEC.",
    lag: "Hasta 45 días después del cierre del trimestre: ves una foto vieja.",
    trap: "No muestra posiciones cortas, efectivo ni coberturas fuera de EE. UU. Una compra puede ser parte de un par o ya estar vendida.",
    use: "Busca convicción: posiciones nuevas o que crecen en varios fondos de calidad a la vez, no una sola compra aislada.",
    links: [["SEC EDGAR (fuente oficial)", "https://www.sec.gov/edgar/search/"], ["Dataroma: superinversionistas", "https://www.dataroma.com/m/home.php"], ["WhaleWisdom", "https://whalewisdom.com/"], ["13f.info", "https://13f.info/"]],
  },
  {
    id: "congreso", tag: "STOCK Act", title: "Operaciones de congresistas de EE. UU.",
    what: "Desde la Ley STOCK de 2012, senadores y representantes reportan sus compras y ventas de acciones superiores a USD 1.000.",
    lag: "Hasta 45 días después de la operación, y los montos se publican en rangos (por ejemplo, USD 15.001–50.000).",
    trap: "Muchas operaciones las hacen gestores de patrimonio, no el político. Copiar con 45 días de retraso no replica el resultado.",
    use: "Úsalo como pista para investigar un sector o una empresa, nunca como señal de compra por sí sola.",
    links: [["Capitol Trades", "https://www.capitoltrades.com/trades"], ["Quiver Quantitative", "https://www.quiverquant.com/congresstrading/"], ["Cámara: reportes oficiales", "https://disclosures-clerk.house.gov/FinancialDisclosure"], ["Senado: reportes oficiales", "https://efdsearch.senate.gov/search/"]],
  },
  {
    id: "insiders", tag: "Formulario 4", title: "Compras y ventas de CEO, fundadores y grandes accionistas",
    what: "Directivos, consejeros y accionistas con más del 10 % reportan cada operación en el Formulario 4. El Formulario 144 avisa ventas de acciones restringidas y los 13D/13G, participaciones mayores al 5 %.",
    lag: "Formulario 4: dos días hábiles. Es de las fuentes más rápidas.",
    trap: "La mayoría de ventas son planes programados (regla 10b5-1), impuestos o diversificación. Vender no siempre es mala señal.",
    use: "Las compras con dinero propio, sobre todo de varios directivos a la vez (compras en grupo), dicen más que las ventas.",
    links: [["OpenInsider", "http://openinsider.com/"], ["SEC EDGAR: búsqueda de formularios", "https://www.sec.gov/edgar/search/"], ["Finviz: actividad de insiders", "https://finviz.com/insidertrading.ashx"]],
  },
  {
    id: "earnings", tag: "Resultados", title: "Earnings: qué pasa con la acción después de los resultados",
    what: "Cada trimestre la empresa publica ingresos, utilidades y su guía. El mercado reacciona a la diferencia contra lo esperado, no al número absoluto.",
    lag: "Inmediato: la reacción grande suele ocurrir fuera del horario de mercado.",
    trap: "Una buena cifra con una guía débil puede hundir la acción. Comprar justo antes de resultados es apostar a una moneda al aire.",
    use: "Compara el movimiento real con el movimiento implícito de las opciones y observa si la tendencia sigue los días siguientes (deriva posresultados).",
    links: [["Calendario de Nasdaq", "https://www.nasdaq.com/market-activity/earnings"], ["Calendario de Investing", "https://es.investing.com/earnings-calendar/"], ["Earnings Whispers", "https://www.earningswhispers.com/calendar"]],
  },
  {
    id: "lockup", tag: "IPO", title: "Fin del lock-up: cuándo pueden vender los socios de una IPO",
    what: "Tras una salida a bolsa, fundadores, empleados y fondos de capital privado suelen tener prohibido vender durante 90 a 180 días. La fecha y las condiciones están en el prospecto (formularios S-1 y 424B4).",
    lag: "La fecha se conoce desde el primer día: puedes marcarla en tu calendario.",
    trap: "Al vencer, puede salir al mercado una oferta de acciones varias veces mayor a la que cotizaba. Estudios académicos (Field y Hanka, 2001) encontraron caídas promedio cercanas a −1,5 % en esos días y un aumento de volumen de alrededor de 40 %.",
    use: "Calcula qué porcentaje de las acciones queda liberado y quiénes lo tienen: un fondo de capital de riesgo vende más rápido que un fundador.",
    links: [["MarketBeat: vencimientos de lock-up", "https://www.marketbeat.com/ipos/lockup-expirations/"], ["Calendario de IPO de Nasdaq", "https://www.nasdaq.com/market-activity/ipos"], ["SEC EDGAR: prospectos S-1", "https://www.sec.gov/edgar/search/"]],
  },
  {
    id: "tasas", tag: "Bancos centrales", title: "El ciclo de tasas de interés",
    what: "Cuando el banco central sube tasas, el efectivo y la deuda corta pagan más y los bonos largos caen. Cuando baja tasas, los bonos largos suben primero, y las acciones y materias primas suelen beneficiarse si no hay recesión.",
    lag: "Las decisiones tienen fecha fija (8 reuniones al año en la Reserva Federal); el mercado las anticipa semanas antes.",
    trap: "Recortes de emergencia por una crisis (2008, 2020) llegaron con caídas fuertes de las acciones. Lo que importa es por qué bajan las tasas.",
    use: "Mira la probabilidad implícita de cada decisión y la tasa del bono a 10 años: si sube rápido, presiona las valoraciones de crecimiento.",
    links: [["CME FedWatch", "https://www.cmegroup.com/markets/interest-rates/cme-fedwatch-tool.html"], ["Calendario de la Reserva Federal", "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm"], ["BIS: tasas de política de los bancos centrales", "https://data.bis.org/topics/CBPOL"]],
  },
  {
    id: "opciones", tag: "Vencimientos", title: "Vencimiento de opciones y futuros: cómo se cierran las posiciones",
    what: "Las opciones mensuales vencen el tercer viernes del mes; también hay semanales y diarias. Al vencer, una opción dentro del dinero se ejerce o asigna automáticamente; los futuros se liquidan o se trasladan (roll) al siguiente contrato.",
    lag: "Las fechas se conocen con meses de anticipación.",
    trap: "El valor temporal se acelera a la baja en los últimos 30 días, el diferencial de precios se abre y llegar al vencimiento sin plan puede dejarte con acciones (o una venta en corto) que no querías.",
    use: "Define antes de abrir: cuándo cierras, cuándo trasladas y qué haces si te asignan. Cierra posiciones con anticipación si no quieres la entrega.",
    links: [["OCC: educación en opciones", "https://www.optionseducation.org/"], ["Cboe: calendario de vencimientos", "https://www.cboe.com/about/hours/us-options"], ["CME: calendario de futuros", "https://www.cmegroup.com/tools-information/calendars.html"]],
  },
  {
    id: "dolares", tag: "Largo plazo", title: "Invertir en dólares a largo plazo: fondos y seguros",
    what: "Para ahorrar en dólares hay ETF y fondos (incluidos los UCITS domiciliados en Irlanda o Luxemburgo), letras del Tesoro, cuentas en dólares y seguros de vida con componente de ahorro o inversión.",
    lag: "Es un plan de años, no de semanas.",
    trap: "Para no residentes, las acciones y ETF domiciliados en EE. UU. pueden pagar impuesto de sucesiones de EE. UU. por encima de USD 60.000. Los seguros con ahorro suelen tener costos altos y penalidades si retiras en los primeros años.",
    use: "Compara costo total anual, domicilio del fondo, impuestos en tu país, liquidez y regulador. Pide por escrito la tabla de rescates de cualquier seguro.",
    links: [["justETF: buscador de ETF UCITS", "https://www.justetf.com/"], ["TreasuryDirect: letras del Tesoro", "https://www.treasurydirect.gov/"], ["Superfinanciera: entidades vigiladas", "https://www.superfinanciera.gov.co/"]],
  },
];

export const cycleMap = [
  ["Tasas subiendo, inflación alta", "Efectivo, letras y deuda de corto plazo; materias primas al inicio", "Bonos largos y empresas de crecimiento con valoraciones altas"],
  ["Tasas altas y estables", "Deuda de corto y mediano plazo, empresas con caja y utilidades", "Empresas muy endeudadas"],
  ["Tasas bajando sin recesión", "Bonos largos, acciones de crecimiento, pequeñas empresas, oro e inmobiliario", "Efectivo (su rendimiento cae)"],
  ["Tasas bajando por crisis", "Bonos del Tesoro y efectivo primero; acciones después de la capitulación", "Acciones cíclicas y crédito de baja calidad"],
] as const;
