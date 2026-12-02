import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import withSerwist from "@serwist/next";

// Équivalent ESM de __dirname.
const HERE = path.dirname(fileURLToPath(import.meta.url));

/** Pages statiques disponibles hors ligne même si elles n'ont jamais été ouvertes. */
const PAGE_ROUTES = ["/", "/revision", "/examen", "/historique", "/sommaire", "/offline"];

/** Chemins des images référencées par le JSON de questions, sans doublon. */
function getQuestionImages() {
  const questions = JSON.parse(
    fs.readFileSync(path.join(HERE, "questions_reponses.json"), "utf8")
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

/**
 * Fichiers statiques à enregistrer dès l'installation du service worker.
 * La révision est un hash du contenu : un fichier inchangé n'est pas
 * retéléchargé après un déploiement.
 */
function staticManifestEntries() {
  const urls = [
    "/manifest.json",
    "/icons/apple-touch-icon.png",
    "/icons/favicon.ico",
    "/icons/icon-72x72.png",
    "/icons/icon-96x96.png",
    "/icons/icon-128x128.png",
    "/icons/icon-144x144.png",
    "/icons/icon-152x152.png",
    "/icons/icon-192x192.png",
    "/icons/icon-384x384.png",
    "/icons/icon-512x512.png",
    ...getQuestionImages(),
  ];
  return urls.map((url) => {
    const file = path.join(HERE, "public", url);
    if (!fs.existsSync(file)) {
      throw new Error(`[Serwist] Fichier référencé introuvable : public${url}`);
    }
    const revision = crypto
      .createHash("md5")
      .update(fs.readFileSync(file))
      .digest("hex");
    return { url, revision };
  });
}


const withSerwistCustom = withSerwist({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  // Le service worker n'est actif qu'en production.
  disable: process.env.NODE_ENV === "development",
  // L'enregistrement est fait par src/components/ServiceWorkerRegistration.tsx.
  register: false,
  cacheOnNavigation: false,
  reloadOnOnline: false,
  scope: "/",
  swUrl: "/sw.js",
  // Rien du dossier public/ n'est préchargé automatiquement : les fichiers
  // réellement utilisés sont listés ci-dessous.
  globPublicPatterns: [],
  additionalPrecacheEntries: [
    ...staticManifestEntries(),
    // revision null : la page est re-téléchargée à chaque nouvelle version du worker.
    ...PAGE_ROUTES.map((url) => ({ url, revision: null })),
  ],
});

const nextConfig = {
  reactStrictMode: true,
  images: {
    // Les images des questions sont de petits fichiers statiques, enregistrés par le
    // service worker. L'optimiseur de Next (/_next/image) est donc inutile ici, et
    // ses adresses rendaient la mise en cache hors ligne incorrecte.
    unoptimized: true,
  },
};

export default withSerwistCustom(nextConfig);
