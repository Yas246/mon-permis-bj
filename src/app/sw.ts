import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import {
  cacheNames,
  CacheFirst,
  ExpirationPlugin,
  NetworkFirst,
  Serwist,
} from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

// La lib « dom » de TypeScript ne décrit pas `location` ni les événements du
// cycle de vie sur WorkerGlobalScope : ils existent en exécution dans tout
// service worker.
declare const self: WorkerGlobalScope & {
  location: Location;
  addEventListener(
    type: "activate",
    listener: (event: { waitUntil(promise: Promise<void>): void }) => void
  ): void;
};

const ONE_YEAR = 365 * 24 * 60 * 60;

/**
 * Repli pour une page HTML hors ligne : on sert d'abord la version enregistrée
 * du même chemin (hors ligne, /revision?question=130 s'affiche ainsi avec le
 * HTML enregistré de /revision), sinon la page /offline.
 */
const handleDocumentOffline = async (request: Request) => {
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return undefined;

  const cache = await caches.open(cacheNames.precache);
  const page = await cache.match(url.pathname, { ignoreSearch: true });
  if (page) return page;

  return cache.match("/offline");
};

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  precacheOptions: { cleanupOutdatedCaches: true },
  // Conserve le préfixe des caches de la version next-pwa : le nouveau precache
  // réutilise et met à jour le cache existant au lieu d'en créer un parallèle.
  cacheId: "permix-v2",
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: false,
  runtimeCaching: [
    {
      // 1. Fichiers de build hachés (/_next/static/...) : immuables, jamais relancés au réseau.
      matcher: ({ url }) =>
        url.origin === self.location.origin &&
        url.pathname.startsWith("/_next/static/"),
      handler: new CacheFirst({
        cacheName: "static-assets",
        plugins: [new ExpirationPlugin({ maxEntries: 100, maxAgeSeconds: ONE_YEAR })],
      }),
    },
    {
      // 2. Images des questions : petits fichiers statiques, disponibles hors ligne.
      matcher: ({ url }) =>
        url.origin === self.location.origin &&
        /^\/images_(extraites|spe)\//.test(url.pathname),
      handler: new CacheFirst({
        cacheName: "images",
        plugins: [new ExpirationPlugin({ maxEntries: 600, maxAgeSeconds: ONE_YEAR })],
      }),
    },
    {
      // 3. Tout le reste du domaine (pages HTML, données de navigation de Next.js) :
      // réseau d'abord pour avoir la dernière version, cache en secours hors ligne.
      // La requête est comparée entière (paramètres et en-têtes Vary) : une page HTML
      // et une donnée de navigation ne peuvent plus se confondre dans le cache.
      matcher: ({ url }) => url.origin === self.location.origin,
      handler: new NetworkFirst({
        cacheName: "pages",
        networkTimeoutSeconds: 3,
        plugins: [
          new ExpirationPlugin({ maxEntries: 60, maxAgeSeconds: 90 * 24 * 60 * 60 }),
          { handlerDidError: ({ request }) => handleDocumentOffline(request) },
        ],
      }),
    },
  ],
});

serwist.addEventListeners();

// Caches de l'ancienne stratégie (next-pwa) sans équivalent dans les noms Serwist :
// supprimés à l'activation du nouveau worker.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (
          name === "pages-cache" ||
          name === "questions-data" ||
          name === "static-resources"
        ) {
          await caches.delete(name);
        }
      }
    })()
  );
});
