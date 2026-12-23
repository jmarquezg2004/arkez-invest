import { OddityVisualStory } from "../visual-stories/oddity-story";
import { storyForReading } from "../visual-stories/story-links";
import { StoryLibrary } from "../visual-stories/story-library";
import { ArtImage } from "@/arkez-visual-engine/components/art";
import type { Art } from "@/arkez-visual-engine/catalog";
import { notFound } from "next/navigation";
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
import { adminRoute, alliesRoute, ddRoute, familyRoute, learnRoutes, libraryRoute, mapRoute, radarRoute, retiredRoutes, plansRoute, platformsRoute, calculatorsRoute, startRoute, unboxingRoute } from "../routes";
import { RadarPage } from "../radar";
import { PlansPage } from "../plans-page";
import { PlatformsPage } from "../platforms";
import { CalculatorsPage } from "../calculators-page";
import { FamilyPage } from "../family-page";
import { AdminPage } from "../admin-page";
import { LibraryPage } from "../biblioteca";
import { base, foundationsRoute, researchAccountRoute, researchCheckoutRoute, monitorRoute, consultRoute, learningPathRoute, oddityStoryPath, oddityStoryRoute, publicRoutes, researchRoutes, visualStoriesPath, visualStoriesRoute } from "../routes";
const libraryExtras = integratedResources.map((resource) => ({ ...resource, read: base + resource.read }));
import { serviceEditorial } from "../service-editorial";
import { Ecosystem } from "../ecosystem";
import { MarketLookup } from "../market-lookup";
import { PreviewNews } from "../news";
import { LearningQuiz } from "../learning-quiz";
import { OddityReport, ReportLibrary } from "../reports";
import { LessonIllustration } from "../lesson-illustration";
import { lessonArtwork } from "../lesson-scenes";

const sectionArtwork: Record<string, Art> = {
  servicios: "study", herramientas: "report", recursos: "report", nosotros: "globe",
  actualidad: "globe", ecosistema: "chain", "para-quien": "study", contacto: "globe", legal: "security",
};

export const dynamicParams = false;

export function generateStaticParams() {
  return [...publicRoutes, ...researchRoutes, ...learnRoutes, learningPathRoute].map((path) => ({ ruta: path.split("/").filter(Boolean) }));
}

export default async function Page({ params }: { params: Promise<{ ruta: string[] }> }) {
  const { ruta } = await params;
  const path = `/${ruta.join("/")}/`;
  const retired = retiredRoutes[path];
  if (retired) return <main className="ai-inner ai-moved">
    <meta httpEquiv="refresh" content={`0; url=${base}${retired}`} />
    <div className="container-shell"><h1>Esta página cambió de lugar</h1>
      <p>Ordenamos Arkez para que cada tema tenga un solo destino.</p>
      <a className="avs-reading-link" href={base + retired}>Ir a la página nueva</a></div>
  </main>;
  if (path === plansRoute) return <PlansPage />;
  if (path === platformsRoute) return <PlatformsPage />;
  if (path === calculatorsRoute) return <CalculatorsPage />;
  if (path === familyRoute) return <FamilyPage />;
  if (path === adminRoute) return <AdminPage />;
  if (path === libraryRoute) return <LibraryPage />;
  if (path === visualStoriesRoute) return <StoryLibrary />;
  if (path === oddityStoryRoute) return <OddityVisualStory />;
  if (path === "/visual-stories/" || path === "/explore/oddity/") {
    const oddity = path === "/explore/oddity/";
    return <main className="avs-library"><div className="container-shell">
      <h1>{oddity ? "ODDITY en cuatro viñetas" : "Arkez Visual Stories"}</h1>
      <p>Esta lectura ahora está en Arkez Research.</p>
      <a className="avs-reading-link" href={oddity ? oddityStoryPath : visualStoriesPath}>{oddity ? "Leer la historia de ODDITY" : "Abrir la colección de historias"}</a>
    </div></main>;
  }
  if (path === learningPathRoute) return <main className="ai-quiz">
    <div className="container-shell ai-quiz-layout">
      <header className="ai-quiz-intro">
        <p className="eyebrow">Formación financiera</p>
        <h1>Encuentra tu ruta de aprendizaje</h1>
        <p>Responde cinco o seis preguntas y descubre por dónde empezar con las guías, los casos y los simuladores de Arkez.</p>
        <a href={base + "/recursos/"}>Explorar recursos por mi cuenta</a>
      </header>
      <LearningQuiz base={base} />
    </div>
  </main>;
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
