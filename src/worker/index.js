// Logique personnalisée du service worker, chargée juste avant le code généré
// par next-pwa (dossier détecté automatiquement : src/worker/index.js).
//
// next-pwa branche la fonction self.fallback sur chaque stratégie de cache : elle
// est appelée quand ni le réseau ni le cache ne peuvent répondre, c'est-à-dire
// quand on est hors ligne et que la ressource n'a jamais été enregistrée.
// Par défaut elle renvoie la page /offline.
//
// Pour une page HTML, on sert d'abord la version enregistrée de la même page :
// hors ligne, /revision?question=130 s'affiche ainsi avec le HTML enregistré
// de /revision au lieu d'afficher la page hors ligne.

const offlinePageFallback = self.fallback;

self.fallback = async (request) => {
  const url = new URL(request.url);

  if (
    request.destination === "document" &&
    url.origin === self.location.origin
  ) {
    for (const name of await caches.keys()) {
      // Le cache de préchargement de Workbox contient "-precache-" dans son nom.
      if (!name.includes("-precache-")) continue;
      const cache = await caches.open(name);
      const page = await cache.match(url.pathname, { ignoreSearch: true });
      if (page) return page;
    }
  }

  return offlinePageFallback(request);
};
