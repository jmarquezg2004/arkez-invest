"use client";

import { ArrowUpRight, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { asksIsaForTradeAdvice, isaLinkSections, isaTradeBoundary, isaVerifiedIssuerAnswer, screenIsaAnswer } from "@/lib/isa-policy.mjs";
import { useLanguage } from "./language";
import { base } from "./routes";
import { answerFromLibrary, type IsaAnswer } from "./isa-knowledge";
import { answerFromSite } from "./isa-site-guide";
import { answerOnDevice, isaLocalAvailability } from "./isa-local-model";

const text = {
  es: {
    launch: "Pregúntale a ISA", name: "ISA · Asistente de Arkez", close: "Cerrar asistente",
    intro: "Pide un ejemplo de lo que estás leyendo o encuentra una guía para seguir.",
    example: "¿Me das un ejemplo?", resources: "Ver una guía", reading: "Estás leyendo",
    label: "Tu pregunta", ask: "Preguntar", waiting: "Buscando una explicación…",
    note: "Ayuda educativa. Evita incluir datos personales o financieros.",
    unavailable: "No encontré una respuesta en la biblioteca y el servicio de preguntas abiertas no está disponible. Puedes consultar los informes de Arkez Research.",
    download: "Descargar IA en este navegador",
    downloading: "Preparando el modelo en este navegador…",
    localModel: "Respuesta generada en este navegador. Verifica los datos antes de usarlos.",
    quota: "El servicio de preguntas abiertas alcanzó su límite temporal. Las respuestas de la biblioteca siguen disponibles.",
    daily: "Llegaste al límite diario gratis de preguntas abiertas. Con tu cuenta puedes seguir a 1 crédito por pregunta; si no tienes créditos, vuelve mañana o mira los planes. Las respuestas de la biblioteca siguen disponibles.",
    dailyMember: "Llegaste al límite diario de tu plan y no te quedan créditos para preguntas extra. Se renueva mañana.",
    error: "ISA no pudo responder esta vez. Prueba con un ejemplo guiado.",
    link: "Abrir recurso",
    more: "Si quieres profundizar, solicita un servicio, reporte o informe de Arkez Invest.",
    request: "Contactar a Arkez Invest",
  },
  en: {
    launch: "Ask ISA", name: "ISA · Arkez assistant", close: "Close assistant",
    intro: "Ask for an example of what you're reading or find a guide to keep learning.",
    example: "Can you give an example?", resources: "Find a guide", reading: "You're reading",
    label: "Your question", ask: "Ask", waiting: "Looking for an explanation…",
    note: "For learning. Please leave out personal and financial information.",
    unavailable: "I couldn't find an answer in the library, and the open-question service is unavailable. You can browse Arkez Research reports.",
    download: "Download AI in this browser",
    downloading: "Setting up the model in this browser…",
    localModel: "Answer generated in this browser. Verify facts before relying on them.",
    quota: "The open-question service reached its temporary limit. Library answers are still available.",
    daily: "You reached today's free limit for open questions. With an account you can keep going at 1 credit per question; with no credits, come back tomorrow or see the plans. Library answers are still available.",
    dailyMember: "You reached your plan's daily limit and have no credits left for extra questions. It resets tomorrow.",
    error: "ISA couldn't answer this time. Try a guided example.",
    link: "Open resource",
    more: "To explore further, request a service or report from Arkez Invest.",
    request: "Contact Arkez Invest",
  },
};

const lessons = [
  {
    cue: /objetivo|goal/i,
    es: "Isa quiere pagar un curso de fotografía de USD 180. Si ya tiene USD 60, le faltan USD 120. Así convierte un propósito general en una meta concreta.",
    en: "Isa wants to pay for a USD 180 photography course. If she's saved USD 60, she needs another USD 120. She now has a clear goal.",
  },
  {
    cue: /necesitar|plazo|deadline|when will|matrícula|fixed/i,
    es: "La matrícula vence en junio. Si el dinero solo está disponible en agosto, hay un desfase de dos meses. Escribe las dos fechas en el mismo calendario.",
    en: "Tuition is due in June. If the money is only available in August, there's a two-month gap. Put both dates on the same calendar.",
  },
  {
    cue: /pérdida|loss|caída|riesgo|risk|volatil/i,
    es: "Si Isa tiene USD 180 reservados para la matrícula y su saldo cae USD 30, le quedan USD 150. El ejercicio es calcular cómo la caída cambia la fecha o el importe que aún necesita.",
    en: "If Isa has reserved USD 180 for tuition and her balance drops by USD 30, she's left with USD 150. Work out how that changes the timing or the amount she still needs.",
  },
  {
    cue: /cost|comisión|fees/i,
    es: "En una simulación de USD 200, la opción A cobra USD 5 por abrir y USD 2 al mes. La B cobra USD 3 al mes. Compara el costo total de seis meses en ambas.",
    en: "In a fictional USD 200 example, option A charges USD 5 to open and USD 2 per month. Option B charges USD 3 per month. Compare their totals over six months.",
  },
  {
    cue: /fuentes|verificar|source|checking/i,
    es: "Dos informes muestran cifras distintas. Antes de compararlas, comprueba qué periodo cubren y si están en USD o en millones de USD.",
    en: "Two reports show different figures. First check their reporting periods and whether they're in dollars or millions of dollars.",
  },
  {
    cue: /liquidez|cash flow|liquidity|caja/i,
    es: "Un negocio factura USD 900 hoy y cobra en 30 días. Si paga USD 300 de alquiler esta semana, apunta el cobro y el pago en fechas distintas para revisar el efectivo disponible.",
    en: "A business invoices USD 900 today and is paid in 30 days. If USD 300 rent is due this week, plot the payment and the receipt separately to see how much cash is available.",
  },
];

export function IsaAssistant() {
  const { locale } = useLanguage();
  const copy = text[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const [context, setContext] = useState({ heading: "", excerpt: "" });
  const [docked, setDocked] = useState(false);

  useEffect(() => {
    // Step aside while the hero or the footer is on screen so the launcher never covers CTAs or legal links.
    const targets = [...document.querySelectorAll(".nx-hero, .nx-tour, .ai-preview-footer")];
    if (!targets.length || !("IntersectionObserver" in window)) return;
    const visible = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target);
      setDocked(visible.size > 0);
    }, { threshold: 0.15 });
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, []);
  const [tucked, setTucked] = useState(false);
  useEffect(() => {
    // En celular, se aparta mientras se baja leyendo y vuelve al subir o al detenerse: así no tapa botones ni títulos.
    const phone = matchMedia("(max-width: 640px)");
    let last = scrollY, idle = 0;
    const onScroll = () => {
      if (!phone.matches) return;
      const y = scrollY;
      if (Math.abs(y - last) > 6) setTucked(y > last);
      last = y;
      clearTimeout(idle);
      idle = window.setTimeout(() => setTucked(false), 1200);
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => { removeEventListener("scroll", onScroll); clearTimeout(idle); };
  }, []);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<IsaAnswer | null>(null);
  const [busy, setBusy] = useState<"ask" | "download" | false>(false);
  const [canDownload, setCanDownload] = useState(false);
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    if (dialog.current?.open) dialog.current.close();
  }, [locale]);

  function open() {
    const headings = [...document.querySelectorAll<HTMLElement>(".ai-illustrated-sections h2, .ai-illustrated-sections h3, .ai-workshop-lessons h3")];
    const nearby = headings.filter((node) => node.getBoundingClientRect().top <= innerHeight * .52).at(-1)
      ?? headings[0] ?? document.querySelector<HTMLElement>(".ai-preview-content h1");
    const paragraph = nearby?.nextElementSibling;
    const market = document.querySelector<HTMLElement>("[data-isa-ticker]");
    const bounds = market?.getBoundingClientRect();
    const ticker = bounds && bounds.top < innerHeight && bounds.bottom > 0 ? market?.dataset.isaTicker : undefined;
    setContext({
      heading: ticker ?? nearby?.textContent?.trim().slice(0, 130) ?? "",
      excerpt: !ticker && paragraph?.tagName === "P" ? paragraph.textContent?.trim().slice(0, 360) ?? "" : "",
    });
    setAnswer(null);
    setQuestion("");
    setCanDownload(false);
    dialog.current?.showModal();
  }

  function example() {
    const lesson = lessons.find(({ cue }) => cue.test(context.heading));
    setAnswer({
      message: lesson?.[locale] ?? (locale === "es"
        ? "Elige una cifra del tema que estás leyendo. Escribe qué mide, para qué periodo y de dónde sale. Después cambia un solo supuesto y observa qué parte de tu explicación cambia."
        : "Pick a figure from what you're reading. Write what it measures, which period it covers and where it comes from. Then change one assumption and see what changes in your explanation."),
    });
  }

  async function ask(allowDownload: boolean) {
    if (!question.trim() || request.current) return;
    const verified = isaVerifiedIssuerAnswer(question, locale);
    if (asksIsaForTradeAdvice(question)) {
      const boundary = isaTradeBoundary(locale);
      setAnswer(verified ? { ...verified, message: boundary + " " + verified.message } : { message: boundary, href: base + "/explore/#consultar-ticker" });
      setCanDownload(false);
      return;
    }
    if (verified) {
      setAnswer(verified);
      setCanDownload(false);
      return;
    }
    const local = answerFromLibrary(question, locale);
    const site = answerFromSite(question, locale);
    if (local) {
      const href = local.href ?? site?.href;
      setAnswer({ ...local, href: href ? base + href : undefined });
      setCanDownload(false);
      return;
    }
    // Isa works from the site's own content: a known topic always gets a short answer and the section to read.
    if (site) {
      setAnswer({ ...site, href: site.href ? base + site.href : undefined });
      setCanDownload(false);
      return;
    }
    const current = new AbortController();
    request.current = current;
    setBusy(allowDownload ? "download" : "ask");
    setCanDownload(false);
    try {
      // Primero el servidor (rápido). El modelo de este navegador queda como respaldo si el servidor no responde.
      let response: Response | null = null;
      let result: { answer?: unknown; error?: string; tier?: string; href?: unknown } | null = null;
      if (!allowDownload) {
        response = await fetch("/api/isa", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question: question.trim(), locale, ...context }), signal: AbortSignal.any([current.signal, AbortSignal.timeout(15_000)]),
        }).catch(() => null);
        if (current.signal.aborted) return;
        result = response ? await response.json().catch(() => null) : null;
        if (current.signal.aborted) return;
        const message = response?.ok ? screenIsaAnswer(result?.answer, locale) : undefined;
        if (message) {
          const href = typeof result?.href === "string" && /^\/[a-z0-9/#-]*$/.test(result.href) ? result.href : "/empieza-aqui/";
          setAnswer({ message, href: base + href });
          return;
        }
      }
      const onDevice = await answerOnDevice(question.trim(), locale, context, current.signal, allowDownload).catch(() => undefined);
      if (current.signal.aborted) return;
      if (onDevice) { const linked = isaLinkSections(onDevice); setAnswer({ message: linked.message, localModel: true, href: base + (linked.href ?? "/empieza-aqui/") }); return; }
      if (allowDownload) { setAnswer({ message: copy.error }); return; }
      if (result?.error === "daily-limit") {
        setAnswer(result.tier === "member" ? { message: copy.dailyMember } : { message: copy.daily, href: base + "/planes/" });
      } else {
        setAnswer({ message: response?.status === 429 ? copy.quota : copy.unavailable, href: base + "/research/" });
      }
      const availability = await isaLocalAvailability(locale);
      if (!current.signal.aborted) setCanDownload(availability === "downloadable" || availability === "downloading");
    } catch {
      if (!current.signal.aborted) setAnswer({ message: copy.error });
    } finally {
      if (request.current === current) { request.current = null; setBusy(false); }
    }
  }

  return <div data-arkez-localized>
    <button className="isa-launch" type="button" ref={launcher} aria-haspopup="dialog" aria-label={copy.launch} data-docked={docked || tucked || undefined} tabIndex={docked ? -1 : undefined} onClick={open}>
      <Sparkles aria-hidden="true" size={19} /><span>{copy.launch}</span>
    </button>
    <dialog className="isa-panel" ref={dialog} aria-labelledby="isa-title" onClose={() => {
      request.current?.abort();
      request.current = null;
      setBusy(false);
      launcher.current?.focus();
    }}>
      <header><h2 id="isa-title"><Sparkles aria-hidden="true" size={18} />{copy.name}</h2>
        <button className="isa-close" type="button" aria-label={copy.close} onClick={() => dialog.current?.close()}><X size={20} /></button>
      </header>
      <p>{copy.intro}</p>
      {context.heading && <p className="isa-small">{copy.reading} · {context.heading}</p>}
      <div className="isa-actions">
        <button type="button" disabled={Boolean(busy)} onClick={example}>{copy.example}</button>
        <button type="button" disabled={Boolean(busy)} onClick={() => setAnswer({
          message: locale === "es" ? "La guía de primeros pasos tiene preguntas sobre objetivo, plazo, costos, pérdida y fuentes."
            : "The first steps guide has questions about goals, deadlines, costs, losses and sources.",
          href: base + "/recursos/guias/primeros-pasos/",
        })}>{copy.resources}</button>
      </div>
      <div role="status">{(busy || answer) && <div className="isa-response">
        <p>{busy === "download" ? copy.downloading : busy ? copy.waiting : answer?.message}</p>
        {!busy && answer?.href && <a href={answer.href}>{copy.link}</a>}
        {!busy && answer?.sources && <ul>{answer.sources.map(({ label, href }) => <li key={href}>
          <a href={href} target="_blank" rel="noopener noreferrer">{label}</a>
        </li>)}</ul>}
        {!busy && answer?.localModel && <p className="isa-small">{copy.localModel}</p>}
        {!busy && answer && <div className="isa-follow-up">
          <p>{copy.more}</p>
          <a href={base + "/contacto/"}>{copy.request} <ArrowUpRight size={15} aria-hidden="true" /></a>
        </div>}
      </div>}</div>
      <form onSubmit={(event) => { event.preventDefault(); void ask(false); }}>
        <label htmlFor="isa-question">{copy.label}</label>
        <textarea id="isa-question" value={question} maxLength={360} required onChange={(event) => setQuestion(event.target.value)} aria-describedby="isa-note" />
        <button type="submit" disabled={Boolean(busy)}>{copy.ask}</button>
      </form>
      {canDownload && <div className="isa-actions">
        <button type="button" onClick={() => void ask(true)}>{copy.download}</button>
      </div>}
      <p className="isa-small" id="isa-note">{copy.note}</p>
    </dialog>
  </div>;
}
