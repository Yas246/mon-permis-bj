# PermiX — Plan 01 : corriger le mode hors ligne (PWA)

> **Pour l'exécutant :** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objectif :** rendre le mode hors ligne correct : aujourd'hui, dès que le service worker est actif, toutes les images des questions sont identiques, certaines pages s'affichent en texte brut et le sommaire envoie sur la mauvaise question. Le premier téléchargement passe en plus de 10,4 Mo à environ 5 Mo.

**Architecture :** `next-pwa` génère le service worker à partir de `next.config.js`. La stratégie de cache est réécrite pour comparer les requêtes entières (paramètres et en-têtes), le préchargement est limité aux fichiers réellement utilisés, et une page `/offline` sert de secours. Une petite logique personnalisée (`src/worker/index.js`), chargée avant le code généré, sert la page enregistrée d'un même chemin quand on est hors ligne.

**Technologies :** Next.js 14, next-pwa 5.6, Workbox (généré), Node.js, sharp.

## Contraintes globales

- Exécuter les tâches dans l'ordre. Committer après chaque tâche.
- Ne jamais modifier `questions_reponses.json` : ce plan n'y touche pas.
- Ne pas committer les fichiers générés par le build (`public/sw.js`, `public/workbox-*.js`, `public/worker-*.js`, `public/fallback-*.js`).
- Chemins : le projet est dans un dossier dont le nom contient une espace (`Projet permis`). Toujours guillemeter les chemins et utiliser des barres obliques `/`.
- Si le résultat d'une commande diffère de « Attendu », s'arrêter et signaler au lieu de continuer.
- Le service worker est désactivé en développement (`npm run dev`). Toutes les vérifications de ce plan se font sur un build de production (`npm run build` puis `npm start`).

## Pourquoi : trois bogues mesurés

Reproduits sur un build de production du code actuel :

| Test                                       | Attendu                                    | Constater aujourd'hui                                                      |
| ------------------------------------------ | ------------------------------------------ | -------------------------------------------------------------------------- |
| A. Accueil, puis ouverture directe de `/examen` | la page de configuration de l'examen    | la payload brute du serveur (`content-type: text/x-component`)              |
| B. Sommaire, clic sur la question 42      | question 42                                | rechargement complet puis question 18 (une autre question déjà consultée)   |
| C. Deux questions avec images à la suite   | 5 images différentes                       | 5 fois la même image                                                        |

Cause : la première règle de cache de `next.config.js` attrape **toutes** les requêtes du domaine avec `ignoreSearch: true` et `ignoreVary: true`. La page HTML de `/revision`, la donnée de navigation de `/revision` et les adresses `/_next/image?url=…` de toutes les images sont alors rangées sous la même clé.

Autre constat : `next-pwa` précharge par défaut tout le dossier `public/`, soit **704 fichiers pour 10,4 Mo** à la première visite, dont 412 images que aucune question n'utilise et une icône source de 761 Ko.

## Fichiers

| Fichier                                 | Action  | Rôle                                                           |
| --------------------------------------- | ------- | -------------------------------------------------------------- |
| `public/file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`, `offline.html` | supprimer | restes du modèle de départ, inutilisés                |
| `public/app-icon.png`                   | déplacer vers `assets/app-icon.png`                            |
| `scripts/generate-icons.js`             | remplacer | lit la nouvelle source, produit des icônes 5 à 10 fois plus légères |
| `scripts/optimize-images.mjs`            | créer    | allège les PNG des questions                                   |
| `next.config.js`                        | remplacer | stratégie de cache et préchargement                            |
| `src/app/offline/page.tsx`              | créer    | page de secours hors ligne                                     |
| `src/worker/index.js`                   | créer    | logique personnalisée du service worker                        |
| `src/components/ServiceWorkerRegistration.tsx` | remplacer | enregistrement du service worker                         |
| `src/components/ClientLayout.tsx`       | remplacer | retire le composant `PWAUpdater`                               |
| `src/components/PWAUpdater.tsx`         | supprimer | ne pouvait jamais s'afficher                                   |
| `workbox-config.js`                     | supprimer | écrasait `sw.js` avec une autre configuration                  |
| `.gitignore`                            | modifier | ignore les fichiers générés                                    |

---

### Tâche 1 : alléger `public/`

