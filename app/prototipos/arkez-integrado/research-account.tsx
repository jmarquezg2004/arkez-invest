"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Check, Lock } from "lucide-react";
import "./account.css";
import { base, researchCheckoutPath } from "./routes";
import { useLanguage } from "./language";
import { freeGuide, researchPlans } from "./research-plan-data";
import { ResearchPolicy } from "./research-policy";
import { creditPrices, type CreditItem } from "./plans-data";
import { TowerReward, type TowerStatus } from "./tower-reward";
import { RouteOrder, type RouteStatus } from "./route-order";

type Subscription = { plan: "basico" | "plus"; annual?: boolean; status: "active" | "paused" | "past_due" | "unpaid" | "canceled" | "incomplete" | "other";
  periodStart: number | null; periodEnd: number | null; cancelAtPeriodEnd: boolean; cancelAt: number | null; endedAt: number | null; resumesAt: number | null; startedAt: number | null };
type Order = { id: string; item: CreditItem | "ruta"; credits: number; details: string; status: "pending" | "delivered" | "refunded"; created_at: number };
type Wallet = { available: number; freeLeft: number; freeMonthly: number; paid: number; granted: number; renews: number;
  usage: Partial<Record<CreditItem, { count: number; credits: number }>>; movements: { at: number; delta: number; kind: string; item: CreditItem | "torre" | "ruta" }[]; orders: Order[] };
type Isa = { tier: "free" | "member"; questions: number; left: number; resets: number };
type Account = { email: string; tower?: TowerStatus | null; route?: RouteStatus | null; remaining: number; isa?: Isa | null; wallet?: Wallet; subscription?: Subscription | null; guideSent?: boolean; marketingConsent?: boolean; stories: string[]; payments: { plan: string; created_at: number; invoice_url: string | null; sent_at: number | null }[] };

