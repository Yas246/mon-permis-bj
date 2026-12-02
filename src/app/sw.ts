import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import {
  cacheNames,
  CacheFirst,
  ExpirationPlugin,
  NetworkFirst,
  Route,
  Serwist,
} from "serwist";
import { AUDIO_MANIFEST } from "../generated/audio-manifest";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

// La lib « dom » de TypeScript ne décrit pas `location` sur WorkerGlobalScope :
// elle existe en exécution dans tout service worker.
declare const self: WorkerGlobalScope & {
  navigator: { onLine: boolean };
  location: Location;
  addEventListener(
    type: "fetch",
    listener: (event: Event & { request: Request; respondWith(p: Promise<Response>): void }) => void
  ): void;
  addEventListener(
    type: "activate",
    listener: (event: { waitUntil(p: Promise<unknown>): void }) => void
  ): void;
};

const ONE_YEAR = 365 * 24 * 60 * 60;

/**
 * Repli pour une page HTML hors ligne : on sert d'abord la version enregistrée
 * du même chemin (hors ligne, /revision?question=130 s'affiche ainsi avec le
 * HTML enregistré de /revision), sinon la page /offline.
 */
const handleDocumentOffline = async (request: Request): Promise<Response> => {
  const url = new URL(request.url);
  const cache = await caches.open(cacheNames.precache);
  const page = await cache.match(url.pathname, { ignoreSearch: true });
  if (page) return page;
  const offline = await cache.match("/offline");
  if (offline) return offline;
  return Response.error();
};

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  precacheOptions: { cleanupOutdatedCaches: true },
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
      // 3. Audios des questions : CacheFirst (gros volumes ; hors ligne après
      // la première écoute, pas de précache).
      matcher: ({ url }) =>
        url.origin === self.location.origin &&
        url.pathname.startsWith("/audios/"),
      handler: new CacheFirst({
        cacheName: "audios",
        plugins: [new ExpirationPlugin({ maxEntries: 800, maxAgeSeconds: ONE_YEAR })],
      }),
    },
    {
      // 4. Requêtes du même domaine autres que les navigations (données de
      // navigation de Next.js, etc.) : réseau d'abord, cache en secours.
      matcher: ({ url, request }) =>
        url.origin === self.location.origin &&
        request.mode !== "navigate",
      handler: new NetworkFirst({
        cacheName: "pages",
        networkTimeoutSeconds: 3,
        plugins: [
          new ExpirationPlugin({ maxEntries: 60, maxAgeSeconds: 90 * 24 * 60 * 60 }),
        ],
      }),
    },
  ],
});

// 5. Les navigations (pages HTML) sont gérées par une route explicite : réseau
// d'abord ; hors ligne, on sert la version enregistrée du même chemin, sinon
// la page /offline.
serwist.registerRoute(
  new Route(
    ({ request, url }) =>
      url.origin === self.location.origin && request.mode === "navigate",
    async ({ request }) => {
      // Hors ligne : pas la peine d'aller au réseau (le fetch d'une navigation
      // hors ligne peut rester en suspens longtemps et le navigateur abandonne
      // la navigation avant le repli).
      if (!self.navigator.onLine) {
        return handleDocumentOffline(request);
      }
      // En ligne : réseau d'abord, avec un délai court pour ne pas bloquer la
      // navigation ; au-delà, on sert la version enregistrée.
      const abort = new AbortController();
      const timer = setTimeout(() => abort.abort(), 3000);
      try {
        return await fetch(request, { signal: abort.signal });
      } catch {
        return handleDocumentOffline(request);
      } finally {
        clearTimeout(timer);
      }
    },
    "GET"
  )
);

serwist.addEventListeners();

/**
 * Réchauffement du cache « audios » en tâche de fond : après l'activation, le
 * worker télécharge les audios manquants par petits lots, sans bloquer
 * l'installation ni l'utilisation (les 759 MP3 représentent ~77 Mo — bien trop
 * lourds pour le precache). Interrompu si l'appareil repasse hors ligne ;
 * repris à la prochaine activation.
 */
async function warmAudioCache() {
  const urls = AUDIO_MANIFEST;
  if (urls.length === 0 || !self.navigator.onLine) return;

  const cache = await caches.open("audios");
  const BATCH = 3;
  for (let start = 0; start < urls.length; start += BATCH) {
    if (!self.navigator.onLine) return;
    const batch = urls.slice(start, start + BATCH);
    await Promise.all(
      batch.map(async (url) => {
        const existing = await cache.match(url);
        if (existing) return;
        try {
          const response = await fetch(url, { cache: "no-cache" });
          if (response && response.ok) await cache.put(url, response.clone());
        } catch {
          // Réseau indisponible ou fichier absent : réessayé à la prochaine activation.
        }
      })
    );
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

self.addEventListener("activate", (event) => {
  event.waitUntil(warmAudioCache());
});
