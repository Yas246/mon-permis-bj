# PermiX — audit de l'application

> Date : 2026-12-02. Code audité : `master` après le commit `7c4d268` (759 questions).
> Méthode : lecture complète du code (~1 900 lignes), build de production sur une copie, tests dans un navigateur réel avec le service worker actif, `npm audit`, contrôle des données du JSON et du manuel.

## L'essentiel

**L'application est cassée en production dès que le service worker est actif**, c'est-à-dire pour tout visiteur qui revient ou a installé la PWA. Le défaut est invisible en développement, où le service worker est désactivé. Reproduit sur un build de production en local, identique à celui que Vercel fabrique (le site en ligne n'a pas été testé directement) :

| Ce que fait l'utilisateur                            | Ce qui se passe                              |
| ---------------------------------------------------- | -------------------------------------------- |
| Consulte deux questions avec images à la suite       | toutes les images sont identiques            |
| Ouvre `/examen` directement après être passé par l'accueil | la payload brute du serveur s'affiche   |
| Clique sur une question depuis le sommaire           | il atterrit sur une autre question           |

La cause est une seule règle de cache trop large dans `next.config.js` (détail en 1.1). Le correctif est court : **le plan 01 le règle et peut être mis en ligne seul**.

Le reste se répartit entre dépendances anciennes, bogues de logique, défauts d'interface et de poids. Rien d'insurmontable, et la base de code est saine : petite, lisible, statique.

## Chiffres avant / après les quatre plans

| Indicateur                                  | Avant                    | Après                     |
| ------------------------------------------- | ------------------------ | ------------------------- |
| Fichiers préchargés par le service worker   | 704 fichiers, 10,40 Mo    | 290 fichiers, 5,22 Mo     |
| Taille de `sw.js`                           | 65,9 Ko                  | 27,0 Ko                   |
| JavaScript au chargement — accueil          | 120 Ko                   | 96,1 Ko                   |
| JavaScript au chargement — révision, examen | 168 Ko                   | 144 à 146 Ko              |
| Vulnérabilités `npm audit`                  | 38 (dont 2 critiques)     | 12 (dont 1 critique)      |
| Tests automatisés                           | 0                        | 44                        |
| Lint                                        | non fonctionnel           | 0 avertissement           |
| Build bloqué si une question est cassée     | non                      | oui                       |
| Questions impossibles à réussir             | 2                        | 0                         |
| Questions aux choix vides                   | 3                        | 0                         |

Les « après » ont été mesurés sur une copie du projet où les quatre plans ont été appliqués intégralement.

---

## 1. Mode hors ligne et PWA

### 1.1 Critique — la stratégie de cache confond les requêtes

`next.config.js` contient six règles de cache, mais seule la première s'applique : elle vise **toutes** les requêtes du domaine, avec `ignoreSearch: true` et `ignoreVary: true`. La page HTML de `/revision`, la donnée de navigation de `/revision` et les adresses `/_next/image?url=…` de toutes les images sont rangées sous la même clé.

- **Images** : `/_next/image?url=A.png&w=256` et `/_next/image?url=B.png&w=384` ne diffèrent que par leurs paramètres, qui sont ignorés. Test : 5 images attendues, 1 seule reçue.
- **Pages** : test — accueil, puis `/examen` ; `document.contentType` vaut `text/x-component`, le corps affiche `2:I[7831,[],""] 3:I[3883,…`.
- **Navigation** : test — `/revision?question=18`, puis sommaire, puis clic sur la question 42 ; rechargement complet et affichage de la question 18.

Les cinq règles suivantes ne servent jamais, et la règle `questions-data` vise un fichier que le front ne télécharge pas (le JSON est importé dans le code).

### 1.2 Majeur — 10,4 Mo téléchargés à la première visite

`next-pwa` précharge par défaut tout le dossier `public/`. Mesuré : 704 fichiers, 10,40 Mo, dont 412 images qu'aucune question n'utilise (3,37 Mo) et l'icône source de 761 Ko. Le `public/sw.js` versionné date de février 2025, avant l'ajout des images : il ne reflète pas ce que Vercel produit.

### 1.3 Mineur — du code PWA sans effet

- `offline.html` est préchargé mais jamais servi (`fallbacks` tous à `false`).
- `register: true` est sans effet avec l'App Router : mesuré, `window.workbox` n'existe pas. Le composant `ServiceWorkerRegistration` est donc le seul à enregistrer le service worker, et il renonce dès qu'un enregistrement existe. Il contient aussi une trentaine de `console.log`.
- `PWAUpdater` affiche un message de mise à jour qui ne peut jamais apparaître.
- `workbox-config.js` et le script `npm run generate-sw` écraseraient `sw.js` avec une configuration sans rapport.
- Les fichiers générés (`sw.js`, `workbox-*.js`, `fallback-*.js`) sont versionnés.

**Corrigé par :** plan 01.

---

## 2. Sécurité et dépendances

### 2.1 Critique — Next.js 14.1.0

La ligne 14 n'est plus maintenue : sa dernière sortie est 14.2.35 (décembre 2025). Même à cette version, l'audit recense **26 avis de sécurité**, dont trois exécutions de code à distance non authentifiées :

| Référence           | Portée                                                        | Concerné ici                                   |
| ------------------- | ------------------------------------------------------------- | ---------------------------------------------- |
| GHSA-p293-qw3h-jr36 | serveurs hébergés sur Windows                                 | non (Vercel est sous Linux)                    |
| GHSA-2xp9-vwfh-vxw4 | API d'optimisation d'images, fichiers AVIF                    | oui en l'état : le front utilise `/_next/image` |
| GHSA-2464-fhr4-w9xw | API d'optimisation d'images, fichiers SVG                     | idem                                           |

Le plan 01 désactive l'optimiseur (`images.unoptimized`), ce qui ferme cette API : mesuré, `/_next/image` répond 404. Le plan 02 passe en 14.2.35. Les avis restants ne sont corrigés qu'en Next 16 : voir 8.1.

### 2.2 Dépendances inutiles ou mal classées

- `fix-react2shell-next` est listé comme dépendance : ce correctif ponctuel n'a rien à modifier ici, le projet est hors des versions touchées.
- `workbox-cli` ne servait qu'au script `generate-sw`.
- `@types/*` et `typescript` sont en `dependencies` ; `workbox-window`, utilisé par le code client, est en `devDependencies`.
- `sharp` reste en 0.33 volontairement : la 0.35 compresse trois fois moins bien les PNG en palette.

### 2.3 Aucun filet de qualité

- `npm run lint` ne fait rien : ni `eslint` ni `eslint-config-next` ne sont installés, et le format de `eslint.config.mjs` n'est pas reconnu par Next 14.
- Aucun test.
- Rien ne vérifie le JSON : c'est ainsi que 13 défauts sont partis en production (voir 3.4).

**Corrigé par :** plan 02.

---

## 3. Logique

### 3.1 Examen

- **Durée incohérente** : la première question a 30 secondes, les suivantes 15 (mesuré : 29 s après 1,5 s).
- **Minuteur fragile** : il appelle `goToNextQuestion` au cœur d'une fonction de mise à jour React. Vérifié en développement, où React appelle ces fonctions deux fois : une question est sautée (de la 1ʳᵉ à la 3ᵉ), et un examen qui se termine au temps écoulé est enregistré deux fois. C'est le seul avertissement que remonte le lint une fois réparé.
- **Pas de pause** : le décompte continue quand l'onglet passe en arrière-plan.
- **Pas d'abandon** : la seule sortie est de quitter la page.
- **Tirage biaisé** : `sort(() => Math.random() - 0.5)` ne donne pas à toutes les questions la même probabilité.
- **Chrono non réglable** : 15 secondes, sans option. (Ajout demandé pendant l'audit : 15, 30, 60 secondes ou sans chrono.)
- **Résumé inutilisable pour les questions à images** : il n'affiche que la lettre des choix.

### 3.2 Révision

- **Saut de question** : après une bonne réponse en mode entraînement, un minuteur passe à la question suivante 1,5 s plus tard. Il n'est pas annulé si l'utilisateur agit entre-temps. Reproduit : question 5, bonne réponse, « Question précédente » → question 4, puis question **6** 1,5 s plus tard.
- **Progression fragile** : elle enregistre un numéro de position dans la liste. Ajouter des questions la décale sur une autre question : en avril, le passage de 641 à 759 questions a décalé les progressions enregistrées, les nouvelles questions s'insérant parmi les anciennes.
- **Réponses perdues** : elles restent en mémoire, un changement de page les efface.
- **Adresse figée** : elle reste sur `?question=18` pendant qu'on avance ; au rechargement, c'est elle qui l'emporte.
- **Compteur masqué** : l'infobulle du mode entraînement recouvre « Question 1 / 759 » pendant 5 s à la première visite.

### 3.3 Historique

- Il n'affiche ni le texte des choix ni les images : « Votre réponse : B » ne permet aucune relecture.
- Il grossit sans limite ; un examen de 759 questions pèse environ 100 Ko, pour un quota navigateur de 5 Mo. Aucun moyen d'effacer.

### 3.4 Données : 13 défauts bloquants

Contrôlés dans le manuel (`manuel2.pdf`) :

| Question | Défaut                                                                              |
| -------- | ------------------------------------------------------------------------------------ |
| 518      | réponse `e` alors qu'il n'y a que 3 choix : impossible à réussir                     |
| 259      | réponse `b, d, e` alors qu'il n'y a que 4 choix : impossible à réussir               |
| 350      | 4 choix vides ; le manuel n'en montre que 3                                          |
| 626      | 4 choix vides (les positions sont lettrées sur l'image)                               |
| 912      | 3 choix vides (idem)                                                                 |
| 18       | la mention « Réponse c-et d » recopiée dans le texte d'un choix                       |

Autres constats, sans effet sur le fonctionnement :

- 10 questions rigoureusement identiques à une autre (énoncé, choix, réponses) : ids 411, 413, 414, 427, 452, 453, 455, 457, 468, 918. Le manuel répète ces questions dans sa série de révision.
- 20 autres groupes partagent le même énoncé avec des choix différents : légitime.
- 412 images sur le disque ne sont utilisées par aucune question.

**Corrigé par :** plan 03 (3.1, 3.3), plan 04 (3.2), plan 02 (3.4).

---

## 4. Interface et accessibilité

| Défaut                                                                                      | Mesure                                        |
| ------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Double marge : le conteneur est défini deux fois                                           | 32 px de chaque côté sur mobile, au lieu de 16 |
| Le menu mobile dépasse sous la barre : le bouton de thème chevauche le contenu             | 48 px de débordement                          |
| Lettres des réponses sélectionnées illisibles (texte blanc sur gris clair)                  | contraste ≈ 1,2 : 1                           |
| Boutons blanc sur bleu `500`, « Vérifier » blanc sur vert `500`                              | contraste 3,7 : 1 et 2,3 : 1 (minimum 4,5 : 1) |
| Zoom pincé désactivé (`maximumScale: 1, userScalable: false`)                                | contraire à WCAG 1.4.4                        |
| Flash en clair au chargement pour qui a choisi le thème sombre                               | la classe `dark` n'est posée qu'après coup    |
| Barres de défilement et formulaires restés clairs en thème sombre                            | pas de `color-scheme`                         |
| Sommaire sans recherche                                                                      | 64 000 px de haut sur mobile                  |
| Liens du menu avec `scroll={false}` : depuis le bas du sommaire, « Révision » affiche le bas | lu dans le code                                |

À noter : la recherche du sommaire doit porter aussi sur les choix. Aucun énoncé ne contient « klaxon », alors que 13 questions l'ont dans un choix.

**Corrigé par :** plan 03 (contraste, lettres), plan 04 (le reste).

---

## 5. Performance

- **GSAP** : 28 Ko compressés sur trois pages (accueil, révision, examen), pour trois apparitions de 0,3 seconde. Des classes CSS font la même chose. Au passage, la page d'accueil peut devenir un composant serveur : plus de JavaScript à charger pour elle.
- **Images** : les 161 PNG référencés pesaient 2,18 Mo. Ré-encodés en palette, sans être renommés, ils tombent à 0,43 Mo. Les icônes passent de 977 Ko à 178 Ko ; les 109 Ko restants sont le `favicon.ico`, que le script ne régénère pas.
- **Reste à gagner** (non planifié) : 87 JPEG pour 2,26 Mo, et trois captures de `images_spe` pour 0,9 Mo — le WebP les ramènerait à environ 80 Ko.

**Corrigé par :** plan 01 (images, icônes), plan 04 (GSAP).

---

## 6. Code mort et duplication

Jamais utilisés : `Layout.tsx`, `NavLink.tsx`, `Offline.tsx`, `PWAUpdater.tsx`, `examUtils.ts`, `app/globals.css`, `tailwind.config.ts`, `global.d.ts`, `src/pages/`, le dossier `app/offline/` vide, les props `onNextQuestion` et `isTrainingMode` de `QuestionCard`, la classe `nav-link`, le drapeau `experimental.disableOptimizedLoading`.

Dupliqués : la comparaison des réponses est recopiée cinq fois ; les styles de boutons et de cartes sont répétés dans chaque composant.

À connaître : `tailwind.config.ts` est ignoré (Tailwind lit d'abord `tailwind.config.js`) et sa configuration n'aurait pas activé le thème sombre.

**Corrigé par :** plan 03 et plan 04.

---

## 7. Ce qui est solide

- Une base courte et lisible : cinq pages, onze composants, un style homogène.
- Toutes les pages sont statiques : aucune charge côté serveur.
- Des données globalement propres : 759 questions, identifiants uniques, 248 images référencées toutes présentes, 48 Ko une fois compressées.
- Le mode sombre, la PWA installable et la persistance locale sont déjà en place.
- Hors mode hors ligne, le code de l'application compile et passe ses tests sous Next 16 et React 19 sans modification (voir 8.1).

---

## 8. Suites possibles (hors plans)

### 8.1 Migrer vers Next 16 — recommandé, à planifier à part

C'est la seule voie pour faire disparaître la vulnérabilité critique qui reste. Un test de faisabilité a été mené sur une copie :

| Essai                                   | Résultat                                                                 |
| --------------------------------------- | ------------------------------------------------------------------------ |
| Next 16.4.6 + React 19.3.1, sans PWA    | build réussi, tests réussis                                              |
| TypeScript                              | Next ajuste `tsconfig.json` de lui-même                                  |
| ESLint                                  | la configuration actuelle casse avec ESLint 10 : il faut la config native |

**Non testé** : le remplacement de `next-pwa` (abandonné depuis 2022) par Serwist 9.6, qui prend en charge Next 14 à 16. C'est l'essentiel du travail. Les plans 01 à 04 n'y font pas obstacle : le code qu'ils produisent est déjà compatible.

### 8.2 Pistes, par ordre d'intérêt

1. **Accueil plus utile** : reprendre la révision là où on s'est arrêté, dernier score, lancer un examen.
2. **Suivi par question** : marquer « à revoir », statistiques. Le README actuel le promet, le code ne l'implémente pas.
3. **Choix-image pour les questions 350, 626 et 912** : découper l'illustration en une image par choix, plutôt que des libellés « Position a ».
4. **Images restantes** : JPEG et captures en WebP (− 1,5 Mo environ), et des noms de fichiers lisibles pour les captures.
5. **Regrouper le sommaire par page du manuel** (le JSON a un champ `page`).
6. **Titre d'onglet par page** : aujourd'hui « PermiX » partout.
7. **Continuité d'intégration** : lancer tests, lint et build à chaque push.
8. **Retenir le réglage de l'examen** (nombre de questions, chrono) d'une visite à l'autre.
9. **Installer l'application** : signaler quand le mode hors ligne est prêt.
10. **`favicon.ico`** : 109 Ko pour une icône d'onglet, alors que les autres icônes pèsent de 1 à 26 Ko.

## 9. Décisions qui t'appartiennent

| Sujet                                          | Ce que font les plans par défaut                                   |
| ---------------------------------------------- | ------------------------------------------------------------------ |
| Questions 259 et 518 (coquilles du manuel)     | 518 → réponse `c` ; 259 → `b, d`, les lettres du manuel qui existent. À faire valider par le client : pour 259, le choix `c` semble pourtant correct. |
| 10 questions identiques                        | conservées ; le validateur les signale en avertissement             |
| Images des questions ré-encodées               | opérées, sans renommage ; 20 images laissées intactes               |
| `public/offline.html`                          | remplacée par la page `/offline`                                    |
| Réglage du chrono d'examen                     | 15 s par défaut, choix de 30 s, 60 s ou sans chrono                 |

---

## 10. Exécution

Quatre plans, à exécuter dans cet ordre. Chacun laisse le projet en état de marche et peut être mis en ligne séparément.

| Plan | Fichier                                                                                                 | Rôle                                                  |
| ---- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| 01   | `docs/superpowers/plans/2026-12-02-permix-01-pwa-hors-ligne.md`                                          | corrige le mode hors ligne, allège le préchargement   |
| 02   | `docs/superpowers/plans/2026-12-02-permix-02-dependances-outillage-donnees.md`                           | dépendances, lint, tests, validateur, données         |
| 03   | `docs/superpowers/plans/2026-12-02-permix-03-examen-historique.md`                                       | examen, chrono réglable, historique                   |
| 04   | `docs/superpowers/plans/2026-12-02-permix-04-revision-interface-performance.md`                          | révision, interface, accessibilité, recherche, GSAP   |

Le code des plans a été appliqué à une copie vierge du projet et vérifié : 44 tests, lint sans avertissement, build réussi, et les trois bogues du mode hors ligne ne se reproduisent plus.

**À donner comme consigne au modèle qui implémente :**

> Applique les plans 01 à 04 dans l'ordre, un plan à la fois, en suivant les tâches et les étapes, cases à cocher. Committe après chaque tâche, avec les fichiers listés. Si le résultat d'une commande diffère de la ligne « Attendu », arrête-toi et signale. Ne modifie jamais `questions_reponses.json` en dehors du script du plan 02. Ne lance pas `npm audit fix --force`. Le dossier du projet contient une espace : guillemette les chemins.