const copy = {
  es: {
    title: "Mi cuenta", intro: "Tu plan, tus créditos, tus pedidos y tus pagos en un solo lugar.",
    unavailable: "El registro aún no está habilitado en esta vista de prueba.", loading: "Cargando tu cuenta…",
    google: "Continuar con Google", instructions: "Entra o crea tu cuenta con Google. No guardamos tu contraseña.",
    loginError: "No pudimos completar el acceso con Google. Intenta de nuevo.",
    error: "No pudimos completar la operación. Comprueba los datos o intenta de nuevo.",
    simulated: "El pedido simulado no aparece en el historial de pagos.",
    returned: "Si acabas de pagar, entra con la misma cuenta de Google con la que iniciaste el pedido. La factura y el material aparecen cuando Stripe confirma el pago y Arkez completa la entrega.",
    returnToStory: "Retomar la consulta", reload: "Actualizar pagos", resume: "Volver al pedido",
    billing: "Administrar o cancelar mi suscripción", credits: "Consultas disponibles", stories: "Historias consultadas", payments: "Pagos de prueba",
    invoice: "Ver factura", sent: "Material enviado por correo", pending: "Entrega pendiente", logOut: "Cerrar sesión", plans: "Ver planes y créditos", contact: "¿Dudas? Escríbenos", payer: "Cuenta",
    guideOffer: "Al entrar por primera vez te enviamos gratis la Guía de comparación en PDF.",
    consent: "Quiero recibir novedades y recursos de Arkez por correo (opcional).",
    guideSent: "Guía de comparación enviada a tu correo.", guidePending: "Tu Guía de comparación está en camino. Si no llega, vuelve a entrar más tarde.",
    consentOn: "Recibes novedades de Arkez.", consentOff: "No recibes novedades de Arkez.", consentEnable: "Recibir novedades", consentDisable: "Dejar de recibir novedades",
    workshop: "Suscribirme al plan Plus (USD 49 al mes, incluye Taller y Guía Premium)",
    notice: "Contenido educativo; no constituye asesoría de inversión personalizada.",
    dash: "Tu plan", free: "Gratis", freeNote: "Una Visual Story de regalo y la Guía de comparación. Suscríbete para tener créditos cada mes.",
    status: { active: "Activa", paused: "En pausa", past_due: "Pago pendiente", unpaid: "Pago pendiente", canceled: "Cerrada", incomplete: "Pago incompleto", other: "En revisión", ending: "Termina pronto" },
    next: "Próximo cobro", ends: "Termina el", ended: "Cerró el", resumes: "Se reanuda el", since: "Suscrito desde", period: "Periodo actual",
    retry: "Stripe no pudo cobrar. Actualiza tu tarjeta para no perder el plan.", endingNote: "Cancelaste la renovación: conservas el plan y los créditos hasta esa fecha.",
    pausedNote: "No se cobra mientras está en pausa. Tus créditos acumulados siguen disponibles.",
    left: "Visual Stories disponibles", used: "usadas", of: "de", creditsNote: (n: number) => `${n} créditos acumulados · 3 créditos por Visual Story`,
    includes: "Incluye", upgrade: "Pasar a Plus", subscribe: "Ver planes", unknown: "No pudimos leer el estado en Stripe ahora. Tus pagos y créditos están abajo.",
    history: "Historial",
    isaTitle: "Preguntas a Isa hoy", isaOf: "de", isaResets: "Se renuevan a las", isaAfter: "Después, cada pregunta usa 1 crédito.", isaNone: "Hoy ya usaste tus preguntas incluidas.",
    balance: "Créditos disponibles", freePart: (n: number, m: number) => `${n} de ${m} gratis este mes`, paidPart: (n: number) => `${n} pagados o ganados, se acumulan`,
    renews: "Los gratis se renuevan el", menu: "A pedido, con créditos", menuNote: "Lo que se produce para ti. Primero se usan los créditos gratis del mes.",
    colItem: "Qué pides", colCost: "Costo", colUsed: "Usados este mes", colLeft: "Te alcanza para",
    ask: "Pedir", askNow: "Pedir ahora", cancel: "Cancelar", detailsLabel: "¿Qué necesitas? (empresa, plataforma o tema)",
    ordered: "Pedido recibido. Te escribimos al correo de tu cuenta; si no podemos entregarlo, te devolvemos los créditos.",
    orderError: { credits: "No te alcanzan los créditos.", "monthly-limit": "Ya pediste tu sesión de este mes.", "plan-required": "La sesión en vivo es para Básico o Plus.", included: "Ya viene incluida en tu plan Plus.", details: "Escribe entre 3 y 500 caracteres.", other: "No pudimos registrar el pedido. Intenta de nuevo." },
    auto: "Automático", included: "Incluida", open: "Abrir", movementsTitle: "Movimientos", ordersTitle: "Tus pedidos",
    kinds: { spend: "Gasto", refund: "Devolución", adjust: "Ajuste" }, prize: "Premio", statuses: { pending: "En preparación", delivered: "Entregado", refunded: "Créditos devueltos" },
  },
  en: {
    title: "My account", intro: "Your plan, credits, orders and payments in one place.",
    unavailable: "Account registration is not enabled in this preview yet.", loading: "Loading your account…",
    google: "Continue with Google", instructions: "Sign in or create your account with Google. We never store your password.",
    loginError: "We couldn’t complete the Google sign-in. Please try again.",
    error: "We couldn't complete the request. Check your details or try again.",
    simulated: "The simulated order does not appear in your payment history.",
    returned: "If you just paid, sign in with the same Google account you used to start the order. The invoice and materials appear once Stripe confirms the payment and Arkez completes delivery.",
    returnToStory: "Resume lookup", reload: "Refresh payments", resume: "Return to your order",
    billing: "Manage or cancel my subscription", credits: "Available lookups", stories: "Stories you’ve opened", payments: "Test payments",
    invoice: "View invoice", sent: "Materials emailed", pending: "Delivery pending", logOut: "Sign out", plans: "See plans and credits", contact: "Questions? Contact us", payer: "Account",
    guideOffer: "The first time you sign in, we’ll send you the Comparison Guide PDF for free.",
    consent: "I want to receive Arkez news and resources by email (optional).",
    guideSent: "Comparison Guide sent to your email.", guidePending: "Your Comparison Guide is on its way. If it doesn’t arrive, sign in again later.",
    consentOn: "You receive Arkez news.", consentOff: "You don’t receive Arkez news.", consentEnable: "Receive news", consentDisable: "Stop receiving news",
    workshop: "Subscribe to Plus (USD 49 a month, includes the Workshop and Premium Guide)",
    notice: "Educational content; it does not constitute personalized investment advice.",
    dash: "Your plan", free: "Free", freeNote: "One free Visual Story and the Comparison Guide. Subscribe to get credits every month.",
    status: { active: "Active", paused: "Paused", past_due: "Payment due", unpaid: "Payment due", canceled: "Closed", incomplete: "Incomplete payment", other: "Under review", ending: "Ending soon" },
    next: "Next charge", ends: "Ends on", ended: "Closed on", resumes: "Resumes on", since: "Subscribed since", period: "Current period",
    retry: "Stripe couldn’t charge your card. Update it to keep your plan.", endingNote: "You cancelled renewal: you keep the plan and credits until that date.",
    pausedNote: "No charges while paused. Your accumulated credits remain available.",
    left: "Visual Stories available", used: "used", of: "of", creditsNote: (n: number) => `${n} accumulated credits · 3 credits per Visual Story`,
    includes: "Includes", upgrade: "Upgrade to Plus", subscribe: "See plans", unknown: "We couldn’t read your status from Stripe right now. Payments and credits are below.",
    history: "History",
    isaTitle: "Questions to Isa today", isaOf: "of", isaResets: "They reset at", isaAfter: "After that, each question uses 1 credit.", isaNone: "You’ve used today’s included questions.",
    balance: "Credits available", freePart: (n: number, m: number) => `${n} of ${m} free this month`, paidPart: (n: number) => `${n} paid or earned, they roll over`,
    renews: "Free credits renew on", menu: "On request, with credits", menuNote: "Things produced for you. Free monthly credits are used first.",
    colItem: "What you order", colCost: "Cost", colUsed: "Used this month", colLeft: "You can get",
    ask: "Order", askNow: "Order now", cancel: "Cancel", detailsLabel: "What do you need? (company, platform or topic)",
    ordered: "Order received. We’ll email you; if we can’t deliver it, your credits come back.",
    orderError: { credits: "You don’t have enough credits.", "monthly-limit": "You already booked this month’s session.", "plan-required": "Live sessions are for Basic or Plus.", included: "It’s already included in your Plus plan.", details: "Write between 3 and 500 characters.", other: "We couldn’t place the order. Try again." },
    auto: "Automatic", included: "Included", open: "Open", movementsTitle: "Activity", ordersTitle: "Your orders",
    kinds: { spend: "Spent", refund: "Refund", adjust: "Adjustment" }, prize: "Reward", statuses: { pending: "In progress", delivered: "Delivered", refunded: "Credits refunded" },
  },
};

