import { pages } from "@/lib/content";
import { resourceTypes } from "@/arkez-visual-engine/schemas/research";

export const base = "/prototipos/arkez-integrado";
export const aiChainPath = base + "/explore/ecosistema-ia/";
export const aiMapPath = aiChainPath + "#empresas-cadena-ia";
export const visualStoriesRoute = "/research/visual-stories/";
export const visualStoriesPath = base + visualStoriesRoute;
export const oddityStoryRoute = "/research/oddity/historia/";
export const oddityStoryPath = base + oddityStoryRoute;
export const foundationsRoute = "/research/bases-financieras/";
export const foundationsPath = base + foundationsRoute;
export const researchAccountRoute = "/research/cuenta/";
export const researchAccountPath = base + researchAccountRoute;
export const researchCheckoutRoute = "/research/pedido/";
export const monitorRoute = "/monitor/";
export const consultRoute = "/research/consultoria/";
export const consultPath = base + consultRoute;
export const monitorPath = base + monitorRoute;
export const researchCheckoutPath = base + researchCheckoutRoute;
export const startRoute = "/empieza-aqui/";
export const mapRoute = "/mapa-de-inversiones/";
export const ddRoute = "/due-diligence/";
export const unboxingRoute = "/unboxing/";
export const alliesRoute = "/aliados/";
export const radarRoute = "/radar/";
export const libraryRoute = "/biblioteca/";
export const plansRoute = "/planes/";
export const platformsRoute = "/herramientas/plataformas/";
export const calculatorsRoute = "/herramientas/calculadoras/";
export const familyRoute = "/familia/";
export const tradeRoute = "/herramientas/radar-comercio/";
export const brujulaRoute = "/herramientas/brujula/";
export const indicesRoute = "/explore/indices/";
export const adminRoute = "/admin/";
export const plansHash = "#planes";
export const learnRoutes = [startRoute, mapRoute, ddRoute, unboxingRoute, alliesRoute, radarRoute, libraryRoute, plansRoute, platformsRoute, calculatorsRoute, tradeRoute, brujulaRoute, indicesRoute, familyRoute, adminRoute];
/** Páginas antiguas, ya borradas: el servidor redirige (301) cada una a su único destino nuevo. */
export const retiredRoutes: Record<string, string> = {
  "/servicios/educacion-financiera/": startRoute,
  "/servicios/analisis-de-mercados/": "/research/",
  "/servicios/": plansRoute,
  "/servicios/finanzas-empresariales/": plansRoute + "#empresas",
  "/servicios/consultoria-financiera/": plansRoute + "#personas",
  "/servicios/formacion-practica/": plansRoute + plansHash,
  "/para-quien/": plansRoute + "#acompanamiento",
  "/para-quien/personas/": plansRoute + "#personas",
  "/para-quien/empresas/": plansRoute + "#empresas",
  "/ruta-de-aprendizaje/": startRoute,
  "/visual-stories/": visualStoriesRoute,
  "/explore/oddity/": oddityStoryRoute,
};
export const publicRoutes = [...new Set([...Object.keys(pages), "/innovacion/"])].filter((path) => path !== "/" && !(path in retiredRoutes)).sort();
const learnTargets: Record<string, string> = {
  mapa: mapRoute, radar: radarRoute, dd: ddRoute, unboxing: unboxingRoute, aliados: alliesRoute, inicio: startRoute,
  bases: foundationsRoute, monitor: monitorRoute, consultoria: consultRoute, guia: plansRoute + plansHash, biblioteca: libraryRoute,
  planes: plansRoute, plataformas: platformsRoute, calculadoras: calculatorsRoute, comercio: tradeRoute, brujula: brujulaRoute, indices: indicesRoute, familia: familyRoute, research: "/research/", explore: "/explore/", informes: "/research/", stories: visualStoriesRoute, nubank: "/explore/nubank/",
};
/** Resolves short keys like "mapa#cdt" or "#atajos" used in the learning data. */
export function learnHref(key: string) {
  if (key.startsWith("#")) return key;
  const [name, hash] = key.split("#");
  const target = learnTargets[name] ?? "/";
  return base + target + (hash ? "#" + hash : "");
}
export const researchRoutes = [
  foundationsRoute, researchAccountRoute, researchCheckoutRoute, monitorRoute, consultRoute,
  "/explore/", "/research/", visualStoriesRoute, oddityStoryRoute, "/explore/ecosistema-ia/",
  "/explore/nubank/", ...resourceTypes.map(({ id }) => `/explore/nubank/${id}/`),
  "/research/oddity/", "/research/oddity/informe/", "/research/oddity/modelo/",
];

const publicPaths = new Set(["/", ...publicRoutes]);
const exploreBase = "/prototipos/arkez-explore";

export function previewHref(href: string) {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const cut = href.search(/[?#]/);
  const path = cut < 0 ? href : href.slice(0, cut);
  const suffix = cut < 0 ? "" : href.slice(cut);
  const retired = retiredRoutes[path] ?? (path.startsWith(base + "/") ? retiredRoutes[path.slice(base.length)] : undefined);
  if (retired) return base + retired + (retired.includes("#") ? "" : suffix);
  if (path === "/prototipos/arkez-nexacore/") return base + "/" + suffix;
  if (path.startsWith(exploreBase + "/")) return base + "/explore" + path.slice(exploreBase.length) + suffix;
  return publicPaths.has(path) ? base + path + suffix : href;
}
