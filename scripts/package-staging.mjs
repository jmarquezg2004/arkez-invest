import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { contentPolicy, previewPolicyOptions } from "./pages-headers.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = join(root, "out");
const releaseDir = join(root, "releases");
const home = "/prototipos/arkez-integrado/";
const read = (file) => readFileSync(file, "utf8");
const quiz = read(join(source, home, "empieza-aqui", "index.html"));
if (!quiz.includes('content="noindex, nofollow"')) throw new Error("Compila primero la vista integrada con el perfil local sin indexación.");

const policies = Object.fromEntries(readdirSync(source, { recursive: true })
  .map((file) => file.split(sep).join("/"))
  .filter((file) => file.endsWith(".html"))
  .map((file) => {
    const path = "/" + file.replace(/index\.html$/, "");
    return [path, contentPolicy([read(join(source, file))], previewPolicyOptions(path))];
  }));
const inPlace = process.argv.includes("--in-place");
let destination = source;
if (!inPlace) {
  mkdirSync(releaseDir, { recursive: true });
  destination = mkdtempSync(join(releaseDir, "arkez-cloudflare-staging-"));
  cpSync(source, destination, { recursive: true });
}
const news = read(join(root, "scripts", "preview-news.mjs"));
const archive = read(join(root, "scripts", "news-archive.mjs"));
const marketDirectory = JSON.stringify(JSON.parse(read(join(root, "scripts", "market-directory.json"))));
const market = read(join(root, "scripts", "preview-market.mjs")).split("\n").slice(1).join("\n");
const usdt = read(join(root, "scripts", "preview-usdt.mjs"));
const straits = read(join(root, "scripts", "preview-straits.mjs"));
const companyStory = read(join(root, "scripts", "preview-company-story.mjs")).split("\n").slice(1).join("\n");
const isaPolicy = read(join(root, "lib", "isa-policy.mjs"));
const isa = read(join(root, "scripts", "preview-isa.mjs")).split("\n").slice(1).join("\n");
const research = read(join(root, "scripts", "research-account.mjs")) + "\n" + read(join(root, "scripts", "research-credits.mjs"))
  + "\nconst radarFullData = " + read(join(root, "deployment", "radar", "radar-full.json")).trim() + ";\n" + read(join(root, "scripts", "research-radar.mjs"));
const delivery = read(join(root, "scripts", "research-delivery.mjs")) + "\n" + read(join(root, "scripts", "research-library.mjs"))
  + "\n" + read(join(root, "scripts", "research-policy.mjs"));
const consult = read(join(root, "scripts", "research-consult.mjs"));
const admin = read(join(root, "scripts", "research-admin.mjs"));
const worker = read(join(root, "deployment", "arkez-staging-worker.mjs"));
const revision = (process.env.CF_PAGES_COMMIT_SHA ?? "").match(/^[a-f0-9]{7,40}$/i)?.[0] ?? "";
const program = `const stagingRevision = ${JSON.stringify(revision)};\nconst stagingPolicies = ${JSON.stringify(policies)};\n${news}\n${archive}\nconst bundledMarketDirectory = ${marketDirectory};\n${market}\n${usdt}\n${straits}\n${companyStory}\n${isaPolicy}\n${isa}\n${research}\n${delivery}\n${consult}\n${admin}\n${worker}`;
writeFileSync(join(destination, "_worker.js"), program);
// Paid material: present only in the staging bundle, served to the worker through ASSETS, never to visitors.
cpSync(join(root, "deployment", "research", "privado"), join(destination, "recursos", "privado"), { recursive: true });
writeFileSync(join(destination, "_headers"), "/_next/static/*\n  Cache-Control: public, max-age=31536000, immutable\n");
console.log(destination);