const itemNames: Record<CreditItem, string> = {
  isa: "Question to Isa (AI assistant)", backtest: "Backtesting lab run", story: "Visual Story of a new company", unboxing: "Company unboxing on request",
  alerta: "Custom Radar alert", plataforma: "Platform explained for you", dd: "Due diligence on request, with model", revision: "Review of your own due diligence",
  sesion: "Live 30-minute session", guia: "Premium Guide PDF",
};
const itemNotes: Partial<Record<CreditItem, string>> = {
  isa: "Only beyond your free daily limit", backtest: "Charged each time you run a test", story: "AI-generated from its official report",
  alerta: "Per month", plataforma: "Written guide on the platform you choose", sesion: "Basic: max 1 a month · Plus: 1 included", guia: "Included in Plus",
};

const planNames = { basico: { es: "Plan Básico", en: "Basic plan" }, plus: { es: "Plan Plus", en: "Plus plan" } };
const planPrices = { basico: "USD 20", plus: "USD 49" };
const freePoints = { es: freeGuide.points, en: ["PDF guide sent to your email", "Checklist to compare costs, risk and liquidity", "One Research lookup included in your account"] };
const planPoints = {
  basico: { es: researchPlans[0].points, en: ["200 credits a month", "Catalog Research reports and Excel models included", "More daily questions to Isa"] },
  plus: { es: researchPlans[1].points, en: ["600 credits a month", "Arkez Workshop + Premium Guide by email with the first charge", "1 live 30-min session a month", "Subscriber library: monthly Radar PDF and new guide versions", "More daily questions to Isa"] },
};

