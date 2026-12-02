# PermiX

Application web progressive (PWA) d'apprentissage du code de la route au Bénin :
révision, examens blancs, historique des résultats et utilisation hors ligne.

## Prérequis

- Node.js 22.12 ou plus (exigé par les outils de test)
- npm

## Installation

```bash
npm install
npm run dev
```

L'application est alors disponible sur [http://localhost:3000](http://localhost:3000).

## Commandes

| Commande                   | Rôle                                                                                   |
| -------------------------- | -------------------------------------------------------------------------------------- |
| `npm run dev`              | Serveur de développement                                                               |
| `npm run build`            | Build de production (lance d'abord `npm run validate`)                                  |
| `npm start`                | Sert le build de production                                                            |
| `npm test`                 | Tests unitaires (Vitest)                                                               |
| `npm run lint`             | Analyse du code (ESLint)                                                               |
| `npm run validate`         | Vérifie l'intégrité de `questions_reponses.json`                                        |
| `npm run optimize:images`  | Allège les PNG des questions, sans les renommer                                         |
| `npm run generate-icons`   | Régénère les icônes depuis `assets/app-icon.png`                                        |
| `npm run generate:audios`  | Génère les audios TTS des questions manquants (reprise après interruption)               |

## Mode hors ligne

Le service worker n'est actif qu'en production (il est désactivé en développement,
ce qui évite de servir d'anciens fichiers pendant qu'on modifie le code). Pour le
tester en local :

```bash
npm run build
npm start
```

Seuls les fichiers réellement utilisés sont enregistrés sur l'appareil : le code de
l'application, les icônes, les pages et **les images référencées par
`questions_reponses.json`**. Une image ajoutée dans `public/` sans être référencée
par une question n'est pas téléchargée par les utilisateurs.

Les fichiers générés par Serwist (`public/sw.js`) sont recréés à chaque build et
ne sont pas versionnés. Les audios écoutés sont mis en cache au fil de l'eau
(cache « audios », hors ligne après la première écoute).

## Audios des questions

Chaque question a son audio (`public/audios/q{id}.mp3`, voix « Vivienne
Multilingual » de Microsoft Edge) : le bouton 🔊 à côté de l'énoncé en mode
révision le joue. Les 10 questions aux choix en images (ex. 123) sont lues
énoncé seul — leurs choix sont à regarder à l'écran.

Pour (re)générer après une mise à jour des questions (`edge-tts` Python requis) :

```bash
npm run generate:audios              # génère uniquement les audios manquants
npm run generate:audios -- --check   # liste les audios manquants, sans générer
```

Le script saute les fichiers déjà générés : une interruption (réseau, arrêt du
processus) se rattrape simplement en relançant la même commande.

## Données

`questions_reponses.json` (à la racine du projet) est l'unique source des questions.
Chaque question a la forme suivante :

```json
{
  "id": 123,
  "question": "Énoncé de la question ?",
  "choices": [
    { "type": "text", "content": "Texte du choix", "image": null },
    { "type": "image", "content": "", "image": "/images_extraites/page_19_image_1.png" }
  ],
  "answer": ["a", "c"],
  "page": 28,
  "contextImages": ["/images_extraites/page_19_image_5.png"]
}
```

- `answer` contient les lettres des bons choix (`a`, `b`, `c`…) : elles doivent
  correspondre à des choix existants.
- Les chemins d'images commencent par `/` et pointent vers un fichier de `public/`.

### Mettre à jour les questions

1. Modifier `questions_reponses.json` (à la main ou avec l'éditeur de questions).
2. Lancer `npm run validate` : il signale les questions cassées (réponse impossible,
   choix vide, image introuvable) et bloque le build s'il y en a.
3. S'il y a de nouvelles images PNG, lancer `npm run optimize:images`.
4. Committer puis pousser sur `master` : Vercel redéploie automatiquement.

## Structure

```
mon-permis-bj/
├── assets/app-icon.png          # Image source des icônes (hors de public/)
├── scripts/                     # Outils : validate, images, icônes
├── src/
│   ├── app/                     # Pages (App Router)
│   │   ├── page.tsx             #   Accueil
│   │   ├── revision/            #   Mode révision
│   │   ├── examen/              #   Mode examen
│   │   ├── historique/          #   Historique des examens
│   │   ├── sommaire/            #   Liste et recherche des questions
│   │   └── offline/             #   Page affichée hors ligne si la page n'est pas enregistrée
│   ├── components/              # Composants React
│   ├── context/                 # Contextes React (thème)
│   ├── hooks/                   # Hooks (chronomètre d'examen)
│   ├── types/                   # Types TypeScript
│   ├── utils/                   # Logique et stockage local (testés unitairement)
│   ├── worker/                  # Logique personnalisée du service worker
│   └── styles/globals.css       # Styles globaux et classes réutilisables
├── public/                      # Fichiers statiques (icônes, images des questions)
├── next.config.js               # Configuration Next.js et du service worker
└── questions_reponses.json      # Base de questions
```

## Déploiement

L'application est déployée sur Vercel à chaque push sur `master`. Aucune variable
d'environnement n'est nécessaire.

## Licence

Créée pour aider les candidats au permis de conduire au Bénin.
