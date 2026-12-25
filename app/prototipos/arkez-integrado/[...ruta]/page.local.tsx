import { OddityVisualStory } from "../visual-stories/oddity-story";
import { storyForReading } from "../visual-stories/story-links";
import { StoryLibrary } from "../visual-stories/story-library";
import { ArtImage } from "@/arkez-visual-engine/components/art";
import type { Art } from "@/arkez-visual-engine/catalog";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { pageDescriptions, pageTitles } from "../page-titles";
import { pages } from "@/lib/content";
import { ContentPage } from "@/components/content-page";
import { CommercialPages } from "@/components/commercial-pages";
import { ResourceLibrary } from "@/components/resource-library";
import { integratedResources } from "@/lib/library";
import { Explore } from "@/arkez-visual-engine/components/explore";
import { AiCompanies } from "@/arkez-visual-engine/components/ai-companies";
import { AiChain } from "@/arkez-visual-engine/components/ai-chain";
import { ResearchIndex, ResearchResource } from "@/arkez-visual-engine/templates/research";
import { nubank } from "@/arkez-visual-engine/research-data";
import { resourceTypes } from "@/arkez-visual-engine/schemas/research";
import InnovationPage from "@/app/innovacion/page";
import { ResearchAccount } from "../research-account";
import { InvestmentFoundations } from "../foundations";
import { ResearchCheckout } from "../research-checkout";
import { ArkezMonitor } from "../monitor";
import { ConsultRequest } from "../consult-form";
import { AlliesPage, DueDiligencePage, InvestmentMap, StartHere, UnboxingPage, MethodologyPage } from "../learn";
import { adminRoute, alliesRoute, ddRoute, familyRoute, learnRoutes, libraryRoute, mapRoute, radarRoute, plansRoute, platformsRoute, calculatorsRoute, tradeRoute, brujulaRoute, indicesRoute, startRoute, unboxingRoute } from "../routes";
import { RadarPage } from "../radar";
import { BrujulaPage, IndicesPage } from "../brujula-page";
import { PlansPage } from "../plans-page";
import { PlatformsPage } from "../platforms";
import { CalculatorsPage } from "../calculators-page";
import { TradePage } from "../trade-page";
import { FamilyPage } from "../family-page";
import { AdminPage } from "../admin-page";
import { LibraryPage } from "../biblioteca";
import { base, foundationsRoute, researchAccountRoute, researchCheckoutRoute, monitorRoute, consultRoute, oddityStoryRoute, publicRoutes, researchRoutes, visualStoriesPath, visualStoriesRoute } from "../routes";
const libraryExtras = integratedResources.map((resource) => ({ ...resource, read: base + resource.read }));
import { serviceEditorial } from "../service-editorial";
import { Ecosystem } from "../ecosystem";
import { MarketLookup } from "../market-lookup";
import { PreviewNews } from "../news";
import { OddityReport, ReportLibrary } from "../reports";
import { LessonIllustration } from "../lesson-illustration";
import { lessonArtwork } from "../lesson-scenes";

const sectionArtwork: Record<string, Art> = {
  servicios: "study", herramientas: "report", recursos: "report", nosotros: "globe",
  actualidad: "globe", ecosistema: "chain", "para-quien": "study", contacto: "globe", legal: "security",
};

export const dynamicParams = false;

export function generateStaticParams() {
  return [...publicRoutes, ...researchRoutes, ...learnRoutes].map((path) => ({ ruta: path.split("/").filter(Boolean) }));
}

export async function generateMetadata({ params }: { params: Promise<{ ruta: string[] }> }): Promise<Metadata> {
  const { ruta } = await params;
  const path = `/${ruta.join("/")}/`;
  const title = pageTitles[path], description = pageDescriptions[path];
  return { ...(title && { title }), ...(description && { description, openGraph: { title: `${title} · Arkez Invest`, description } }) };
}

