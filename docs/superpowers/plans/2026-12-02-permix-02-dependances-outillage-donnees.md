# PermiX — Plan 02 : dépendances, outillage et intégrité des données

> **Pour l'exécutant :** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objectif :** moderniser les dépendances, rendre le lint et les tests fonctionnels, et empêcher qu'une question cassée parte en production.

**Architecture :** les versions sont figées dans `package.json` puis installées en une fois. Un script `validate-questions.mjs` vérifie `questions_reponses.json` et bloque le build (`prebuild`) si une question est invalide. Vitest exécute les tests unitaires ; un fichier d'installation se charge du nettoyage entre les tests.

**Technologies :** Next.js 14.2.35, React 18.3.1, TypeScript 5.9, ESLint 8, Vitest 5, jsdom 26, Testing Library.

## Contraintes globales

- Exécuter les tâches dans l'ordre. Committer après chaque tâche.
- `questions_reponses.json` n'est modifié qu'à la tâche 5, et uniquement par le script fourni.
- Chemins : le projet est dans un dossier dont le nom contient une espace (`Projet permis`). Toujours guillemeter les chemins.
- Si le résultat d'une commande diffère de « Attendu », s'arrêter et signaler au lieu de continuer.
- Ne pas lancer `npm audit fix --force` : il casse des dépendances.

## État des lieux

- `next` 14.1.0 (février 2024) : 26 avis de sécurité, dont 3 exécutions de code à distance non authentifiées dans l'API d'optimisation d'images. La ligne 14 n'est plus corrigée : sa dernière sortie est 14.2.35 (décembre 2025).
- `npm audit` compte 38 vulnérabilités (4 faibles, 13 modérées, 19 élevées, 2 critiques).
- `fix-react2shell-next` est listé dans les dépendances mais n'a rien à corriger ici : ce projet n'est pas dans la plage des versions touchées.
- `npm run lint` ne fonctionne pas : ni `eslint` ni `eslint-config-next` ne sont installés.
- `@types/*` et `typescript` sont dans `dependencies` au lieu de `devDependencies` ; `workbox-window` est utilisé par le code client mais classé en `devDependencies`.
- Aucun test.
- Le JSON contient 13 défauts bloquants (tâche 5).

Après ce plan : `npm audit` descend à 12 vulnérabilités (1 modérée, 10 élevées, 1 critique). Ce qui reste vient uniquement du maintien sur Next 14 : `next` lui-même, la chaîne d'outillage de `next-pwa`, et `eslint-config-next`.

## Fichiers

| Fichier                                | Action   | Rôle                                                     |
| -------------------------------------- | -------- | -------------------------------------------------------- |
| `package.json`                         | remplacer | versions figées, scripts                                 |
| `eslint.config.mjs`                    | supprimer | configuration non reconnue par `next lint` en version 14 |
| `.eslintrc.json`                       | créer    | configuration ESLint                                     |
| `vitest.config.mts`                    | créer    | configuration des tests                                  |
| `vitest.setup.ts`                      | créer    | nettoyage entre les tests                                |
| `scripts/validate-questions.mjs`       | créer    | vérification du JSON                                     |
| `scripts/validate-questions.test.mjs`  | créer    | test du vérificateur                                     |
| `questions_reponses.json`              | modifier  | 6 corrections (tâche 5)                                  |
| `src/utils/examUtils.ts`               | conserver | supprimé au plan 03                                      |

---

### Tâche 1 : monter les versions des dépendances

**Files:**
- Replace: `package.json`

Choix de versions :

- `next` 14.2.35 : dernière sortie de la ligne 14. Rester sur la même version majeure limite les risques ; la migration vers Next 16 est un chantier à part.
- `react` / `react-dom` 18.3.1 : requises par la bibliothèque de tests.
- `typescript` 5.9.3 et `@types/*` passent en `devDependencies`.
- `vitest` 5.1.2 exige Node.js 22.12 ou plus : c'est le cas sur la machine de développement. Les tests ne tournent pas sur Vercel.
- `sharp` reste en 0.33 : la 0.35 compresse trois fois moins bien les PNG en palette (icône 512 : 96 Ko contre 26 Ko). Le script ne traite que des images locales du projet.
- `workbox-cli` et `fix-react2shell-next` sont retirés.

**Interfaces:**
- Produces: scripts `npm test`, `npm run validate`.

- [x] **Step 1: remplacer `package.json`**

