"use client";

import { Workbox } from "workbox-window";
import { useEffect } from "react";

/**
 * Enregistre le service worker généré par next-pwa (désactivé en développement).
 * Avec l'App Router, le script d'enregistrement automatique de next-pwa n'est
 * pas chargé : c'est ce composant qui rend le mode hors ligne actif.
 */
export default function ServiceWorkerRegistration() {
  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !("serviceWorker" in navigator)
    ) {
      return;
    }

    new Workbox("/sw.js").register().catch(() => {
      // Échec non bloquant : l'application reste utilisable en ligne.
    });
  }, []);

  return null;
}