export default async function Page({ params }: { params: Promise<{ ruta: string[] }> }) {
  const { ruta } = await params;
  const path = `/${ruta.join("/")}/`;
  if (path === plansRoute) return <PlansPage />;
  if (path === platformsRoute) return <PlatformsPage />;
  if (path === calculatorsRoute) return <CalculatorsPage />;
  if (path === tradeRoute) return <TradePage />;
  if (path === brujulaRoute) return <BrujulaPage />;
  if (path === indicesRoute) return <IndicesPage />;
  if (path === familyRoute) return <FamilyPage />;
  if (path === adminRoute) return <AdminPage />;
  if (path === libraryRoute) return <LibraryPage />;
  if (path === visualStoriesRoute) return <StoryLibrary />;
  if (path === oddityStoryRoute) return <OddityVisualStory />;
  if (path === startRoute) return <StartHere />;
  if (path === mapRoute) return <InvestmentMap />;
  if (path === ddRoute) return <DueDiligencePage />;
  if (path === unboxingRoute) return <UnboxingPage />;
  if (path === "/servicios/metodologia/") return <MethodologyPage />;
  if (path === alliesRoute) return <AlliesPage />;
  if (path === radarRoute) return <RadarPage />;
  if (path === "/explore/") return <div className="ve"><Explore market={<MarketLookup />} onMarketPath={base + "/research/"} /></div>;
  if (path === "/explore/ecosistema-ia/") return <div className="ve"><AiChain directory={<AiCompanies />} /></div>;
  if (path === "/explore/nubank/") return <div className="ve"><ResearchIndex data={nubank} /></div>;
  if (ruta[0] === "explore" && ruta[1] === "nubank" && ruta.length === 3) {
    const resource = resourceTypes.find(({ id }) => id === ruta[2]);
    if (resource) return <div className="ve"><ResearchResource data={nubank} id={resource.id} /></div>;
  }
  if (path === foundationsRoute) return <InvestmentFoundations />;
  if (path === researchAccountRoute) return <ResearchAccount />;
  if (path === researchCheckoutRoute) return <ResearchCheckout />;
  if (path === monitorRoute) return <ArkezMonitor />;
  if (path === consultRoute) return <ConsultRequest />;
  if (path === "/research/") return <ReportLibrary />;
  if (path === "/research/oddity/") return <ReportLibrary companyOnly />;
  if (path === "/research/oddity/informe/" || path === "/research/oddity/modelo/") return <OddityReport model={path.endsWith("/modelo/")} />;
  if (path === "/innovacion/") return <main className="ai-inner"><InnovationPage /></main>;
  const page = pages[path];
  if (!page) notFound();
  const service = serviceEditorial(path);
  const scenes = lessonArtwork(path);
  const readingStories = Object.fromEntries((page.sections ?? []).flatMap(({ id }) => {
    const href = id && storyForReading(path + "#" + id);
    return href ? [[id, <a className="avs-reading-link" href={href}>Ver el ejemplo ilustrado en Research</a>]] : [];
  }));
  const relatedStory = storyForReading(path);
  return <main className="ai-inner" data-service-tone={service?.tone}><ContentPage page={page} path={path}
    heroArt={service?.hero ?? <ArtImage art={sectionArtwork[ruta[0]] ?? "report"} eager />}
    heroActions={service?.intro} sectionExtras={readingStories}
    sectionArt={scenes && ((section, topic) => {
      const scene = scenes[topic === undefined ? section : `${section}.${topic}`];
      return scene && <LessonIllustration image={scene[0]} x={scene[1]} y={scene[2]} />;
    })}>
    {path === "/recursos/guias/primeros-pasos/" && <p className="container-shell"><a className="avs-reading-link" href={base + foundationsRoute}>Abrir Bases financieras para invertir</a></p>}
    {path === "/actualidad/" && <PreviewNews directory={base + path} directoryPage />}
    {path === "/ecosistema/" ? <Ecosystem /> : service?.body ?? <CommercialPages path={path} />}
    {path === "/recursos/" && <><ResourceLibrary extra={libraryExtras} /><a className="avs-reading-link" href={visualStoriesPath}>Explorar historias en Research</a></>}
    {relatedStory && <a className="avs-reading-link" href={relatedStory}>Ver la historia relacionada en Research</a>}
    {path === "/contacto/" && <p className="ai-contact-note">Vista previa para revisar el sitio. El envío de mensajes se habilita en la versión pública cuando esté disponible.</p>}
  </ContentPage></main>;
}
