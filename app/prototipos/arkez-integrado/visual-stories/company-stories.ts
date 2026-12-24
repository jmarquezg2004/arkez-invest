type Panels = readonly [string, string, string, string];
type StoryCopy = { title: string; prompts: Panels; captions: Panels; takeaway: string; watch: readonly [string, string, string] };
export type CompanyStoryData = { source: string; outlookSource?: string; es: StoryCopy; en: StoryCopy };

const stories: Record<string, CompanyStoryData> = {
  "NYSE:KO": {
    source: "https://www.sec.gov/Archives/edgar/data/21344/000162828026010047/ko-20251231.htm",
    es: {
      title: "¿Cómo gana dinero Coca-Cola?",
      prompts: ["¿Qué hay en este frasco?", "¿Quién llena las botellas?", "¿Por qué importa este refrigerador?", "¿Qué hacen los clientes después?"],
      captions: [
        "The Coca-Cola Company vende concentrados y jarabes que sirven como base para preparar bebidas. También vende algunas bebidas ya envasadas.",
        "Sus socios embotelladores pagan por esas bases. Preparan, envasan y distribuyen las bebidas a tiendas y restaurantes.",
        "Si más puntos de venta ofrecen bebidas que los clientes quieren, podrían aumentar los pedidos de los embotelladores.",
        "Una bebida puede llegar a más tiendas y aun así vender poco. Una señal de demanda es que los comercios vuelvan a pedirla cuando se agota.",
      ],
      watch: ["Volumen de bebidas vendidas", "Cambios en precios y formatos", "Demanda por tipo de bebida"],
      takeaway: "Coca-Cola genera ingresos al vender bases para bebidas y productos terminados. Sus socios ayudan a que las bebidas lleguen al consumidor.",
    },
    en: {
      title: "How does Coca-Cola make money?",
      prompts: ["What’s in this sample?", "Who fills the bottles?", "Why does this fridge matter?", "What do customers do next?"],
      captions: [
        "The Coca-Cola Company sells concentrates and syrups used to make drinks. It also sells some packaged beverages.",
        "Bottling partners pay for those bases. They prepare, package, and distribute the drinks to stores and restaurants.",
        "If more outlets carry drinks customers want, bottlers could place more orders.",
        "A drink can reach more stores and still sell slowly. Repeat orders when stores run out are one sign of demand.",
      ],
      watch: ["Beverage sales volume", "Changes in prices and pack sizes", "Demand by beverage type"],
      takeaway: "Coca-Cola earns revenue from drink bases and finished beverages. Its partners help those drinks reach consumers.",
    },
  },
  "NASDAQ:INTC": {
    source: "https://www.sec.gov/Archives/edgar/data/50863/000005086326000011/intc-20251227.htm",
    es: {
      title: "¿Cómo gana dinero Intel?",
      prompts: ["¿Qué hace funcionar mi portátil?", "¿Quién compra esos chips?", "¿Habrá más pedidos?", "¿Qué puede frenarlos?"],
      captions: [
        "Intel diseña y vende procesadores, los chips que ejecutan las instrucciones de un portátil o un servidor.",
        "Fabricantes de computadoras y de servidores compran sus procesadores para instalarlos en equipos que luego venden.",
        "Si más empresas renuevan sus computadoras o amplían sus centros de datos con equipos que usan chips Intel, podrían aumentar los pedidos.",
        "Los fabricantes pueden elegir chips rivales. Una señal de demanda es que más modelos con Intel lleguen al mercado y los clientes vuelvan a pedirlos.",
      ],
      watch: ["Nuevos equipos con Intel", "Pedidos de chips para servidores", "Competencia de otros fabricantes"],
      takeaway: "Intel vende chips que hacen funcionar computadoras y servidores. Su demanda depende de que los fabricantes sigan eligiéndolos.",
    },
    en: {
      title: "How does Intel make money?",
      prompts: ["What makes my laptop work?", "Who buys those chips?", "Could orders grow?", "What could slow them down?"],
      captions: [
        "Intel designs and sells processors, the chips that run instructions in a laptop or server.",
        "Computer and server makers buy Intel processors to put inside the machines they sell.",
        "Orders could grow if more businesses replace computers or expand data centers with equipment that uses Intel chips.",
        "Manufacturers can choose rival chips. A sign of demand is more Intel-powered models reaching stores and customers ordering them again.",
      ],
      watch: ["New devices with Intel inside", "Server chip orders", "Competition from other chipmakers"],
      takeaway: "Intel sells chips that run computers and servers. Demand depends on manufacturers continuing to choose them.",
    },
  },
  "NASDAQ:NVDA": {
    source: "https://www.sec.gov/Archives/edgar/data/1045810/000104581026000021/nvda-20260125.htm",
    es: {
      title: "¿Cómo gana dinero NVIDIA?",
      prompts: ["¿Qué mueve los gráficos del juego?", "¿Quién paga por estos chips?", "¿Y si más personas usan IA?", "¿Qué puede frenar las compras?"],
      captions: [
        "NVIDIA vende chips que procesan muchas tareas a la vez. En un videojuego dibujan cada escena. En un centro de datos ayudan a entrenar y usar IA.",
        "Los fabricantes de equipos y los proveedores de servicios en la nube pagan por chips y sistemas para sus computadoras y servidores.",
        "Si más personas usan aplicaciones de IA a diario, los proveedores podrían comprar más equipos para atender esas consultas.",
        "Montar un centro de datos cuesta dinero y requiere electricidad. Una señal de demanda es que los clientes amplíen su capacidad con nuevos pedidos.",
      ],
      watch: ["Pedidos de centros de datos", "Gasto de los proveedores de nube", "Disponibilidad de electricidad"],
      takeaway: "NVIDIA vende la capacidad de hacer muchos cálculos a la vez. Más uso de IA podría generar pedidos si los clientes pueden ampliar sus centros de datos.",
    },
    en: {
      title: "How does NVIDIA make money?",
      prompts: ["What draws my game world?", "Who pays for these chips?", "What if more people use AI?", "What could slow purchases?"],
      captions: [
        "NVIDIA sells chips that do many tasks at once. In games they draw each scene. In data centers they help train and run AI.",
        "Equipment makers and cloud providers pay for chips and systems that go into computers and servers.",
        "If more people use AI apps every day, providers could buy more equipment to handle those requests.",
        "Data centers cost money to build and need electricity. A sign of demand is customers placing new orders to expand capacity.",
      ],
      watch: ["Data center orders", "Cloud provider spending", "Electricity availability"],
      takeaway: "NVIDIA sells the ability to do many calculations at once. More AI use could bring orders if customers can expand their data centers.",
    },
  },
  "NASDAQ:MU": {
    source: "https://www.sec.gov/Archives/edgar/data/723125/000072312526000023/mu-20260903.htm",
    es: {
      title: "¿Cómo gana dinero Micron?",
      prompts: ["¿Dónde guarda el teléfono mis fotos?", "¿Quién le paga a Micron?", "¿Por qué la IA necesita memoria?", "¿Y si sobran chips?"],
      captions: [
        "Micron vende chips de memoria. Unos le dan espacio al equipo para trabajar. Otros guardan tus fotos aunque apagues el teléfono.",
        "Los fabricantes de teléfonos, computadoras y servidores compran memoria y unidades de almacenamiento para instalarlas en sus equipos.",
        "Si los centros de datos usan más servidores para IA, podrían pedir más memoria rápida para que los chips accedan a los datos sin esperar.",
        "Si las fábricas producen más chips de los que los clientes necesitan, los precios pueden caer. Conviene observar pedidos y precios de memoria.",
      ],
      watch: ["Pedidos de memoria para IA", "Precios de memoria", "Inventarios de chips"],
      takeaway: "Micron vende la memoria que usan los equipos para trabajar y guardar datos. Más servidores de IA podrían elevar la demanda de memoria rápida.",
    },
    en: {
      title: "How does Micron make money?",
      prompts: ["Where does my phone keep photos?", "Who pays Micron?", "Why does AI need memory?", "What if there are too many chips?"],
      captions: [
        "Micron sells memory chips. Some give devices room to work. Others save your photos even when you turn off your phone.",
        "Phone, computer, and server makers buy memory and storage drives to put inside their equipment.",
        "If data centers run more AI servers, they could order more fast memory so chips can get data without waiting.",
        "If factories make more chips than customers need, prices can fall. Memory orders and prices are worth watching.",
      ],
      watch: ["Orders for AI memory", "Memory prices", "Chip inventories"],
      takeaway: "Micron sells memory that devices use to work and store data. More AI servers could increase demand for fast memory.",
    },
  },
  "NYSE:BB": {
    source: "https://www.sec.gov/Archives/edgar/data/1070235/000107023526000115/bbry-20260831.htm",
    es: {
      title: "¿Cómo gana dinero BlackBerry?",
      prompts: ["¿BlackBerry dentro del carro?", "¿Y quién paga por una llamada segura?", "¿Qué pasa si más carros usan software?", "¿Una prueba ya es una venta?"],
      captions: [
        "BlackBerry vende QNX, software que funciona dentro de equipos como los tableros de los carros. Los fabricantes pagan por usarlo.",
        "También cobra a gobiernos y empresas por herramientas que ayudan a proteger llamadas, mensajes y dispositivos de trabajo.",
        "En los próximos años, QNX podría vender más si los fabricantes lo eligen para nuevos modelos y esos carros llegan a producción.",
        "Una prueba con un fabricante puede tardar años en convertirse en ventas. La señal concreta es que salgan carros de la fábrica con QNX instalado.",
      ],
      watch: ["Modelos con QNX que se fabrican", "Licencias y pagos por unidad", "Renovaciones de comunicaciones seguras"],
      takeaway: "BlackBerry gana por el software que fabricantes, gobiernos y empresas pagan por usar.",
    },
    en: {
      title: "How does BlackBerry make money?",
      prompts: ["BlackBerry inside a car?", "Who pays for a secure call?", "What if more cars need software?", "Does a trial count as a sale?"],
      captions: [
        "BlackBerry sells QNX, software that runs inside equipment such as car dashboards. Manufacturers pay to use it.",
        "It also charges governments and businesses for tools that help protect calls, messages, and work devices.",
        "QNX could sell more over the next few years if carmakers choose it for new models and those cars enter production.",
        "A trial with a manufacturer can take years to turn into sales. The practical sign is cars leaving the factory with QNX installed.",
      ],
      watch: ["Models with QNX entering production", "Licenses and per-unit payments", "Secure communications renewals"],
      takeaway: "BlackBerry makes money from software that manufacturers, governments, and businesses pay to use.",
    },
  },

  "NASDAQ:SPCX": {
    source: "https://www.sec.gov/Archives/edgar/data/1181412/000162828026066880/spcx-20260930.htm",
    outlookSource: "https://www.sec.gov/Archives/edgar/data/1181412/000162828026042639/spaceexplorationtechnologi.htm",
    es: {
      title: "¿Cómo gana dinero SpaceX?",
      prompts: ["¿Quién paga por un lanzamiento?", "¿Internet donde no llega el cable?", "¿Y si más barcos se conectan?", "¿Quién pagaría por procesar datos en órbita?"],
      captions: [
        "Empresas y gobiernos pagan a SpaceX por llevar cargas al espacio. Reutilizar partes del cohete evita fabricar uno entero para cada viaje.",
        "Con Starlink, hogares y empresas pagan por conectarse a internet mediante satélites. Es útil donde instalar cable cuesta mucho.",
        "En los próximos años, la demanda podría crecer si más hogares alejados y barcos contratan el servicio y siguen pagando por él.",
        "SpaceX plantea llevar centros de datos al espacio. Para que ese proyecto se sostenga, tendría que funcionar a un costo que los clientes acepten pagar.",
      ],
      watch: ["Clientes de Starlink que renuevan", "Contratos de lanzamiento", "Clientes y costos del cómputo en órbita"],
      takeaway: "SpaceX cobra por transportar cargas y conectar a sus clientes. La demanda futura depende de cuántos sigan pagando por esos servicios.",
    },
    en: {
      title: "How does SpaceX make money?",
      prompts: ["Who pays for a launch?", "Internet where cables don’t reach?", "What if more ships connect?", "Who would pay for computing in orbit?"],
      captions: [
        "Businesses and governments pay SpaceX to carry payloads into space. Reusing parts means it does not need to build a whole rocket for every trip.",
        "With Starlink, households and businesses pay for internet through satellites. It helps in places where laying cable is expensive.",
        "Demand could grow over the next few years if more remote households and ships sign up and keep paying for the service.",
        "SpaceX plans to put data centers in orbit. That idea would need to work at a price customers are willing to pay.",
      ],
      watch: ["Starlink customers who renew", "Launch contracts", "Orbital computing customers and costs"],
      takeaway: "SpaceX gets paid to carry payloads and connect customers. Future demand depends on how many keep paying for those services.",
    },
  },

  "NYSE:TGLS": {
    source: "https://www.sec.gov/Archives/edgar/data/1534675/000149315226050739/form10-q.htm",
    es: {
      title: "¿Cómo gana dinero Tecnoglass?",
      prompts: ["¿De dónde sale esta ventana?", "¿Quién compra las ventanas?", "¿Por qué fabricar las piezas?", "¿Y si arranca otra obra?"],
      captions: ["Tecnoglass transforma vidrio y aluminio en ventanas, puertas y fachadas para edificios.", "La empresa cobra por vender esos productos para casas y edificios. Estados Unidos es su principal mercado.", "Hacer sus propios perfiles de aluminio y procesar el vidrio le ayuda a controlar plazos y costos.", "Si hay más obras, Tecnoglass puede recibir más pedidos. Importa si puede fabricarlos y entregarlos a tiempo."],
      watch: ["Pedidos pendientes", "Demanda de construcción", "Costos de producción"],
      takeaway: "Tecnoglass convierte vidrio y aluminio en ventanas y fachadas que vende para proyectos de construcción.",
    },
    en: {
      title: "How does Tecnoglass make money?",
      prompts: ["Where did this window come from?", "Who buys the windows?", "Why make its own parts?", "What if another project starts?"],
      captions: ["Tecnoglass turns glass and aluminum into windows, doors, and façades for buildings.", "It earns money selling those products for homes and buildings. The United States is its main market.", "Making its own aluminum profiles and processing glass helps it manage costs and lead times.", "More construction can bring more orders. Tecnoglass still needs to make and deliver them on time."],
      watch: ["Open orders", "Construction demand", "Production costs"],
      takeaway: "Tecnoglass turns glass and aluminum into windows and façades that it sells for construction projects.",
    },
  },
  "NASDAQ:ODD": {
    source: "https://www.sec.gov/Archives/edgar/data/1907085/000110465926029490/odd-20251231x20f.htm",
    es: {
      title: "¿Cómo gana dinero ODDITY?",
      prompts: ["¿Y si pruebo el tono en línea?", "¡Me llegó el pedido!", "¿Lo compraría de nuevo?", "¿Alcanza para pagar los anuncios?"],
      captions: ["ODDITY usa herramientas en línea para ayudar a escoger maquillaje y productos de belleza.", "Gana dinero principalmente al vender sus propias marcas en sus tiendas en línea.", "Si el producto convence, la clienta puede volver a comprar cuando se le acabe.", "Los anuncios traen clientes, pero cuestan. El negocio mejora si las ventas cubren ese gasto."],
      watch: ["Ventas en línea", "Compras repetidas", "Gasto en publicidad"],
      takeaway: "ODDITY vende belleza por internet. Una buena primera compra puede convertirse en una recompra.",
    },
    en: {
      title: "How does ODDITY make money?",
      prompts: ["Can I try the shade online?", "My order’s here!", "Would I buy it again?", "Do sales pay for the ads?"],
      captions: ["ODDITY uses online tools to help shoppers choose makeup and beauty products.", "It makes most of its money selling its own brands through its online stores.", "If the product works for her, the customer may buy it again when she runs out.", "Ads bring in customers and cost money. The business improves if sales cover that expense."],
      watch: ["Online sales", "Repeat purchases", "Advertising spend"],
      takeaway: "ODDITY sells beauty products online. A good first purchase can lead to another.",
    },
  },
  "NASDAQ:TTD": {
    source: "https://www.sec.gov/Archives/edgar/data/1671933/000167193326000014/ttd-20251231.htm",
    es: {
      title: "¿Cómo gana dinero The Trade Desk?",
      prompts: ["¿Dónde pongo este anuncio?", "¿Quién cobra por colocarlo?", "¿Y si usamos más datos?", "¿Cuánto se queda la plataforma?"],
      captions: ["Una agencia usa The Trade Desk para comprar espacios publicitarios en sitios web, apps y televisión por internet.", "La plataforma suele cobrar una parte de lo que el cliente gasta en la campaña.", "La agencia también puede pagar por datos y herramientas que ayudan a elegir dónde mostrar el anuncio.", "Gran parte del presupuesto paga el espacio publicitario. Los ingresos de la empresa son lo que cobra por la plataforma y sus servicios."],
      watch: ["Gasto de clientes", "Ingresos de la plataforma", "Competencia"],
      takeaway: "The Trade Desk ayuda a comprar publicidad digital y cobra por hacer esa compra más fácil.",
    },
    en: {
      title: "How does The Trade Desk make money?",
      prompts: ["Where should this ad go?", "Who gets paid to place it?", "What if we use more data?", "How much does the platform keep?"],
      captions: ["An agency uses The Trade Desk to buy ad space on websites, in apps, and on internet-connected TVs.", "The platform usually charges a share of what the client spends on the campaign.", "The agency can also pay for data and tools that help it choose where to show the ad.", "Much of the budget pays for ad space. The company earns what it charges for the platform and its services."],
      watch: ["Client spending", "Platform revenue", "Competition"],
      takeaway: "The Trade Desk helps clients buy digital ads and charges for making that purchase easier.",
    },
  },
  "NYSE:KSS": {
    source: "https://www.sec.gov/Archives/edgar/data/885639/000119312526115982/kss-20260131.htm",
    es: {
      title: "¿Cómo gana dinero Kohl’s?",
      prompts: ["¡Me llevo este suéter!", "¿También gana con la tarjeta?", "¡Ya llegó mi pedido!", "¿Y si hay que rebajarlo?"],
      captions: ["Kohl’s gana dinero principalmente vendiendo ropa, calzado y artículos para el hogar.", "Kohl’s también recibe parte de lo que genera su programa de tarjetas con Capital One.", "La tienda en línea suma ventas. Algunos pedidos se pueden recoger en una tienda.", "Una rebaja ayuda a vender lo que queda, pero deja menos dinero por prenda si el costo es el mismo."],
      watch: ["Ventas en tiendas", "Mercancía sin vender", "Margen por prenda"],
      takeaway: "Kohl’s vive de vender mercancía. Las tiendas, la web y la tarjeta aportan al negocio.",
    },
    en: {
      title: "How does Kohl’s make money?",
      prompts: ["I’ll take this sweater!", "Does the card bring in money too?", "My order’s here!", "What if it goes on sale?"],
      captions: ["Kohl’s makes most of its money selling clothing, shoes, and home goods.", "Kohl’s also earns a share from its card program with Capital One.", "The online store adds sales. Some orders can be picked up in a store.", "A markdown helps clear unsold stock, but leaves less money per item if its cost stays the same."],
      watch: ["Store sales", "Unsold stock", "Margin per item"],
      takeaway: "Kohl’s makes its living selling goods. Stores, its website, and its card program all contribute.",
    },
  },
  "NYSE:NU": {
    source: "https://www.sec.gov/Archives/edgar/data/1691493/000129281426002166/nuform20f_2025.htm",
    es: {
      title: "¿Cómo gana dinero Nubank?",
      prompts: ["¡Mi banco cabe en el móvil!", "¿Qué gana Nu cuando pago?", "¿Y si pido un préstamo?", "¿Qué pasa si no pagan?"],
      captions: ["Nubank ofrece cuentas, tarjetas y préstamos desde una app, según el país.", "Cuando pagas con tarjeta, Nu puede recibir una parte del cargo que genera ese pago.", "Nu cobra intereses por sus préstamos. También le cuesta conseguir el dinero que presta.", "Si parte de los clientes deja de pagar, Nu puede perder dinero incluso cuando coloca más préstamos."],
      watch: ["Pagos con tarjeta", "Costo de financiarse", "Préstamos impagados"],
      takeaway: "Nubank genera ingresos con pagos y préstamos. Cuánto conserva depende de sus costos y de si le devuelven lo prestado.",
    },
    en: {
      title: "How does Nubank make money?",
      prompts: ["My bank fits in my pocket!", "What does Nu earn when I pay?", "What if I take out a loan?", "What if borrowers miss payments?"],
      captions: ["Nubank offers accounts, cards, and loans through an app. Products vary by country.", "When you pay by card, Nu can receive a share of the fee generated by the payment.", "Nu earns interest on its loans. It also pays to obtain the money it lends.", "If some customers stop repaying their loans, Nu can lose money even as it makes more loans."],
      watch: ["Card payments", "Funding costs", "Unpaid loans"],
      takeaway: "Nubank earns money from payments and lending. How much it keeps depends on costs and repayment.",
    },
  },
  "NASDAQ:AAPL": {
    source: "https://www.sec.gov/Archives/edgar/data/320193/000032019325000079/aapl-20250927.htm",
    es: {
      title: "¿Cómo gana dinero Apple?",
      prompts: ["¿Qué vende Apple?", "¡Me llevo el iPhone!", "¿También cobra después?", "¿De dónde viene el crecimiento?"],
      captions: ["Apple diseña y vende equipos como iPhone, Mac e iPad.", "La venta del equipo genera ingresos, sea en una tienda de Apple o a través de distribuidores.", "Después de la compra, iCloud, las suscripciones y otros servicios pueden seguir generando ingresos.", "El informe anual muestra por separado cuánto factura Apple con los equipos y con los servicios."],
      watch: ["Ventas de equipos", "Ingresos por servicios", "Margen de cada negocio"],
      takeaway: "Apple gana cuando vende el equipo y puede seguir ganando mientras lo usas.",
    },
    en: {
      title: "How does Apple make money?",
      prompts: ["What does Apple sell?", "I’ll take the iPhone!", "Does it earn money after the sale?", "Where is growth coming from?"],
      captions: ["Apple designs and sells devices like the iPhone, Mac, and iPad.", "The device sale brings in revenue through Apple’s stores or through resellers.", "After the purchase, iCloud, subscriptions, and other services can keep bringing in revenue.", "The annual report shows separately how much Apple earns in revenue from its devices and services."],
      watch: ["Device sales", "Services revenue", "Margin by business"],
      takeaway: "Apple makes money when it sells the device and can keep earning while you use it.",
    },
  },
  "NASDAQ:WMT": {
    source: "https://www.sec.gov/Archives/edgar/data/104169/000010416926000055/wmt-20260131.htm",
    es: {
      title: "¿Cómo gana dinero Walmart?",
      prompts: ["¿Qué vende Walmart?", "¿Y si pido desde el celular?", "¿Por qué pagar por entrar?", "¿Gana con algo más que productos?"],
      captions: [
        "Walmart vende alimentos y artículos para el hogar en tiendas grandes. Gana poco en cada producto, así que necesita vender mucho volumen.",
        "También vende por internet: el cliente pide en la app y recoge en la tienda o recibe el pedido en casa.",
        "Sam's Club es su club de compras al por mayor. Los socios pagan una cuota de membresía por comprar ahí.",
        "Walmart también cobra a marcas por publicidad en sus tiendas y su web, y a vendedores externos por usar su mercado en línea.",
      ],
      watch: ["Ventas en tiendas comparables", "Crecimiento del comercio en línea", "Publicidad y membresías"],
      takeaway: "Walmart gana vendiendo mucho con márgenes bajos. Membresías, publicidad y su mercado en línea suman ingresos a ese volumen.",
    },
    en: {
      title: "How does Walmart make money?",
      prompts: ["What does Walmart sell?", "What if I order on my phone?", "Why pay to get in?", "Does it earn from more than products?"],
      captions: [
        "Walmart sells groceries and household goods in large stores. It earns little on each item, so it needs high volume.",
        "It also sells online: customers order in the app and pick up at the store or get home delivery.",
        "Sam's Club is its warehouse club. Members pay a membership fee to shop there.",
        "Walmart also charges brands for advertising in its stores and website, and outside sellers for using its online marketplace.",
      ],
      watch: ["Comparable store sales", "E-commerce growth", "Advertising and memberships"],
      takeaway: "Walmart makes money by selling a lot at thin margins. Memberships, advertising and its marketplace add revenue on top of that volume.",
    },
  },
  "NASDAQ:MSFT": {
    source: "https://www.sec.gov/Archives/edgar/data/789019/000119312526323660/msft-20260630.htm",
    es: {
      title: "¿Cómo gana dinero Microsoft?",
      prompts: ["¿Qué uso de Microsoft en el trabajo?", "¿Qué es la nube?", "¿Y los videojuegos?", "¿Qué cambia con la IA?"],
      captions: [
        "Microsoft cobra a empresas y personas por programas de oficina, correo y videollamadas, casi siempre como suscripción mensual o anual.",
        "Con Azure alquila capacidad de cómputo y almacenamiento en sus centros de datos. El cliente paga según lo que consume.",
        "También vende Windows, computadoras Surface, consolas Xbox, videojuegos y publicidad en sus buscadores.",
        "Más uso de IA puede aumentar el consumo de su nube, pero exige gastar mucho en centros de datos antes de cobrar.",
      ],
      watch: ["Crecimiento de Azure", "Suscripciones de oficina", "Gasto en centros de datos"],
      takeaway: "Microsoft gana sobre todo con suscripciones y con el alquiler de su nube. La IA puede sumar consumo a cambio de inversiones grandes.",
    },
    en: {
      title: "How does Microsoft make money?",
      prompts: ["What Microsoft do I use at work?", "What is the cloud?", "What about video games?", "What changes with AI?"],
      captions: [
        "Microsoft charges businesses and people for office software, email and video calls, usually as a monthly or annual subscription.",
        "Through Azure it rents computing and storage in its data centers. Customers pay for what they use.",
        "It also sells Windows, Surface computers, Xbox consoles, video games and search advertising.",
        "More AI use can increase cloud consumption, but it requires heavy spending on data centers before revenue arrives.",
      ],
      watch: ["Azure growth", "Office subscriptions", "Data center spending"],
      takeaway: "Microsoft earns mainly from subscriptions and renting out its cloud. AI can add usage in exchange for large investments.",
    },
  },
  "NYSE:TT": {
    source: "https://www.sec.gov/Archives/edgar/data/1466258/000162828026005731/tt-20251231.htm",
    es: {
      title: "¿Cómo gana dinero Trane Technologies?",
      prompts: ["¿Qué hay en este techo?", "¿Por qué este camión va frío?", "¿Gana después de instalar?", "¿Qué impulsa los pedidos?"],
      captions: [
        "Trane Technologies fabrica equipos de calefacción, ventilación y aire acondicionado para edificios, fábricas, centros de datos y hogares, con la marca Trane.",
        "Con la marca Thermo King vende equipos que mantienen fríos los camiones y contenedores que transportan alimentos y medicinas.",
        "Después de la venta cobra por mantenimiento, repuestos, controles y alquiler de equipos. Esos ingresos tienden a repetirse.",
        "Edificios que quieren gastar menos energía y nuevos centros de datos pueden pedir más equipos. La construcción y el transporte también cambian con la economía.",
      ],
      watch: ["Pedidos y cartera pendiente", "Ingresos por servicios", "Demanda de centros de datos"],
      takeaway: "Trane Technologies vende equipos para controlar la temperatura y sigue cobrando por mantenerlos funcionando.",
    },
    en: {
      title: "How does Trane Technologies make money?",
      prompts: ["What’s on this roof?", "Why is this truck cold?", "Does it earn after installation?", "What drives orders?"],
      captions: [
        "Trane Technologies makes heating, ventilation and air conditioning equipment for buildings, factories, data centers and homes under the Trane brand.",
        "Under the Thermo King brand it sells units that keep trucks and containers cold while they carry food and medicine.",
        "After the sale it charges for maintenance, parts, controls and equipment rental. That revenue tends to repeat.",
        "Buildings that want to use less energy and new data centers can order more equipment. Construction and freight also move with the economy.",
      ],
      watch: ["Orders and backlog", "Services revenue", "Data center demand"],
      takeaway: "Trane Technologies sells equipment that controls temperature and keeps earning by keeping it running.",
    },
  },
  "NASDAQ:AMZN": {
    source: "https://www.sec.gov/Archives/edgar/data/1018724/000101872426000004/amzn-20251231.htm",
    es: {
      title: "¿Cómo gana dinero Amazon?",
      prompts: ["¡Llegó mi pedido!", "¿Y si el vendedor no es Amazon?", "¿Qué es AWS?", "¿Qué más cobra?"],
      captions: [
        "Amazon vende productos en su tienda en línea y los entrega a domicilio en Norteamérica y otros países.",
        "Muchos productos son de vendedores externos. Amazon les cobra comisiones y por guardar y enviar sus pedidos.",
        "AWS alquila servidores, almacenamiento y herramientas de IA a empresas. El cliente paga según lo que consume.",
        "También cobra por publicidad dentro de su tienda y por suscripciones como Prime, que incluye envíos y video.",
      ],
      watch: ["Crecimiento de AWS", "Ingresos por publicidad", "Costo de entregas"],
      takeaway: "Amazon gana con su tienda, con lo que cobra a otros vendedores, con su nube AWS y con publicidad.",
    },
    en: {
      title: "How does Amazon make money?",
      prompts: ["My order arrived!", "What if the seller isn’t Amazon?", "What is AWS?", "What else does it charge for?"],
      captions: [
        "Amazon sells products in its online store and delivers them to homes in North America and other countries.",
        "Many products come from outside sellers. Amazon charges them fees and for storing and shipping their orders.",
        "AWS rents servers, storage and AI tools to businesses. Customers pay for what they use.",
        "It also charges for advertising inside its store and for subscriptions such as Prime, which includes shipping and video.",
      ],
      watch: ["AWS growth", "Advertising revenue", "Delivery costs"],
      takeaway: "Amazon earns from its store, from fees it charges other sellers, from its AWS cloud and from advertising.",
    },
  },
  "NASDAQ:GOOGL": {
    source: "https://www.sec.gov/Archives/edgar/data/1652044/000165204426000018/goog-20251231.htm",
    es: {
      title: "¿Cómo gana dinero Alphabet (Google)?",
      prompts: ["¿Quién paga mi búsqueda?", "¿Y los videos que veo?", "¿Qué alquila Google Cloud?", "¿Qué puede cambiar?"],
      captions: [
        "Buscar en Google es gratis. Los anunciantes pagan para aparecer en los resultados cuando alguien busca lo que venden.",
        "YouTube muestra anuncios en los videos y cobra suscripciones sin anuncios. También vende aplicaciones, suscripciones y equipos.",
        "Google Cloud alquila servidores, herramientas de IA y aplicaciones de trabajo a empresas, por consumo o por suscripción.",
        "Si las personas buscan respuestas en asistentes de IA de otras empresas, podría cambiar dónde se gasta la publicidad.",
      ],
      watch: ["Ingresos por publicidad", "Crecimiento de Google Cloud", "Competencia en IA"],
      takeaway: "Alphabet gana sobre todo con publicidad en Google y YouTube. Google Cloud es su segundo negocio.",
    },
    en: {
      title: "How does Alphabet (Google) make money?",
      prompts: ["Who pays for my search?", "What about the videos I watch?", "What does Google Cloud rent?", "What could change?"],
      captions: [
        "Searching on Google is free. Advertisers pay to appear in results when someone looks for what they sell.",
        "YouTube shows ads in videos and charges for ad-free subscriptions. Google also sells apps, subscriptions and devices.",
        "Google Cloud rents servers, AI tools and work apps to businesses, by usage or by subscription.",
        "If people look for answers in other companies’ AI assistants, where advertising money goes could change.",
      ],
      watch: ["Advertising revenue", "Google Cloud growth", "AI competition"],
      takeaway: "Alphabet earns mostly from advertising on Google and YouTube. Google Cloud is its second business.",
    },
  },
  "AMEX:SPY": {
    source: "https://www.ssga.com/us/en/intermediary/etfs/spdr-s-p-500-etf-trust-spy",
    es: {
      title: "¿Qué hay dentro de SPY?",
      prompts: ["¿Qué intenta seguir SPY?", "¿Qué hay en la canasta?", "¿Por qué cambia su precio?", "¿Cuánto cuesta el fondo?"],
      captions: ["SPY es un fondo que cotiza en bolsa y busca seguir al índice S&P 500.", "Cada unidad da acceso a una cartera de grandes empresas de Estados Unidos. Las de mayor peso tienen más influencia.", "Su precio cambia en bolsa y puede diferir del valor por unidad de los activos que contiene.", "El fondo cobra gastos. Su ficha oficial muestra cuánto cobra y qué tan de cerca sigue al índice."],
      watch: ["Empresas con mayor peso", "Gastos del fondo", "Diferencia frente al índice"],
      takeaway: "SPY reúne muchas empresas en una sola unidad. Su resultado depende de la cartera y de sus gastos.",
    },
    en: {
      title: "What’s inside SPY?",
      prompts: ["What does SPY track?", "What’s in the basket?", "Why does the price move?", "What does the fund cost?"],
      captions: ["SPY is an exchange-traded fund that aims to track the S&P 500 index.", "Each unit gives exposure to a basket of large US companies. The ones with the biggest weights have the most influence.", "Its market price changes and can differ from the per-unit value of the assets it holds.", "The fund charges expenses. Its official fact sheet shows the cost and how closely it tracks the index."],
      watch: ["Largest holdings", "Fund expenses", "Difference from the index"],
      takeaway: "SPY puts many companies into one unit. Its results depend on its holdings and expenses.",
    },
  },
};

export function companyStoryFor(symbol: string) {
  return Object.hasOwn(stories, symbol) ? stories[symbol] : undefined;
}
