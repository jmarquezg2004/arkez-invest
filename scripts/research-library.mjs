// Biblioteca del suscriptor: ediciones del Radar mensual y versiones de la Guía Premium.
// Solo una cuenta con el Plan Plus vigente puede descargar; quien cancela conserva lo que ya bajó.
const researchLibraryRoot = "/api/research/biblioteca";
const researchLibraryManifest = "/recursos/privado/biblioteca.json";
const researchLibraryPlans = ["plus"];

async function researchLibraryItems(request, env) {
  const response = await env.ASSETS.fetch(new Request(new URL(request.url).origin + researchLibraryManifest));
  if (!response.ok) throw new Error("Library manifest unavailable");
  const { items } = await response.json();
  return items.filter((item) => typeof item?.file === "string" && /^[a-z0-9/-]+\.pdf$/.test(item.file) && !item.file.includes(".."));
}

async function researchLibrary(request, env) {
  if (!researchAuthConfig(env)) return researchReply(503, { error: "accounts-unavailable" });
  if (request.method !== "GET") return researchReply(405, { error: "method" });
  const user = await researchIdentity(request, env);
  if (!user) return researchReply(401, { error: "account-required" });
  const plan = await researchActivePlan(env.RESEARCH_DB, user.id, Date.now());
  const open = researchLibraryPlans.includes(plan);
  const items = await researchLibraryItems(request, env);
  const wanted = new URL(request.url).searchParams.get("archivo");
  if (wanted === null) {
    // La lista se muestra a todos (con candado si no hay Plus) para que se vea qué incluye el plan.
    return researchReply(200, { open, items: items.map(({ file, ...item }) => ({ ...item, id: file.split("/").pop().replace(/\.pdf$/, "") })) });
  }
  const item = items.find(({ file }) => file.split("/").pop().replace(/\.pdf$/, "") === wanted);
  if (!item) return researchReply(404, { error: "not-found" });
  if (!open) return researchReply(403, { error: "plan-required" });
  const file = await env.ASSETS.fetch(new Request(new URL(request.url).origin + "/recursos/privado/" + item.file));
  if (!file.ok) return researchReply(503, { error: "unavailable" });
  return new Response(file.body, { status: 200, headers: {
    "Content-Type": "application/pdf", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    "Content-Disposition": `attachment; filename="${item.file.split("/").pop()}"`,
  } });
}
