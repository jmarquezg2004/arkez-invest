import { ArrowDownRight, ArrowUpRight, Compass, LibraryBig, Network, UserRound } from "lucide-react";
import { Brand } from "@/components/brand";
import { contactLink, legalLinks, newsLink, toolsLink } from "@/lib/navigation";
import { PreviewLinks } from "./preview-links";
import { LanguageSwitch, PreviewLanguage } from "./language";
import { IsaAssistant } from "./isa";
import { learnHref } from "./routes";
import { aiChainPath, aiMapPath, base, foundationsPath, consultPath, monitorPath, researchCheckoutPath, previewHref, researchAccountPath, visualStoriesPath } from "./routes";

type MenuLink = { label: string; href: string; note?: string; level?: 1 | 2 | 3 };
// Nivel de cada destino: 1 principiante, 2 intermedio, 3 avanzado. Se muestra con puntos y una leyenda al pie del menú.
const levelName = { 1: "Principiante", 2: "Intermedio", 3: "Avanzado" } as const;
const levelDots = (level: 1 | 2 | 3) => "●".repeat(level) + "○".repeat(3 - level);
type MenuGroup = { label: string; href: string; sections: { title: string; links: MenuLink[] }[] };

// Cada destino aparece una sola vez en el menú. Orden: aprender, explorar, usar herramientas, profundizar, planes; Recursos al final.
const menu: (MenuGroup | MenuLink)[] = [
  { label: "Aprende", href: learnHref("inicio"), sections: [{ title: "Ruta por nivel", links: [
    { label: "1. Empieza aquí", level: 1, href: learnHref("inicio"), note: "Diagnóstico y ruta en 7 pasos" },
    { label: "2. Bases financieras", level: 1, href: foundationsPath, note: "Ahorro, riesgo, costos y plazos" },
    { label: "3. Formas de invertir", level: 1, href: learnHref("mapa"), note: "25 opciones, de la cuenta remunerada al capital privado" },
    { label: "4. Visual Stories", level: 1, href: visualStoriesPath, note: "Historias ilustradas por tema" },
  ] }, { title: "En familia", links: [
    { label: "La Torre del Ahorro", level: 1, href: learnHref("familia"), note: "Juego para aprender a ahorrar en familia" },
  ] }] },
  { label: "Explora", href: base + "/explore/", sections: [{ title: "Gratis, para descubrir", links: [
    { label: "Catálogo de empresas", level: 2, href: base + "/explore/", note: "Megacaps, sectores y modelos de negocio" },
    { label: "Unboxing de empresas", level: 1, href: learnHref("unboxing"), note: "Una empresa en Visual Story: la primera gratis, luego 5 créditos" },
    { label: "Índices del mundo", level: 1, href: learnHref("indices"), note: "Qué es un índice: S&P 500, Nasdaq, Euro Stoxx, Nikkei, Ibovespa y COLCAP" },
    { label: "Cadena de valor de la IA", level: 2, href: aiChainPath, note: "De la energía a los chips y la nube" },
    { label: "Mapa de relaciones de IA", level: 2, href: aiMapPath, note: "Quién le compra y le vende a quién" },
    { label: "Actualidad", level: 1, href: base + newsLink.href, note: "Noticias con su fuente original" },
  ] }] },
  { label: "Herramientas", href: base + toolsLink.href, sections: [{ title: "Para usar", links: [
    { label: "Calculadora de retiro", level: 1, href: learnHref("calculadoras"), note: "Tu número para vivir de inversiones" },
    { label: "Calculadoras y simuladores", level: 2, href: base + toolsLink.href },
    { label: "Radar Arkez", level: 3, href: learnHref("radar"), note: "Tasas, rotación y laboratorio de backtesting" },
    { label: "Radar de comercio", level: 2, href: learnHref("comercio"), note: "Quién compra y quién vende cada producto" },
    { label: "Brújula histórica", level: 1, href: learnHref("brujula"), note: "Qué hizo la bolsa tras guerras, elecciones, pandemias e inventos" },
    { label: "Monitor y FX", level: 1, href: monitorPath },
    { label: "Plataformas", level: 1, href: learnHref("plataformas"), note: "Te explicamos la plataforma que uses" },
  ] }] },
  { label: "Research", href: base + "/research/", sections: [{ title: "A fondo, con créditos", links: [
    { label: "Qué incluye Research", level: 2, href: base + "/research/", note: "Informes, modelos y análisis a pedido" },
    { label: "Método de due diligence", level: 3, href: learnHref("dd"), note: "La checklist que usamos" },
    { label: "Ejemplo: Nubank", level: 3, href: learnHref("nubank"), note: "Un informe completo, gratis" },
    { label: "Consultoría a medida", level: 2, href: consultPath, note: "Para personas y empresas: cuéntanos tu caso" },
  ] }] },
  { label: "Planes", href: learnHref("planes") },
  { label: "Nosotros", href: base + "/nosotros/", sections: [{ title: "Arkez Invest", links: [
    { label: "Misión y equipo", href: base + "/nosotros/mision-y-equipo/" },
    { label: "Metodología", href: base + "/servicios/metodologia/" },
    { label: "Transparencia", href: base + "/nosotros/transparencia/" },
    { label: "Preguntas frecuentes", href: base + "/recursos/preguntas-frecuentes/" },
  ] }] },
  { label: "Recursos", href: base + "/recursos/", sections: [{ title: "Para profundizar", links: [
    { label: "Biblioteca: libros y fuentes", href: learnHref("biblioteca"), note: "Lecturas según tu nivel" },
    { label: "Guías y artículos", href: base + "/recursos/", note: "Casos prácticos y lecturas" },
    { label: "Aliados y cursos", href: learnHref("aliados") },
  ] }] },
];

