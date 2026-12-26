// The staging packager provides the CSP map and the shared news loader above this module.
const integratedHome = "/prototipos/arkez-integrado/";
const getHeadlines = createPreviewNews({ enrich: true, archive: directoryArchive });
const getNewsPhoto = createNewsPhoto(getHeadlines, fetch, [...archivedHeadlines, ...directoryArchive]);
const getMarket = createMarketLookup();
const getUsdtQuotes = createUsdtQuotes();
const getStraits = createStraitsRadar();
const getCompanyStory = createCompanyStoryHandler({ lookup: getMarket });
// La cuenta (si la hay) define el límite diario de ISA: visitante, cuenta gratis o plan pagado.
const askIsa = createIsaHandler({ identify: (request, env) => researchAuthConfig(env) ? researchIdentity(request, env) : Promise.resolve(null),
  charge: (request, env) => researchIsaCharge(request, env) });
// Páginas antiguas ya borradas del sitio integrado: redirección permanente a su único destino (igual que retiredRoutes en routes.ts).
const integratedRetired = {
  "servicios/educacion-financiera/": "empieza-aqui/", "servicios/analisis-de-mercados/": "research/", "servicios/": "planes/",
  "servicios/finanzas-empresariales/": "planes/#empresas", "servicios/consultoria-financiera/": "planes/#personas",
  "servicios/formacion-practica/": "planes/#planes", "para-quien/": "planes/#acompanamiento", "para-quien/personas/": "planes/#personas",
  "para-quien/empresas/": "planes/#empresas", "ruta-de-aprendizaje/": "empieza-aqui/", "visual-stories/": "research/visual-stories/",
  "explore/oddity/": "research/oddity/historia/",
};
const stagingHeaders = {
  ...(stagingRevision && { "X-Arkez-Revision": stagingRevision }),
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if ([companyStoryRoot, researchAccountRoot, researchGoogleRoot, researchWebhookRoot, consultRoot, adminRoot, radarRoot, researchLibraryRoot, researchPolicyRoot].includes(url.pathname)) {
      const response = await (url.pathname === companyStoryRoot ? researchStoryAccess(request, env, ctx, getCompanyStory)
        : url.pathname === researchAccountRoot ? researchAccount(request, env)
          : url.pathname === researchGoogleRoot ? researchGoogle(request, env)
          : url.pathname === consultRoot ? researchConsult(request, env)
          : url.pathname === adminRoot ? researchAdmin(request, env)
          : url.pathname === radarRoot ? researchRadarData(request, env, ctx)
          : url.pathname === researchLibraryRoot ? researchLibrary(request, env)
          : url.pathname === researchPolicyRoot ? researchPolicy(request, env) : researchPayment(request, env))
        .catch(() => researchReply(503, { error: "unavailable" }));
      const headers = new Headers(response.headers);
      for (const [name, value] of Object.entries(stagingHeaders)) headers.set(name, value);
      return new Response(response.body, { status: response.status, headers });
    }
    if (url.pathname.startsWith(integratedHome)) {
      const rest = url.pathname.slice(integratedHome.length).replace(/(?:index\.html)?$/, "").replace(/([^/])$/, "$1/");
      const target = integratedRetired[rest];
      if (target) return new Response(null, { status: 301, headers: { ...stagingHeaders, Location: integratedHome + target, "Cache-Control": "public, max-age=3600" } });
    }
    let decodedPath = url.pathname;
    try { decodedPath = decodeURIComponent(url.pathname); } catch {}
    if (decodedPath.replace(/[\\/]+/g, "/").toLowerCase().includes(researchPrivatePrefix)) {
      return new Response("Not found", { status: 404, headers: { ...stagingHeaders, "Cache-Control": "no-store" } });
    }
    if (url.pathname === isaRoot) return askIsa(request, env);
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response(null, { status: 405, headers: { ...stagingHeaders, Allow: "GET, HEAD" } });
    }
    if (url.pathname === marketRoot) {
      const result = await getMarket(url);
      const headers = new Headers(result.headers);
      for (const [name, value] of Object.entries(stagingHeaders)) headers.set(name, value);
      return new Response(request.method === "HEAD" ? null : result.body, { status: result.status, headers });
    }
    if (url.pathname === usdtRoot) {
      const result = await getUsdtQuotes(url);
      for (const [name, value] of Object.entries(stagingHeaders)) result.headers.set(name, value);
      return request.method === "HEAD" ? new Response(null, { status: result.status, headers: result.headers }) : result;
    }
    if (url.pathname === straitsRoot) {
      const result = await getStraits(url);
      for (const [name, value] of Object.entries(stagingHeaders)) result.headers.set(name, value);
      return request.method === "HEAD" ? new Response(null, { status: result.status, headers: result.headers }) : result;
    }
    if (url.pathname === "/api/noticias/imagen") {
      const photo = await getNewsPhoto(url, request.method);
      const headers = new Headers(photo.headers);
      for (const [name, value] of Object.entries(stagingHeaders)) headers.set(name, value);
      return new Response(photo.body, { status: photo.status, headers });
    }
    if (url.pathname === "/api/noticias/preview") {
      const headers = { ...stagingHeaders, "Cache-Control": "public, max-age=60" };
      return request.method === "HEAD"
        ? new Response(null, { headers: { ...headers, "Content-Type": "application/json" } })
        : Response.json(await getHeadlines(), { headers });
    }
    if (url.pathname === "/" || url.pathname === "/index.html") {
      return new Response(null, {
        status: 302,
        headers: { ...stagingHeaders, Location: integratedHome + url.search, "Cache-Control": "no-store" },
      });
    }
    // Legacy routes (/actualidad/, /recursos/…) open their redesigned page so reviewers never land on the old site.
    const integratedPath = integratedHome + url.pathname.replace(/^\/+/, "");
    if (!url.pathname.startsWith("/prototipos/") && url.pathname.endsWith("/") && stagingPolicies[integratedPath]) {
      return new Response(null, {
        status: 302,
        headers: { ...stagingHeaders, Location: integratedPath + url.search, "Cache-Control": "no-store" },
      });
    }
    const asset = await env.ASSETS.fetch(request);
    const headers = new Headers(asset.headers);
    for (const [name, value] of Object.entries(stagingHeaders)) headers.set(name, value);
    if (headers.get("Content-Type")?.startsWith("text/html")) {
      const path = url.pathname.replace(/index\.html$/, "").replace(/\/?$/, "/");
      const policy = asset.status === 404 ? stagingPolicies["/404.html"] : stagingPolicies[path] ?? stagingPolicies[url.pathname];
      headers.set("Content-Security-Policy", policy ?? stagingPolicies["/404.html"]);
      headers.set("Cache-Control", "no-store");
    }
    return new Response(asset.body, { status: asset.status, statusText: asset.statusText, headers });
  },
};
