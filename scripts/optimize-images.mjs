// Allège les PNG référencés par questions_reponses.json (palette + compression
// maximale). Les noms de fichiers ne changent pas : le JSON n'est pas modifié.
//
// L'opération n'est pas mathématiquement sans perte (les pixels de lissage peuvent
// bouger d'un très faible écart). Une image n'est donc réécrite que si l'écart moyen
// par canal reste sous MAX_MEAN_DIFFERENCE ; les autres sont conservées telles quelles.
//
// Usage : node scripts/optimize-images.mjs
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Écart moyen maximal par canal (échelle 0-255) accepté pour réécrire une image.
const MAX_MEAN_DIFFERENCE = 1;

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function getQuestionImages() {
  const questions = JSON.parse(
    fs.readFileSync(path.join(ROOT, "questions_reponses.json"), "utf8")
  );
  const images = new Set();
  for (const question of questions) {
    for (const image of question.contextImages ?? []) images.add(image);
    for (const choice of question.choices) {
      if (choice.image) images.add(choice.image);
    }
  }
  return [...images].sort();
}

/** Écart moyen, par canal de couleur (0-255), entre les pixels de deux images. */
async function meanDifference(original, candidate) {
  const [a, b] = await Promise.all([
    sharp(original)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true }),
    sharp(candidate)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true }),
  ]);
  if (
    a.info.width !== b.info.width ||
    a.info.height !== b.info.height
  ) {
    return Infinity;
  }
  let total = 0;
  const pixelCount = a.info.width * a.info.height;
  for (let i = 0; i < a.data.length; i += 4) {
    total +=
      Math.abs(a.data[i] - b.data[i]) +
      Math.abs(a.data[i + 1] - b.data[i + 1]) +
      Math.abs(a.data[i + 2] - b.data[i + 2]);
  }
  return total / (pixelCount * 3);
}

async function main() {
  let rewritten = 0;
  let kept = 0;
  let savedBytes = 0;

  for (const url of getQuestionImages()) {
    if (!url.endsWith(".png")) continue;
    const file = path.join(ROOT, "public", url);
    const original = fs.readFileSync(file);
    const candidate = await sharp(original)
      .png({ palette: true, colors: 128, compressionLevel: 9, effort: 10 })
      .toBuffer();

    if (
      candidate.length >= original.length ||
      (await meanDifference(original, candidate)) > MAX_MEAN_DIFFERENCE
    ) {
      kept++;
      continue;
    }

    fs.writeFileSync(file, candidate);
    rewritten++;
    savedBytes += original.length - candidate.length;
  }

  console.log(
    `Images : ${rewritten} allégée(s), ${kept} conservée(s) telles quelles, ` +
      `${(savedBytes / 1024).toFixed(0)} Ko économisés.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