function PlanDashboard({ account, locale, busy, onPortal }: { account: Account; locale: "es" | "en"; busy: boolean; onPortal: () => void }) {
  const text = copy[locale];
  const sub = account.subscription;
  const paid = account.payments.some(({ plan }) => plan === "basico" || plan === "plus");
  const date = (ms: number | null) => ms ? new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(ms) : "—";
  const wallet = account.wallet;
  const ending = sub?.status === "active" && sub.cancelAtPeriodEnd;
  const state = sub ? (ending ? "ending" : sub.status) : paid ? "other" : "free";
  const now = Date.now();
  const progress = sub?.periodStart && sub.periodEnd && sub.periodEnd > sub.periodStart
    ? Math.min(100, Math.max(0, (now - sub.periodStart) / (sub.periodEnd - sub.periodStart) * 100)) : null;
  const milestone = !sub ? null
    : sub.status === "canceled" ? [text.ended, date(sub.endedAt ?? sub.cancelAt)]
    : sub.status === "paused" ? [text.resumes, sub.resumesAt ? date(sub.resumesAt) : "—"]
    : ending ? [text.ends, date(sub.cancelAt ?? sub.periodEnd)]
    : [text.next, date(sub.periodEnd)];
  const plan = sub?.plan;
  return <section className="acd" aria-label={text.dash}>
    <article className="acd-plan" data-state={state}>
      <header>
        <p className="acd-kicker">{text.dash}</p>
        <span className="acd-badge">{state === "free" ? text.free : text.status[state as keyof typeof text.status]}</span>
      </header>
      <h2>{plan ? planNames[plan][locale] : paid ? text.payments : text.free}</h2>
      {plan && <p className="acd-price"><strong>{sub?.annual ? "USD 490" : planPrices[plan]}</strong> {sub?.annual ? (locale === "es" ? "al año · 600 créditos cada mes" : "a year · 600 credits every month") : locale === "es" ? "al mes" : "a month"}</p>}
      {!sub && <p>{paid ? text.unknown : text.freeNote}</p>}
      {milestone && <div className="acd-milestone"><span>{milestone[0]}</span><strong>{milestone[1]}</strong></div>}
      {sub && progress !== null && sub.status !== "canceled" && <div className="acd-period">
        <div className="acd-track" role="img" aria-label={`${text.period}: ${date(sub.periodStart)} – ${date(sub.periodEnd)}`}><i style={{ width: `${progress}%` }} /></div>
        <p><span>{date(sub.periodStart)}</span><span>{date(sub.periodEnd)}</span></p>
      </div>}
      {sub?.status === "past_due" || sub?.status === "unpaid" ? <p className="acd-alert">{text.retry}</p>
        : ending ? <p className="acd-note">{text.endingNote}</p> : sub?.status === "paused" ? <p className="acd-note">{text.pausedNote}</p> : null}
      {sub?.startedAt && <p className="acd-since">{text.since} {date(sub.startedAt)}</p>}
      <div className="acd-actions">
        {paid && <button type="button" className="acd-primary" disabled={busy} onClick={onPortal}>{text.billing}</button>}
        {plan !== "plus" && <a className={paid ? "acd-secondary" : "acd-primary"} href={researchCheckoutPath + "?plan=plus"}>{paid ? text.upgrade : text.subscribe} <ArrowUpRight size={15} aria-hidden="true" /></a>}
      </div>
    </article>
    <article className="acd-credits">
      <p className="acd-kicker">{text.balance}</p>
      <p className="acd-big">{wallet ? wallet.available : account.remaining * 3}</p>
      {wallet && <>
        <div className="acd-meter acd-split" role="img" aria-label={text.freePart(wallet.freeLeft, wallet.freeMonthly)}>
          <i style={{ width: `${wallet.freeLeft / Math.max(1, wallet.available, wallet.freeMonthly) * 100}%` }} />
          <b style={{ width: `${Math.max(0, wallet.paid) / Math.max(1, wallet.available, wallet.freeMonthly) * 100}%` }} />
        </div>
        <p className="acd-small"><span className="acd-key acd-key-free" />{text.freePart(wallet.freeLeft, wallet.freeMonthly)}</p>
        {wallet.paid > 0 && <p className="acd-small"><span className="acd-key acd-key-paid" />{text.paidPart(wallet.paid)}</p>}
        <p className="acd-small">{text.renews} {date(wallet.renews)}</p>
      </>}
      {account.isa && <div className="acd-isa">
        <p className="acd-kicker">{text.isaTitle}</p>
        <p className="acd-isa-count"><strong>{account.isa.left}</strong> {text.isaOf} {account.isa.questions}</p>
        <div className="acd-meter" role="img" aria-label={`${text.isaTitle}: ${account.isa.left} ${text.isaOf} ${account.isa.questions}`}>
          <i style={{ width: `${account.isa.left / Math.max(1, account.isa.questions) * 100}%` }} />
        </div>
        <p className="acd-small">{account.isa.left === 0 ? text.isaNone + " " : ""}{text.isaResets} {new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(account.isa.resets)}. {text.isaAfter}</p>
      </div>}
    </article>
    {(plan || !paid) && <article className="acd-features">
      <p className="acd-kicker">{text.includes}</p>
      <ul>{(plan ? planPoints[plan][locale] : freePoints[locale]).map((point) => <li key={point}><Check size={16} aria-hidden="true" />{point}</li>)}</ul>
    </article>}
  </section>;
}

