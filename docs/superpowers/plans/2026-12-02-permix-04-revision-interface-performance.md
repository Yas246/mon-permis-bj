# PermiX — Plan 04 : révision, interface générale, performance

> **Pour l'exécutant :** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Objectif :** corriger la page de révision, les défauts d'interface et d'accessibilité, ajouter la recherche au sommaire, et retirer GSAP au profit d'animations CSS.

**Architecture :** le conteneur de page (marges) est défini une seule fois dans `ClientLayout`. Les pages ne choisissent que leur largeur. Le thème est posé par un script inline avant le premier affichage, et l'icône du bouton de thème suit la classe `dark` en CSS pur. Les animations sont des classes CSS.

**Technologies :** React 18, Next.js 14 (App Router), TypeScript, Tailwind CSS.

## Contraintes globales

- Plans 01, 02 et 03 déjà appliqués.
- Exécuter les tâches dans l'ordre. Committer après chaque tâche.
- Ne jamais modifier `questions_reponses.json`.
- Chemins : le dossier du projet contient une espace (`Projet permis`). Toujours guillemeter les chemins.
- Si le résultat d'une commande diffère de « Attendu », s'arrêter et signaler au lieu de continuer.
- Les classes réutilisables (`btn-primary`, `btn-secondary`, `btn-success`, `card`, `page-title`) sont définies dans `src/styles/globals.css`.

## Ce que corrige ce plan

| Problème constaté                                                                 | Correction            |
| --------------------------------------------------------------------------------- | --------------------- |
| Après une bonne réponse en mode entraînement, revenir à la question précédente fait sauter deux questions plus loin 1,5 s après (reproduit : question 5 → précédente → question 6) | tâche 1 |
| La progression enregistrée est un numéro de position : l'ajout de questions la décale sur une autre question                   | tâche 1 (clé par identifiant, migration de l'ancienne) |
| Les réponses données en révision sont perdues au changement de page                                              | tâche 1               |
| L'adresse reste bloquée sur `?question=18` pendant qu'on avance                                                   | tâche 1               |
| Double marge : 32 px de chaque côté sur mobile au lieu de 16                                                      | tâche 4               |
| Le menu mobile dépasse de 48 px sous la barre : le bouton de thème chevauche le contenu                          | tâche 3               |
| Le zoom pincé est désactivé (`maximumScale: 1, userScalable: false`), contraire à l'accessibilité                  | tâche 4               |
| Flash en thème clair au chargement pour qui a choisi le thème sombre                                               | tâche 4               |
| Formulaire et barres de défilement restés clairs en thème sombre                                                    | tâche 5 (`color-scheme`) |
| Le sommaire fait 64 000 px de haut sans recherche                                                                   | tâche 5               |
| Les liens du menu gardent la position de défilement : depuis le bas du sommaire, « Révision » affiche le bas de la page | tâche 3 |
| GSAP (28 Ko compressés sur 3 pages) pour trois apparitions d'un dixième de seconde                                 | tâche 5 et 6          |
| Fichiers morts : `Layout.tsx`, `NavLink.tsx`, `Offline.tsx`, `app/globals.css`, `tailwind.config.ts`, `global.d.ts` | tâche 6               |
| README périmé (641 questions, `public/questions_reponses.json`)                                                    | tâche 6               |

## Fichiers

| Fichier                                | Action   | Rôle                                        |
| -------------------------------------- | -------- | ------------------------------------------- |
| `src/app/revision/page.tsx`            | remplacer | page de révision                            |
| `src/context/ThemeContext.tsx`         | remplacer | thème : choix mémorisé, suivi du système    |
| `src/components/ThemeToggle.tsx`       | créer    | bouton de thème                             |
| `src/components/Navbar.tsx`            | remplacer | barre de navigation                         |
| `src/app/layout.tsx`                   | remplacer | métadonnées, thème avant affichage          |
| `src/components/ClientLayout.tsx`      | remplacer | conteneur unique                            |
| `src/styles/globals.css`               | remplacer | styles globaux, animations                  |
| `src/app/page.tsx`                     | remplacer | accueil (composant serveur, sans GSAP)      |
| `src/app/sommaire/page.tsx`            | remplacer | sommaire avec recherche                     |
| `public/manifest.json`                 | remplacer | manifeste de la PWA                         |
| `README.md`                            | remplacer | documentation                               |
| `package.json`                         | modifier  | retrait de `gsap`                           |
| 6 fichiers morts                       | supprimer |                                             |

---

### Tâche 1 : la page de révision

**Files:**
- Replace: `src/app/revision/page.tsx`

Points du fichier :