```json file="package.json"
{
  "name": "mon-permis-bj",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "test": "vitest run",
    "test:watch": "vitest",
    "validate": "node scripts/validate-questions.mjs",
    "generate-icons": "node scripts/generate-icons.js",
    "optimize:images": "node scripts/optimize-images.mjs"
  },
  "dependencies": {
    "gsap": "^3.12.7",
    "next": "14.2.35",
    "next-pwa": "^5.6.0",
    "react": "18.3.1",
    "react-dom": "18.3.1",
    "workbox-window": "^7.3.0"
  },
  "devDependencies": {
    "@testing-library/dom": "10.4.2",
    "@testing-library/react": "16.3.3",
    "@types/node": "22.20.7",
    "@types/react": "18.3.32",
    "@types/react-dom": "18.3.7",
    "autoprefixer": "^10.4.17",
    "eslint": "8.57.1",
    "eslint-config-next": "14.2.35",
    "jsdom": "26.1.0",
    "postcss": "^8.4.33",
    "sharp": "^0.33.5",
    "tailwindcss": "^3.4.1",
    "typescript": "5.9.3",
    "vitest": "5.1.2"
  }
}
```

- [x] **Step 2: installer et appliquer les correctifs sans rupture**

```bash
npm install
npm audit fix
npm audit fix
```

Attendu : `npm install` se termine sans erreur (`added … packages`).

Chaque `npm audit fix` termine par un code de sortie non nul et un décompte de vulnérabilités : c'est normal, il reste des vulnérabilités sans correctif sans rupture.

- Premier passage : `14 vulnerabilities (2 moderate, 11 high, 1 critical)`. Deux paquets (`brace-expansion`, `sucrase`) ne sont mis à jour qu'au passage suivant.
- Second passage : `12 vulnerabilities (1 moderate, 10 high, 1 critical)`.

- [x] **Step 3: vérifier**

Run: `npm audit`

Attendu : `12 vulnerabilities (1 moderate, 10 high, 1 critical)`.

Run: `npm run build`

Attendu : la première ligne du journal est `▲ Next.js 14.2.35`, le build se termine.

- [x] **Step 4: commit**

```bash
git add package.json package-lock.json
git commit -m "build: monter Next.js en 14.2.35 et nettoyer les dépendances"
```

---

### Tâche 2 : rendre le lint fonctionnel

**Files:**
- Create: `.eslintrc.json`
- Delete: `eslint.config.mjs`

En Next 14, `next lint` ne reconnaît pas `eslint.config.mjs` et ne trouve aucun ESLint installé : il ne fait rien. Sans fichier de configuration détecté, il ouvre aussi un questionnaire interactif, d'où le recours au format classique `.eslintrc.json`.

- [x] **Step 1: créer `.eslintrc.json`**

```json file=".eslintrc.json"
{
  "extends": ["next/core-web-vitals"]
}
```

- [x] **Step 2: supprimer l'ancienne configuration**

```bash
git rm eslint.config.mjs
```

- [x] **Step 3: lancer le lint**

Run: `npm run lint`

Attendu : un seul avertissement, sur le chronomètre de l'examen (corrigé au plan 03) :

```
./src/app/examen/page.tsx
37:6  Warning: React Hook useEffect has a missing dependency: 'goToNextQuestion'. Either include it or remove the dependency array.  react-hooks/exhaustive-deps
```

Aucune ligne `Error:`.

- [x] **Step 4: commit**

```bash
git add .eslintrc.json
git commit -m "build: configuration ESLint reconnue par next lint"
```

---

### Tâche 3 : mettre en place les tests

**Files:**
- Create: `vitest.config.mts`
- Create: `vitest.setup.ts`

Le fichier d'installation est indispensable : la bibliothèque de tests ne nettoie les composants montés après chaque test que si un `afterEach` global existe, ce qui n'est pas le cas sous Vitest. Sans lui, les composants (et leurs chronomètres) d'un test restent actifs pendant les suivants.

- [x] **Step 1: créer `vitest.config.mts`**

```ts file="vitest.config.mts"
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // jsdom : un DOM minimal, pour tester les composants et les hooks React.
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.mjs"],
    setupFiles: ["./vitest.setup.ts"],
  },
});
```

- [x] **Step 2: créer `vitest.setup.ts`**

```ts file="vitest.setup.ts"
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Vitest n'expose pas de hooks globaux : sans ce nettoyage, les composants d'un test
// resteraient montés (avec leurs chronomètres) pendant les tests suivants.
afterEach(() => {
  cleanup();
});
```