export function IntegratedShell({ children }: { children: React.ReactNode }) {
  return <PreviewLanguage><div className="ai-preview">
    <header className="ai-preview-header">
      <div className="ai-preview-nav">
        <Brand href={base + "/"} />
        <details className="ai-preview-mobile"><summary>Menú <ArrowDownRight size={16} /></summary><Nav label="Menú móvil de Arkez" mobile /></details>
        <div className="ai-preview-desktop"><Nav label="Menú principal de Arkez" /></div>
        <LanguageSwitch />
        <a className="ai-contact ai-account" href={researchAccountPath}><UserRound size={17} aria-hidden="true" /> Mi cuenta</a>
      </div>
    </header>
    <PreviewLinks>{children}</PreviewLinks>
    <footer className="ai-preview-footer"><a href={base + "/"}>Arkez Invest</a><div>
      <a href={previewHref(contactLink.href)}>Contacto</a>
      {legalLinks.map(({ label, href }) => <a key={href} href={previewHref(href)}>{label}</a>)}
    </div>
      <p className="ai-disclosure">Arkez Invest LLC ofrece educación financiera, herramientas y análisis de carácter general. No es un asesor de inversiones registrado ante la SEC ni ante ningún regulador estatal, no es bróker-dealer y no custodia ni gestiona dinero de terceros. Nada en este sitio es una recomendación personalizada de comprar, vender o mantener un valor. Los resultados históricos, simulaciones y backtests no garantizan resultados futuros; toda inversión puede perder valor, incluido el capital. Las cifras de terceros se citan con su fuente y pueden contener errores. Antes de decidir, consulta a un asesor registrado y a un contador de tu país. En Latinoamérica, la asesoría de inversión también es una actividad regulada.</p>
    </footer>
    <IsaAssistant />
  </div></PreviewLanguage>;
}

function Nav({ label, mobile = false }: { label: string; mobile?: boolean }) {
  return <nav aria-label={label}>{mobile && <a href={base + "/"}>Inicio</a>}
    {menu.map((group) => "sections" in group ? <details name={label} key={group.label}>
      <summary>{group.label}<ArrowDownRight size={14} /></summary>
      <div className="ai-preview-menu" data-columns={group.sections.length}>
        {group.sections.map(({ title, links }) => <div key={title}><p className="ai-menu-title">{title}</p>
          {links.map(({ label: name, href, note, level }) => <a key={href} href={href}><span className="ai-menu-name">{name}{level && <i className={`ai-level ai-level-${level}`} title={levelName[level]}><b aria-hidden="true">{levelDots(level)}</b><span className="sr-only">{levelName[level]}</span></i>}</span>{note && <small>{note}</small>}</a>)}
        </div>)}
        {group.sections.some(({ links }) => links.some((link) => link.level)) && <p className="ai-level-key">
          {([1, 2, 3] as const).map((level) => <i key={level} className={`ai-level ai-level-${level}`}><b aria-hidden="true">{levelDots(level)}</b>{levelName[level]}</i>)}
        </p>}
      </div>
    </details> : <a key={group.href} href={group.href}>{group.label}</a>)}
  </nav>;
}

export function ResearchEntry() {
  return <section className="ai-entry" aria-labelledby="ai-entry-title">
    <div className="container-shell">
      <a className="lx-start-banner" href={learnHref("inicio")}>
        <span className="lx-kicker">¿Primera vez aquí?</span>
        <strong>Empieza aquí: diagnóstico de 5 preguntas y ruta en 7 pasos</strong>
        <span>Formas de invertir · Due diligence · Unboxing</span>
        <ArrowUpRight size={22} aria-hidden="true" />
      </a>
      <p className="eyebrow">Explora y Research</p><h2 id="ai-entry-title">Entiende cómo funciona un negocio.</h2>
      <p>Recorre empresas, modelos de negocio y cadenas de valor. Cada informe separa los datos publicados de la explicación educativa.</p>
      <div className="ai-entry-links">
        <a href={foundationsPath}><LibraryBig size={24} /><span>Bases financieras para invertir</span><ArrowUpRight size={19} /></a>
        <a href={base + "/explore/"}><Compass size={24} /><span>Explorar el catálogo</span><ArrowUpRight size={19} /></a>
        <a href={base + "/research/"}><LibraryBig size={24} /><span>Ver los informes</span><ArrowUpRight size={19} /></a>
        <a href={aiMapPath}><Network size={24} aria-hidden="true" /><span>Abrir el mapa de relaciones de IA</span><ArrowUpRight size={19} /></a>
      </div>
      <div className="ai-entry-offer">
        <a href={researchAccountPath + "?plan=gratis&guia=1"}><strong>Gratis</strong><span>20 créditos al mes y la guía de comparación</span></a>
        <a href={learnHref("planes")}><strong>Básico · USD 20 al mes</strong><span>200 créditos, informes y modelos del catálogo</span></a>
        <a href={learnHref("planes")} data-featured="true"><strong>Plus · USD 49 al mes</strong><span>600 créditos, sesión en vivo, Taller y Guía Premium</span></a>
      </div>
      <p className="ai-plan-notice">Contenido educativo; no constituye asesoría de inversión personalizada.</p>
    </div>
  </section>;
}
