// Visual Stories de los índices: cuatro viñetas por índice, en español e inglés.
// Cada historia enlaza a la página oficial de quien calcula el índice (la misma de su ficha).
// Los ETF se nombran como ejemplos para entender cómo se sigue un índice, no como recomendación.
type Four = readonly [string, string, string, string];
type Copy = { title: string; prompts: Four; captions: Four; watch: readonly [string, string, string]; takeaway: string };
export type IndexStoryData = { id: string; name: string; source: string; es: Copy; en: Copy };

export const indexStories: IndexStoryData[] = [
  {
    id: "spx", name: "S&P 500", source: "https://www.spglobal.com/spdji/en/indices/equity/sp-500/",
    es: {
      title: "¿Qué hay dentro del S&P 500?",
      prompts: ["¿Cuántas empresas caben aquí?", "¿Pesan todas lo mismo?", "¿De qué sectores son?", "¿Y si lo quiero en una sola canasta?"],
      captions: [
        "Reúne unas 500 de las empresas más grandes que cotizan en Estados Unidos. Un comité de S&P Dow Jones Indices decide quién entra y quién sale.",
        "No. Cada empresa pesa según su tamaño en bolsa (capitalización). Por eso unas pocas gigantes mueven buena parte del índice.",
        "Tiene empresas de los 11 sectores: tecnología, salud, bancos, consumo, energía y más. La tecnología es hoy el sector que más pesa.",
        "Hay fondos y ETF que copian el índice, como SPY, IVV o VOO. Con uno solo tienes un pedazo de las 500 a la vez.",
      ],
      watch: ["Cuánto pesan las 10 más grandes", "El peso de cada sector", "El costo anual (TER) del fondo que lo copia"],
      takeaway: "El S&P 500 es la foto de las grandes empresas de EE. UU.; por su peso, muchos lo usan como «el mercado».",
    },
    en: {
      title: "What's inside the S&P 500?",
      prompts: ["How many companies fit here?", "Do they all weigh the same?", "Which sectors are they in?", "What if I want it in one basket?"],
      captions: [
        "It brings together about 500 of the largest companies listed in the US. A committee at S&P Dow Jones Indices decides who joins and who leaves.",
        "No. Each company weighs by its stock market size (market cap). That's why a few giants move a big share of the index.",
        "It holds companies from all 11 sectors: tech, health care, banks, consumer, energy and more. Tech is the heaviest sector today.",
        "Funds and ETFs copy the index, such as SPY, IVV or VOO. With just one you own a slice of all 500 at once.",
      ],
      watch: ["How much the top 10 weigh", "Each sector's weight", "The yearly cost (TER) of the fund that copies it"],
      takeaway: "The S&P 500 is a snapshot of large US companies; given its weight, many use it as “the market”.",
    },
  },
  {
    id: "dji", name: "Dow Jones", source: "https://www.spglobal.com/spdji/en/indices/equity/dow-jones-industrial-average/",
    es: {
      title: "¿Por qué el Dow Jones es tan distinto?",
      prompts: ["¿Solo 30 empresas?", "¿Gana la que tiene el precio más alto?", "¿Desde cuándo existe?", "¿30 bastan para ver el mercado?"],
      captions: [
        "Agrupa 30 empresas emblemáticas de Estados Unidos, elegidas por un comité. Es uno de los índices más antiguos que siguen vivos.",
        "Sí: pondera por precio de la acción, no por tamaño. Una acción de precio alto mueve más el índice aunque la empresa sea más pequeña.",
        "Nació en 1896 con 12 empresas, casi todas industriales. Hoy incluye tecnología, bancos, salud y consumo.",
        "Da una buena pista del ánimo del mercado, pero con 30 empresas se ve menos que con las 500 del S&P 500. Hay ETF que lo copian, como DIA.",
      ],
      watch: ["Las acciones de precio más alto", "Cambios en la lista de 30", "Diferencias frente al S&P 500"],
      takeaway: "El Dow es historia viva: 30 nombres pesados por su precio. Útil como termómetro, pero no es todo el mercado.",
    },
    en: {
      title: "Why is the Dow Jones so different?",
      prompts: ["Only 30 companies?", "Does the highest price win?", "How long has it existed?", "Are 30 enough to see the market?"],
      captions: [
        "It groups 30 iconic US companies picked by a committee. It's one of the oldest indices still running.",
        "Yes: it weighs by share price, not size. A high-priced stock moves the index more even if the company is smaller.",
        "It was born in 1896 with 12 companies, almost all industrial. Today it includes tech, banks, health care and consumer names.",
        "It's a good hint of market mood, but 30 companies show less than the S&P 500's 500. ETFs copy it, such as DIA.",
      ],
      watch: ["The highest-priced stocks", "Changes to the list of 30", "Differences versus the S&P 500"],
      takeaway: "The Dow is living history: 30 names weighted by price. A useful thermometer, but not the whole market.",
    },
  },
  {
    id: "ndx", name: "Nasdaq 100", source: "https://indexes.nasdaqomx.com/Index/Overview/NDX",
    es: {
      title: "¿Qué es el Nasdaq 100?",
      prompts: ["¿Todo esto es tecnología?", "¿Por qué el banco no entra?", "¿Por qué sube y baja tanto?", "¿Cómo lo sigo?"],
      captions: [
        "Reúne las 100 empresas no financieras más grandes de la bolsa Nasdaq. La tecnología pesa mucho, pero también hay consumo, salud e industria.",
        "Por regla, las empresas financieras no entran. Por eso el índice se inclina todavía más hacia la tecnología y el crecimiento.",
        "Las empresas de crecimiento se mueven mucho con las tasas de interés y las expectativas. Suele subir más en las buenas y caer más en las malas.",
        "ETF como QQQ copian el Nasdaq 100. Si ya tienes el S&P 500, ojo: muchas de sus empresas grandes se repiten en los dos.",
      ],
      watch: ["El peso de las 10 más grandes", "Las tasas de interés", "Cuánto se repite con el S&P 500"],
      takeaway: "El Nasdaq 100 es la cara de crecimiento del mercado: más subida posible, más sacudones.",
    },
    en: {
      title: "What is the Nasdaq 100?",
      prompts: ["Is all of this tech?", "Why isn't the bank allowed in?", "Why does it swing so much?", "How do I follow it?"],
      captions: [
        "It brings together the 100 largest non-financial companies on the Nasdaq exchange. Tech weighs a lot, but there's also consumer, health care and industry.",
        "By rule, financial companies are left out. That tilts the index even more toward tech and growth.",
        "Growth companies move a lot with interest rates and expectations. It tends to rise more in good times and fall more in bad ones.",
        "ETFs such as QQQ copy the Nasdaq 100. If you already hold the S&P 500, note that many of its large companies appear in both.",
      ],
      watch: ["The top 10's weight", "Interest rates", "How much it overlaps the S&P 500"],
      takeaway: "The Nasdaq 100 is the market's growth face: more possible upside, bigger jolts.",
    },
  },
  {
    id: "ndq", name: "Nasdaq Composite", source: "https://indexes.nasdaqomx.com/Index/Overview/COMP",
    es: {
      title: "¿Qué mide el Nasdaq Composite?",
      prompts: ["¿Todas las empresas del Nasdaq?", "¿Por qué unas pesan tanto?", "¿Y las pequeñas qué?", "¿Composite o Nasdaq 100?"],
      captions: [
        "Incluye casi todas las acciones que cotizan en la bolsa Nasdaq: más de 3.000 empresas. Existe desde 1971.",
        "Pondera por tamaño, así que las gigantes tecnológicas mandan, aunque haya miles de empresas más.",
        "También entran empresas pequeñas y nuevas. Le dan variedad, pero cada una pesa muy poco en el total.",
        "Las noticias suelen citar el Composite; los fondos suelen copiar el Nasdaq 100 (por ejemplo, QQQ). Composite tiene ETF como ONEQ.",
      ],
      watch: ["El peso de las gigantes", "Salidas a bolsa nuevas", "La diferencia con el Nasdaq 100"],
      takeaway: "El Composite es la bolsa Nasdaq entera en un número; el Nasdaq 100 es su versión de las 100 grandes.",
    },
    en: {
      title: "What does the Nasdaq Composite measure?",
      prompts: ["Every Nasdaq company?", "Why do some weigh so much?", "What about the small ones?", "Composite or Nasdaq 100?"],
      captions: [
        "It includes almost every stock listed on the Nasdaq exchange: more than 3,000 companies. It has existed since 1971.",
        "It weighs by size, so the tech giants rule even though there are thousands of other companies.",
        "Small and new companies are in too. They add variety, but each weighs very little in the total.",
        "The news usually quotes the Composite; funds usually copy the Nasdaq 100 (for example, QQQ). The Composite has ETFs such as ONEQ.",
      ],
      watch: ["The giants' weight", "New listings", "The gap with the Nasdaq 100"],
      takeaway: "The Composite is the whole Nasdaq exchange in one number; the Nasdaq 100 is its top-100 version.",
    },
  },
  {
    id: "rut", name: "Russell 2000", source: "https://www.lseg.com/en/ftse-russell/indices/russell-us",
    es: {
      title: "¿Qué es el Russell 2000?",
      prompts: ["¿Empresas de pueblo?", "¿Qué tan pequeñas son?", "¿Por qué les afectan las tasas?", "¿Cómo las junto?"],
      captions: [
        "Reúne unas 2.000 empresas pequeñas de Estados Unidos. Lo calcula FTSE Russell desde 1984.",
        "Son las más pequeñas dentro de las 3.000 más grandes del país. Pequeñas para la bolsa, pero muchas son negocios grandes en su región.",
        "Suelen depender más de préstamos y de la economía local. Cuando suben las tasas de interés, muchas lo sienten antes que las gigantes.",
        "ETF como IWM copian el índice. Sirve para ver cómo van las empresas que no salen en los titulares.",
      ],
      watch: ["Las tasas de interés", "La economía de EE. UU.", "Cuántas empresas dan pérdidas"],
      takeaway: "El Russell 2000 es el pulso de las empresas pequeñas de EE. UU.: más sensibles a la economía y al crédito.",
    },
    en: {
      title: "What is the Russell 2000?",
      prompts: ["Small-town companies?", "How small are they?", "Why do rates hit them?", "How do I bundle them?"],
      captions: [
        "It brings together about 2,000 small US companies. FTSE Russell has calculated it since 1984.",
        "They are the smallest within the country's 3,000 largest. Small for the stock market, though many are big businesses in their region.",
        "They tend to rely more on loans and the local economy. When interest rates rise, many feel it before the giants do.",
        "ETFs such as IWM copy the index. It shows how the companies outside the headlines are doing.",
      ],
      watch: ["Interest rates", "The US economy", "How many companies lose money"],
      takeaway: "The Russell 2000 is the pulse of small US companies: more sensitive to the economy and credit.",
    },
  },
  {
    id: "sx5e", name: "Euro Stoxx 50", source: "https://www.stoxx.com/index/sx5e/",
    es: {
      title: "¿Qué es el Euro Stoxx 50?",
      prompts: ["¿Europa en un tren?", "¿Solo 50 empresas?", "¿Qué tiene que ver el euro?", "¿Cómo la sigo?"],
      captions: [
        "Reúne a las 50 empresas más grandes de los países que usan el euro: Francia, Alemania, Países Bajos, España, Italia y otros.",
        "Sí, 50 líderes de sus sectores. Pesan por tamaño, con un tope para que ninguna domine demasiado. Lo calcula STOXX desde 1998.",
        "Todo se mide en euros. Las decisiones del Banco Central Europeo sobre tasas y el valor del euro mueven a estas empresas.",
        "ETF como FEZ o los fondos UCITS sobre el índice lo copian. Es una forma de tener grandes empresas europeas en un solo paso.",
      ],
      watch: ["Las tasas del Banco Central Europeo", "El valor del euro", "El peso de cada país"],
      takeaway: "El Euro Stoxx 50 es la vitrina de las grandes empresas de la zona euro.",
    },
    en: {
      title: "What is the Euro Stoxx 50?",
      prompts: ["Europe on a train?", "Only 50 companies?", "What does the euro have to do with it?", "How do I follow it?"],
      captions: [
        "It brings together the 50 largest companies in the countries that use the euro: France, Germany, the Netherlands, Spain, Italy and others.",
        "Yes, 50 leaders in their sectors. They weigh by size, with a cap so none dominates too much. STOXX has calculated it since 1998.",
        "Everything is measured in euros. European Central Bank rate decisions and the euro's value move these companies.",
        "ETFs such as FEZ or UCITS funds on the index copy it. It's a way to hold large European companies in one step.",
      ],
      watch: ["European Central Bank rates", "The euro's value", "Each country's weight"],
      takeaway: "The Euro Stoxx 50 is the showcase of the euro area's large companies.",
    },
  },
  {
    id: "dax", name: "DAX 40", source: "https://www.stoxx.com/index/dax/",
    es: {
      title: "¿Qué es el DAX?",
      prompts: ["¿Qué se fabrica en Alemania?", "¿Carros y máquinas?", "¿Por qué miran los puertos?", "¿Cómo lo sigo?"],
      captions: [
        "Reúne a las 40 empresas más grandes de la bolsa de Fráncfort. Pasó de 30 a 40 empresas en 2021.",
        "Pesan mucho la industria, los carros, la química, los seguros y el software. Muchas venden la mayor parte fuera de Alemania.",
        "Como exporta tanto, el DAX se mueve con el comercio mundial, los aranceles y la demanda de China y EE. UU.",
        "Ojo: el DAX suma los dividendos al índice, a diferencia de la mayoría. ETF como el iShares Core DAX lo copian.",
      ],
      watch: ["Las exportaciones y los aranceles", "La industria alemana", "Que el DAX ya incluye dividendos"],
      takeaway: "El DAX es la potencia exportadora de Alemania en un número, y ya incluye los dividendos.",
    },
    en: {
      title: "What is the DAX?",
      prompts: ["What does Germany make?", "Cars and machines?", "Why watch the ports?", "How do I follow it?"],
      captions: [
        "It brings together the 40 largest companies on the Frankfurt exchange. It went from 30 to 40 companies in 2021.",
        "Industry, cars, chemicals, insurance and software weigh heavily. Many sell most of their output outside Germany.",
        "Because it exports so much, the DAX moves with world trade, tariffs and demand from China and the US.",
        "Note: the DAX adds dividends into the index, unlike most. ETFs such as the iShares Core DAX copy it.",
      ],
      watch: ["Exports and tariffs", "German industry", "That the DAX already includes dividends"],
      takeaway: "The DAX is Germany's export power in one number, and it already includes dividends.",
    },
  },
  {
    id: "ftse", name: "FTSE 100", source: "https://www.lseg.com/en/ftse-russell/indices/uk",
    es: {
      title: "¿Qué es el FTSE 100?",
      prompts: ["¿La bolsa de Londres?", "¿Petróleo, minas y bancos?", "¿Por qué hablan del mundo?", "¿Cómo lo sigo?"],
      captions: [
        "Reúne a las 100 empresas más valiosas de la bolsa de Londres. Lo calcula FTSE Russell desde 1984.",
        "Pesan mucho la energía, la minería, las farmacéuticas, los bancos y el consumo básico. Poca tecnología.",
        "La mayoría de sus ingresos viene de fuera del Reino Unido. Por eso, cuando la libra se debilita, muchas ganan más al convertir.",
        "ETF como el iShares Core FTSE 100 lo copian. Suele pagar dividendos altos frente a otros índices.",
      ],
      watch: ["El precio del petróleo y los metales", "El valor de la libra", "Los dividendos"],
      takeaway: "El FTSE 100 cotiza en Londres, pero gana su dinero en todo el mundo.",
    },
    en: {
      title: "What is the FTSE 100?",
      prompts: ["The London exchange?", "Oil, mines and banks?", "Why talk about the world?", "How do I follow it?"],
      captions: [
        "It brings together the 100 most valuable companies on the London exchange. FTSE Russell has calculated it since 1984.",
        "Energy, mining, pharma, banks and consumer staples weigh heavily. Little tech.",
        "Most of its revenue comes from outside the UK. So when the pound weakens, many earn more once converted.",
        "ETFs such as the iShares Core FTSE 100 copy it. It tends to pay high dividends compared with other indices.",
      ],
      watch: ["Oil and metal prices", "The pound's value", "Dividends"],
      takeaway: "The FTSE 100 trades in London but earns its money around the world.",
    },
  },
  {
    id: "cac", name: "CAC 40", source: "https://live.euronext.com/en/product/indices/FR0003500008-XPAR",
    es: {
      title: "¿Qué es el CAC 40?",
      prompts: ["¿Lujo en París?", "¿También aviones?", "¿Quién compra tanto lujo?", "¿Cómo lo sigo?"],
      captions: [
        "Reúne 40 grandes empresas de la bolsa de París. Lo calcula Euronext desde 1987.",
        "Además del lujo, pesan la aeronáutica, la energía, los bancos, la belleza y la industria.",
        "Buena parte del lujo se vende a turistas y clientes de Asia y EE. UU. Si ellos gastan menos, el índice lo nota.",
        "Fondos como el Amundi CAC 40 UCITS lo copian. Es una ventana a las grandes marcas francesas.",
      ],
      watch: ["La demanda de lujo en Asia", "El turismo", "La aeronáutica"],
      takeaway: "El CAC 40 depende mucho del lujo y de clientes de todo el mundo.",
    },
    en: {
      title: "What is the CAC 40?",
      prompts: ["Luxury in Paris?", "Planes too?", "Who buys so much luxury?", "How do I follow it?"],
      captions: [
        "It brings together 40 large companies on the Paris exchange. Euronext has calculated it since 1987.",
        "Besides luxury, aerospace, energy, banks, beauty and industry weigh heavily.",
        "Much of the luxury is sold to tourists and customers from Asia and the US. If they spend less, the index feels it.",
        "Funds such as the Amundi CAC 40 UCITS copy it. It's a window onto France's large brands.",
      ],
      watch: ["Luxury demand in Asia", "Tourism", "Aerospace"],
      takeaway: "The CAC 40 leans heavily on luxury and on customers around the world.",
    },
  },
  {
    id: "ibex", name: "IBEX 35", source: "https://www.bolsasymercados.es/bme-exchange/es/Indices/Ibex",
    es: {
      title: "¿Qué es el IBEX 35?",
      prompts: ["¿Muchos bancos?", "¿Viento y sol?", "¿El turismo cuenta?", "¿Cómo lo sigo?"],
      captions: [
        "Reúne las 35 empresas más negociadas de la bolsa española. Lo calcula BME desde 1992.",
        "Pesan mucho los bancos y las eléctricas, incluidas las de energía renovable.",
        "El turismo, la construcción y las telecomunicaciones también cuentan. Varias empresas tienen negocios grandes en América Latina.",
        "Fondos como el Amundi IBEX 35 UCITS lo copian. Por sus bancos, se mueve mucho con las tasas de interés.",
      ],
      watch: ["Las tasas de interés y los bancos", "La energía", "Los negocios en América Latina"],
      takeaway: "El IBEX 35 es banca, energía y turismo, con un pie en América Latina.",
    },
    en: {
      title: "What is the IBEX 35?",
      prompts: ["Lots of banks?", "Wind and sun?", "Does tourism count?", "How do I follow it?"],
      captions: [
        "It brings together the 35 most traded companies on the Spanish exchange. BME has calculated it since 1992.",
        "Banks and utilities weigh heavily, including renewable energy companies.",
        "Tourism, construction and telecoms count too. Several companies have big businesses in Latin America.",
        "Funds such as the Amundi IBEX 35 UCITS copy it. Because of its banks, it moves a lot with interest rates.",
      ],
      watch: ["Interest rates and banks", "Energy", "Business in Latin America"],
      takeaway: "The IBEX 35 is banking, energy and tourism, with one foot in Latin America.",
    },
  },
  {
    id: "nky", name: "Nikkei 225", source: "https://indexes.nikkei.co.jp/en/nkave/index/profile?idx=nk225",
    es: {
      title: "¿Qué es el Nikkei 225?",
      prompts: ["¿Robots y carros?", "¿Otra vez el precio manda?", "¿Qué pasa con el yen?", "¿Cómo lo sigo?"],
      captions: [
        "Reúne 225 empresas grandes de la bolsa de Tokio. Lo calcula Nikkei desde 1950.",
        "Igual que el Dow, pondera por precio de la acción: unas pocas acciones de precio alto pesan mucho.",
        "Muchas empresas exportan. Cuando el yen se debilita, sus ventas fuera de Japón valen más yenes, y eso suele ayudar al índice.",
        "Hay ETF en Tokio que lo copian, como el NEXT FUNDS Nikkei 225 (1321). Hay otro índice japonés, el TOPIX, que pondera por tamaño.",
      ],
      watch: ["El valor del yen", "Las exportaciones", "Las acciones de precio más alto"],
      takeaway: "El Nikkei es Japón exportador, ponderado por precio y muy atento al yen.",
    },
    en: {
      title: "What is the Nikkei 225?",
      prompts: ["Robots and cars?", "Price rules again?", "What about the yen?", "How do I follow it?"],
      captions: [
        "It brings together 225 large companies on the Tokyo exchange. Nikkei has calculated it since 1950.",
        "Like the Dow, it weighs by share price: a few high-priced stocks weigh a lot.",
        "Many companies export. When the yen weakens, their overseas sales are worth more yen, which tends to help the index.",
        "Tokyo ETFs copy it, such as NEXT FUNDS Nikkei 225 (1321). Another Japanese index, the TOPIX, weighs by size.",
      ],
      watch: ["The yen's value", "Exports", "The highest-priced stocks"],
      takeaway: "The Nikkei is exporting Japan, weighted by price and closely tied to the yen.",
    },
  },
  {
    id: "hsi", name: "Hang Seng", source: "https://www.hsi.com.hk/eng/indexes/all-indexes/hsi",
    es: {
      title: "¿Qué es el Hang Seng?",
      prompts: ["¿La bahía de Hong Kong?", "¿Apps y bancos?", "¿Qué tiene que ver China?", "¿Cómo lo sigo?"],
      captions: [
        "Reúne las empresas más grandes que cotizan en Hong Kong. Lo calcula Hang Seng Indexes desde 1969.",
        "Pesan mucho las empresas de internet, los bancos, los seguros y las inmobiliarias. Ninguna puede pasar de un tope de peso.",
        "Muchas empresas hacen su negocio en China continental. Las noticias y reglas de China mueven mucho el índice.",
        "El Tracker Fund of Hong Kong (2800) lo copia. Suele moverse distinto a las bolsas de EE. UU.",
      ],
      watch: ["La economía de China", "Las reglas para empresas de internet", "Las tasas de interés"],
      takeaway: "El Hang Seng es la puerta de entrada a muchas empresas chinas.",
    },
    en: {
      title: "What is the Hang Seng?",
      prompts: ["Hong Kong's harbor?", "Apps and banks?", "What does China have to do with it?", "How do I follow it?"],
      captions: [
        "It brings together the largest companies listed in Hong Kong. Hang Seng Indexes has calculated it since 1969.",
        "Internet companies, banks, insurers and property firms weigh heavily. None can exceed a weight cap.",
        "Many companies do their business in mainland China. News and rules from China move the index a lot.",
        "The Tracker Fund of Hong Kong (2800) copies it. It tends to move differently from US markets.",
      ],
      watch: ["China's economy", "Rules for internet companies", "Interest rates"],
      takeaway: "The Hang Seng is the gateway to many Chinese companies.",
    },
  },
  {
    id: "sse", name: "SSE Composite", source: "https://english.sse.com.cn/markets/indices/overview/",
    es: {
      title: "¿Qué es el índice de Shanghái?",
      prompts: ["¿Cuántas empresas hay aquí?", "¿Quiénes son las gigantes?", "¿Quién compra estas acciones?", "¿Cómo lo miro con cuidado?"],
      captions: [
        "El SSE Composite incluye todas las acciones de la bolsa de Shanghái: más de 2.000 empresas. Existe desde 1991.",
        "Pesan mucho los grandes bancos, la energía y otras empresas en las que el Estado es dueño o socio importante.",
        "Muchos inversionistas son personas comunes que compran por el celular. Eso puede hacer el mercado más nervioso.",
        "Para un extranjero no es fácil invertir directo. Muchos fondos siguen otros índices de China; antes de elegir, revisa qué contiene cada uno.",
      ],
      watch: ["Las decisiones del gobierno chino", "El crédito en China", "El acceso para extranjeros"],
      takeaway: "El SSE Composite muestra la bolsa de China continental, con mucho peso del Estado.",
    },
    en: {
      title: "What is the Shanghai index?",
      prompts: ["How many companies are here?", "Who are the giants?", "Who buys these shares?", "How do I read it carefully?"],
      captions: [
        "The SSE Composite includes every stock on the Shanghai exchange: more than 2,000 companies. It has existed since 1991.",
        "Big banks, energy and other companies where the state is an owner or major partner weigh heavily.",
        "Many investors are ordinary people buying on their phones. That can make the market jumpier.",
        "Investing directly isn't easy for foreigners. Many funds follow other China indices; before choosing, check what each one holds.",
      ],
      watch: ["Chinese government decisions", "Credit in China", "Access for foreigners"],
      takeaway: "The SSE Composite shows mainland China's market, with heavy state weight.",
    },
  },
  {
    id: "nifty", name: "Nifty 50", source: "https://www.niftyindices.com/indices/equity/broad-based-indices/nifty--50",
    es: {
      title: "¿Qué es el Nifty 50?",
      prompts: ["¿Qué empresas tiene India?", "¿Por qué tanto software?", "¿Qué pasa con la rupia?", "¿Cómo lo sigo?"],
      captions: [
        "Reúne 50 empresas grandes de la Bolsa Nacional de India (NSE). Existe desde 1996.",
        "Pesan los bancos, el software, la energía, el consumo y los carros. India tiene una población joven y muchos ingenieros.",
        "Para un inversionista de fuera, la rupia importa: si se debilita frente al dólar, la ganancia en dólares se achica.",
        "En India hay ETF como Nippon India Nifty BeES; fuera, hay fondos sobre índices de India. El Nifty y el Sensex suelen moverse parecido.",
      ],
      watch: ["El crecimiento de India", "El valor de la rupia", "Lo caras que están las acciones"],
      takeaway: "El Nifty 50 es la vitrina de las grandes empresas de India, una economía joven.",
    },
    en: {
      title: "What is the Nifty 50?",
      prompts: ["Which companies does India have?", "Why so much software?", "What about the rupee?", "How do I follow it?"],
      captions: [
        "It brings together 50 large companies on India's National Stock Exchange (NSE). It has existed since 1996.",
        "Banks, software, energy, consumer and carmakers weigh in. India has a young population and many engineers.",
        "For a foreign investor the rupee matters: if it weakens against the dollar, the gain in dollars shrinks.",
        "In India there are ETFs such as Nippon India Nifty BeES; abroad, funds track India indices. The Nifty and the Sensex tend to move alike.",
      ],
      watch: ["India's growth", "The rupee's value", "How expensive the shares are"],
      takeaway: "The Nifty 50 is the showcase of India's large companies, in a young economy.",
    },
  },
  {
    id: "sensex", name: "BSE Sensex", source: "https://www.bseindia.com/sensex/code/16/",
    es: {
      title: "¿Qué es el Sensex?",
      prompts: ["¿La bolsa más antigua de Asia?", "¿30 o 50 empresas?", "¿Desde cuándo se mide?", "¿Cuál miro?"],
      captions: [
        "El Sensex reúne 30 empresas grandes de la Bolsa de Bombay (BSE), fundada en 1875.",
        "El Sensex tiene 30 empresas; el Nifty 50 tiene 50 de otra bolsa. Comparten muchas de las más grandes.",
        "Se calcula desde 1986. Es el índice de India con la historia más larga.",
        "Para seguir a India, cualquiera de los dos da una buena idea. Revisa qué índice copia el fondo y en qué moneda cotiza.",
      ],
      watch: ["Las empresas que comparte con el Nifty", "El valor de la rupia", "La economía de India"],
      takeaway: "El Sensex y el Nifty son dos termómetros de la misma economía.",
    },
    en: {
      title: "What is the Sensex?",
      prompts: ["Asia's oldest exchange?", "30 or 50 companies?", "Since when is it measured?", "Which one do I watch?"],
      captions: [
        "The Sensex brings together 30 large companies on the Bombay Stock Exchange (BSE), founded in 1875.",
        "The Sensex has 30 companies; the Nifty 50 has 50 from another exchange. They share many of the largest.",
        "It has been calculated since 1986. It's India's index with the longest history.",
        "To follow India, either one gives a good idea. Check which index the fund copies and which currency it trades in.",
      ],
      watch: ["Companies shared with the Nifty", "The rupee's value", "India's economy"],
      takeaway: "The Sensex and the Nifty are two thermometers of the same economy.",
    },
  },
  {
    id: "msci", name: "MSCI World", source: "https://www.msci.com/indexes/index/990100",
    es: {
      title: "¿Qué es el MSCI World?",
      prompts: ["¿El mundo en un índice?", "¿Por qué pesa tanto EE. UU.?", "¿Y las monedas?", "¿Una sola canasta?"],
      captions: [
        "Reúne unas 1.300 empresas grandes y medianas de 23 países desarrollados. Lo calcula MSCI desde 1969.",
        "Pondera por tamaño, y como las empresas de EE. UU. son las más grandes, pesan cerca del 70 %.",
        "Mezcla empresas en dólares, euros, yenes, libras y más. El índice se publica en dólares, así que las monedas también lo mueven.",
        "ETF como URTH o los UCITS sobre el MSCI World lo copian. Ojo: no incluye países emergentes como China, India, Brasil o Colombia.",
      ],
      watch: ["El peso de EE. UU.", "El valor del dólar", "Que no incluye emergentes"],
      takeaway: "El MSCI World es el mundo desarrollado en una canasta; sumarle el S&P 500 repite casi el 70 % de lo que ya tienes.",
    },
    en: {
      title: "What is the MSCI World?",
      prompts: ["The world in one index?", "Why does the US weigh so much?", "What about currencies?", "One single basket?"],
      captions: [
        "It brings together about 1,300 large and mid-size companies from 23 developed countries. MSCI has calculated it since 1969.",
        "It weighs by size, and since US companies are the largest, they weigh close to 70%.",
        "It mixes companies in dollars, euros, yen, pounds and more. The index is published in dollars, so currencies move it too.",
        "ETFs such as URTH or UCITS funds on the MSCI World copy it. Note: it leaves out emerging countries such as China, India, Brazil or Colombia.",
      ],
      watch: ["The US weight", "The dollar's value", "That it leaves out emerging markets"],
      takeaway: "The MSCI World is the developed world in one basket; adding the S&P 500 repeats almost 70% of what you already own.",
    },
  },
  {
    id: "colcap", name: "MSCI COLCAP", source: "https://www.msci.com/indexes/index/737809",
    es: {
      title: "¿Qué es el MSCI COLCAP?",
      prompts: ["¿La bolsa de Colombia?", "¿Por qué ponen un tope?", "¿Petróleo, café y pesos?", "¿Cómo lo sigo?"],
      captions: [
        "Reúne las acciones más grandes y negociadas de la Bolsa de Valores de Colombia. Nació en 2008 y hoy lo calcula MSCI.",
        "Son unas 20 empresas, y unas pocas son muy grandes. Por eso hay un tope de peso por empresa: así ninguna domina sola el índice.",
        "Pesan los bancos, el petróleo, la energía y el cemento. El precio del petróleo y el valor del peso mueven mucho el índice.",
        "El ETF iCOLCAP, en la bolsa de Bogotá, lo copia. Con pocas empresas, el riesgo está más concentrado que en un índice grande.",
      ],
      watch: ["El precio del petróleo", "El valor del peso", "Cuánto pesan las 3 más grandes"],
      takeaway: "El COLCAP es la bolsa colombiana en un número: pocas empresas, mucho petróleo y bancos.",
    },
    en: {
      title: "What is the MSCI COLCAP?",
      prompts: ["Colombia's stock exchange?", "Why set a cap?", "Oil, coffee and pesos?", "How do I follow it?"],
      captions: [
        "It brings together the largest, most traded stocks on the Colombian Stock Exchange. It was born in 2008 and MSCI calculates it today.",
        "There are about 20 companies, and a few are very large. That's why there's a weight cap per company: so none dominates the index alone.",
        "Banks, oil, energy and cement weigh in. Oil prices and the peso's value move the index a lot.",
        "The iCOLCAP ETF, on the Bogotá exchange, copies it. With few companies, the risk is more concentrated than in a large index.",
      ],
      watch: ["Oil prices", "The peso's value", "How much the top 3 weigh"],
      takeaway: "The COLCAP is Colombia's market in one number: few companies, lots of oil and banks.",
    },
  },
  {
    id: "bvsp", name: "Ibovespa", source: "https://www.b3.com.br/en_us/market-data-and-indices/indices/broad-indices/ibovespa.htm",
    es: {
      title: "¿Qué es el Ibovespa?",
      prompts: ["¿La bolsa de São Paulo?", "¿Hierro y petróleo?", "¿Por qué miran la tasa?", "¿Cómo lo sigo?"],
      captions: [
        "Reúne las acciones más negociadas de la bolsa B3 de São Paulo. Existe desde 1968.",
        "Pesan mucho la minería, el petróleo y los bancos. Los precios del hierro y del crudo lo mueven bastante.",
        "Brasil suele tener tasas de interés altas. Cuando el banco central las sube o las baja, el índice y el real reaccionan.",
        "En Brasil, el ETF BOVA11 lo copia. Para un inversionista de fuera, el valor del real cuenta tanto como el índice.",
      ],
      watch: ["Los precios del hierro y el petróleo", "La tasa Selic", "El valor del real"],
      takeaway: "El Ibovespa es Brasil en materias primas y bancos, muy atento a las tasas.",
    },
    en: {
      title: "What is the Ibovespa?",
      prompts: ["The São Paulo exchange?", "Iron and oil?", "Why watch the rate?", "How do I follow it?"],
      captions: [
        "It brings together the most traded stocks on São Paulo's B3 exchange. It has existed since 1968.",
        "Mining, oil and banks weigh heavily. Iron ore and crude prices move it a lot.",
        "Brazil often has high interest rates. When the central bank raises or cuts them, the index and the real react.",
        "In Brazil, the BOVA11 ETF copies it. For a foreign investor, the real's value matters as much as the index.",
      ],
      watch: ["Iron ore and oil prices", "The Selic rate", "The real's value"],
      takeaway: "The Ibovespa is Brazil in commodities and banks, closely tied to rates.",
    },
  },
  {
    id: "ipc", name: "S&P/BMV IPC", source: "https://www.spglobal.com/spdji/en/indices/equity/sp-bmv-ipc/",
    es: {
      title: "¿Qué es el IPC de México?",
      prompts: ["¿La bolsa de México?", "¿Camiones hacia el norte?", "¿Cemento, bebidas y celulares?", "¿Cómo lo sigo?"],
      captions: [
        "El S&P/BMV IPC reúne unas 35 de las empresas más grandes de la Bolsa Mexicana de Valores. Existe desde 1978.",
        "México vende mucho a EE. UU. Cuando fábricas se mudan cerca de ese mercado (nearshoring), varias empresas mexicanas lo notan.",
        "Pesan el consumo, las bebidas, el cemento, las telecomunicaciones, los bancos y los aeropuertos.",
        "En México, el ETF NAFTRAC lo copia. El valor del peso mexicano y la relación con EE. UU. lo mueven mucho.",
      ],
      watch: ["El comercio con EE. UU.", "El valor del peso mexicano", "Las tasas de Banxico"],
      takeaway: "El IPC es México en consumo e industria, muy ligado a EE. UU.",
    },
    en: {
      title: "What is Mexico's IPC?",
      prompts: ["Mexico's stock exchange?", "Trucks heading north?", "Cement, drinks and phones?", "How do I follow it?"],
      captions: [
        "The S&P/BMV IPC brings together about 35 of the largest companies on the Mexican Stock Exchange. It has existed since 1978.",
        "Mexico sells a lot to the US. When factories move closer to that market (nearshoring), several Mexican companies feel it.",
        "Consumer goods, drinks, cement, telecoms, banks and airports weigh in.",
        "In Mexico, the NAFTRAC ETF copies it. The Mexican peso's value and ties with the US move it a lot.",
      ],
      watch: ["Trade with the US", "The Mexican peso's value", "Banxico's rates"],
      takeaway: "The IPC is Mexico in consumer goods and industry, closely tied to the US.",
    },
  },
];
