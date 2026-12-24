"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, ChartCandlestick, Search } from "lucide-react";

import { catalog } from "@/arkez-visual-engine/catalog";
import { base, researchAccountPath, oddityStoryPath, visualStoriesPath } from "./routes";

import { useLanguage } from "./language";
import { TickerStory } from "./visual-stories/ticker-story";
import { CompanyStory, type GeneratedCompanyStory } from "./visual-stories/company-story";
import { companyStoryFor } from "./visual-stories/company-stories";

const chartVenue = (exchange: string) => exchange.replace(/^NYSE ?ARCA$|^NYSE AMERICAN$/, "AMEX").replace(/^BATS$/, "CBOE");
const cleanTicker = (symbol: string) => symbol.split(":").at(-1)?.replaceAll(".", "-") ?? "";
const normalizeName = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const profileFor = (symbol: string) => catalog.find(({ ticker }) => ticker === cleanTicker(symbol));

type Issuer = {
  name: string; exchange?: string; sector?: string; incorporation?: string;
  edgar?: string; fromBackup?: boolean; filingsUnavailable?: boolean;
  filings: { form: string; date: string; href: string }[];
};

const samples = ["NASDAQ:SPCX", "NYSE:TGLS", "NYSE:KSS", "NASDAQ:ODD", "NYSE:NU", "NASDAQ:TTD", "NASDAQ:AAPL", "NYSE:KO", "AMEX:SPY"];
const kss = { name: "Kohl’s Corporation", exchange: "NYSE", filings: [{ form: "10-K", date: "2026-03-19", href: "https://www.sec.gov/Archives/edgar/data/885639/000119312526115982/kss-20260131.htm" }] };
const tgls: Issuer = {
  name: "Tecnoglass Holdings Inc.", exchange: "NYSE",
  edgar: "https://www.sec.gov/edgar/browse/?CIK=1534675&owner=exclude",
  filings: [{ form: "10-Q", date: "2026-11-09", href: "https://www.sec.gov/Archives/edgar/data/1534675/000149315226050739/form10-q.htm" }],
};
const verifiedIssuers: Record<string, Issuer> = { KSS: kss, TGLS: tgls };
const companyExchanges: Record<string, string> = { KO: "NYSE", INTC: "NASDAQ", NVDA: "NASDAQ", MU: "NASDAQ", BB: "NYSE", SPCX: "NASDAQ", TGLS: "NYSE", KSS: "NYSE", AAPL: "NASDAQ", TTD: "NASDAQ", NU: "NYSE", JPM: "NYSE", XOM: "NYSE", WMT: "NASDAQ", MSFT: "NASDAQ", TT: "NYSE", AMZN: "NASDAQ", GOOGL: "NASDAQ", LLY: "NYSE", SPY: "NYSEARCA", META: "NASDAQ", TSLA: "NASDAQ", "BRK-B": "NYSE", V: "NYSE", MA: "NYSE", NFLX: "NASDAQ", AVGO: "NASDAQ", JNJ: "NYSE", PG: "NYSE", PEP: "NASDAQ", MCD: "NYSE", NKE: "NYSE", DIS: "NYSE", COST: "NASDAQ", HD: "NYSE", AMD: "NASDAQ", ORCL: "NYSE", CRM: "NYSE", PYPL: "NASDAQ", UBER: "NYSE", BAC: "NYSE", PFE: "NYSE", SBUX: "NASDAQ", MELI: "NASDAQ", CIB: "NYSE", EC: "NYSE", TSM: "NYSE", BABA: "NYSE", PLTR: "NASDAQ" };

function IssuerDetails({ issuer }: { issuer: Issuer }) {
  return <div className="ai-market-issuer">
    <h3>{issuer.name}</h3>
    <p>{[issuer.exchange, issuer.sector].filter(Boolean).join(" · ")}</p>
    {issuer.filings.length > 0 && <ul role="list">{issuer.filings.map(({ form, date, href }) => <li key={href}><a href={href} target="_blank" rel="noopener noreferrer">{form} · <time dateTime={date}>{date}</time> <ArrowUpRight size={15} aria-hidden="true" /></a></li>)}</ul>}
    {issuer.fromBackup && <p>Identificación basada en una copia del directorio de la SEC.</p>}
    {issuer.incorporation && <p><span>Lugar de constitución</span> · {issuer.incorporation}</p>}
    {issuer.filingsUnavailable && issuer.edgar && <p>Consulta las publicaciones recientes directamente en EDGAR.</p>}
    {issuer.edgar && <a href={issuer.edgar} target="_blank" rel="noopener noreferrer">Ver expediente en EDGAR <ArrowUpRight size={15} aria-hidden="true" /></a>}
  </div>;
}

