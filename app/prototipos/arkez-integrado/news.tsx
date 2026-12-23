"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowUpRight, Newspaper } from "lucide-react";
import { archivedHeadlines as allArchived, directoryArchive as allDirectory, reviewedHeadlines as allReviewed } from "@/scripts/news-archive.mjs";
import { offTopic } from "@/scripts/preview-news.mjs";
import { useLanguage } from "./language";
import { directoryBatch, directoryGroups, directorySources, newsLanguage, newsTopic } from "./news-mix";
import cripto from "./noticias-art/cripto.webp";
import divisas from "./noticias-art/divisas.webp";
import empresas from "./noticias-art/empresas.webp";
import materias from "./noticias-art/materias.webp";
import mercados from "./noticias-art/mercados.webp";
import retiro from "./noticias-art/retiro.webp";
import tasas from "./noticias-art/tasas.webp";
import tecnologia from "./noticias-art/tecnologia.webp";

const topicImages = { cripto, divisas, empresas, materias, mercados, retiro, tasas, tecnologia };
const stepMs = 7_000;

const onTopic = <T extends { title: string }>(stories: readonly T[]) => stories.filter(({ title }) => !offTopic.test(title));
const archivedHeadlines = onTopic(allArchived);
const reviewedHeadlines = onTopic(allReviewed);
const directoryArchive = onTopic(allDirectory);

type Story = { title: string; href: string; date: string; source: string; image?: string; archived?: boolean; reviewed?: boolean };

const rotationMs = 5 * 60_000;
const publishers = [
  ["Investing España", "https://es.investing.com/news/"],
  ["Cointelegraph", "https://es.cointelegraph.com/"],
  ["CNBC", "https://www.cnbc.com/finance/"],
] as const;
const regionalSources = [
  ["Estados Unidos", "Federal Reserve", "https://www.federalreserve.gov/newsevents.htm"],
  ["Europa", "Banco Central Europeo", "https://www.ecb.europa.eu/press/html/index.en.html"],
  ["Asia", "Banco de Japón", "https://www.boj.or.jp/en/whatsnew/index.htm"],
  ["América Latina", "Latam Fintech Hub", "https://www.latamfintech.co/articles"],
] as const;
const regionalReading = {
  title: "Fintoc presenta pagos empresariales internacionales desde México",
  href: "https://www.latamfintech.co/articles/fintoc-lanza-cross-border-payments-para-habilitar-pagos-internacionales-a-empresas-desde-mexico",
  date: "2026-11-19",
  source: "Latam Fintech Hub",
};
const socialSources = [
  ["Reserva Federal", "https://x.com/federalreserve"],
  ["Bank of America", "https://x.com/BankofAmerica"],
  ["The Wall Street Journal", "https://x.com/WSJ"],
] as const;
const dateFormat = {
  es: new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }),
  en: new Intl.DateTimeFormat("en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }),
};


// Each publisher keeps one colour so readers can tell them apart at a glance.
const sourceColors: Record<string, string> = {
  "The Wall Street Journal": "#0b3d91", "Investing España": "#c2410c", "Investing.com": "#c2410c", "Yahoo Finanzas": "#6001d2",
  "Yahoo Finance": "#6001d2", "CNBC": "#0a7d5a", "Cointelegraph": "#1f7a3a", "CoinDesk": "#b8860b", "CoinGecko": "#2f855a",
  "CoinMarketCap": "#1e4fd8", "The Motley Fool": "#7a2333", "BBC Business": "#b80000", "BBC Mundo": "#b80000",
};
export const sourceStyle = (source: string) => ({ "--src": sourceColors[source] ?? "#0d2236" }) as CSSProperties;
// Round-robin by publisher so a batch of three never shows the same outlet three times.
function mixBySource<T extends { source: string }>(list: T[]) {
  const buckets = new Map<string, T[]>();
  for (const item of list) buckets.set(item.source, [...(buckets.get(item.source) ?? []), item]);
  const lists = [...buckets.values()]; const out: T[] = [];
  for (let i = 0; i < Math.max(0, ...lists.map((l) => l.length)); i += 1) for (const l of lists) if (l[i]) out.push(l[i]);
  return out;
}

