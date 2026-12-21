export const directorySources = [
  { source: "Yahoo Finanzas", href: "https://finance.yahoo.com/" },
  { source: "The Wall Street Journal", href: "https://www.wsj.com/finance" },
  { source: "Investing.com", href: "https://www.investing.com/news/" },
  { source: "Investing España", href: "https://es.investing.com/news/" },
  { source: "Cointelegraph", href: "https://cointelegraph.com/category/latest-news" },
  { source: "CNBC", href: "https://www.cnbc.com/markets/" },
  { source: "The Motley Fool", href: "https://www.fool.com/trending-news/" },
  { source: "CoinGecko", href: "https://www.coingecko.com/research/latest" },
  { source: "BBC Business", href: "https://www.bbc.com/business" },
  { source: "BBC Mundo", href: "https://www.bbc.com/mundo" },
  { source: "CoinDesk", href: "https://www.coindesk.com/" },
  { source: "CoinMarketCap", href: "https://coinmarketcap.com/academy" },
] as const;

export function directoryGroups<T extends { source: string; href: string }>(
  live: readonly T[], archive: readonly T[], locale: "en" | "es" = "es",
) {
  // Headlines no longer need a photo: every source keeps its whole pool, so each group rotates.
  const unique = new Map(live.map((story) => [story.href, story]));
  for (const story of archive) if (!unique.has(story.href)) unique.set(story.href, story);
  const recentLinks = new Set(live.map(({ href }) => href));
  const forSource = (source: string) => {
    const pool = Array.from(unique.values()).filter((story) => story.source === source);
    return [...pool.filter(({ href }) => recentLinks.has(href)), ...pool.filter(({ href }) => !recentLinks.has(href))];
  };
  // Alternate sources (recent first) so Yahoo, CNBC and The Motley Fool all take turns.
  const interleave = (sources: readonly string[]) => {
    const lists = sources.map(forSource);
    const out: T[] = [];
    for (let i = 0; i < Math.max(0, ...lists.map((list) => list.length)); i += 1) for (const list of lists) if (list[i]) out.push(list[i]);
    return out;
  };
  const secondary = live.filter(({ source }) => /^(BBC Business|BBC Mundo)$/.test(source));
  const investing = forSource(locale === "en" ? "Investing.com" : "Investing España");
  return [
    { slots: 2, stories: interleave(["Yahoo Finanzas", "CNBC", "The Motley Fool"]) },
    { slots: 2, stories: forSource("The Wall Street Journal") },
    { slots: 1, stories: investing.length ? investing : secondary },
    { slots: 1, stories: interleave(["Cointelegraph", "CoinGecko", "CoinMarketCap", "CoinDesk"]) },
  ];
}

export const topicArt = ["cripto", "tasas", "divisas", "materias", "tecnologia", "retiro", "empresas", "mercados"] as const;
const topicPatterns: Record<(typeof topicArt)[number], RegExp> = {
  cripto: /bitcoin|btc|ether|crypto|cripto|blockchain|token|stablecoin|solana|xrp|coin/i,
  tasas: /\bfed\b|reserva federal|federal reserve|tasas?|interest rate|rate cut|tipos de inter|banco central|central bank|powell|bce|ecb|bond|bono|treasur|inflaci|inflation/i,
  divisas: /d[oó]lar|dollar|euro\b|yen|peso|divisa|currency|forex|\bfx\b/i,
  materias: /oil|petr[oó]leo|crudo|gold|\boro\b|energ|commodit|gas\b|cobre|copper|opec/i,
  tecnologia: /\bai\b|\bia\b|inteligencia artificial|artificial intelligence|nvidia|chip|semiconduct|tech|tecnol|software|apple|microsoft|google|alphabet|amazon|meta\b|tesla/i,
  retiro: /retire|retiro|jubila|pensi|social security|401\(k\)|\bira\b|tax|impuesto|dividend/i,
  empresas: /earnings|resultados|beneficio|revenue|ingresos|profit|ganancia|ipo|merger|fusi[oó]n|acquisi|adquisi|ceo|guidance/i,
  mercados: /./,
};
export function newsTopic(title: string) {
  return topicArt.find((topic) => topicPatterns[topic].test(title)) ?? "mercados";
}

export function directoryBatch<T>(groups: readonly { slots: number; stories: readonly T[] }[], batch: number) {
  return groups.flatMap(({ slots, stories }) => {
    if (stories.length <= slots) return stories;
    // Move even when a feed has just one extra story, while keeping each batch distinct.
    const offset = batch * (stories.length % slots === 0 ? slots : 1);
    return Array.from({ length: slots }, (_, index) => stories[(offset + index) % stories.length]);
  });
}


export function newsLanguage(href: string) {
  const url = new URL(href);
  return url.hostname.startsWith("es.") || (/^www\.bbc\.(?:com|co\.uk)$/.test(url.hostname) && url.pathname.startsWith("/mundo/")) ? "es" : "en";
}
