import { useId } from "react";
import { ArrowUpRight, Check, Lightbulb } from "lucide-react";
import type { StaticImageData } from "next/image";
import { companyStoryFor, type CompanyStoryData } from "./company-stories";
import odd from "./odd-company-story.webp";
import ttd from "./ttd-company-story.webp";
import intc from "./intc-story.webp";
import nvda from "./nvda-story.webp";
import mu from "./mu-story.webp";
import ko from "./ko-story.webp";
import kss from "./kss-story.webp";
import nu from "./nu-story.webp";
import aapl from "./aapl-story.webp";
import spy from "./spy-story.webp";
import tgls from "./tgls-story.webp";
import bb from "./bb-story.webp";
import spcx from "./spcx-story.webp";
import wmt from "./wmt-story.webp";
import msft from "./msft-story.webp";
import tt from "./tt-story.webp";
import amzn from "./amzn-story.webp";
import googl from "./googl-story.webp";
import metaArt from "./meta-story.webp";
import tslaArt from "./tsla-story.webp";
import brkArt from "./brk-story.webp";
import jpmArt from "./jpm-story.webp";
import vArt from "./v-story.webp";
import maArt from "./ma-story.webp";
import nflxArt from "./nflx-story.webp";
import avgoArt from "./avgo-story.webp";
import llyArt from "./lly-story.webp";
import jnjArt from "./jnj-story.webp";
import pgArt from "./pg-story.webp";
import pepArt from "./pep-story.webp";
import mcdArt from "./mcd-story.webp";
import nkeArt from "./nke-story.webp";
import disArt from "./dis-story.webp";
import costArt from "./cost-story.webp";
import hdArt from "./hd-story.webp";
import amdArt from "./amd-story.webp";
import orclArt from "./orcl-story.webp";
import crmArt from "./crm-story.webp";
import pyplArt from "./pypl-story.webp";
import uberArt from "./uber-story.webp";
import bacArt from "./bac-story.webp";
import pfeArt from "./pfe-story.webp";
import sbuxArt from "./sbux-story.webp";
import meliArt from "./meli-story.webp";
import cibArt from "./cib-story.webp";
import ecArt from "./ec-story.webp";
import tsmArt from "./tsm-story.webp";
import babaArt from "./baba-story.webp";
import pltrArt from "./pltr-story.webp";
import xomArt from "./xom-story.webp";

const artwork: Record<string, StaticImageData> = {
  "NASDAQ:INTC": intc, "NASDAQ:NVDA": nvda, "NASDAQ:MU": mu,
  "NYSE:KO": ko, "NYSE:BB": bb, "NASDAQ:SPCX": spcx, "NYSE:TGLS": tgls, "NASDAQ:ODD": odd, "NASDAQ:TTD": ttd, "NYSE:KSS": kss, "NYSE:NU": nu, "NASDAQ:AAPL": aapl, "AMEX:SPY": spy,
  "NASDAQ:WMT": wmt, "NASDAQ:MSFT": msft, "NYSE:TT": tt, "NASDAQ:AMZN": amzn, "NASDAQ:GOOGL": googl,
  "NASDAQ:META": metaArt, "NASDAQ:TSLA": tslaArt, "NYSE:BRK-B": brkArt, "NYSE:JPM": jpmArt, "NYSE:V": vArt, "NYSE:MA": maArt, "NASDAQ:NFLX": nflxArt, "NASDAQ:AVGO": avgoArt, "NYSE:LLY": llyArt, "NYSE:JNJ": jnjArt, "NYSE:PG": pgArt, "NASDAQ:PEP": pepArt, "NYSE:MCD": mcdArt, "NYSE:NKE": nkeArt, "NYSE:DIS": disArt, "NASDAQ:COST": costArt, "NYSE:HD": hdArt, "NASDAQ:AMD": amdArt, "NYSE:ORCL": orclArt, "NYSE:CRM": crmArt, "NASDAQ:PYPL": pyplArt, "NYSE:UBER": uberArt, "NYSE:BAC": bacArt, "NYSE:PFE": pfeArt, "NASDAQ:SBUX": sbuxArt, "NASDAQ:MELI": meliArt, "NYSE:CIB": cibArt, "NYSE:EC": ecArt, "NYSE:TSM": tsmArt, "NYSE:BABA": babaArt, "NASDAQ:PLTR": pltrArt, "NYSE:XOM": xomArt,
};

export type GeneratedCompanyStory = CompanyStoryData & { image?: string; artStyle?: string; exchange?: string };
export function CompanyStory({ symbol, locale, generated }: {
  symbol: string; locale: "es" | "en";
  generated?: GeneratedCompanyStory | null;
}) {
  const id = useId();
  const story = companyStoryFor(symbol) ?? generated;
  if (!story) return null;
  const image = artwork[symbol.replace(/\.(?=[A-Z]$)/, "-")];
  const imageSrc = image?.src ?? (symbol === "NYSE:DELL" && generated?.image === "/brand/visual-stories/dell-business.webp" ? generated.image : undefined);
  const copy = story[locale];
  return <figure className="avs avs-company-comic" data-panels="4" data-generated-art={generated ? "" : undefined} data-company-story={symbol} aria-labelledby={id} data-arkez-localized>
    <header>
      <div className="avs-company-masthead">
        <img src="/brand/logo.webp" width={340} height={123} alt="Arkez Invest" />
        <span>Visual Stories</span>
      </div>
      <h3 id={id}><span>{symbol.split(":").at(-1)}</span> {copy.title}</h3>
      {!imageSrc && <p>{locale === "es" ? "Versión de lectura. La ilustración aún no está disponible." : "Reading version. The illustration is not available yet."}</p>}
    </header>
    <ol className="avs-panels" aria-label={locale === "es" ? "Historia en cuatro viñetas" : "Four-panel story"}>
      {copy.captions.map((caption, i) => <li key={i} data-panel={i + 1}>
        {imageSrc ? <div className="avs-art">
          <img src={imageSrc} width={image?.width ?? 1200} height={image?.height ?? (symbol.endsWith(":DELL") ? 800 : 774)} alt="" loading="lazy" decoding="async" />
          <span className="avs-dialogue">{copy.prompts[i]}</span>
          <span className="avs-panel-number" aria-hidden="true">{i + 1}</span>
        </div> : <strong className="avs-company-caption">{copy.prompts[i]}</strong>}
        <div className="avs-company-caption">
          <p>{caption.replace(/^\s*(?:panel|viñeta)\s+[1-4]\s*[:.·-]\s*/i, "")}</p>
          {i === 3 && <div className="avs-company-watch">
            <strong>{locale === "es" ? "Claves a vigilar" : "What to watch"}</strong>
            <ul role="list">{copy.watch.map((item) => <li key={item}><Check size={14} aria-hidden="true" />{item}</li>)}</ul>
          </div>}
        </div>
      </li>)}
    </ol>
    <figcaption>
      <p><Lightbulb size={24} aria-hidden="true" />{copy.takeaway}</p>
      <a href={story.source} target="_blank" rel="noopener noreferrer">
        {locale === "es" ? "Consultar la fuente" : "Read the source"} <ArrowUpRight size={15} aria-hidden="true" />
      </a>
      {story.outlookSource && <a className="avs-outlook-source" href={story.outlookSource} target="_blank" rel="noopener noreferrer">
        {locale === "es" ? "Fuente sobre los planes futuros" : "Source on future plans"} <ArrowUpRight size={15} aria-hidden="true" />
      </a>}
    </figcaption>
  </figure>;
}