- [x] **Step 3: vérifier**

Run: `npm test`

Attendu : `No test files found` (il n'y a pas encore de test : normal).

- [x] **Step 4: commit**

```bash
git add vitest.config.mts vitest.setup.ts
git commit -m "test: mettre en place Vitest"
```

---

### Tâche 4 : le vérificateur de questions

**Files:**
- Create: `scripts/validate-questions.mjs`
- Create: `scripts/validate-questions.test.mjs`

Le vérificateur signale en **erreur** (qui bloque le build) : identifiant manquant ou en double, énoncé manquant, moins de deux choix, choix vide, choix de type image sans image, bonne réponse absente, en double ou ne correspondant à aucun choix, chemin d'image incorrect ou fichier introuvable. Il signale en **avertissement** les questions rigoureusement identiques, et affiche en information le nombre d'images présentes sur le disque mais utilisées par aucune question.

**Interfaces:**
- Produces: `validateQuestions(questions: unknown[]): { errors: string[]; warnings: string[] }` (exporté par `scripts/validate-questions.mjs`) ; script `npm run validate`.

- [x] **Step 1: créer `scripts/validate-questions.mjs`**

```js file="scripts/validate-questions.mjs"
// Vérifie l'intégrité de la liste de questions (questions_reponses.json).
// Lancé automatiquement avant chaque build (voir "prebuild" dans package.json) :
// un build ne peut pas partir en production avec une question cassée.
//
// Usage : npm run validate
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const QUESTION_FILE = path.join(ROOT, "questions_reponses.json");

/**
 * Vérifie une liste de questions.
 * Retourne { errors, warnings } : les erreurs bloquent le build, les avertissements sont
 * seulement affichés.
 */
export function validateQuestions(questions) {
  const errors = [];
  const warnings = [];

  if (!Array.isArray(questions) || questions.length === 0) {
    errors.push("La liste de questions est vide ou n'est pas un tableau.");
    return { errors, warnings };
  }

  const ids = new Set();
  const signatures = new Map();
  const images = new Set();

  questions.forEach((question, index) => {
    const label = `Question id ${question?.id ?? `index ${index}`}`;
    const choices = Array.isArray(question?.choices) ? question.choices : [];
    const answer = Array.isArray(question?.answer) ? question.answer : [];
    const lastLetter = String.fromCharCode(96 + choices.length);

    if (!Number.isInteger(question?.id)) {
      errors.push(`${label} : l'id doit être un nombre entier.`);
    } else if (ids.has(question.id)) {
      errors.push(`${label} : id en double.`);
    } else {
      ids.add(question.id);
    }

    if (typeof question?.question !== "string" || !question.question.trim()) {
      errors.push(`${label} : énoncé manquant.`);
    }

    if (choices.length < 2) {
      errors.push(
        `${label} : au moins 2 choix sont requis (${choices.length} trouvé(s)).`
      );
    }

    choices.forEach((choice, choiceIndex) => {
      const letter = String.fromCharCode(97 + choiceIndex);
      if (choice?.type === "image") {
        if (!choice.image) {
          errors.push(`${label} : le choix ${letter} est de type image sans image.`);
        } else {
          images.add(choice.image);
        }
      } else if (typeof choice?.content !== "string" || !choice.content.trim()) {
        errors.push(`${label} : le choix ${letter} est vide.`);
      }
    });

    if (answer.length === 0) {
      errors.push(`${label} : aucune bonne réponse.`);
    }
    answer.forEach((letter) => {
      const choiceIndex =
        typeof letter === "string" && letter.length === 1
          ? letter.charCodeAt(0) - 97
          : -1;
      if (choiceIndex < 0 || choiceIndex >= choices.length) {
        errors.push(
          `${label} : la bonne réponse « ${letter} » ne correspond à aucun choix (a à ${lastLetter}).`
        );
      }
    });
    if (new Set(answer).size !== answer.length) {
      errors.push(`${label} : bonne réponse en double.`);
    }

    for (const image of question?.contextImages ?? []) images.add(image);

    // Deux questions rigoureusement identiques (énoncé, choix, réponses).
    const signature = JSON.stringify([question?.question, choices, [...answer].sort()]);
    if (signatures.has(signature)) {
      warnings.push(`${label} : identique à la question id ${signatures.get(signature)}.`);
    } else {
      signatures.set(signature, question?.id);
    }
  });

  for (const image of images) {
    if (typeof image !== "string" || !image.startsWith("/")) {
      errors.push(`Image « ${image} » : le chemin doit commencer par /.`);
    } else if (!fs.existsSync(path.join(ROOT, "public", image))) {
      errors.push(`Image introuvable : public${image}`);
    }
  }

  return { errors, warnings };
}

