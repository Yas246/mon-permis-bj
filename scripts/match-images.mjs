// Chantier 2 — étape 1 : recensement et matching perceptuel.
// 1. Inventorie les images réellement référencées par questions_reponses.json
//    (énoncés + choix), avec les questions qui les utilisent.
// 2. Calcule un hash perceptuel (aHash 8x8, fond aplati en blanc) de chaque
//    image PNG/JPG et de chaque SVG rendu (public/panneaux).
// 3. Écrit src/data/image-match-results.json :
//    { image: { questions: [...], candidats: [{svg, distance}] } } — top 3.
// Aucune modification du JSON des questions à cette étape.
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const questions = JSON.parse(
  fs.readFileSync(path.join(ROOT, "questions_reponses.json"), "utf8")
);

// 1. Inventaire des images réellement utilisées.
const usage = new Map(); // url -> [questionIds]
for (const question of questions) {
  const urls = [...(question.contextImages ?? [])];
  for (const choice of question.choices ?? []) {
    if (choice.image) urls.push(choice.image);
  }
  for (const url of urls) {
    if (!usage.has(url)) usage.set(url, []);
    usage.get(url).push(question.id);
  }
}

// 2. Hash perceptuel : gris 8x8, seuillé par la moyenne.
async function aHash(filePath, { density } = {}) {
  try {
    let pipeline = sharp(filePath, { density: density ?? 72 });
    const { width, height } = await pipeline.metadata();
    if (width === undefined) return null;
    pipeline = pipeline.flatten({ background: "#ffffff" }).grayscale().resize(8, 8, { fit: "fill" });
    const { data } = await pipeline.raw().toBuffer({ resolveWithObject: true });
    const avg = data.reduce((sum, v) => sum + v, 0) / data.length;
    return Array.from(data, (v) => (v >= avg ? 1 : 0));
  } catch {
    return null;
  }
}

function distance(a, b) {
  let d = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) d += 1;
  return d;
}

const imagesDir = path.join(ROOT, "public");
const svgDir = path.join(ROOT, "public", "panneaux");

function collectSvgs(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) out.push(...collectSvgs(full));
    else if (name.toLowerCase().endsWith(".svg")) out.push(full);
  }
  return out;
}

console.log("Images utilisées :", usage.size);
console.log("Rendu des 642 SVG en cours…");
const svgFiles = collectSvgs(svgDir);
const svgHashes = [];
for (const file of svgFiles) {
  const hash = await aHash(file, { density: 300 });
  if (hash) svgHashes.push({ file: path.relative(imagesDir, file).replace(/\\/g, "/"), hash });
}

const results = {};
let processed = 0;
for (const [url, questionIds] of usage) {
  const filePath = path.join(imagesDir, url);
  const hash = await aHash(filePath);
  processed += 1;
  if (!hash) {
    results[url] = { questions: questionIds, candidats: [], erreur: "illisible" };
    continue;
  }
  const candidats = svgHashes
    .map((entry) => ({ svg: `/${entry.file}`, distance: distance(hash, entry.hash) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 3);
  results[url] = { questions: questionIds, candidats };
  if (processed % 50 === 0) console.log(`  ${processed}/${usage.size}`);
}

const outPath = path.join(ROOT, "src", "data", "image-match-results.json");
fs.writeFileSync(outPath, JSON.stringify(results, null, 1), "utf8");

// Résumé : force du meilleur candidat par image.
const best = Object.entries(results).map(([url, r]) => r.candidats[0]?.distance ?? 64);
const buckets = { "0-4": 0, "5-8": 0, "9-12": 0, "13+": 0 };
for (const d of best) {
  if (d <= 4) buckets["0-4"] += 1;
  else if (d <= 8) buckets["5-8"] += 1;
  else if (d <= 12) buckets["9-12"] += 1;
  else buckets["13+"] += 1;
}
console.log("Distance du meilleur candidat :", JSON.stringify(buckets));
console.log("Résultats écrits dans", path.relative(ROOT, outPath));