function CreditMenu({ account, locale, onChange }: { account: Account; locale: "es" | "en"; onChange: () => Promise<void> }) {
  const text = copy[locale];
  const wallet = account.wallet;
  const [open, setOpen] = useState<CreditItem | null>(null);
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  if (!wallet) return null;
  const plan = account.subscription && account.subscription.status !== "canceled" ? account.subscription.plan : null;
  const date = (ms: number) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(ms);
  // Las rutas tienen su propia sección.
  const orders = wallet.orders.filter((order) => order.item !== "ruta");
  const name = (id: CreditItem | "torre" | "ruta") => id === "ruta" ? (locale === "es" ? "Ruta educativa" : "Educational route") : id === "torre" ? (locale === "es" ? "La Torre del Ahorro" : "Savings Tower") : locale === "es" ? creditPrices.find((row) => row.id === id)?.item ?? id : itemNames[id];
  async function send(item: CreditItem) {
    setSending(true); setMessage(null);
    try {
      const response = await fetch("/api/research/cuenta", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "order", item, details }) });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) { setMessage({ ok: false, text: text.orderError[body?.error as keyof typeof text.orderError] ?? text.orderError.other }); return; }
      setMessage({ ok: true, text: text.ordered }); setOpen(null); setDetails("");
      await onChange();
    } catch { setMessage({ ok: false, text: text.orderError.other }); } finally { setSending(false); }
  }
  return <section className="acd-menu" aria-labelledby="acd-menu-title">
    <header><h2 id="acd-menu-title">{text.menu}</h2><p>{text.menuNote}</p></header>
    {message && <p className={message.ok ? "acd-ok" : "acd-alert"} role="status">{message.text}</p>}
    <div className="acd-table-wrap"><table className="acd-table">
      <thead><tr><th scope="col">{text.colItem}</th><th scope="col">{text.colCost}</th><th scope="col">{text.colUsed}</th><th scope="col">{text.colLeft}</th><th scope="col"><span className="sr-only">{text.ask}</span></th></tr></thead>
      <tbody>{creditPrices.map((row) => {
        const used = wallet.usage[row.id];
        const included = (row.id === "guia" && plan === "plus") || (row.id === "sesion" && plan === "plus");
        const reach = Math.floor(wallet.available / row.credits);
        const note = locale === "es" ? row.note : itemNotes[row.id];
        return [<tr key={row.id} data-open={open === row.id || undefined}>
          <th scope="row">{name(row.id)}{note && <small>{note}</small>}</th>
          <td data-label={text.colCost}>{row.credits}</td>
          <td data-label={text.colUsed}>{used ? `${used.count} · ${used.credits} cr.` : "—"}</td>
          <td data-label={text.colLeft}><strong>{included ? text.included : reach}</strong></td>
          <td className="acd-cell-action">{row.order && !(row.id === "guia" && plan === "plus")
            ? <button type="button" className="acd-ask" disabled={sending || (!included && reach < 1) || (row.id === "sesion" && !plan)}
              aria-expanded={open === row.id} onClick={() => { setOpen(open === row.id ? null : row.id); setMessage(null); }}>{text.ask}</button>
            : row.id === "story" ? <a className="acd-ask" href={base + "/research/#consultar-ticker"}>{text.open}</a>
            : row.id === "backtest" ? <a className="acd-ask" href={base + "/radar/#laboratorio"}>{text.open}</a>
            : <span className="acd-auto">{row.id === "guia" ? text.included : text.auto}</span>}</td>
        </tr>, open === row.id && <tr key={row.id + "-form"} className="acd-form-row"><td colSpan={5}>
          <form onSubmit={(event) => { event.preventDefault(); void send(row.id); }}>
            <label htmlFor={"acd-details-" + row.id}>{text.detailsLabel}</label>
            <textarea id={"acd-details-" + row.id} value={details} maxLength={500} rows={2} required minLength={3} onChange={(event) => setDetails(event.target.value)} />
            <div className="acd-actions">
              <button type="submit" className="acd-primary" disabled={sending}>{text.askNow} · {included ? 0 : row.credits} cr.</button>
              <button type="button" className="acd-secondary" onClick={() => setOpen(null)}>{text.cancel}</button>
            </div>
          </form>
        </td></tr>];
      })}</tbody>
    </table></div>
    <div className="acd-logs">
      {orders.length > 0 && <div><h3>{text.ordersTitle}</h3><ul>{orders.map((order) => <li key={order.id}>
        <span>{name(order.item)} · {order.details}</span><span className="acd-status" data-status={order.status}>{text.statuses[order.status]}</span>
        <small>{date(order.created_at)} · {order.credits} cr.</small></li>)}</ul></div>}
      {wallet.movements.length > 0 && <div><h3>{text.movementsTitle}</h3><ul>{wallet.movements.map((move, index) => <li key={index}>
        <span>{move.item === "torre" ? text.prize : text.kinds[move.kind as keyof typeof text.kinds] ?? move.kind} · {name(move.item)}</span>
        <strong data-sign={move.delta < 0 ? "-" : "+"}>{move.delta > 0 ? "+" : ""}{move.delta}</strong><small>{date(move.at)}</small></li>)}</ul></div>}
    </div>
  </section>;
}