**Files:**
- Delete: `public/file.svg`, `public/globe.svg`, `public/next.svg`, `public/vercel.svg`, `public/window.svg`, `public/offline.html`, `workbox-config.js`
- Move: `public/app-icon.png` -> `assets/app-icon.png`
- Replace: `scripts/generate-icons.js`

`public/app-icon.png` (1024×1024, 761 Ko) est la source des icônes : elle n'a pas à être servie ni préchargée. `offline.html` est remplacée par la page `/offline` (tâche 4). `workbox-config.js` ne sert qu'au script `generate-sw`, qui écrase `public/sw.js` avec une configuration sans rapport.

- [x] **Step 1: supprimer et déplacer**

```bash
git rm public/file.svg public/globe.svg public/next.svg public/vercel.svg public/window.svg public/offline.html workbox-config.js
mkdir -p assets
git mv public/app-icon.png assets/app-icon.png
```

- [x] **Step 2: remplacer `scripts/generate-icons.js`**

```js file="scripts/generate-icons.js"
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

// Image source, hors de public/ : elle ne doit être ni servie ni mise en cache
// par le service worker (elle faisait 761 Ko).
const inputFile = path.join(__dirname, "../assets/app-icon.png");
const outputDir = path.join(__dirname, "../public/icons");

// PNG en palette : mêmes visuels, fichiers 5 à 10 fois plus légers.
const pngOptions = { palette: true, colors: 128, compressionLevel: 9 };

const targets = [
  ...[72, 96, 128, 144, 152, 192, 384, 512].map((size) => ({
    file: `icon-${size}x${size}.png`,
    size,
  })),
  { file: "apple-touch-icon.png", size: 180 },
];

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir);
}

Promise.all(
  targets.map(({ file, size }) =>
    sharp(inputFile)
      .resize(size, size)
      .png(pngOptions)
      .toFile(path.join(outputDir, file))
      .then((info) => {
        console.log(`Generated ${file} (${Math.round(info.size / 1024)} Ko)`);
      })
  )
).catch((err) => {
  console.error(err);
  process.exit(1);
});
```

- [x] **Step 3: régénérer les icônes**

Run: `node scripts/generate-icons.js`

Attendu : 9 lignes `Generated …`, dont `icon-192x192.png (7 Ko)` et `icon-512x512.png (26 Ko)` (auparavant 67 Ko et 369 Ko).

- [x] **Step 4: commit**

```bash
git add assets public scripts/generate-icons.js
git commit -m "perf: alléger les icônes et retirer les fichiers inutiles de public/"
```

---

### Tâche 2 : alléger les images des questions (recommandé)

**Files:**
- Create: `scripts/optimize-images.mjs`
- Modify: `public/images_extraites/*.png`, `public/images_spe/*.png` (réécrits en place)

Les PNG des questions sont mal compressés. Le script les ré-encode en palette, **sans les renommer** : ni le JSON ni l'éditeur de questions ne changent. L'opération n'étant pas mathématiquement sans perte, une image n'est réécrite que si son écart moyen par canal reste sous 1 (échelle 0-255) ; les autres sont laissées intactes.

Garder `sharp` en 0.33 : sa version 0.35 compresse trois fois moins bien ces fichiers.

- [x] **Step 1: créer `scripts/optimize-images.mjs`**

```js file="scripts/optimize-images.mjs"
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
```

- [x] **Step 2: lancer le script**

Run: `node scripts/optimize-images.mjs`

Attendu : `Images : 141 allégée(s), 20 conservée(s) telles quelles, 811 Ko économisés.`

- [x] **Step 3: vérifier qu'aucune image n'est cassée**

Run: `git status --short public/images_extraites public/images_spe | grep -c "^ M"`

Attendu : `141` (aucun fichier ajouté ni supprimé).

- [x] **Step 4: commit**

```bash
git add scripts/optimize-images.mjs public/images_extraites public/images_spe
git commit -m "perf: alléger les images des questions"
```

---

### Tâche 3 : nouvelle stratégie de cache

**Files:**
- Replace: `next.config.js`

Points importants du fichier :