const validSymbol = /^(?:[A-Z0-9_-]{1,20}:)?[A-Z0-9][A-Z0-9._!^=-]{0,22}$/;
function chartUrl(symbol: string, locale: string) {
  const url = new URL("https://s.tradingview.com/widgetembed/");
  url.search = new URLSearchParams({
    symbol, interval: "D", theme: "dark", style: "1", locale,
    timezone: "Etc/UTC", symboledit: "1", saveimage: "0", hideideas: "1", withdateranges: "1",
  }).toString();
  return url.href;
}

const firstPreviewStoryKey = "arkez-first-visual-story";

function firstPreviewStory(ticker?: string) {
  try {
    const saved = localStorage.getItem(firstPreviewStoryKey);
    if (!saved && ticker) localStorage.setItem(firstPreviewStoryKey, ticker);
    return saved ?? ticker ?? null;
  } catch {
    return null;
  }
}

export function MarketLookup() {
  const { locale } = useLanguage();
  const [input, setInput] = useState("");
  const [symbol, setSymbol] = useState("");
  const [message, setMessage] = useState("");
  const [issuer, setIssuer] = useState<Issuer | null>(null);
  const [filingStatus, setFilingStatus] = useState("");
  const [missingUsTicker, setMissingUsTicker] = useState(false);
  const [generated, setGenerated] = useState<GeneratedCompanyStory | null>(null);
  const [storyFailure, setStoryFailure] = useState("");
  const [storyAttempt, setStoryAttempt] = useState(0);
  const [previewAccounts, setPreviewAccounts] = useState<boolean | null>(null);
  const [previewStory, setPreviewStory] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/research/cuenta", { signal: controller.signal }).then(async (response) => {
      const preview = response.status === 503 && (await response.json()).error === "accounts-unavailable";
      if (controller.signal.aborted) return;
      if (preview) setPreviewStory(firstPreviewStory());
      setPreviewAccounts(preview);
    }).catch(() => { if (!controller.signal.aborted) setPreviewAccounts(false); });
    return () => controller.abort();
  }, []);

  const result = useRef<HTMLDivElement>(null);
  const lookupSequence = useRef(0);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    select(input);
  }

  async function select(input: string) {
    const sequence = ++lookupSequence.current;
    const requested = input.trim().replace(/^kohl[’']?s(?: corporation)?$/i, "NYSE:KSS")
      .replace(/^(?:the )?coca[- ]?cola(?: company)?$/i, "NYSE:KO")
      .replace(/^blackberry(?: (?:ltd|limited)\.?)?$/i, "NYSE:BB")
      .replace(/^space\s?x$/i, "NASDAQ:SPCX")
      .replace(/^tecnoglass(?: holdings)?(?: inc\.?)?$/i, "NYSE:TGLS");
    const knownCompany = catalog.find(({ name, ticker }) => ticker && normalizeName(name) === normalizeName(requested));
    let next = knownCompany?.ticker ?? (/^oddity(?: tech)?$/i.test(requested) ? "NASDAQ:ODD" : requested.toUpperCase());
    if (!knownCompany && !Object.hasOwn(companyExchanges, next) && !next.includes(":") && requested.trim()) {
      const query = new URLSearchParams({ ticker: requested, resolve: "1" });
      const data = await fetch(`/api/mercados/empresa?${query}`, { signal: AbortSignal.timeout(3200) })
        .then((response) => response.ok ? response.json() : null).catch(() => null);
      if (sequence !== lookupSequence.current) return;
      if (data?.symbol && /^[A-Z0-9][A-Z0-9.-]{0,11}$/.test(data.symbol)) {
        next = data.symbol;
      }
    }
    if (!validSymbol.test(next)) {
      setMessage("Escribe el ticker o el nombre exacto de una empresa del catálogo.");
      return;
    }
    setMessage("");
    setInput(next);
    if (next !== symbol) {
      setIssuer(null);
      setGenerated(null);
      setStoryFailure("");
      setFilingStatus("");
      setMissingUsTicker(false);
      setSymbol(next);
    } else {
      if (storyFailure) {
        setStoryFailure("");
        setStoryAttempt((count) => count + 1);
      }
      result.current?.focus();
    }
  }

  useEffect(() => {
    const ticker = new URLSearchParams(window.location.search).get("ticker")?.toUpperCase() ?? "";
    if (validSymbol.test(ticker)) {
      setInput(ticker);
      setSymbol(ticker);
    }
  }, []);

  const ticker = cleanTicker(symbol);
  const matchingExchange = !symbol.includes(":") || /^(NASDAQ|NYSE|AMEX|NYSEARCA|OTC|CBOE|BATS|IEX):/.test(symbol);
  const requestedExchange = symbol.includes(":") ? symbol.split(":")[0] : "";
  const profileMatch = profileFor(symbol);
  const knownExchange = companyExchanges[ticker] ?? (profileMatch ? "NASDAQ" : "");
  const profile = !requestedExchange || requestedExchange === knownExchange ? profileMatch : undefined;
  const publicIssuer = !requestedExchange || requestedExchange === "NYSE"
    ? verifiedIssuers[ticker] ?? null : null;
  const listing = knownExchange || issuer?.exchange?.toUpperCase() || generated?.exchange;
  const chartExchange = listing && chartVenue(listing);
  const chartSymbol = requestedExchange || !chartExchange || chartExchange === "OTC" ? symbol : chartExchange + ":" + ticker;
  const odditySelected = /^(?:NASDAQ:)?ODD$/.test(symbol);
  const fundSelected = /^(?:(?:AMEX|NYSEARCA):)?SPY$/.test(symbol);
  const storySymbol = odditySelected ? "NASDAQ:ODD" : fundSelected ? "AMEX:SPY" : chartSymbol;
  const illustrated = Boolean(companyStoryFor(storySymbol));

  useEffect(() => {
    if (!symbol) return;
    if (!matchingExchange || !/^[A-Z][A-Z0-9-]{0,11}$/.test(ticker)) {
      setFilingStatus("No hay una ficha verificada disponible para ese mercado.");
      return;
    }
    const controller = new AbortController();
    setFilingStatus("Consultando documentos en la SEC…");
    fetch(`/api/mercados/empresa?ticker=${encodeURIComponent(ticker)}`, { signal: controller.signal })
      .then(async (response) => {
        if (controller.signal.aborted) return;
        if (response.status === 404) {
          setMissingUsTicker(true);
          setFilingStatus("La SEC no devolvió una ficha para este ticker. Comprueba el símbolo y la bolsa.");
          return;
        }
        if (!response.ok) throw new Error("SEC unavailable");
        const data: Issuer = await response.json();
        if (controller.signal.aborted) return;
        if (requestedExchange && data.exchange && chartVenue(requestedExchange) !== chartVenue(data.exchange.toUpperCase()) && !fundSelected) {
          setFilingStatus("La bolsa ingresada no coincide con la ficha recuperada en EDGAR.");
          return;
        }
        setIssuer(publicIssuer ? {
          ...publicIssuer, ...data,
          name: data.fromBackup ? publicIssuer.name : data.name,
          filings: data.filings.length ? data.filings : publicIssuer.filings,
        } : data);
        setFilingStatus("");
      })
      .catch(() => { if (!controller.signal.aborted) setFilingStatus("La actualización de documentos de la SEC no está disponible en este momento."); });
    return () => controller.abort();
  }, [fundSelected, matchingExchange, publicIssuer, requestedExchange, symbol, ticker]);

  const publicData = issuer ?? publicIssuer;
  const hasStory = Boolean(profile || odditySelected || fundSelected || publicData);
  const requestStory = !illustrated && /^[A-Z][A-Z0-9-]{0,11}$/.test(ticker)
    && matchingExchange && requestedExchange !== "OTC";
  const previewLimit = requestStory && previewAccounts === true && !generated
    && Boolean(previewStory && previewStory !== ticker);
  const accountHref = researchAccountPath + "?ticker=" + encodeURIComponent(symbol);
  useEffect(() => {
    if (previewAccounts === true && !previewStory && (illustrated || generated)) {
      setPreviewStory(firstPreviewStory(ticker) ?? ticker);
    }
  }, [previewAccounts, previewStory, illustrated, generated, ticker]);

  const exchange = requestedExchange || generated?.exchange || chartExchange;
  const generatedSymbol = exchange ? `${exchange}:${ticker}` : ticker;
  useEffect(() => {
    if (!requestStory || previewAccounts === null || previewLimit) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ ticker, style: "isa-editorial-1" });
    if (requestedExchange) query.set("exchange", requestedExchange);
    async function getStory() {
      for (const attempt of [0, 1]) {
        try {
          const response = await fetch(`/api/mercados/historia?${query}`, { signal: controller.signal });
          const data = await response.json();
          if (controller.signal.aborted) return;
          if (response.ok) {
            const story: GeneratedCompanyStory = data;
            setGenerated({ ...story, image: story.artStyle === "isa-editorial-1" ? story.image : undefined });
            return;
          }
          if (attempt === 0 && [502, 503, 504].includes(response.status) && data.error !== "inactive") continue;
          setStoryFailure(data.error ?? "unavailable");
          return;
        } catch {
          if (controller.signal.aborted) return;
          if (attempt === 1) setStoryFailure("unavailable");
        }
      }
    }
    void getStory();
    return () => controller.abort();
  }, [requestStory, requestedExchange, storyAttempt, ticker, previewAccounts, previewLimit]);
  useEffect(() => {
    if (symbol) result.current?.focus({ preventScroll: true });
  }, [symbol]);
  return <section id="consultar-ticker" className="ai-market" aria-labelledby="ai-market-title">
    <p className="ve-kicker"><ChartCandlestick size={19} aria-hidden="true" /> Datos de mercado</p>
    <h2 id="ai-market-title">Consulta un ticker o empresa</h2>
    <p>Consulta un símbolo de EE. UU. para ver el gráfico y, cuando esté disponible, una historia sobre el negocio y su demanda.</p>
    <form className="ai-market-form" onSubmit={submit}>
      <label className="ve-search"><Search size={20} aria-hidden="true" /><input type="search" maxLength={44} aria-label="Ticker o nombre de empresa" placeholder="Ej. NASDAQ:ODD" value={input} onChange={(event) => setInput(event.target.value)} /></label>
      <button className="ve-cta" type="submit">Consultar ticker</button>
    </form>
    <div className="ai-market-samples" aria-label="Símbolos de ejemplo">{samples.map((sample) => <button key={sample} type="button" aria-pressed={symbol === sample} onClick={() => select(sample)}>{sample}</button>)}</div>
    {message && <p role="status">{message}</p>}
    {symbol && <div className="ai-market-result" data-isa-ticker={requestedExchange || chartExchange ? chartSymbol : undefined} ref={result} tabIndex={-1}>
      {illustrated ? <CompanyStory symbol={storySymbol} locale={locale} />
        : generated ? <CompanyStory symbol={generatedSymbol} locale={locale} generated={generated} />
        : previewLimit ? <div className="ai-market-issuer" data-story-error="preview-limit" data-arkez-localized>
          <p role="status">{locale === "es"
            ? "Ya abriste tu primera Visual Story en esta vista de prueba. Para consultar otra, entra o crea una cuenta de Arkez Research. Si tu saldo se agotó, revisa los planes."
            : "You’ve opened your first Visual Story in this preview. Sign in or create an Arkez Research account to open another. If you’re out of credits, view the plans."}</p>
          <p className="ai-market-access">
            <a className="ve-cta" href={accountHref}>{locale === "es" ? "Entrar o crear una cuenta" : "Sign in or create an account"}</a>
            <a href={base + "/planes/#planes"}>{locale === "es" ? "Ver planes" : "View plans"}</a>
          </p>
        </div>
        : requestStory ? <div className="ai-market-issuer" data-story-error={storyFailure || undefined}>
          <p role="status">{storyFailure === "inactive"
            ? "El generador de historias está desconectado en este sitio de prueba."
            : storyFailure === "accounts-unavailable"
              ? "El servicio de cuentas no está disponible en este momento."
            : storyFailure === "account-required"
              ? "Entra o crea una cuenta de Arkez Research para consultar esta historia y ver tu saldo."
            : storyFailure === "account-quota"
              ? "Una Visual Story nueva cuesta 3 créditos y no te alcanzan. Los 20 gratis se renuevan cada mes; con Básico o Plus tienes 200 o 600 al mes."
            : storyFailure === "story-pending"
              ? "La historia se está preparando. Puedes volver a consultarla en unos segundos."
            : storyFailure === "quota"
              ? "Cloudflare alcanzó su cuota diaria de generación. Tu consulta no se descontó."
              : storyFailure === "limit"
                ? "Hay muchas consultas en curso. Inténtalo en un minuto."
                : storyFailure === "not-found" || storyFailure === "exchange"
                  ? "No encontramos una cotización estadounidense para esta consulta. Comprueba el ticker y la bolsa."
                  : storyFailure === "filing" || storyFailure === "draft"
                    ? "Todavía no hay información suficiente para preparar esta historia. La consulta no se descontó."
                    : storyFailure
                      ? "El servicio tuvo un problema al preparar la historia."
                      : "Preparando una explicación de qué vende la empresa, quién paga y qué podría mover la demanda…"}</p>
          {storyFailure === "account-required" && <a className="ve-cta" href={accountHref}>Entrar o crear una cuenta</a>}
          {storyFailure === "account-quota" && <a className="ve-cta" href={base + "/planes/#planes"}>Ver planes</a>}
          {["filing", "draft", "accounts-unavailable"].includes(storyFailure) && <p className="ai-market-access" data-arkez-localized>
            <a href={accountHref}>{locale === "es" ? "Mi cuenta de Research" : "My Research account"}</a>
            <a href={base + "/planes/#planes"}>{locale === "es" ? "Ver planes" : "View plans"}</a>
          </p>}
          {storyFailure && !["inactive", "quota", "not-found", "exchange", "account-required", "account-quota"].includes(storyFailure) && <button className="ve-cta" type="button" onClick={() => {
            setStoryFailure("");
            setStoryAttempt((count) => count + 1);
          }}>Reintentar historia</button>}
        </div>
        : profile ? <TickerStory ticker={ticker} name={profile?.name ?? publicData?.name ?? ticker}
            sector={issuer?.sector} profile={profile} filings={publicData?.filings ?? []} />
          : !hasStory && <p className="ai-market-issuer" role="status">{filingStatus || "Buscando una ficha pública para este símbolo."}</p>}
      {odditySelected && <a href={oddityStoryPath}>Explorar los escenarios y fuentes de ODDITY <ArrowUpRight size={15} aria-hidden="true" /></a>}
      {missingUsTicker && !requestedExchange && !illustrated && !generated ? <p role="status">No encontramos este símbolo en el directorio de EE. UU. Comprueba el ticker o escribe el nombre de la empresa.</p> : (requestedExchange || chartExchange) && <>
      <h3>Gráfico de {symbol}</h3>
      <iframe key={symbol} title={`Gráfico de ${symbol} en TradingView`} src={chartUrl(chartSymbol, locale)} sandbox="allow-scripts allow-same-origin" referrerPolicy="no-referrer" />
      <a href={`https://www.tradingview.com/chart/?symbol=${encodeURIComponent(chartSymbol)}`} target="_blank" rel="noopener noreferrer">Abrir gráfico en TradingView <ArrowUpRight size={15} aria-hidden="true" /></a>
      </>}
      {hasStory && filingStatus && <p role="status">{filingStatus}</p>}
      {publicData && <IssuerDetails issuer={publicData} />}
    </div>}
    <p className="ai-market-source"><a className="avs-reading-link" href={visualStoriesPath + "#historias-mercado"}>Entender volumen, indicadores y etapas en viñetas <ArrowUpRight size={16} aria-hidden="true" /></a></p>
    {!odditySelected && <p className="ai-market-source"><a className="avs-reading-link" href={visualStoriesPath + "#historia-fuentes"}>Cómo comprobar el periodo y la fuente de una cifra <ArrowUpRight size={16} aria-hidden="true" /></a></p>}
    <p className="ai-market-source">Precios de TradingView. La cobertura y el retraso varían por mercado. Documentos de EDGAR para emisores registrados en la SEC.</p>
  </section>;
}