export function PreviewNews({ directory, directoryPage = false }: { directory: string; directoryPage?: boolean }) {
  const { locale } = useLanguage();
  const articleList = useRef<HTMLUListElement>(null);
  const [live, setLive] = useState<Story[] | null>(null);
  const hold = useRef(false);
  const [tick, setTick] = useState(0);

  const [batch, setBatch] = useState(0);
  const [rotating, setRotating] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    // Headlines come only from the Arkez API: feeds are read and cached server-side, so the
    // browser never contacts publishers directly (CSP stays at connect-src 'self').
    async function loadStories() {
      try {
        const response = await fetch("/api/noticias/preview", { signal: controller.signal });
        const stories: unknown = response.ok ? await response.json() : null;
        return Array.isArray(stories) ? onTopic(stories as Story[]) : [];
      } catch {
        return [];
      }
    }
    const refresh = () => { void loadStories().then((stories) => {
      if (!controller.signal.aborted) setLive((previous) => stories.length ? stories : previous ?? []);
    }); };
    refresh();
    const timer = window.setInterval(refresh, rotationMs);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setRotating(!query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const count = 3;
  const inEdition = ({ href }: Story) => locale === "es" || newsLanguage(href) === "en";
  const archive = archivedHeadlines.filter((story) => inEdition(story) && !live?.some(({ href }) => href === story.href));
  const photoAvailable = ({ image }: Story) => Boolean(image);
  const published = (live ?? []).filter((story) => !story.archived && inEdition(story))
    .map(story => Date.parse(story.date) < Date.now() - 72 * 3600_000 ? { ...story, archived: true } : story);
  const recent = published.filter(story => !story.archived);
  const reviewed: Story[] = reviewedHeadlines.filter(story => inEdition(story) && !recent.some(({ href }) => href === story.href))
    .map(story => Date.parse(story.date) < Date.now() - 72 * 3600_000 ? { ...story, archived: true } : story);
  const current = [...recent, ...reviewed.filter(story => !story.archived)];
  const reviewedOnly = live !== null && !recent.length && current.length > 0;
  // Con suficientes titulares en vivo, el archivo no se mezcla: nada de más de 7 días junto a noticias de hoy.
  const plentiful = recent.length >= count * 2;
  const fresh = ({ date }: Story) => Date.parse(date) >= Date.now() - 7 * 86400_000;
  const withPhoto = published.filter(photoAvailable).filter((story) => !plentiful || !story.archived);
  const backupPhotos = plentiful ? [] : [...archive, ...directoryArchive.filter(inEdition)]
    .filter((story) => photoAvailable(story) && !published.some(({ href }) => href === story.href));
  const stories = [...withPhoto, ...backupPhotos, ...published.filter((story) => !photoAvailable(story)), ...archive.filter((story) => !photoAvailable(story))];
  const pool = mixBySource(reviewedOnly ? current : plentiful ? (withPhoto.length >= count * 2 ? withPhoto : recent)
    : withPhoto.length + backupPhotos.length >= count * 2 ? [...withPhoto, ...backupPhotos] : stories);
  const groups = directoryGroups<Story>(recent, [...reviewed, ...published.filter(story => story.archived), ...(live ?? []).filter((story) => story.archived), ...directoryArchive, ...archive]
    .filter((story) => inEdition(story) && (!plentiful || fresh(story))), locale);
  const canRotate = directoryPage ? true : pool.length > count;

  useEffect(() => {
    if (!directoryPage || !rotating) return;
    const timer = window.setInterval(() => {
      if (!document.hidden && !hold.current) setTick((current) => current + 1);
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [directoryPage, rotating]);

  useEffect(() => {
    if (directoryPage || !rotating || !canRotate) return;
    const timer = window.setInterval(() => {
      if (!document.hidden && !articleList.current?.contains(document.activeElement)) setBatch((current) => current + 1);
    }, rotationMs);
    return () => window.clearInterval(timer);
  }, [directoryPage, rotating, canRotate]);
  const pageBatch = directoryPage ? Math.floor(tick / 6) : batch;
  const regularBatch = directoryBatch(groups, pageBatch);
  const reviewedBatch = [...new Map([...current, ...regularBatch].map(story => [story.href, story])).values()].slice(0, 6);
  const shown = directoryPage ? reviewedOnly && pageBatch % 2 === 0 ? reviewedBatch : regularBatch
    : pool.length <= count ? pool : Array.from({ length: count }, (_, i) => pool[(pageBatch * count + i) % pool.length]);
  const sourceLinks = directoryPage ? directorySources.filter(({ source }) => shown.some((story) => story.source === source))
    .map(({ source, href }) => [source, href] as const) : locale === "en" ? publishers.map(([name, href]) => name === "Investing España"
    ? ["Investing.com", "https://www.investing.com/news/"] as const : [name, href.replace("https://es.", "https://")] as const) : publishers;

  return <section className="ai-news" id="noticias" aria-labelledby="preview-news-heading">
    <div className="container-shell">
      <header className="ai-news-heading">
        <div><p className="eyebrow"><Newspaper size={17} aria-hidden="true" /> Lecturas externas</p>
          <h2 id="preview-news-heading">Noticias y actualidad</h2></div>
        {!directoryPage && <a href={directory}>Ver toda la actualidad <ArrowUpRight size={17} aria-hidden="true" /></a>}
      </header>
      <p className="ai-news-status" role="status">{live === null ? "Buscando titulares recientes."
        : recent.length ? "Titulares recientes de las fuentes disponibles."
          : reviewedOnly ? "Selección editorial reciente. La actualización automática de titulares está interrumpida." : "Selección de archivo mientras se restablecen los titulares."}</p>
      {directoryPage ? <DirectoryBoard stories={shown} step={tick % 6} locale={locale} hold={hold} />
        : <ul className="ai-news-stories" data-compact role="list" ref={articleList}>
        {shown.map((story) => { const { title, href, date } = story; return <li key={href}>
          <article>
            <a href={href} target="_blank" rel="noopener noreferrer">
              <span className="ai-news-source" translate="no" style={sourceStyle(story.source)}>{story.source}</span>
              <div className="ai-news-copy">
                <p><time dateTime={date} data-arkez-localized>{dateFormat[locale].format(new Date(date))}</time>{story.archived ? <span> · Archivo</span> : story.reviewed ? <span> · Selección editorial</span> : null}</p>
                <h3 translate="no" lang={newsLanguage(href)}>{title}</h3>
                <ArrowUpRight size={21} aria-hidden="true" />
              </div>
            </a>
          </article>
        </li>; })}
      </ul>}
      {canRotate && <div className="ai-news-sources">
        <button type="button" onClick={() => directoryPage ? setTick((current) => (Math.floor(current / 6) + 1) * 6) : setBatch((current) => current + 1)}>Ver otros titulares</button>
        <button type="button" aria-pressed={!rotating} onClick={() => setRotating(!rotating)}>{rotating ? "Pausar rotación" : "Reanudar rotación"}</button>
      </div>}
      <div className="ai-news-sources">
        <span>Consultar directamente</span>
        {sourceLinks.map(([name, href]) => <a key={name} href={href} target="_blank" rel="noopener noreferrer">{name} <ArrowUpRight size={14} aria-hidden="true" /></a>)}
      </div>
      {directoryPage && <>{Date.parse(regionalReading.date) >= Date.now() - 7 * 86400_000 && <div className="ai-news-sources">
        <span>Lectura de América Latina</span>
        <a href={regionalReading.href} target="_blank" rel="noopener noreferrer">{locale === "en" ? "Fintoc introduces cross-border business payments from Mexico" : regionalReading.title} · {regionalReading.source} · <time dateTime={regionalReading.date} data-arkez-localized>{dateFormat[locale].format(new Date(regionalReading.date))}</time></a>
      </div>}<div className="ai-news-sources"><span>Fuentes por región</span>
        {regionalSources.map(([region, name, href]) => <a key={href} href={href} target="_blank" rel="noopener noreferrer">{region} · {name} <ArrowUpRight size={14} aria-hidden="true" /></a>)}
      </div><div className="ai-news-sources"><span>Cuentas en X</span>
        {socialSources.map(([name, href]) => <a key={href} href={href} target="_blank" rel="noopener noreferrer">{name} <ArrowUpRight size={14} aria-hidden="true" /></a>)}
      </div></>}
    </div>
  </section>;
}

function DirectoryBoard({ stories, step, locale, hold }: { stories: Story[]; step: number; locale: "es" | "en"; hold: { current: boolean } }) {
  if (!stories.length) return null;
  const at = step % stories.length;
  const featured = stories[at];
  const art = topicImages[newsTopic(featured.title)];
  const pause = (value: boolean) => () => { hold.current = value; };
  return <div className="ai-news-board" onMouseEnter={pause(true)} onMouseLeave={pause(false)} onFocus={pause(true)} onBlur={pause(false)}>
    <a className="ai-news-feature" href={featured.href} target="_blank" rel="noopener noreferrer" aria-live="polite">
      <figure>
        <img key={featured.href} src={art.src} width={art.width} height={art.height} alt="" decoding="async" />
        <figcaption>{locale === "en" ? "Arkez illustration (AI)" : "Ilustración Arkez (IA)"}</figcaption>
      </figure>
      <div key={featured.href}>
        <p><span className="ai-news-src" translate="no" style={sourceStyle(featured.source)}>{featured.source}</span> · <time dateTime={featured.date} data-arkez-localized>{dateFormat[locale].format(new Date(featured.date))}</time></p>
        <h3 translate="no" lang={newsLanguage(featured.href)}>{featured.title}</h3>
        <span className="ai-news-read">{locale === "en" ? "Read on " : "Leer en "}{featured.source} <ArrowUpRight size={17} aria-hidden="true" /></span>
      </div>
    </a>
    <ol className="ai-news-list" role="list" style={{ ["--rows" as string]: stories.length }}>
      {stories.map((story, index) => { const pos = (index - at + stories.length) % stories.length; return <li key={story.href} style={{ ["--pos" as string]: pos }} data-active={pos === 0 || undefined}>
        <a href={story.href} target="_blank" rel="noopener noreferrer">
          <p><span className="ai-news-src" translate="no" style={sourceStyle(story.source)}>{story.source}</span> · <time dateTime={story.date} data-arkez-localized>{dateFormat[locale].format(new Date(story.date))}</time>{story.archived ? " · Archivo" : ""}</p>
          <h3 translate="no" lang={newsLanguage(story.href)}>{story.title}</h3>
        </a>
      </li>; })}
    </ol>
  </div>;
}