type LibraryItem = { id: string; kind: "radar" | "guia"; edition: string; date: string; title: string; summary: string; changes?: string[]; pages?: number };
const libraryCopy = {
  es: { title: "Biblioteca del suscriptor", note: "Cada mes, una edición nueva del Radar en PDF y la versión vigente de la Guía Premium. Lo que descargas es tuyo aunque canceles.",
    radar: "Radar mensual", guia: "Guía Premium", download: "Descargar PDF", pages: "páginas", changes: "Qué cambió",
    locked: "Incluida en el Plan Plus. Suscríbete para descargar cada edición.", unlock: "Pasar a Plus", empty: "Pronto llega la primera edición." },
  en: { title: "Subscriber library", note: "A new monthly Radar PDF and the current Premium Guide version. What you download is yours even if you cancel.",
    radar: "Monthly Radar", guia: "Premium Guide", download: "Download PDF", pages: "pages", changes: "What changed",
    locked: "Included in the Plus plan. Subscribe to download every edition.", unlock: "Upgrade to Plus", empty: "The first edition is on its way." },
};

function SubscriberLibrary({ locale }: { locale: "es" | "en" }) {
  const text = libraryCopy[locale];
  const [library, setLibrary] = useState<{ open: boolean; items: LibraryItem[] } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/research/biblioteca", { signal: controller.signal }).then((response) => response.ok ? response.json() : null)
      .then(setLibrary).catch(() => null);
    return () => controller.abort();
  }, []);
  if (!library) return null;
  const date = (iso: string) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso + "T12:00:00Z"));
  return <section className="acd-menu acd-library" aria-labelledby="acd-library-title" data-open={library.open}>
    <header><h2 id="acd-library-title">{text.title}</h2><p>{text.note}</p></header>
    {library.items.length === 0 ? <p>{text.empty}</p> : <ul>{library.items.map((item) => <li key={item.id}>
      <div>
        <p className="acd-kicker">{item.kind === "radar" ? text.radar : text.guia} · {date(item.date)}</p>
        <h3>{item.title}</h3>
        <p>{item.summary}</p>
        {item.changes && item.changes.length > 0 && <><p className="acd-small"><b>{text.changes}</b></p><ul className="acd-changes">{item.changes.map((change) => <li key={change}>{change}</li>)}</ul></>}
      </div>
      {library.open ? <a className="acd-primary acd-download" href={"/api/research/biblioteca?archivo=" + encodeURIComponent(item.id)} download>
        {text.download}{item.pages ? ` · ${item.pages} ${text.pages}` : ""}</a>
        : <span className="acd-lock"><Lock size={20} aria-hidden="true" /><span className="sr-only">{text.locked}</span></span>}
    </li>)}</ul>}
    {!library.open && <p className="acd-note">{text.locked} <a href={researchCheckoutPath + "?plan=plus"}>{text.unlock} <ArrowUpRight size={14} aria-hidden="true" /></a></p>}
  </section>;
}