- La question courante est enregistrée par **identifiant** (`saveRevisionQuestionId`). À l'ouverture : l'adresse, sinon la dernière question consultée. L'ancienne progression (position dans la liste) est convertie une seule fois.
- Les réponses données sont conservées d'une visite à l'autre.
- Le minuteur de passage automatique est annulé à chaque déplacement et à chaque changement de réponse : c'était la cause du saut de question.
- L'adresse est mise à jour avec `window.history.replaceState`, sans requête réseau.
- `lastUrlQuestionParam` : après un déplacement, la nouvelle adresse arrive un instant après l'affichage. Sans cette garde, l'effet qui suit l'adresse ramenait à l'ancienne question (constaté : « Question précédente » sans effet).
- Le bouton « Vérifier » est toujours visible en mode entraînement, inactif tant qu'aucune réponse n'est choisie.

**Interfaces:**
- Consumes: `QuestionCard`, `isAnswerCorrect`, les fonctions de stockage de `src/utils/storage.ts` (plan 03, tâche 4).

- [x] **Step 1: remplacer `src/app/revision/page.tsx`**

```tsx file="src/app/revision/page.tsx"
"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import questions from "../../../questions_reponses.json";
import LoadingSpinner from "../../components/LoadingSpinner";
import QuestionCard from "../../components/QuestionCard";
import { Question } from "../../types/Question";
import { isAnswerCorrect } from "../../utils/answers";
import {
  getRevisionAnswers,
  getRevisionQuestionId,
  saveRevisionAnswers,
  saveRevisionQuestionId,
  takeLegacyRevisionIndex,
} from "../../utils/storage";

const typedQuestions = questions as Question[];

const TOOLTIP_STORAGE_KEY = "hasSeenTrainingModeTooltip";
const TOOLTIP_DURATION_MS = 5000;
/** Délai avant de passer à la suite après une bonne réponse en mode entraînement. */
const AUTO_ADVANCE_DELAY_MS = 1500;

/** Position d'une question dans la liste (0 si son identifiant est inconnu). */
function findIndexById(questionId: number): number {
  const index = typedQuestions.findIndex(
    (question) => question.id === questionId
  );
  return index === -1 ? 0 : index;
}

/** Vrai la première fois seulement (sans échouer si le stockage est bloqué). */
function isFirstVisit(): boolean {
  try {
    if (window.localStorage.getItem(TOOLTIP_STORAGE_KEY)) return false;
    window.localStorage.setItem(TOOLTIP_STORAGE_KEY, "true");
    return true;
  } catch {
    return false;
  }
}

function RevisionContent() {
  const searchParams = useSearchParams();
  const urlQuestionParam = searchParams.get("question");

  // Question à l'ouverture : celle de l'adresse, sinon la dernière consultée.
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(() => {
    const urlId = Number.parseInt(urlQuestionParam ?? "", 10);
    if (!Number.isNaN(urlId)) return findIndexById(urlId);

    const savedId = getRevisionQuestionId();
    return savedId === null ? 0 : findIndexById(savedId);
  });
  const [userAnswers, setUserAnswers] = useState<Record<number, string[]>>(
    getRevisionAnswers
  );
  const [isTrainingMode, setIsTrainingMode] = useState(false);
  const [hasCheckedAnswer, setHasCheckedAnswer] = useState(false);
  const [showTooltip, setShowTooltip] = useState(isFirstVisit);
  const autoAdvanceTimer = useRef<number | undefined>(undefined);

  const currentQuestion = typedQuestions[currentQuestionIndex];
  const currentUserAnswer = userAnswers[currentQuestion.id] ?? [];
  const showResult = !isTrainingMode || hasCheckedAnswer;
  const isFirst = currentQuestionIndex === 0;
  const isLast = currentQuestionIndex === typedQuestions.length - 1;

  const goToQuestion = useCallback((nextIndex: number) => {
    const nextQuestion = typedQuestions[nextIndex];
    if (!nextQuestion) return;

    window.clearTimeout(autoAdvanceTimer.current);
    setHasCheckedAnswer(false);
    setCurrentQuestionIndex(nextIndex);
    // Met à jour l'adresse sans recharger la page.
    window.history.replaceState(
      window.history.state,
      "",
      `/revision?question=${nextQuestion.id}`
    );
  }, []);

  useEffect(() => {
    if (!showTooltip) return;

    const timeout = window.setTimeout(
      () => setShowTooltip(false),
      TOOLTIP_DURATION_MS
    );
    return () => window.clearTimeout(timeout);
  }, [showTooltip]);

  // Les anciennes versions enregistraient une position dans la liste.
  useEffect(() => {
    const legacyIndex = takeLegacyRevisionIndex();
    const legacyQuestion =
      legacyIndex !== null && legacyIndex < typedQuestions.length
        ? typedQuestions[legacyIndex]
        : undefined;

    if (
      urlQuestionParam === null &&
      getRevisionQuestionId() === null &&
      legacyQuestion
    ) {
      goToQuestion(findIndexById(legacyQuestion.id));
    }
    // Uniquement à l'ouverture.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Mémorise la question courante pour la retrouver à la prochaine visite.
  useEffect(() => {
    saveRevisionQuestionId(currentQuestion.id);
  }, [currentQuestion.id]);

  // Suit un changement d'adresse (lien depuis le sommaire). On ne réagit qu'à un
  // vrai changement : après un déplacement, la nouvelle adresse arrive un instant
  // après l'affichage et ne doit pas ramener à l'ancienne question.
  const lastUrlQuestionParam = useRef(urlQuestionParam);
  useEffect(() => {
    if (urlQuestionParam === lastUrlQuestionParam.current) return;
    lastUrlQuestionParam.current = urlQuestionParam;

    const urlId = Number.parseInt(urlQuestionParam ?? "", 10);
    if (Number.isNaN(urlId) || urlId === currentQuestion.id) return;

    const index = typedQuestions.findIndex(
      (question) => question.id === urlId
    );
    if (index !== -1) goToQuestion(index);
  }, [urlQuestionParam, currentQuestion.id, goToQuestion]);

  useEffect(() => () => window.clearTimeout(autoAdvanceTimer.current), []);

  const handleAnswer = (answer: string[]) => {
    // Changer sa réponse annule le passage automatique à la question suivante.
    window.clearTimeout(autoAdvanceTimer.current);
    const nextAnswers = { ...userAnswers, [currentQuestion.id]: answer };
    setUserAnswers(nextAnswers);
    saveRevisionAnswers(nextAnswers);
    setHasCheckedAnswer(false);
  };

  const handleModeChange = (isTraining: boolean) => {
    window.clearTimeout(autoAdvanceTimer.current);
    setIsTrainingMode(isTraining);
    setHasCheckedAnswer(false);
    setShowTooltip(false);
  };

  const checkAnswer = () => {
    setHasCheckedAnswer(true);
    if (!isAnswerCorrect(currentUserAnswer, currentQuestion.answer)) return;

    // En mode entraînement, une bonne réponse enchaîne sur la question suivante.
    const nextIndex = currentQuestionIndex + 1;
    if (nextIndex < typedQuestions.length) {
      autoAdvanceTimer.current = window.setTimeout(
        () => goToQuestion(nextIndex),
        AUTO_ADVANCE_DELAY_MS
      );
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <header className="relative z-10 flex flex-col gap-3 justify-between items-start mb-6 sm:flex-row sm:items-center">
        <div className="flex flex-col gap-3 items-start sm:flex-row sm:items-center sm:gap-6">
          <h1 className="page-title mb-0">Mode Révision</h1>

          <div className="relative">
            <label className="flex items-center gap-3 cursor-pointer">
              <span
                id="training-mode-label"
                className="text-sm font-medium text-gray-700 whitespace-nowrap dark:text-gray-300"
              >
                Mode entraînement
              </span>
              <input
                type="checkbox"
                role="switch"
                aria-labelledby="training-mode-label"
                checked={isTrainingMode}
                onChange={(event) => handleModeChange(event.target.checked)}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className="relative w-11 h-6 rounded-full bg-gray-200 transition-colors peer-checked:bg-blue-600 peer-focus-visible:ring-4 peer-focus-visible:ring-blue-300 dark:bg-gray-700 after:absolute after:top-0.5 after:left-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:after:translate-x-full peer-checked:after:border-white dark:after:border-gray-600"
              />
            </label>
            {showTooltip && (
              <p
                role="status"
                className="absolute left-0 top-full z-20 mt-2 px-3 py-2 text-sm text-white whitespace-nowrap rounded-lg shadow-lg bg-blue-600 animate-fade-in dark:bg-blue-500"
              >
                Masquez les réponses pour vous entraîner !
              </p>
            )}
          </div>
        </div>

        <p
          className="text-sm text-gray-600 dark:text-gray-300 sm:text-base"
          aria-live="polite"
        >
          Question {currentQuestionIndex + 1} / {typedQuestions.length}
        </p>
      </header>

      {isTrainingMode && hasCheckedAnswer && (
        <p
          role="status"
          className={`mb-3 font-semibold ${
            isAnswerCorrect(currentUserAnswer, currentQuestion.answer)
              ? "text-green-600 dark:text-green-400"
              : "text-red-600 dark:text-red-400"
          }`}
        >
          {isAnswerCorrect(currentUserAnswer, currentQuestion.answer)
            ? "Bonne réponse !"
            : "Réponse incorrecte."}
        </p>
      )}

      <QuestionCard
        key={currentQuestion.id}
        question={currentQuestion}
        userAnswer={currentUserAnswer}
        onAnswer={handleAnswer}
        showResult={showResult}
      />

      <div className="flex flex-col gap-3 mt-6 sm:flex-row sm:justify-between">
        <button
          type="button"
          onClick={() => goToQuestion(currentQuestionIndex - 1)}
          disabled={isFirst}
          className="btn-secondary order-2 sm:order-1"
        >
          Question précédente
        </button>

        {isTrainingMode && (
          <button
            type="button"
            onClick={checkAnswer}
            disabled={hasCheckedAnswer || currentUserAnswer.length === 0}
            className="btn-success"
          >
            Vérifier
          </button>
        )}

        <button
          type="button"
          onClick={() => goToQuestion(currentQuestionIndex + 1)}
          disabled={isLast}
          className="btn-primary order-1 sm:order-2"
        >
          Question suivante
        </button>
      </div>
    </div>
  );
}

export default function Revision() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <RevisionContent />
    </Suspense>
  );
}
```