- Les fonctions `urlPattern` sont recopiées telles quelles dans le service worker : elles ne doivent référencer aucune variable du projet.
- `additionalManifestEntries` remplace la liste par défaut (tout `public/`). Les images y entrent avec un hash de contenu comme révision : une image inchangée n'est pas retéléchargée après un déploiement.
- `revision: null` pour les pages : next-pwa y met le numéro de build, donc la page est rafraîchie à chaque déploiement.
- `register: false` : avec l'App Router, le script d'enregistrement automatique de next-pwa n'est jamais chargé. C'est le composant de la tâche 5 qui enregistre le service worker.
- `images.unoptimized: true` : les images redeviennent de simples fichiers statiques (`/images_extraites/…png`) au lieu de passer par `/_next/image?url=…`, ce qui rend le cache hors ligne fiable. Au passage, l'API d'optimisation d'images de Next ne répond plus (404) : c'est elle que visent deux failles critiques connues de Next 14.
- Le drapeau `experimental.disableOptimizedLoading` est retiré : il est ancien, non documenté, et le build fonctionne sans.

**Interfaces:**
- Produces: le service worker `/sw.js`, les caches `permix-v2-static-assets`, `permix-v2-images`, `permix-v2-pages`, la page de secours `/offline`.

- [x] **Step 1: remplacer `next.config.js`**

```js file="next.config.js"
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
```

- [x] **Step 2: compiler**

Run: `npm run build`

Attendu : le build se termine, avec dans le journal :

```
> [PWA] Fallback to precache routes when fetch failed from cache or network:
> [PWA]   document (page): /offline
```

et la table des routes se termine sans erreur. (Ne pas tenir compte des deux lignes `Browserslist: caniuse-lite is outdated`.)

- [x] **Step 3: commit**

```bash
git add next.config.js
git commit -m "fix(pwa): corriger la stratégie de cache du service worker"
```

---

### Tâche 4 : page de secours et logique personnalisée

**Files:**
- Create: `src/app/offline/page.tsx`
- Create: `src/worker/index.js`

`src/worker/index.js` : next-pwa détecte ce dossier automatiquement, compile le fichier et le charge **avant** le code qu'il génère. Il reprend `self.fallback`, la fonction que next-pwa appelle quand ni le réseau ni le cache ne peuvent répondre. Pour une page HTML, on sert d'abord la version enregistrée du même chemin : hors ligne, `/revision?question=130` s'affiche avec le HTML enregistré de `/revision` au lieu de la page hors ligne.

**Interfaces:**
- Consumes: `fallbacks.document = "/offline"` de la tâche 3.
- Produces: route `/offline`.

- [x] **Step 1: créer `src/app/offline/page.tsx`**

```tsx file="src/app/offline/page.tsx"
import Link from "next/link";

export const metadata = {
  title: "Hors ligne",
};

/**
 * Page servie par le service worker lorsque l'on est hors ligne et que
 * la page demandée n'a pas encore été enregistrée sur l'appareil.
 */
export default function OfflinePage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
      <h1 className="mb-4 text-2xl font-bold text-gray-800 dark:text-white">
        Vous êtes hors ligne
      </h1>
      <p className="mb-6 max-w-md text-gray-600 dark:text-gray-400">
        Cette page n&apos;a pas encore été enregistrée sur votre appareil. Les
        questions déjà consultées restent disponibles.
      </p>
      <Link
        href="/"
        className="px-4 py-2 font-semibold text-white bg-blue-500 rounded-lg transition-colors hover:bg-blue-600"
      >
        Retour à l&apos;accueil
      </Link>
    </div>
  );
}
```

- [x] **Step 2: créer `src/worker/index.js`**

```js file="src/worker/index.js"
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
```

- [x] **Step 3: vérifier que le worker est chargé**

Run: `npm run build`

Run: `grep -o "importScripts([^)]*)" public/sw.js`

Attendu : une ligne de la forme `importScripts("fallback-XXXX.js","worker-XXXX.js");` (les deux noms se terminent par la même chaîne).

- [x] **Step 4: commit**

```bash
git add src/app/offline src/worker
git commit -m "feat(pwa): page de secours hors ligne et repli sur la page enregistrée"
```

---

### Tâche 5 : enregistrement du service worker

**Files:**
- Replace: `src/components/ServiceWorkerRegistration.tsx`
- Replace: `src/components/ClientLayout.tsx`
- Delete: `src/components/PWAUpdater.tsx`