export function ResearchAccount() {
  const { locale } = useLanguage();
  const text = copy[locale];
  const [account, setAccount] = useState<Account | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const [consent, setConsent] = useState(false);
  const [back, setBack] = useState("");
  const [loginFailed, setLoginFailed] = useState(false);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [arrival, setArrival] = useState("");
  const [plan, setPlan] = useState("");
  const [ticker, setTicker] = useState("");

  async function refresh(signal?: AbortSignal) {
    const response = await fetch("/api/research/cuenta", { signal });
    setAccount(response.ok ? await response.json() : null);
    setStatus(response.ok || response.status === 401 ? "ready" : "unavailable");
  }

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams(window.location.search);
    setArrival(query.get("pedido") ?? "");
    setLoginFailed(query.get("acceso") === "error");
    query.delete("acceso");
    setBack(window.location.pathname + (query.size ? "?" + query : ""));
    const selected = query.get("plan");
    const requested = query.get("ticker") ?? "";
    if (/^(?:[A-Z]{1,12}:)?[A-Z][A-Z0-9.-]{0,11}$/.test(requested)) setTicker(requested);
    if (researchPlans.some(({ id }) => id === selected)) setPlan(selected ?? "");
    void refresh(controller.signal).catch(() => { if (!controller.signal.aborted) setStatus("unavailable"); });
    return () => controller.abort();
  }, []);

  async function openPortal() {
    setBusy(true); setError(false);
    try {
      const response = await fetch("/api/research/cuenta", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "billing" }) });
      const url = URL.parse((await response.json().catch(() => ({}))).portal ?? "");
      if (!response.ok || url?.origin !== "https://billing.stripe.com") throw new Error();
      window.location.assign(url.href);
    } catch { setError(true); setBusy(false); }
  }

  async function logOut() {
    setError(false);
    setBusy(true);
    try {
      const response = await fetch("/api/research/cuenta", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "logout" }),
      });
      if (!response.ok) throw new Error();
      await refresh();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return <main className="ai-checkout" data-arkez-localized>
    <div className="container-shell">
      <header className="ai-checkout-header"><p className="eyebrow">Arkez Invest</p><h1>{text.title}</h1><p>{text.intro}</p></header>
      {status === "ready" && account && <PlanDashboard account={account} locale={locale} busy={busy} onPortal={() => void openPortal()} />}
      {status === "ready" && account && <ResearchPolicy locale={locale} />}
      {status === "ready" && account?.tower && <TowerReward tower={account.tower} locale={locale} onChange={() => refresh()} />}
      {status === "ready" && account?.route && <RouteOrder route={account.route} available={account.wallet?.available ?? 0} locale={locale} onChange={() => refresh()} />}
      {status === "ready" && account && <CreditMenu account={account} locale={locale} onChange={() => refresh()} />}
      {status === "ready" && account && <SubscriberLibrary locale={locale} />}
      <section className="ai-checkout-summary" aria-label={text.payer}>
        {arrival === "simulado" && <p>{text.simulated}</p>}
        {arrival === "stripe" && <p>{text.returned}</p>}
        {status !== "ready" ? <p role="status">{status === "loading" ? text.loading : text.unavailable}</p>
          : account ? <>
            <h2>{account.email}</h2>
            <p>{account.guideSent ? text.guideSent : text.guidePending}</p>
            <p>{account.marketingConsent ? text.consentOn : text.consentOff}{" "}
              <button type="button" disabled={busy} onClick={async () => {
                setBusy(true); setError(false);
                try {
                  const response = await fetch("/api/research/cuenta", { method: "POST", headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "consent", consent: !account.marketingConsent }) });
                  if (!response.ok) throw new Error();
                  await refresh();
                } catch { setError(true); } finally { setBusy(false); }
              }}>{account.marketingConsent ? text.consentDisable : text.consentEnable}</button></p>
            {account.stories.length > 0 && <><h3>{text.stories}</h3><ul>{account.stories.map(ticker => <li key={ticker}>
              <a href={base + "/research/?ticker=" + encodeURIComponent(ticker)}>{ticker} <ArrowUpRight size={14} aria-hidden="true" /></a>
            </li>)}</ul></>}
            {account.payments.length > 0 && <><h3>{text.history}</h3><ul className="acd-history">{account.payments.map((payment, index) => <li key={index}>
              {researchPlans.find(({ id }) => id === payment.plan)?.name ?? (payment.plan === "taller" ? "Taller Arkez + Guía Premium" : payment.plan)} · {new Intl.DateTimeFormat(locale).format(payment.created_at)}
              {" · "}{payment.sent_at ? text.sent : text.pending}
              {payment.invoice_url && <>{" · "}<a href={payment.invoice_url} target="_blank" rel="noopener noreferrer">{text.invoice}</a></>}
            </li>)}</ul></>}
            {ticker && <p><a href={base + "/research/?ticker=" + encodeURIComponent(ticker) + "#consultar-ticker"}>{text.returnToStory} <ArrowUpRight size={15} aria-hidden="true" /></a></p>}
            {plan && <p><a href={researchCheckoutPath + "?plan=" + plan}>{text.resume} <ArrowUpRight size={15} aria-hidden="true" /></a></p>}
            {arrival === "stripe" && <p><button type="button" disabled={busy} onClick={async () => {
              setBusy(true);
              setError(false);
              try { await refresh(); }
              catch { setError(true); }
              finally { setBusy(false); }
            }}>{text.reload}</button></p>}
            <button className="nx-button nx-button-learning" type="button" disabled={busy} onClick={() => void logOut()}>{text.logOut}</button>
          </> : <div className="research-account-form">
            {loginFailed && <p role="alert">{text.loginError}</p>}
            <p>{text.instructions} {text.guideOffer}</p>
            <label className="research-consent"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} /> {text.consent}</label>
            <a className="nx-button nx-button-learning research-google" href={"/api/research/cuenta/google?consent=" + (consent ? "1" : "0") + "&volver=" + encodeURIComponent(back)}>
              <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"/><path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z"/><path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33z"/><path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z"/></svg>
              {text.google}</a>
          </div>}
        {error && <p role="status">{text.error}</p>}
        <p className="ai-plan-notice">{text.notice}</p>
        <p className="ai-account-links"><a href={base + "/planes/#planes"}>{text.plans} <ArrowUpRight size={15} aria-hidden="true" /></a>
          <a href={base + "/contacto/"}>{text.contact} <ArrowUpRight size={15} aria-hidden="true" /></a></p>
      </section>
    </div>
  </main>;
}