> **Écart constaté à l'exécution (2026-12-02) :** avec l'arborescence node_modules résolue par le plan 02, TypeScript type useSearchParams comme « peut être null » et le build échoue sur la ligne `searchParams.get(...)`. Correctif appliqué : `searchParams?.get("question") ?? null` (un seul point d'accès dans le fichier).

- [x] **Step 2: vérifier**

Run: `npm run build`

Attendu : le build réussit. C'était la dernière erreur de type : les pages
d'examen, d'historique et de révision utilisent désormais le même stockage. La table
des routes s'affiche, sans message d'erreur.

Run: `npm test`

Attendu : `Test Files 5 passed (5)`, `Tests 44 passed (44)`.

- [ ] **Step 3: commit**

```bash
git add src/app/revision/page.tsx
git commit -m "fix: révision sans saut de question, progression par identifiant et réponses conservées"
```

---

### Tâche 2 : le thème

**Files:**
- Replace: `src/context/ThemeContext.tsx`
- Create: `src/components/ThemeToggle.tsx`

Le choix du thème n'est enregistré qu'au clic : tant que l'utilisateur n'a pas choisi, le thème suit celui du système. L'icône et le libellé du bouton suivent la classe `dark` en CSS pur, donc sans décalage au chargement ni erreur d'hydratation.

**Interfaces:**
- Produces: `ThemeToggle({ showLabel?: boolean })` ; `useTheme()` rendant `{ isDarkMode, toggleTheme }` (inchangé).

- [ ] **Step 1: remplacer `src/context/ThemeContext.tsx`**

```tsx file="src/context/ThemeContext.tsx"
"use client";

import { createContext, ReactNode, useEffect, useState, useContext } from "react";

const STORAGE_KEY = "theme";

type ThemePreference = "light" | "dark";

function getSavedTheme(): ThemePreference | null {
  if (typeof window === "undefined") return null;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === "light" || saved === "dark" ? saved : null;
  } catch {
    return null;
  }
}

function prefersDark(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );
}

interface ThemeContextType {
  isDarkMode: boolean;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  isDarkMode: false,
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Thème choisi par l'utilisateur, sinon celui du système.
  const [isDarkMode, setIsDarkMode] = useState(
    () => getSavedTheme() === "dark" || (getSavedTheme() === null && prefersDark())
  );

  useEffect(() => {
    // Applique la classe, au cas où le script de la page n'a pas pu le faire.
    document.documentElement.classList.toggle("dark", isDarkMode);
  }, [isDarkMode]);

  useEffect(() => {
    // Tant que l'utilisateur n'a pas choisi, le thème suit le système.
    if (getSavedTheme() !== null) return;

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (event: MediaQueryListEvent) =>
      setIsDarkMode(event.matches);

    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

  const toggleTheme = () => {
    const nextTheme: ThemePreference = isDarkMode ? "light" : "dark";
    setIsDarkMode(nextTheme === "dark");
    try {
      window.localStorage.setItem(STORAGE_KEY, nextTheme);
    } catch {
      // Stockage bloqué : le choix ne sera pas mémorisé.
    }
  };

  return (
    <ThemeContext.Provider value={{ isDarkMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
```

- [ ] **Step 2: créer `src/components/ThemeToggle.tsx`**

```tsx file="src/components/ThemeToggle.tsx"
"use client";

import { useTheme } from "../context/ThemeContext";

/**
 * Bouton de changement de thème.
 * L'icône et le libellé suivent la classe `dark` de la page (posée avant le
 * premier affichage) : aucun décalage n'est possible pendant le chargement.
 */
export default function ThemeToggle({ showLabel = false }: { showLabel?: boolean }) {
  const { toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Changer de thème clair ou sombre"
      className="flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-gray-100 md:px-2 dark:hover:bg-gray-700"
    >
      {/* Lune : proposée en thème clair pour passer au sombre. */}
      <svg
        className="w-5 h-5 text-gray-700 dark:hidden"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"
        />
      </svg>
      {/* Soleil : proposé en thème sombre pour passer au clair. */}
      <svg
        className="w-5 h-5 text-amber-400 hidden dark:block"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
      </svg>
      {showLabel && (
        <span className="text-gray-800 dark:text-white">
          <span className="dark:hidden">Mode sombre</span>
          <span className="hidden dark:inline">Mode clair</span>
        </span>
      )}
    </button>
  );
}
```

- [ ] **Step 3: commit**

```bash
git add src/context/ThemeContext.tsx src/components/ThemeToggle.tsx
git commit -m "feat: thème qui suit le système tant qu'on n'a pas choisi"
```

---

### Tâche 3 : la barre de navigation

**Files:**
- Replace: `src/components/Navbar.tsx`

- Le menu mobile peut occuper toute la hauteur (`max-h-[calc(100vh-4rem)]`) au lieu de 192 px.
- `aria-expanded`, `aria-controls`, et fermeture après un changement de page.
- Les liens du menu laissent la page revenir en haut (plus de `scroll={false}`) et sont préchargés par Next (plus de `prefetch={false}`) : la navigation est immédiate, et fonctionne hors ligne dès la première visite.

- [ ] **Step 1: remplacer `src/components/Navbar.tsx`**

```tsx file="src/components/Navbar.tsx"
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import ThemeToggle from "./ThemeToggle";

const NAV_LINKS = [
  { href: "/sommaire", label: "Sommaire" },
  { href: "/revision", label: "Révision" },
  { href: "/examen", label: "Examen" },
  { href: "/historique", label: "Historique" },
];

const NAV_LINK_CLASS =
  "text-gray-600 hover:text-gray-800 transition-colors dark:text-gray-300 dark:hover:text-white";
const ACTIVE_LINK_CLASS = "font-semibold text-blue-600 dark:text-blue-400";

export default function Navbar() {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Le menu se referme après un changement de page.
  useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  const getLinkClasses = (href: string) =>
    pathname === href
      ? `${NAV_LINK_CLASS} ${ACTIVE_LINK_CLASS}`
      : NAV_LINK_CLASS;

  return (
    <nav className="sticky top-0 z-50 bg-white shadow-md dark:bg-gray-900">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6">
        <div className="flex justify-between items-center h-16">
          <Link
            href="/"
            className="text-xl font-bold text-gray-800 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
          >
            PermiX
          </Link>

          {/* Navigation sur grand écran */}
          <div className="hidden items-center gap-4 md:flex">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={getLinkClasses(link.href)}
              >
                {link.label}
              </Link>
            ))}
            <ThemeToggle />
          </div>

          {/* Bouton du menu sur petit écran */}
          <button
            type="button"
            onClick={() => setIsMenuOpen((open) => !open)}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
            aria-label={isMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
            className="p-2 rounded-lg hover:bg-gray-100 md:hidden dark:hover:bg-gray-700"
          >
            <svg
              className="w-6 h-6 text-gray-600 dark:text-gray-300"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              {isMenuOpen ? (
                <path d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {/* Menu sur petit écran : assez haut pour tous ses éléments */}
        <div
          id="mobile-menu"
          className={`transition-all duration-300 ease-in-out md:hidden ${
            isMenuOpen
              ? "max-h-[calc(100vh-4rem)] overflow-y-auto py-2 border-t border-gray-200 dark:border-gray-700"
              : "max-h-0 overflow-hidden opacity-0"
          }`}
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`block px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 ${getLinkClasses(link.href)}`}
              >
                {link.label}
              </Link>
            ))}
            <ThemeToggle showLabel />
          </div>
        </div>
      </div>
    </nav>
  );
}
```

- [ ] **Step 2: vérifier**

Run: `npm run lint` — Attendu : `✔ No ESLint warnings or errors`.

- [ ] **Step 3: commit**

```bash
git add src/components/Navbar.tsx
git commit -m "fix: menu mobile qui déborde, liens accessibles"
```

---

### Tâche 4 : disposition de la page et thème avant affichage

**Files:**
- Replace: `src/app/layout.tsx`
- Replace: `src/components/ClientLayout.tsx`

- Les marges sont définies une seule fois, dans `ClientLayout` (16 px sur mobile, 24 px à partir de 640 px).
- Les balises `<head>` écrites à la main sont retirées : l'export `metadata` les génère déjà (elles étaient en double).
- Le verrou du zoom pincé est retiré.
- Un script inline pose la classe `dark` avant le premier affichage.
- La couleur de la barre du navigateur suit le thème du système.

- [ ] **Step 1: remplacer `src/app/layout.tsx`**

```tsx file="src/app/layout.tsx"
import type { Metadata, Viewport } from "next";
import ClientLayout from "../components/ClientLayout";
import "../styles/globals.css";

// Pose la classe du thème avant le premier affichage : sans ce script, la page
// s'affiche d'abord en clair, puis passe au sombre (flash) pour qui a choisi le thème sombre.
const themeScript = `(function(){try{var t=localStorage.getItem("theme");var d=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;

export const metadata: Metadata = {
  title: "PermiX",
  description:
    "Application d'apprentissage du code de la route au Bénin : révision, examens blancs et mode hors ligne.",
  applicationName: "PermiX",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "PermiX",
  },
  icons: {
    icon: "/icons/favicon.ico",
    shortcut: "/icons/favicon.ico",
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#111827" },
    { media: "(prefers-color-scheme: light)", color: "#3b82f6" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // Le script ci-dessus peut modifier la classe de <html> : la différence
    // avec le rendu serveur est normale.
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ClientLayout>{children}</ClientLayout>
      </body>
    </html>
  );
}
```

- [ ] **Step 2: remplacer `src/components/ClientLayout.tsx`**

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
        {/* Les marges sont définies ici une seule fois ; chaque page ne choisit que sa largeur. */}
        <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
        <ServiceWorkerRegistration />
      </div>
    </ThemeProvider>
  );
}
```

- [ ] **Step 3: commit**

```bash
git add src/app/layout.tsx src/components/ClientLayout.tsx
git commit -m "fix: marges uniques, zoom autorisé, thème appliqué avant l'affichage"
```

---

### Tâche 5 : styles, accueil et sommaire

**Files:**
- Replace: `src/styles/globals.css`
- Replace: `src/app/page.tsx`
- Replace: `src/app/sommaire/page.tsx`

- `globals.css` : `color-scheme` pour les formulaires et barres de défilement, classes réutilisables (reprises de la tâche 5 du plan 03), animations `fade-up` et `fade-in`, et respect de `prefers-reduced-motion`. Les anciennes classes `nav-link`, `feature-card`, `btn-navigation` et `fadeIn` disparaissent.
- L'accueil devient un composant serveur : plus de JavaScript à charger pour cette page.
- Le sommaire recherche dans l'énoncé **et dans les choix** : beaucoup de questions portent sur une image et seuls leurs choix sont parlants (aucun énoncé ne contient « klaxon », 13 questions l'ont dans un choix).

- [ ] **Step 1: remplacer `src/styles/globals.css`**

```css file="src/styles/globals.css"
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --foreground-rgb: 17, 24, 39;
  --background-rgb: 255, 255, 255;
  /* Barres de défilement, formulaires : adaptés au thème clair. */
  color-scheme: light;
}

.dark {
  --foreground-rgb: 243, 244, 246;
  --background-rgb: 17, 24, 39;
  color-scheme: dark;
}

body {
  color: rgb(var(--foreground-rgb));
  background: rgb(var(--background-rgb));
  -webkit-tap-highlight-color: transparent;
}

/* Styles réutilisables : à utiliser de préférence aux mêmes classes répétées
   dans chaque composant (boutons, cartes, titres). */
@layer components {
  .btn-primary {
    @apply inline-flex items-center justify-center gap-2 px-4 py-2 font-semibold text-white bg-blue-600 rounded-lg transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500;
  }

  .btn-secondary {
    @apply inline-flex items-center justify-center gap-2 px-4 py-2 font-semibold text-white bg-gray-500 rounded-lg transition-colors hover:bg-gray-600 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-gray-600 dark:hover:bg-gray-700;
  }

  .btn-success {
    @apply inline-flex items-center justify-center gap-2 px-6 py-2 font-semibold text-white bg-green-700 rounded-lg transition-colors hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-green-700 dark:hover:bg-green-600;
  }

  .card {
    @apply p-4 sm:p-6 bg-white rounded-lg shadow-lg dark:bg-gray-800;
  }

  .page-title {
    @apply mb-6 text-2xl font-bold text-gray-800 dark:text-white;
  }
}

/* Apparition douce d'une carte (remplace les animations JavaScript). */
@keyframes fade-up {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-fade-up {
  animation: fade-up 0.3s ease-out both;
}

@keyframes fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.animate-fade-in {
  animation: fade-in 0.2s ease-out both;
}

/* Utilisateurs ayant demandé à réduire les animations. */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

- [ ] **Step 2: remplacer `src/app/page.tsx`**

```tsx file="src/app/page.tsx"
import Link from "next/link";

const FEATURES = [
  {
    href: "/revision",
    title: "Mode Révision",
    description: "Apprenez à votre rythme le code de la route",
    className:
      "bg-blue-100 hover:bg-blue-200 dark:bg-blue-900 dark:hover:bg-blue-800",
  },
  {
    href: "/examen",
    title: "Mode Examen",
    description: "Testez vos connaissances dans des conditions réelles",
    className:
      "bg-emerald-100 hover:bg-emerald-200 dark:bg-green-900 dark:hover:bg-green-800",
  },
  {
    href: "/historique",
    title: "Historique",
    description: "Suivez votre progression au fil du temps",
    className:
      "bg-purple-100 hover:bg-purple-200 dark:bg-purple-900 dark:hover:bg-purple-800",
  },
  {
    href: "/sommaire",
    title: "Sommaire",
    description: "Accédez à toutes les questions du code de la route",
    className:
      "bg-orange-100 hover:bg-orange-200 dark:bg-orange-900 dark:hover:bg-orange-800",
  },
];

export default function Home() {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-8 text-3xl font-bold text-center text-gray-800 md:text-4xl lg:text-5xl dark:text-white">
        Bienvenue sur PermiX
      </h1>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-2">
        {FEATURES.map((feature, index) => (
          <Link
            key={feature.href}
            href={feature.href}
            // Apparition en cascade, animée par CSS (aucun script nécessaire).
            className={`animate-fade-up flex flex-col justify-center p-6 rounded-xl shadow-lg transition-transform duration-200 hover:scale-[1.02] motion-reduce:transform-none ${feature.className}`}
            style={{ animationDelay: `${index * 60}ms` }}
          >
            <h2 className="mb-3 text-lg font-semibold md:text-xl">
              {feature.title}
            </h2>
            <p className="text-sm md:text-base">{feature.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: remplacer `src/app/sommaire/page.tsx`**

```tsx file="src/app/sommaire/page.tsx"
"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import questions from "../../../questions_reponses.json";

export default function Sommaire() {
  const [search, setSearch] = useState("");
  const normalizedSearch = search.trim().toLowerCase();

  // Recherche dans l'énoncé et dans les choix, ou par numéro de question
  // (beaucoup de questions portent sur une image : seuls les choix sont parlants).
  const filteredQuestions = useMemo(() => {
    if (!normalizedSearch) return questions;

    return questions.filter(
      (question) =>
        question.question.toLowerCase().includes(normalizedSearch) ||
        String(question.id) === normalizedSearch ||
        question.choices.some((choice) =>
          (choice.content ?? "").toLowerCase().includes(normalizedSearch)
        )
    );
  }, [normalizedSearch]);

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="page-title text-center sm:text-3xl">Sommaire des questions</h1>

      <input
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Rechercher dans les questions et les réponses…"
        aria-label="Rechercher une question"
        className="mb-4 w-full px-4 py-3 text-base text-gray-800 placeholder-gray-500 bg-white rounded-lg shadow-md outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-white dark:placeholder-gray-400"
      />

      <p
        className="mb-4 text-sm text-gray-600 dark:text-gray-300"
        aria-live="polite"
      >
        {filteredQuestions.length} question{filteredQuestions.length > 1 ? "s" : ""}{" "}
        sur {questions.length}
      </p>

      {filteredQuestions.length === 0 ? (
        <p className="text-gray-600 dark:text-gray-400">
          Aucune question ne correspond à « {search.trim()} ».
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredQuestions.map((question) => (
            <Link
              key={question.id}
              href={`/revision?question=${question.id}`}
              prefetch={false}
              className="card flex items-start gap-3 transition-shadow duration-200 hover:shadow-xl group"
            >
              <span className="inline-flex justify-center items-center w-6 h-6 text-sm font-semibold text-blue-800 bg-blue-100 rounded-full shrink-0 dark:bg-blue-900 dark:text-blue-100">
                {question.id}
              </span>
              <p className="text-sm text-gray-800 transition-colors sm:text-base group-hover:text-blue-600 dark:text-gray-200 dark:group-hover:text-blue-400">
                {question.question}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 4: vérifier**

Run: `npm run build`

Attendu : build réussi ; `/` est à 178 B et 96.1 kB de `First Load JS`.

- [ ] **Step 5: commit**

```bash
git add src/styles/globals.css src/app/page.tsx src/app/sommaire
git commit -m "feat: recherche dans le sommaire, animations CSS, styles globaux"
```

---

### Tâche 6 : nettoyage et documentation

**Files:**
- Replace: `public/manifest.json`, `README.md`, `package.json`
- Delete: `src/components/Layout.tsx`, `src/components/NavLink.tsx`, `src/components/Offline.tsx`, `src/app/globals.css`, `tailwind.config.ts`, `src/types/global.d.ts`

`tailwind.config.ts` était ignoré (Tailwind lit `tailwind.config.js` en priorité) et sa configuration n'aurait pas activé le thème sombre. `global.d.ts` déclarait un type `Window.workbox` faux et inutilisé.

- [ ] **Step 1: remplacer `public/manifest.json`**

```json file="public/manifest.json"
{
  "id": "/",
  "name": "PermiX — Code de la route au Bénin",
  "short_name": "PermiX",
  "description": "Application d'apprentissage du code de la route au Bénin",
  "lang": "fr",
  "dir": "ltr",
  "start_url": "/",
  "scope": "/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#3b82f6",
  "orientation": "portrait",
  "categories": ["education"],
  "icons": [
    {
      "src": "/icons/icon-72x72.png",
      "sizes": "72x72",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icons/icon-96x96.png",
      "sizes": "96x96",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icons/icon-128x128.png",
      "sizes": "128x128",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icons/icon-144x144.png",
      "sizes": "144x144",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icons/icon-152x152.png",
      "sizes": "152x152",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icons/icon-192x192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icons/icon-384x384.png",
      "sizes": "384x384",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icons/icon-512x512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any maskable"
    }
  ]
}
```

- [ ] **Step 2: supprimer les fichiers morts et GSAP**

```bash
git rm src/components/Layout.tsx src/components/NavLink.tsx src/components/Offline.tsx src/app/globals.css tailwind.config.ts src/types/global.d.ts
npm uninstall gsap
```

- [ ] **Step 3: remplacer `README.md`**

````markdown file="README.md"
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

Les fichiers générés par `next-pwa` (`public/sw.js`, `public/workbox-*.js`,
`public/worker-*.js`, `public/fallback-*.js`) sont recréés à chaque build et ne sont
pas versionnés.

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
````

- [ ] **Step 4: vérifier**

Run: `npm test` — Attendu : `Test Files 5 passed (5)`, `Tests 44 passed (44)`.

Run: `npm run lint` — Attendu : `✔ No ESLint warnings or errors`.

Run: `npm run build`

Attendu :

```
Route (app)                              Size     First Load JS
┌ ○ /                                    178 B          96.1 kB
├ ○ /_not-found                          142 B          87.4 kB
├ ○ /examen                              5.15 kB         146 kB
├ ○ /historique                          3.92 kB         144 kB
├ ○ /offline                             178 B          96.1 kB
├ ○ /revision                            4.02 kB         144 kB
└ ○ /sommaire                            1.09 kB         145 kB
+ First Load JS shared by all            87.3 kB
```

- [ ] **Step 5: commit**

```bash
git add -u public/manifest.json README.md package.json package-lock.json
git add public/manifest.json README.md
git commit -m "chore: manifeste, README, retrait de GSAP et des fichiers morts"
```

---

### Vérification finale du plan

Dans le navigateur, fenêtre de 390 px de large (mode responsive de DevTools), après `npm run dev` :

- [ ] **Marges** : le contenu commence à 16 px du bord sur toutes les pages (Inspecter un titre : `left: 16px`).
- [ ] **Menu mobile** : ouvert, ses 5 éléments tiennent dans la barre blanche ; « Historique » y apparaît comme actif depuis la page Historique.
- [ ] **Thème sombre** : choisir « Mode sombre », recharger : la page s'affiche directement en sombre ; la console ne signale aucune erreur d'hydratation ; la barre de défilement et le curseur du nombre de questions sont sombres.
- [ ] **Zoom** : pincer pour agrandir fonctionne sur un téléphone (ou : DevTools, l'onglet ne force plus l'échelle).
- [ ] **Révision** : activer le mode entraînement, question 5, cocher C, « Vérifier », puis tout de suite « Question précédente » : la question 4 reste affichée après 3 secondes, et l'adresse se termine par `?question=4`.
- [ ] **Révision** : cocher une réponse, changer de page, revenir : la réponse est toujours cochée.
- [ ] **Sommaire** : taper « klaxon » → 13 questions ; taper « 130 » → la question 130 ; effacer → 759.
- [ ] **Depuis le bas du sommaire** : faire défiler, cliquer sur « Révision » dans le menu : la page de révision s'affiche depuis son titre.

Sur un build de production (`npm run build` puis `npm start`), refaire la recette du plan 01 : elle doit rester verte.