/** Images des dossiers images_* présentes sur le disque mais jamais utilisées. */
function countOrphanImages(questions) {
  const used = new Set();
  for (const question of questions) {
    for (const image of question.contextImages ?? []) used.add(image);
    for (const choice of question.choices ?? []) {
      if (choice.image) used.add(choice.image);
    }
  }
  let orphans = 0;
  for (const dir of ["images_extraites", "images_spe"]) {
    const folder = path.join(ROOT, "public", dir);
    if (!fs.existsSync(folder)) continue;
    for (const file of fs.readdirSync(folder)) {
      if (!used.has(`/${dir}/${file}`)) orphans++;
    }
  }
  return orphans;
}

function main() {
  const questions = JSON.parse(fs.readFileSync(QUESTION_FILE, "utf8"));
  const { errors, warnings } = validateQuestions(questions);

  const orphans = countOrphanImages(questions);
  if (orphans > 0) {
    console.log(`  info : ${orphans} image(s) présentes sur le disque ne sont utilisées par aucune question.`);
  }
  warnings.forEach((warning) => console.warn(`  attention : ${warning}`));

  if (errors.length > 0) {
    errors.forEach((error) => console.error(`  erreur : ${error}`));
    console.error(`\n${errors.length} erreur(s) dans questions_reponses.json.`);
    process.exit(1);
  }

  console.log(`${questions.length} questions valides.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  main();
}
```

- [x] **Step 2: créer `scripts/validate-questions.test.mjs`**

```js file="scripts/validate-questions.test.mjs"
import { describe, expect, it } from "vitest";
import { validateQuestions } from "./validate-questions.mjs";

const question = (overrides = {}) => ({
  id: 1,
  question: "Énoncé de la question ?",
  choices: [
    { type: "text", content: "Premier choix", image: null },
    { type: "text", content: "Deuxième choix", image: null },
  ],
  answer: ["a"],
  contextImages: [],
  ...overrides,
});

describe("validateQuestions", () => {
  it("accepte une question bien formée", () => {
    expect(validateQuestions([question()])).toEqual({ errors: [], warnings: [] });
  });

  it("signale une bonne réponse qui ne correspond à aucun choix", () => {
    const { errors } = validateQuestions([question({ answer: ["e"] })]);
    expect(errors[0]).toContain("ne correspond à aucun choix (a à b)");
  });

  it("signale un choix vide", () => {
    const { errors } = validateQuestions([
      question({ choices: [{ type: "text", content: "  ", image: null }, { type: "text", content: "b", image: null }] }),
    ]);
    expect(errors[0]).toContain("le choix a est vide");
  });

  it("signale un id en double", () => {
    const { errors } = validateQuestions([question(), question()]);
    expect(errors[0]).toContain("id en double");
  });

  it("signale une image introuvable", () => {
    const { errors } = validateQuestions([
      question({ contextImages: ["/images_extraites/introuvable.png"] }),
    ]);
    expect(errors[0]).toContain("Image introuvable : public/images_extraites/introuvable.png");
  });

  it("signale comme avertissement deux questions identiques", () => {
    const { errors, warnings } = validateQuestions([question(), question({ id: 2 })]);
    expect(errors).toEqual([]);
    expect(warnings[0]).toContain("Question id 2 : identique à la question id 1.");
  });
});
```

- [x] **Step 3: lancer les tests**

Run: `npm test`

Attendu :

```
 Test Files  1 passed (1)
      Tests  6 passed (6)
```

- [x] **Step 4: lancer le vérificateur sur les données actuelles**

Run: `npm run validate`

Attendu : `13 erreur(s) dans questions_reponses.json.` (avec `exit code 1`). Ce sont les défauts corrigés à la tâche suivante.

- [x] **Step 5: commit**

```bash
git add scripts/validate-questions.mjs scripts/validate-questions.test.mjs
git commit -m "feat: vérificateur d'intégrité des questions"
```

---

### Tâche 5 : corriger les questions cassées

**Files:**
- Modify: `questions_reponses.json`

Défauts constatés, vérifiés dans le manuel (`manuel2.pdf`) :

| Question | Défaut                                                                                     | Correction                                               |
| -------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| 18       | la mention « Réponse c-et d » a été recopiée dans le texte du choix d                       | texte du choix corrigé                                   |
| 518      | le manuel indique « Réponse e » alors qu'il n'y a que 3 choix (a, b, c) : impossible à réussir | réponse `c` (« se renseigner auprès de son médecin »)    |
| 259      | le manuel indique « Réponses b-d-e » alors qu'il n'y a que 4 choix (a à d) : impossible à réussir | réponse `b, d` : les lettres du manuel qui existent      |
| 350      | 4 choix vides, alors que l'image du manuel n'en montre que 3 (positions a, b, c)           | 3 choix, libellés « Position a », « Position b », …       |
| 626      | 4 choix vides (les positions sont lettrées sur l'image)                                     | libellés « Dessin a », « Dessin b », …                   |
| 912      | 3 choix vides (idem)                                                                        | libellés « Schéma a », « Schéma b », …                   |

**À faire valider par le client :** les corrections des questions 259 et 518 sont des interprétations d'une coquille du manuel. Pour la 259, le choix c (« en présence d'un panneau d'interdiction de dépasser ») semble pourtant correct sans figurer dans la réponse du manuel.

Le script réécrit le fichier avec exactement la même mise en forme (vérifié : le fichier actuel est identique à sa propre re-sérialisation). Seules les six questions changent.

- [x] **Step 1: appliquer les corrections**

```bash
node - <<'EOF'
const fs = require("fs");
const file = "questions_reponses.json";
const questions = JSON.parse(fs.readFileSync(file, "utf8"));
const byId = (id) => {
  const question = questions.find((item) => item.id === id);
  if (!question) throw new Error(`Question ${id} introuvable`);
  return question;
};

// 18 : mention « Réponse c-et d » recopiée dans le texte du choix d.
byId(18).choices[3].content = "Présence de pierres sur la chaussée";

// 518 : « Réponse e » alors qu'il n'existe que 3 choix (a, b, c).
byId(518).answer = ["c"];

// 259 : « Réponses b-d-e » alors qu'il n'existe que 4 choix (a à d).
byId(259).answer = ["b", "d"];

// 350 : le manuel montre 3 positions (a, b, c), pas 4.
byId(350).choices = byId(350).choices.slice(0, 3);

// 350, 626, 912 : les choix renvoient à des positions lettrées sur l'image.
const labelChoices = (id, word) =>
  byId(id).choices.forEach((choice, index) => {
    choice.type = "text";
    choice.content = `${word} ${String.fromCharCode(97 + index)}`;
  });
labelChoices(350, "Position");
labelChoices(626, "Dessin");
labelChoices(912, "Schéma");

fs.writeFileSync(file, JSON.stringify(questions, null, 2));
console.log("questions_reponses.json corrigé.");
EOF
```

- [x] **Step 2: vérifier**

Run: `npm run validate`

Attendu : `759 questions valides.`, avec des lignes `attention : Question id … : identique à la question id …` (questions répétées dans le manuel : laissées telles quelles) et `info : 412 image(s) présentes sur le disque ne sont utilisées par aucune question.`

Run: `git diff --stat questions_reponses.json`

Attendu : un seul fichier, environ 40 lignes modifiées (`1 file changed, 20 insertions(+), 20 deletions(-)`).

- [x] **Step 3: commit**

```bash
git add questions_reponses.json
git commit -m "fix(data): corriger 6 questions cassées"
```

---

### Tâche 6 : bloquer le build sur une question cassée

**Files:**
- Modify: `package.json`

- [x] **Step 1: ajouter le script `prebuild`**

Dans `package.json`, ajouter la ligne suivante juste après `"validate": "node scripts/validate-questions.mjs",` :

```json
    "prebuild": "npm run validate",
```

- [x] **Step 2: vérifier**

Run: `npm run build`

Attendu : le journal commence par `> npm run validate` puis `759 questions valides.`, avant `▲ Next.js 14.2.35`.

- [x] **Step 3: commit**

```bash
git add package.json
git commit -m "build: valider les questions avant chaque build"
```

---

### Vérification finale du plan

Run: `npm test` — Attendu : `Test Files 1 passed (1)`, `Tests 6 passed (6)`.

Run: `npm run lint` — Attendu : 1 avertissement (chronomètre de l'examen), aucune erreur.

Run: `npm run validate` — Attendu : `759 questions valides.`

Run: `npm run build` — Attendu : build réussi.
