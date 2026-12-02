// Génère src/generated/audio-manifest.ts : la liste des adresses des audios
// des questions, importée par le service worker pour réchauffer son cache en
// tâche de fond après l'activation. Régénéré à chaque build (prebuild).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const questions = JSON.parse(
  fs.readFileSync(path.join(ROOT, "questions_reponses.json"), "utf8")
);

const urls = questions.map((question) => `/audios/q${question.id}.mp3`);
const outDir = path.join(ROOT, "src", "generated");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, "audio-manifest.ts"),
  `// Fichier généré par scripts/generate-audio-manifest.mjs — ne pas éditer.\n` +
    `// Liste des audios des questions, pour le réchauffement du cache hors ligne.\n` +
    `export const AUDIO_MANIFEST: string[] = ${JSON.stringify(urls)};\n`,
  "utf8"
);
console.log(`Manifeste audio : ${urls.length} adresses écrites.`);
