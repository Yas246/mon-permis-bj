const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const withPWA = require("next-pwa");

/**
 * Préfixe des noms de caches du service worker.
 * À incrémenter (v2 -> v3...) à chaque changement de stratégie de cache :
 * les caches de l'ancienne version sont supprimés à l'activation du nouveau worker.
 */
const CACHE_ID = "permix-v2";

/** Pages statiques disponibles hors ligne même si elles n'ont jamais été ouvertes. */
const PAGE_ROUTES = ["/revision", "/examen", "/historique", "/sommaire"];

/** Chemins des images référencées par le JSON de questions, sans doublon. */
function getQuestionImages() {
  const questions = JSON.parse(
    fs.readFileSync(path.join(__dirname, "questions_reponses.json"), "utf8")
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
    const file = path.join(__dirname, "public", url);
    if (!fs.existsSync(file)) {
      throw new Error(`[PWA] Fichier référencé introuvable : public${url}`);
    }
    const revision = crypto
      .createHash("md5")
      .update(fs.readFileSync(file))
      .digest("hex");
    return { url, revision };
  });
}

const pwaOptions = {
  dest: "public",
  // L'enregistrement est fait par src/components/ServiceWorkerRegistration.tsx :
  // avec l'App Router, le script d'enregistrement automatique de next-pwa n'est pas chargé.
  register: false,
  disable: process.env.NODE_ENV === "development",
  scope: "/",
  sw: "sw.js",
  cacheId: CACHE_ID,
  dynamicStartUrl: false,
  skipWaiting: true,
  clientsClaim: true,
  buildExcludes: [/app-build-manifest.json$/],
  // Remplace la liste par défaut (tout le dossier public/) : seuls les fichiers
  // réellement utilisés sont préchargés.
  additionalManifestEntries: [
    ...staticManifestEntries(),
    // revision null = numéro de build : la page est rafraîchie à chaque déploiement.
    ...PAGE_ROUTES.map((url) => ({ url, revision: null })),
  ],
  // Page servie lorsqu'on est hors ligne et que la page demandée n'est pas en cache.
  fallbacks: { document: "/offline" },
  runtimeCaching: [
    {
      // 1. Fichiers de build hachés (/_next/static/...) : immuables, jamais relancés au réseau.
      urlPattern: ({ url }) =>
        url.origin === self.location.origin &&
        url.pathname.startsWith("/_next/static/"),
      handler: "CacheFirst",
      options: {
        cacheName: "static-assets",
        expiration: {
          maxEntries: 100,
          maxAgeSeconds: 365 * 24 * 60 * 60,
        },
      },
    },
    {
      // 2. Images des questions : petits fichiers statiques, disponibles hors ligne.
      urlPattern: ({ url }) =>
        url.origin === self.location.origin &&
        /^\/images_(extraites|spe)\//.test(url.pathname),
      handler: "CacheFirst",
      options: {
        cacheName: "images",
        expiration: {
          maxEntries: 600,
          maxAgeSeconds: 365 * 24 * 60 * 60,
        },
      },
    },
    {
      // 3. Tout le reste du domaine (pages HTML, données de navigation de Next.js) :
      // réseau d'abord pour avoir la dernière version, cache en secours hors ligne.
      // La requête est comparée entière (paramètres et en-têtes Vary) : une page HTML
      // et une donnée de navigation ne peuvent plus se confondre dans le cache.
      urlPattern: ({ url }) => url.origin === self.location.origin,
      handler: "NetworkFirst",
      options: {
        cacheName: "pages",
        networkTimeoutSeconds: 3,
        expiration: {
          maxEntries: 60,
          maxAgeSeconds: 90 * 24 * 60 * 60,
        },
      },
    },
  ],
};

const nextConfig = {
  reactStrictMode: true,
  images: {
    // Les images des questions sont de petits fichiers statiques, enregistrés par le
    // service worker. L'optimiseur de Next (/_next/image) est donc inutile ici, et
    // ses adresses rendaient la mise en cache hors ligne incorrecte.
    unoptimized: true,
  },
};

module.exports = withPWA(pwaOptions)(nextConfig);
