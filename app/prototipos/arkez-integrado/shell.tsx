import { ArrowDownRight, ArrowUpRight, Compass, LibraryBig, Network, UserRound } from "lucide-react";
import { Brand } from "@/components/brand";
import { contactLink, legalLinks, newsLink, toolsLink } from "@/lib/navigation";
import { PreviewLinks } from "./preview-links";
import { LanguageSwitch, PreviewLanguage } from "./language";
import { IsaAssistant } from "./isa";
import { learnHref } from "./routes";
import { aiChainPath, aiMapPath, base, foundationsPath, consultPath, monitorPath, researchCheckoutPath, previewHref, researchAccountPath, visualStoriesPath } from "./routes";

type MenuLink = { label: string; href: string; note?: string };
type MenuGroup = { label: string; href: string; sections: { title: string; links: MenuLink[] }[] };

// Cada destino aparece una sola vez en el menú. El orden va de lo básico a lo avanzado.
const menu: (MenuGroup | MenuLink)[] = [
  { label: "Aprende", href: learnHref("inicio"), sections: [
    { title: "Ruta por nivel", links: [
      { label: "1. Empieza aquí", href: learnHref("inicio"), note: "Diagnóstico y ruta en 7 pasos" },
      { label: "2. Bases financieras", href: foundationsPath, note: "Ahorro, riesgo, costos y plazos" },
      { label: "3. Mapa de inversiones", href: learnHref("mapa"), note: "De la cuenta remunerada al capital privado" },
      { label: "4. Visual Stories", href: visualStoriesPath, note: "Historias ilustradas por tema" },
      { label: "5. Guías y artículos", href: base + "/recursos/", note: "Casos prácticos y lecturas" },
    ] },
    { title: "Para profundizar", links: [
      { label: "Biblioteca: libros y fuentes", href: learnHref("biblioteca"), note: "Lecturas según tu nivel" },
      { label: "Aliados y cursos", href: learnHref("aliados") },
    ] },
  ] },
  { label: "Analiza", href: learnHref("dd"), sections: [
    { title: "Empresas", links: [
      { label: "Due diligence", href: learnHref("dd"), note: "Checklist con un informe de ejemplo" },
      { label: "Unboxing de empresas", href: learnHref("unboxing") },
      { label: "Informes de empresas", href: base + "/research/" },
      { label: "Catálogo Explore", href: base + "/explore/" },
      { label: "Cadena de valor de la IA", href: aiChainPath },
    ] },
    { title: "Mercados", links: [
      { label: "Radar Arkez", href: learnHref("radar"), note: "Tasas, rotación y laboratorio" },
      { label: "Monitor y FX", href: monitorPath },
      { label: "Calculadoras y simuladores", href: base + toolsLink.href },
    ] },
  ] },
  { label: "Actualidad", href: base + newsLink.href },
  { label: "Servicios", href: base + "/servicios/" },
  { label: "Nosotros", href: base + "/nosotros/", sections: [{ title: "Arkez Invest", links: [
    { label: "Misión y equipo", href: base + "/nosotros/mision-y-equipo/" },
    { label: "Metodología", href: base + "/servicios/metodologia/" },
    { label: "Transparencia", href: base + "/nosotros/transparencia/" },
    { label: "Preguntas frecuentes", href: base + "/recursos/preguntas-frecuentes/" },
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
    </div></footer>
    <IsaAssistant />
  </div></PreviewLanguage>;
}

function Nav({ label, mobile = false }: { label: string; mobile?: boolean }) {
  return <nav aria-label={label}><a href={base + "/"}>Inicio</a>
    {menu.map((group) => "sections" in group ? <details name={label} key={group.label}>
      <summary>{group.label}<ArrowDownRight size={14} /></summary>
      <div className="ai-preview-menu" data-columns={group.sections.length}>
        {group.sections.map(({ title, links }) => <div key={title}><p className="ai-menu-title">{title}</p>
          {links.map(({ label: name, href, note }) => <a key={href} href={href}><span>{name}</span>{note && <small>{note}</small>}</a>)}
        </div>)}
      </div>
    </details> : <a key={group.href} href={group.href}>{group.label}</a>)}
    {mobile && <a className="ai-menu-contact" href={researchAccountPath}>Mi cuenta</a>}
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
