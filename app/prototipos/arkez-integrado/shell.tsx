import { ArrowDownRight, ArrowUpRight, Compass, LibraryBig, Network } from "lucide-react";
import { Brand } from "@/components/brand";
import { contactLink, legalLinks, mainNavigation, type SiteLink } from "@/lib/navigation";
import { PreviewLinks } from "./preview-links";
import { LanguageSwitch, PreviewLanguage } from "./language";
import { IsaAssistant } from "./isa";
import { learnHref } from "./routes";
import { aiChainPath, aiMapPath, base, foundationsPath, consultPath, learningPathRoute, monitorPath, researchCheckoutPath, previewHref, researchAccountPath, visualStoriesPath } from "./routes";

const library = [
  { label: "Bases financieras para invertir", href: foundationsPath },
  { label: "Catálogo Explore", href: base + "/explore/" },
  { label: "Informes de empresas", href: base + "/research/" },
  { label: "Mi cuenta", href: researchAccountPath },
  { label: "Guía gratis y Taller", href: base + "/research/#planes-research" },
  { label: "Consultoría y proyectos a medida", href: consultPath },
  { label: "Arkez Visual Stories", href: visualStoriesPath },
  { label: "Arkez Monitor y FX", href: monitorPath },
  { label: "Recursos de Nubank", href: base + "/explore/nubank/" },
  { label: "Cadena de valor de la IA", href: aiChainPath },
  { label: "Mapa de relaciones de IA", href: aiMapPath },
];
const learn = [
  { label: "Empieza aquí", href: learnHref("inicio") },
  { label: "Mapa de inversiones", href: learnHref("mapa") },
  { label: "Due diligence", href: learnHref("dd") },
  { label: "Unboxing", href: learnHref("unboxing") },
  { label: "Radar Arkez", href: learnHref("radar") },
  { label: "Aliados y cursos", href: learnHref("aliados") },
];
const groups: readonly (SiteLink | (SiteLink & { children: readonly SiteLink[] }))[] = [
  { label: "Aprende", href: learnHref("inicio"), children: learn },
  ...mainNavigation.map((group) => group.href === "/recursos/" && "children" in group
    ? { ...group, children: [{ label: "Ruta de aprendizaje", href: base + learningPathRoute }, ...group.children] }
    : group),
  { label: "Explore y Research", href: base + "/explore/", children: library },
];

export function IntegratedShell({ children }: { children: React.ReactNode }) {
  return <PreviewLanguage><div className="ai-preview">
    <header className="ai-preview-header">
      <div className="ai-preview-nav">
        <Brand href={base + "/"} />
        <details className="ai-preview-mobile"><summary>Menú <ArrowDownRight size={16} /></summary><Nav label="Menú móvil de Arkez" contact /></details>
        <div className="ai-preview-desktop"><Nav label="Menú principal de Arkez" /></div>
        <LanguageSwitch />
        <a className="ai-contact" href={previewHref(contactLink.href)}>Contacto <ArrowUpRight size={16} /></a>
      </div>
    </header>
    <PreviewLinks>{children}</PreviewLinks>
    <footer className="ai-preview-footer"><a href={base + "/"}>Arkez Invest</a><div>{legalLinks.map(({ label, href }) => <a key={href} href={previewHref(href)}>{label}</a>)}</div></footer>
    <IsaAssistant />
  </div></PreviewLanguage>;
}

function Nav({ label, contact = false }: { label: string; contact?: boolean }) {
  return <nav aria-label={label}><a href={base + "/"}>Inicio</a>
    {groups.map((group) => "children" in group ? <details name={label} key={group.href}>
      <summary>{group.label}<ArrowDownRight size={14} /></summary>
      <div className="ai-preview-menu">{group.children[0]?.href !== group.href && <a href={previewHref(group.href)}>{`Ver ${group.label.toLowerCase()}`}</a>}
        {group.children.map(({ label: name, href }) => <a key={href} href={previewHref(href)}>{name}</a>)}
      </div>
    </details> : <a key={group.href} href={previewHref(group.href)}>{group.label}</a>)}
    {contact && <a className="ai-menu-contact" href={previewHref(contactLink.href)}>Contacto</a>}
  </nav>;
}

export function ResearchEntry() {
  return <section className="ai-entry" aria-labelledby="ai-entry-title">
    <div className="container-shell">
      <a className="lx-start-banner" href={learnHref("inicio")}>
        <span className="lx-kicker">¿Primera vez aquí?</span>
        <strong>Empieza aquí: diagnóstico de 5 preguntas y ruta en 7 pasos</strong>
        <span>Mapa de inversiones · Due diligence · Unboxing</span>
        <ArrowUpRight size={22} aria-hidden="true" />
      </a>
      <p className="eyebrow">Explore y Research</p><h2 id="ai-entry-title">Entiende cómo funciona un negocio.</h2>
      <p>Recorre empresas, modelos de negocio y cadenas de valor. Cada informe separa los datos publicados de la explicación educativa.</p>
      <div className="ai-entry-links">
        <a href={foundationsPath}><LibraryBig size={24} /><span>Bases financieras para invertir</span><ArrowUpRight size={19} /></a>
        <a href={base + "/explore/"}><Compass size={24} /><span>Explorar el catálogo</span><ArrowUpRight size={19} /></a>
        <a href={base + "/research/"}><LibraryBig size={24} /><span>Ver los informes</span><ArrowUpRight size={19} /></a>
        <a href={aiMapPath}><Network size={24} aria-hidden="true" /><span>Abrir el mapa de relaciones de IA</span><ArrowUpRight size={19} /></a>
      </div>
      <div className="ai-entry-offer">
        <a href={researchAccountPath + "?guia=1"}><strong>Guía de comparación gratis</strong><span>Te la enviamos al verificar tu correo</span></a>
        <a href={researchCheckoutPath + "?plan=taller"} data-featured="true"><strong>Taller Arkez + Guía Premium · USD 49</strong><span>Pago único</span></a>
        <a href={consultPath}><strong>Consultoría y proyectos a medida</strong><span>Precio por cotización</span></a>
      </div>
      <p className="ai-plan-notice">Contenido educativo; no constituye asesoría de inversión personalizada.</p>
    </div>
  </section>;
}