`ServiceWorkerRegistration.tsx` contenait une trentaine de `console.log` et n'enregistrait plus rien dès qu'un service worker existait. `PWAUpdater` affichait un message de mise à jour qui ne pouvait jamais apparaître (le service worker remplace l'ancien sans attendre).

- [x] **Step 1: remplacer `src/components/ServiceWorkerRegistration.tsx`**

```tsx file="src/components/ServiceWorkerRegistration.tsx"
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
```

- [x] **Step 2: remplacer `src/components/ClientLayout.tsx`**

```tsx file="src/components/ClientLayout.tsx"
"use client";

import { ThemeProvider } from "../context/ThemeContext";
import Navbar from "./Navbar";
import ServiceWorkerRegistration from "./ServiceWorkerRegistration";

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider>
      <div className="min-h-screen bg-white dark:bg-gray-900">
        <Navbar />
        <main className="container px-4 py-8 mx-auto">{children}</main>
        <ServiceWorkerRegistration />
      </div>
    </ThemeProvider>
  );
}
```

- [x] **Step 3: supprimer `src/components/PWAUpdater.tsx`**

```bash
git rm src/components/PWAUpdater.tsx
```

- [x] **Step 4: commit**

```bash
git add src/components
git commit -m "fix(pwa): enregistrement du service worker sans journal de débogage"
```

---

### Tâche 6 : fichiers générés et scripts

**Files:**
- Modify: `.gitignore`, `package.json`

- [x] **Step 1: ajouter à la fin de `.gitignore`**

```gitignore file=".gitignore (ajout)"

# Fichiers générés par next-pwa à chaque build
/public/sw.js
/public/workbox-*.js
/public/worker-*.js
/public/fallback-*.js
```

- [x] **Step 2: cesser de versionner les fichiers déjà suivis**

```bash
git rm --cached public/sw.js public/workbox-ffb4c19d.js public/fallback-Z8veIpB5TUbiQt__XhHCb.js
```

(Le nom complet de ces fichiers peut différer : `git ls-files public | grep -E "sw.js|workbox-|fallback-"` les liste.)

- [x] **Step 3: dans `package.json`, section `scripts`**

Remplacer la ligne `"generate-sw": "workbox generateSW workbox-config.js"` par :

```json
    "optimize:images": "node scripts/optimize-images.mjs"
```

- [x] **Step 4: commit**

```bash
git add .gitignore package.json
git commit -m "chore: ignorer les fichiers générés par next-pwa"
```

---

### Tâche 7 : recette du mode hors ligne

Ces vérifications reprennent les trois bogues du début. Elles se font sur un build de production, dans Chrome, fenêtre de navigation privée pour repartir d'un état vide.

- [x] **Step 1: lancer le build de production**

Run: `npm run build`

Run: `npm start`

Run: ouvrir `http://localhost:3000/`, attendre 10 secondes.

- [x] **Step 2: le préchargement est limité**

Ouvrir DevTools → Application → Cache storage.

Attendu : un seul cache nommé `permix-v2-precache-v2-http://localhost:3000/` ; sa taille est d'environ 290 entrées (Développeur tools : cocher « show entries »). Il n'existe **pas** de cache `pages-cache` ni `permix-v1-…`.

- [x] **Step 3: test C — les images sont distinctes**

Ouvrir `http://localhost:3000/revision?question=18`, puis `http://localhost:3000/revision?question=123`.

Attendu : la question 123 affiche cinq images différentes (trois panneaux de fin de prescription et un panneau `RIE` barré).

- [x] **Step 4: test A — chargement direct**

Revenir à l'accueil, puis taper `http://localhost:3000/examen` dans la barre d'adresse.

Attendu : la page « Configuration de l'examen ».

- [x] **Step 5: test B — lien depuis le sommaire**

Ouvrir `http://localhost:3000/revision?question=18`, puis aller sur Sommaire et cliquer sur la question 42.

Attendu : « Question 42 / 759 », sans rechargement visible de la page.

- [x] **Step 6: hors ligne**

DevTools → Network → cocher « Offline ».

Attendu, dans l'ordre :

1. Cliquer sur Examen puis Historique dans le menu : les deux pages s'affichent.
2. Taper `http://localhost:3000/revision?question=130` : la question 130 s'affiche, avec son image.
3. Taper `http://localhost:3000/page-inconnue` : la page « Vous êtes hors ligne » s'affiche.
4. Décocher « Offline », cliquer sur « Retour à l'accueil » : l'accueil s'affiche.

- [x] **Step 7: après mise en ligne**

Après déploiement, vérifier sur le site de production qu'une question utilisant une capture `images_spe` (par exemple la question 123) affiche bien son image : ces fichiers portent des accolades dans leur nom, que Vercel doit servir tels quels.
