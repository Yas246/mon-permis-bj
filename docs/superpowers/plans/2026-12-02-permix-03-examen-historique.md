# PermiX — Plan 03 : examen et historique

> **Pour l'exécutant :** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objectif :** un examen au chronomètre fiable et réglable (15, 30, 60 secondes ou sans chrono), un bouton pour abandonner, et un historique qui relit les questions complètes, images comprises.

**Architecture :** la logique est isolée dans des fonctions et un hook purs, testés unitairement (`src/utils`, `src/hooks`). L'historique enregistre des identifiants de questions au lieu de textes, et les pages relisent les questions depuis le JSON. `QuestionCard` gère l'affichage interactif et la relecture.

**Technologies :** React 18, Next.js 14 (App Router), TypeScript, Vitest, Testing Library, Tailwind CSS.

## Contraintes globales

- Plans 01 et 02 déjà appliqués : `npm test`, `npm run lint` et `npm run build` fonctionnent.
- Exécuter les tâches dans l'ordre. Committer après chaque tâche.
- Ne jamais modifier `questions_reponses.json`.
- Chemins : le dossier du projet contient une espace (`Projet permis`). Toujours guillemeter les chemins.
- Si le résultat d'une commande diffère de « Attendu », s'arrêter et signaler au lieu de continuer.
- Les composants utilisent des classes Tailwind et quatre classes définies en CSS : `btn-primary`, `btn-secondary`, `btn-success`, `card`, `page-title` (tâche 5).
- Jusqu'à la tâche 11, `npm run build` échoue : la page de révision (réécrite au plan 04) utilise encore d'anciens noms de fonctions de `storage.ts`. C'est attendu. Les vérifications de ce plan reposent sur `npm test` et `npm run lint` ; le build est vérifié à la fin.

## Ce que corrige ce plan

| Problème constaté sur le code actuel                                                            | Correction                                        |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| La première question dure 30 s, les suivantes 15 s                                              | même durée pour toutes (tâche 3)                   |
| Le chronomètre change l'état au cœur d'une fonction de mise à jour React : saute une question en développement | hook `useExamTimer` fondé sur l'horloge (tâche 3)  |
| L'examen continue de décompter quand l'onglet est en arrière-plan                               | mise en pause automatique (tâche 10)               |
| Impossible d'abandonner un examen                                                                | bouton avec confirmation (tâche 10)                |
| Tirage au sort biaisé (`sort(() => Math.random() - 0.5)`)                                        | mélange de Fisher–Yates (tâche 1)                  |
| Comparaison des réponses recopiée 5 fois                                                        | `isAnswerCorrect` (tâche 1)                        |
| Durée et seuil de réussite écrits en dur dans l'interface                                        | constantes dans `utils/exam.ts` (tâche 2)          |
| Le résumé et l'historique n'affichent ni les images ni le texte des choix                        | relecture par `QuestionCard` (tâches 7, 9, 11)     |
| L'historique grossit sans limite et plante au-delà du quota du navigateur                        | plafond de 50 examens, écritures protégées (tâche 4) |
| Aucun moyen d'effacer l'historique                                                               | suppression (tâche 11)                             |

## Fichiers

| Fichier                              | Action   | Rôle                                               |
| ------------------------------------ | -------- | -------------------------------------------------- |
| `src/utils/answers.ts`               | créer    | lettres, comparaison, mélange, tirage              |
| `src/utils/answers.test.ts`          | créer    |                                                   |
| `src/utils/exam.ts`                  | créer    | constantes et réglages de l'examen                  |
| `src/utils/exam.test.ts`             | créer    |                                                   |
| `src/utils/examUtils.ts`             | supprimer | code jamais utilisé, en double de ce qui précède   |
| `src/hooks/useExamTimer.ts`          | créer    | chronomètre                                        |
| `src/hooks/useExamTimer.test.ts`     | créer    |                                                   |
| `src/types/ExamResult.ts`            | remplacer | résultat par identifiants de questions             |
| `src/utils/storage.ts`               | remplacer | stockage local protégé                             |
| `src/utils/storage.test.ts`          | créer    |                                                   |
| `src/styles/globals.css`             | modifier | classes réutilisables, animation (ajout en fin)   |
| `src/components/ConfirmDialog.tsx`   | créer    | fenêtre de confirmation                            |
| `src/components/QuestionCard.tsx`    | remplacer | affichage interactif et relecture                  |
| `src/components/ExamConfig.tsx`      | remplacer | réglages : nombre de questions et chrono           |
| `src/components/ExamSummary.tsx`     | remplacer | résultats avec relecture                           |
| `src/app/examen/page.tsx`            | remplacer | déroulement de l'examen                            |
| `src/app/historique/page.tsx`        | remplacer | historique                                         |

---

### Tâche 1 : comparaison des réponses et tirage au sort

**Files:**
- Create: `src/utils/answers.ts`
- Create: `src/utils/answers.test.ts`
- Delete: `src/utils/examUtils.ts`

**Interfaces:**
- Produces:
  - `getLetter(choiceIndex: number): string`
  - `isAnswerCorrect(userAnswer: readonly string[], correctAnswer: readonly string[]): boolean`
  - `shuffle<T>(items: readonly T[], random?: () => number): T[]`
  - `pickRandomQuestions(questions: readonly Question[], count: number, random?: () => number): Question[]`

- [x] **Step 1: écrire le test `src/utils/answers.test.ts`**

```ts file="src/utils/answers.test.ts"
import { describe, expect, it } from "vitest";
import { getLetter, isAnswerCorrect, pickRandomQuestions, shuffle } from "./answers";
import { Question } from "../types/Question";

const question = (id: number): Question => ({
  id,
  question: `Énoncé de la question ${id} ?`,
  choices: [],
  answer: ["a"],
});

describe("isAnswerCorrect", () => {
  it("accepte les bonnes réponses dans n'importe quel ordre", () => {
    expect(isAnswerCorrect(["d", "b"], ["b", "d"])).toBe(true);
  });

  it("refuse une réponse incomplète", () => {
    expect(isAnswerCorrect(["b"], ["b", "d"])).toBe(false);
  });

  it("refuse une réponse en trop", () => {
    expect(isAnswerCorrect(["b", "c", "d"], ["b", "d"])).toBe(false);
  });

  it("refuse une mauvaise réponse", () => {
    expect(isAnswerCorrect(["a"], ["b"])).toBe(false);
  });

  it("refuse une absence de réponse", () => {
    expect(isAnswerCorrect([], ["a"])).toBe(false);
  });

  it("ne modifie pas les tableaux reçus", () => {
    const userAnswer = ["b", "a"];
    const correctAnswer = ["b", "a"];

    isAnswerCorrect(userAnswer, correctAnswer);

    expect(userAnswer).toEqual(["b", "a"]);
    expect(correctAnswer).toEqual(["b", "a"]);
  });
});

describe("shuffle", () => {
  it("conserve tous les éléments, sans modifier la liste d'origine", () => {
    const items = [1, 2, 3, 4, 5];

    const shuffled = shuffle(items);

    expect([...shuffled].sort((a, b) => a - b)).toEqual(items);
    expect(items).toEqual([1, 2, 3, 4, 5]);
  });

  it("donne le même résultat pour une même suite de tirages", () => {
    const items = [1, 2, 3, 4, 5, 6];
    const draws = [0.1, 0.9, 0.5, 0.3, 0.7];
    let callCount = 0;
    const random = () => draws[callCount++ % draws.length];

    const first = shuffle(items, random);
    callCount = 0;

    expect(shuffle(items, random)).toEqual(first);
  });
});

describe("pickRandomQuestions", () => {
  const questions = Array.from({ length: 10 }, (_, index) => question(index + 1));

  it("tire le nombre demandé de questions distinctes", () => {
    const picked = pickRandomQuestions(questions, 4);

    expect(picked).toHaveLength(4);
    expect(new Set(picked.map((item) => item.id)).size).toBe(4);
  });

  it("tire au plus autant de questions qu'il y en a", () => {
    expect(pickRandomQuestions(questions, 50)).toHaveLength(10);
  });
});

describe("getLetter", () => {
  it("convertit un numéro de choix en lettre", () => {
    expect(getLetter(0)).toBe("a");
    expect(getLetter(4)).toBe("e");
  });
});
```

- [x] **Step 2: vérifier qu'il échoue**

Run: `npm test`

Attendu : `Failed to resolve import "./answers"` pour ce fichier.

- [x] **Step 3: écrire `src/utils/answers.ts`**

```ts file="src/utils/answers.ts"
import { Question } from "../types/Question";

/** Lettre d'un choix : 0 -> "a", 1 -> "b"... */
export function getLetter(choiceIndex: number): string {
  return String.fromCharCode(97 + choiceIndex);
}

/** Vrai si l'utilisateur a coché exactement les bonnes réponses, l'ordre près. */
export function isAnswerCorrect(
  userAnswer: readonly string[],
  correctAnswer: readonly string[]
): boolean {
  if (userAnswer.length !== correctAnswer.length) return false;

  const sortedUser = [...userAnswer].sort();
  const sortedCorrect = [...correctAnswer].sort();
  return sortedUser.every((letter, index) => letter === sortedCorrect[index]);
}

/** Mélange de Fisher–Yates : toutes les permutations ont la même probabilité. */
export function shuffle<T>(
  items: readonly T[],
  random: () => number = Math.random
): T[] {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/** Tire au sort `count` questions distinctes. */
export function pickRandomQuestions(
  questions: readonly Question[],
  count: number,
  random: () => number = Math.random
): Question[] {
  return shuffle(questions, random).slice(0, count);
}
```

- [x] **Step 4: supprimer `src/utils/examUtils.ts`**

```bash
git rm src/utils/examUtils.ts
```

- [x] **Step 5: vérifier**

Run: `npm test`

Attendu : `Test Files 2 passed (2)`, `Tests 21 passed (21)` (6 du plan 02 + 15 ici).

- [x] **Step 6: commit**

```bash
git add src/utils
git commit -m "refactor: logique de comparaison et de tirage des questions"
```

---

### Tâche 2 : réglages de l'examen

**Files:**
- Create: `src/utils/exam.ts`
- Create: `src/utils/exam.test.ts`

**Interfaces:**
- Produces:
  - `SECONDS_PER_QUESTION: number` (15)
  - `TIMER_OPTIONS: number[]` ([15, 30, 60])
  - `ExamSettings { numberOfQuestions: number; secondsPerQuestion: number | null }`
  - `isExamPassed(score: number, totalQuestions: number): boolean`
  - `formatTimerLabel(secondsPerQuestion: number | null): string`

- [x] **Step 1: écrire le test `src/utils/exam.test.ts`**

```ts file="src/utils/exam.test.ts"
import { describe, expect, it } from "vitest";
import { formatTimerLabel, isExamPassed, SECONDS_PER_QUESTION } from "./exam";

describe("isExamPassed", () => {
  it("réussit à partir de 70 % de bonnes réponses", () => {
    expect(isExamPassed(14, 20)).toBe(true);
    expect(isExamPassed(13, 20)).toBe(false);
  });

  it("réussit à exactement 70 %, quelle que soit la taille de l’examen", () => {
    expect(isExamPassed(28, 40)).toBe(true);
    expect(isExamPassed(27, 40)).toBe(false);
    expect(isExamPassed(49, 70)).toBe(true);
  });

  it("échoue sans question", () => {
    expect(isExamPassed(0, 0)).toBe(false);
  });
});

describe("SECONDS_PER_QUESTION", () => {
  it("est de 15 secondes pour toute question, la première comprise", () => {
    expect(SECONDS_PER_QUESTION).toBe(15);
  });
});

describe("formatTimerLabel", () => {
  it("décrit la durée choisie", () => {
    expect(formatTimerLabel(30)).toBe("30 s par question");
  });

  it("signale un examen sans chrono", () => {
    expect(formatTimerLabel(null)).toBe("Sans chrono");
  });
});
```

- [x] **Step 2: vérifier qu'il échoue**

Run: `npm test` — Attendu : `Failed to resolve import "./exam"`.

- [x] **Step 3: écrire `src/utils/exam.ts`**

```ts file="src/utils/exam.ts"
/** Durée accordée par défaut pour chaque question d'examen, en secondes. */
export const SECONDS_PER_QUESTION = 15;

/** Durées proposées à l'écran de configuration, en secondes. */
export const TIMER_OPTIONS = [15, 30, 60];

/** Proportion de bonnes réponses nécessaire pour réussir un examen. */
export const EXAM_PASS_RATIO = 0.7;

export interface ExamSettings {
  numberOfQuestions: number;
  /** Durée par question en secondes, ou null pour un examen sans chrono. */
  secondsPerQuestion: number | null;
}

export function isExamPassed(score: number, totalQuestions: number): boolean {
  return totalQuestions > 0 && score / totalQuestions >= EXAM_PASS_RATIO;
}

/** Libellé du chrono d'un examen, affiché dans les résultats et l'historique. */
export function formatTimerLabel(secondsPerQuestion: number | null): string {
  return secondsPerQuestion === null
    ? "Sans chrono"
    : `${secondsPerQuestion} s par question`;
}
```

- [x] **Step 4: vérifier**

Run: `npm test`

Attendu : `Test Files 3 passed (3)`, `Tests 26 passed (26)`.

- [x] **Step 5: commit**

```bash
git add src/utils/exam.ts src/utils/exam.test.ts
git commit -m "feat: réglages de l'examen (durée par question, seuil de réussite)"
```

---

### Tâche 3 : le chronomètre

**Files:**
- Create: `src/hooks/useExamTimer.ts`
- Create: `src/hooks/useExamTimer.test.ts`

Le chronomètre compare l'heure de l'horloge à une échéance : il ne dérive pas, et une pause reprend au temps restant. Il ne s'arrête pas tout seul : à la fin du temps, il appelle `onTimeout` une seule fois.

**Interfaces:**
- Produces: `useExamTimer(onTimeout: () => void)` rendant `{ timeLeft, timeTotal, isRunning, start(seconds), pause(), resume() }`.

- [x] **Step 1: écrire le test `src/hooks/useExamTimer.test.ts`**

```ts file="src/hooks/useExamTimer.test.ts"
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useExamTimer } from "./useExamTimer";

const advance = (milliseconds: number) =>
  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });

describe("useExamTimer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T12:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("ne décompte pas tant qu’il n’est pas démarré", () => {
    const onTimeout = vi.fn();
    const { result } = renderHook(() => useExamTimer(onTimeout));

    advance(5000);

    expect(result.current.timeLeft).toBe(0);
    expect(onTimeout).not.toHaveBeenCalled();
  });

  it("décompte le temps écoulé depuis le démarrage", () => {
    const { result } = renderHook(() => useExamTimer(vi.fn()));

    act(() => result.current.start(15));
    advance(3200);

    expect(result.current.timeLeft).toBe(12);
    expect(result.current.timeTotal).toBe(15);
  });

  it("utilise la durée donnée au démarrage", () => {
    const onTimeout = vi.fn();
    const { result } = renderHook(() => useExamTimer(onTimeout));

    act(() => result.current.start(60));
    advance(15000);

    expect(result.current.timeLeft).toBe(45);
    expect(onTimeout).not.toHaveBeenCalled();
  });

  it("signale la fin du temps une seule fois", () => {
    const onTimeout = vi.fn();
    const { result } = renderHook(() => useExamTimer(onTimeout));

    act(() => result.current.start(15));
    advance(15000);

    expect(result.current.timeLeft).toBe(0);
    expect(result.current.isRunning).toBe(false);
    expect(onTimeout).toHaveBeenCalledTimes(1);

    advance(5000);
    expect(onTimeout).toHaveBeenCalledTimes(1);
  });

  it("reprend au temps restant après une pause", () => {
    const { result } = renderHook(() => useExamTimer(vi.fn()));

    act(() => result.current.start(15));
    advance(4000);
    act(() => result.current.pause());
    advance(10000);

    expect(result.current.timeLeft).toBe(11);

    act(() => result.current.resume());
    advance(1000);

    expect(result.current.timeLeft).toBe(10);
  });

  it("utilise la dernière version du rappel reçu", () => {
    const first = vi.fn();
    const last = vi.fn();
    const { result, rerender } = renderHook(
      ({ onTimeout }) => useExamTimer(onTimeout),
      { initialProps: { onTimeout: first } }
    );

    act(() => result.current.start(15));
    rerender({ onTimeout: last });
    advance(15000);

    expect(first).not.toHaveBeenCalled();
    expect(last).toHaveBeenCalledTimes(1);
  });

  it("repart pour une durée complète à chaque démarrage", () => {
    const { result } = renderHook(() => useExamTimer(vi.fn()));

    act(() => result.current.start(15));
    advance(9000);
    act(() => result.current.start(15));

    expect(result.current.timeLeft).toBe(15);

    advance(9000);
    expect(result.current.timeLeft).toBe(6);
  });
});
```

- [x] **Step 2: vérifier qu'il échoue**

Run: `npm test` — Attendu : `Failed to resolve import "./useExamTimer"`.

- [x] **Step 3: écrire `src/hooks/useExamTimer.ts`**

```ts file="src/hooks/useExamTimer.ts"
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface ExamTimer {
  /** Secondes restantes, arrondies au supérieur. */
  timeLeft: number;
  /** Durée accordée à la question en cours. */
  timeTotal: number;
  /** Vrai tant que le chronomètre avance. */
  isRunning: boolean;
  /** Repart pour la durée donnée. */
  start: (seconds: number) => void;
  /** Arrête le chronomètre en mémorisant le temps restant. */
  pause: () => void;
  /** Reprend au temps restant au moment de la pause. */
  resume: () => void;
}

/**
 * Chronomètre d'examen basé sur l'horloge (et non sur un nombre de ticks) :
 * il ne dérive pas, et une pause reprend au temps restant.
 * Ne s'arrête pas tout seul : à la fin du temps, il appelle `onTimeout`,
 * à charge de l'appelant de repartir (ou de terminer l'examen).
 */
export function useExamTimer(onTimeout: () => void): ExamTimer {
  const [timeLeft, setTimeLeft] = useState(0);
  const [timeTotal, setTimeTotal] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const deadlineRef = useRef(0);
  const remainingRef = useRef(0);

  // Toujours la dernière version du rappel.
  const onTimeoutRef = useRef(onTimeout);
  useEffect(() => {
    onTimeoutRef.current = onTimeout;
  }, [onTimeout]);

  useEffect(() => {
    if (!isRunning) return;

    const tick = () => {
      const remaining = Math.max(0, deadlineRef.current - Date.now());
      remainingRef.current = remaining;
      setTimeLeft(Math.ceil(remaining / 1000));
      if (remaining === 0) {
        setIsRunning(false);
        onTimeoutRef.current();
      }
    };

    const intervalId = window.setInterval(tick, 200);
    return () => window.clearInterval(intervalId);
  }, [isRunning]);

  const start = useCallback((seconds: number) => {
    deadlineRef.current = Date.now() + seconds * 1000;
    remainingRef.current = seconds * 1000;
    setTimeTotal(seconds);
    setTimeLeft(seconds);
    setIsRunning(true);
  }, []);

  const pause = useCallback(() => {
    // Temps restant au moment précis de la pause.
    remainingRef.current = Math.max(0, deadlineRef.current - Date.now());
    setIsRunning(false);
  }, []);

  const resume = useCallback(() => {
    if (remainingRef.current <= 0) return;
    deadlineRef.current = Date.now() + remainingRef.current;
    setIsRunning(true);
  }, []);

  return { timeLeft, timeTotal, isRunning, start, pause, resume };
}
```

- [x] **Step 4: vérifier**

Run: `npm test`

Attendu : `Test Files 4 passed (4)`, `Tests 34 passed (34)`.

- [x] **Step 5: commit**

```bash
git add src/hooks
git commit -m "feat: chronomètre d'examen basé sur l'horloge"
```

---

### Tâche 4 : le stockage local

**Files:**
- Replace: `src/types/ExamResult.ts`
- Replace: `src/utils/storage.ts`
- Create: `src/utils/storage.test.ts`

Changements :

- Chaque accès au stockage est protégé : navigation privée ou quota dépassé ne font plus planter la page.
- L'historique garde les **identifiants** des questions (et non plus leur texte) : 20 fois plus léger, et la relecture affiche les images.
- L'historique est plafonné à 50 examens.
- La progression de la révision est enregistrée par identifiant de question (`revision_question_id`). L'ancienne clé `revision_progress` contenait un numéro de position, qui désignait une autre question dès qu'on en ajoutait : `takeLegacyRevisionIndex()` la lit une fois puis la supprime (utilisée au plan 04).
- Les examens enregistrés par l'ancienne version sont relus : leur texte est retrouvé dans le JSON grâce au résolveur passé à `getExamHistory`.

**Interfaces:**
- Produces: `ExamResult { id, date, score, totalQuestions, secondsPerQuestion, questionIds, userAnswers }`, `MAX_EXAM_HISTORY`, `QuestionIdResolver`, `saveRevisionQuestionId`, `getRevisionQuestionId`, `takeLegacyRevisionIndex`, `saveRevisionAnswers`, `getRevisionAnswers`, `saveExamResult`, `getExamHistory(resolveQuestionId?)`, `deleteExamResult`, `clearExamHistory`.

- [x] **Step 1: remplacer `src/types/ExamResult.ts`**

```ts file="src/types/ExamResult.ts"
export interface ExamResult {
  /** Identifiant stable : date de l'examen en millisecondes. */
  id: number;
  date: Date;
  score: number;
  totalQuestions: number;
  /** Durée par question en secondes, ou null si l'examen était sans chrono. */
  secondsPerQuestion: number | null;
  /** Identifiants des questions de l'examen, dans l'ordre. */
  questionIds: number[];
  /** Réponses données, par identifiant de question. */
  userAnswers: Record<number, string[]>;
}
```

- [x] **Step 2: écrire le test `src/utils/storage.test.ts`**

```ts file="src/utils/storage.test.ts"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import questions from "../../questions_reponses.json";
import { ExamResult } from "../types/ExamResult";
import {
  clearExamHistory,
  deleteExamResult,
  getExamHistory,
  getRevisionAnswers,
  getRevisionQuestionId,
  MAX_EXAM_HISTORY,
  saveExamResult,
  saveRevisionAnswers,
  saveRevisionQuestionId,
  takeLegacyRevisionIndex,
} from "./storage";

// Chaque test repart d'un stockage vide.
beforeEach(() => {
  window.localStorage.clear();
});

const exam = (id: number, questionIds = [1, 2]): ExamResult => ({
  id,
  date: new Date(`2026-01-0${(id % 9) + 1}T12:00:00Z`),
  score: 1,
  totalQuestions: questionIds.length,
  secondsPerQuestion: 15,
  questionIds,
  userAnswers: { [questionIds[0]]: ["a"], [questionIds[1]]: ["b"] },
});

describe("progression de la révision", () => {
  it("enregistre et retrouve l'identifiant de la question courante", () => {
    expect(saveRevisionQuestionId(432)).toBe(true);
    expect(getRevisionQuestionId()).toBe(432);
  });

  it("renvoie null sans préférence enregistrée", () => {
    expect(getRevisionQuestionId()).toBeNull();
  });

  it("ignore une valeur illisible", () => {
    window.localStorage.setItem("revision_question_id", "{cps");
    expect(getRevisionQuestionId()).toBeNull();
  });

  it("lit une seule fois l'ancienne progression puis la supprime", () => {
    window.localStorage.setItem("revision_progress", "17");

    expect(takeLegacyRevisionIndex()).toBe(17);
    expect(takeLegacyRevisionIndex()).toBeNull();
    expect(window.localStorage.getItem("revision_progress")).toBeNull();
  });

  it("enregistre et retrouve les réponses données", () => {
    expect(saveRevisionAnswers({ 12: ["a", "c"], 18: ["b"] })).toBe(true);
    expect(getRevisionAnswers()).toEqual({ 12: ["a", "c"], 18: ["b"] });
  });

  it("écarte les réponses mal formées", () => {
    window.localStorage.setItem(
      "revision_answers",
      JSON.stringify({ 12: ["a"], 18: "b", 25: [1, null] })
    );
    expect(getRevisionAnswers()).toEqual({ 12: ["a"] });
  });
});

describe("historique des examens", () => {
  const dateOf20260101 = new Date("2026-01-01T12:00:00Z");

  it("place le plus récent examen en premier", () => {
    saveExamResult(exam(1));
    saveExamResult(exam(2));

    expect(getExamHistory().map((result) => result.id)).toEqual([2, 1]);
  });

  it("conserve de vraies dates", () => {
    saveExamResult(exam(9)); // date 2026-01-01

    expect(getExamHistory()[0].date).toEqual(dateOf20260101);
  });

  it("limite la taille de l'historique", () => {
    for (let id = 1; id <= MAX_EXAM_HISTORY + 10; id++) {
      saveExamResult(exam(id));
    }

    const history = getExamHistory();
    expect(history).toHaveLength(MAX_EXAM_HISTORY);
    expect(history[0].id).toBe(MAX_EXAM_HISTORY + 10);
  });

  it("supprime un examen", () => {
    saveExamResult(exam(1));
    saveExamResult(exam(2));

    expect(deleteExamResult(1)).toBe(true);
    expect(getExamHistory().map((result) => result.id)).toEqual([2]);

    expect(deleteExamResult(2)).toBe(true);
    expect(getExamHistory()).toEqual([]);
  });

  it("efface tout l'historique", () => {
    saveExamResult(exam(1));
    expect(clearExamHistory()).toBe(true);
    expect(getExamHistory()).toEqual([]);
  });

  it("ignore les éléments illisibles", () => {
    window.localStorage.setItem(
      "exam_history",
      JSON.stringify([{ score: "beaucoup" }, null, exam(3)])
    );
    expect(getExamHistory().map((result) => result.id)).toEqual([3]);
  });

  it("relit les examens enregistrés par l'ancienne version (textes au lieu d'identifiants)", () => {
    const [first, second] = questions;
    window.localStorage.setItem(
      "exam_history",
      JSON.stringify([
        {
          date: "2026-01-01T12:00:00Z",
          score: 1,
          totalQuestions: 2,
          questions: [
            { question: first.question, userAnswer: ["a"], correctAnswer: first.answer, isCorrect: false },
            { question: second.question, userAnswer: second.answer, correctAnswer: second.answer, isCorrect: true },
          ],
        },
      ])
    );
    const byText = new Map(questions.map((question) => [question.question, question.id]));

    const history = getExamHistory((text) => byText.get(text));

    expect(history).toHaveLength(1);
    expect(history[0].questionIds).toEqual([first.id, second.id]);
    expect(history[0].secondsPerQuestion).toBe(15);
    expect(history[0].userAnswers).toEqual({ [first.id]: ["a"], [second.id]: second.answer });
  });

  it("n'échoue pas quand le stockage refuse d'écrire", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });

    expect(saveExamResult(exam(1))).toBe(false);

    setItem.mockRestore();
  });
});
```

- [x] **Step 3: vérifier qu'il échoue**

Run: `npm test` — Attendu : des échecs du type `saveRevisionQuestionId is not a function`.

- [x] **Step 4: remplacer `src/utils/storage.ts`**

```ts file="src/utils/storage.ts"
import { ExamResult } from "../types/ExamResult";
import { SECONDS_PER_QUESTION } from "./exam";

const REVISION_QUESTION_KEY = "revision_question_id";
const REVISION_ANSWERS_KEY = "revision_answers";
// Ancienne clé des versions précédentes : elle contenait un numéro de position
// dans la liste, qui ne survivait pas à l'ajout de questions.
const LEGACY_REVISION_PROGRESS_KEY = "revision_progress";
const EXAM_HISTORY_KEY = "exam_history";

/** Nombre maximum d'examens conservés dans l'historique. */
export const MAX_EXAM_HISTORY = 50;

/** Retrouve l'identifiant d'une question à partir de son énoncé. */
export type QuestionIdResolver = (questionText: string) => number | undefined;

/** Format des examens enregistrés par les versions précédentes de l'application. */
interface LegacyExamResult {
  date: string;
  score: number;
  totalQuestions: number;
  questions: {
    question: string;
    userAnswer: string[];
    correctAnswer: string[];
    isCorrect: boolean;
  }[];
}

function readJSON<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) as T);
  } catch {
    // Stockage indisponible (navigation privée, quota dépassé) ou donnée illisible.
    return null;
  }
}

function writeJSON(key: string, value: unknown): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Enregistre la question où l'utilisateur s'est arrêté (vrai si réussi). */
export function saveRevisionQuestionId(questionId: number): boolean {
  return writeJSON(REVISION_QUESTION_KEY, questionId);
}

export function getRevisionQuestionId(): number | null {
  const value = readJSON<number>(REVISION_QUESTION_KEY);
  return typeof value === "number" ? value : null;
}

/**
 * Ancienne progression (numéro de position dans la liste).
 * Lue une seule fois puis supprimée.
 */
export function takeLegacyRevisionIndex(): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LEGACY_REVISION_PROGRESS_KEY);
    if (raw === null) return null;
    window.localStorage.removeItem(LEGACY_REVISION_PROGRESS_KEY);
    const index = Number.parseInt(raw, 10);
    return Number.isInteger(index) && index >= 0 ? index : null;
  } catch {
    return null;
  }
}

/** Enregistre les réponses données en mode révision (vrai si réussi). */
export function saveRevisionAnswers(answers: Record<number, string[]>): boolean {
  return writeJSON(REVISION_ANSWERS_KEY, answers);
}

export function getRevisionAnswers(): Record<number, string[]> {
  const value = readJSON<Record<number, string[]>>(REVISION_ANSWERS_KEY);
  if (!value || typeof value !== "object") return {};

  // Ne garde que les entrées bien formées.
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, string[]] =>
        Array.isArray(entry[1]) && entry[1].every((letter) => typeof letter === "string")
    )
  );
}

function isQuestionId(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value);
}

/** Durée par question enregistrée. Absente (anciens examens) : la durée par défaut. */
function toTimerSetting(value: unknown): number | null {
  if (typeof value === "number") return value;
  return value === null ? null : SECONDS_PER_QUESTION;
}

/** Convertit un élément d'historique (format actuel ou ancien) en examen daté. */
function toExamResult(
  value: unknown,
  resolveQuestionId: QuestionIdResolver
): ExamResult | null {
  if (typeof value !== "object" || value === null) return null;

  const item = value as Partial<ExamResult> & Partial<LegacyExamResult>;
  if (typeof item.date !== "string" || typeof item.score !== "number") {
    return null;
  }

  const date = new Date(item.date);
  if (Number.isNaN(date.getTime())) return null;

  if (
    Array.isArray(item.questionIds) &&
    typeof item.userAnswers === "object" &&
    item.userAnswers !== null
  ) {
    const questionIds = item.questionIds.filter(isQuestionId);
    return {
      id: isQuestionId(item.id) ? item.id : date.getTime(),
      date,
      score: item.score,
      totalQuestions:
        typeof item.totalQuestions === "number"
          ? item.totalQuestions
          : questionIds.length,
      secondsPerQuestion: toTimerSetting(item.secondsPerQuestion),
      questionIds,
      userAnswers: item.userAnswers,
    };
  }

  // Ancien format : les textes des questions remplacent les identifiants.
  if (!Array.isArray(item.questions)) return null;

  const entries = item.questions.flatMap((entry) => {
    const questionId = resolveQuestionId(entry.question);
    return questionId === undefined ? [] : [[questionId, entry.userAnswer ?? []] as const];
  });

  return {
    id: date.getTime(),
    date,
    score: item.score,
    totalQuestions:
      typeof item.totalQuestions === "number"
        ? item.totalQuestions
        : entries.length,
    // Les anciennes versions n'offraient que le chrono de 15 secondes.
    secondsPerQuestion: SECONDS_PER_QUESTION,
    questionIds: entries.map(([questionId]) => questionId),
    userAnswers: Object.fromEntries(entries),
  };
}

/** Ajoute un examen en tête de l'historique (vrai si réussi). */
export function saveExamResult(result: ExamResult): boolean {
  const history = [result, ...getExamHistory()].slice(0, MAX_EXAM_HISTORY);
  return writeJSON(EXAM_HISTORY_KEY, history);
}

/** Examens enregistrés, du plus récent au plus ancien. */
export function getExamHistory(resolveQuestionId: QuestionIdResolver = () => undefined): ExamResult[] {
  const value = readJSON<unknown[]>(EXAM_HISTORY_KEY);
  if (!Array.isArray(value)) return [];

  return value.flatMap((item) => {
    const result = toExamResult(item, resolveQuestionId);
    return result ? [result] : [];
  });
}

export function deleteExamResult(examId: number): boolean {
  const remaining = getExamHistory().filter((result) => result.id !== examId);
  if (remaining.length === 0) return clearExamHistory();
  return writeJSON(EXAM_HISTORY_KEY, remaining);
}

export function clearExamHistory(): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.removeItem(EXAM_HISTORY_KEY);
    return true;
  } catch {
    return false;
  }
}
```

- [x] **Step 5: vérifier**

Run: `npm test`

Attendu : `Test Files 5 passed (5)`, `Tests 44 passed (44)`.

- [x] **Step 6: commit**

```bash
git add src/types/ExamResult.ts src/utils/storage.ts src/utils/storage.test.ts
git commit -m "fix: stockage local protégé, historique par identifiants de questions"
```

---

### Tâche 5 : classes réutilisables et animation

**Files:**
- Modify: `src/styles/globals.css` (ajout en fin de fichier)

Ces classes évitent de répéter les mêmes dizaines de classes Tailwind dans chaque composant. Les couleurs respectent le contraste minimal du texte blanc (WCAG AA).

- [x] **Step 1: ajouter à la fin de `src/styles/globals.css`**

```css file="src/styles/globals.css (ajout)"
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
```

- [x] **Step 2: commit**

```bash
git add src/styles/globals.css
git commit -m "style: classes réutilisables pour les boutons, cartes et titres"
```

---

### Tâche 6 : la fenêtre de confirmation

**Files:**
- Create: `src/components/ConfirmDialog.tsx`

**Interfaces:**
- Produces: composant par défaut `ConfirmDialog({ title, message, confirmLabel, onConfirm, cancelLabel?, onCancel? })`. Sans `onCancel`, seul le bouton de confirmation est affiché.

- [x] **Step 1: créer `src/components/ConfirmDialog.tsx`**

```tsx file="src/components/ConfirmDialog.tsx"
"use client";

import { useEffect } from "react";

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  /** Bouton d'annulation : masqué si absent. */
  cancelLabel?: string;
  onCancel?: () => void;
}

/** Fenêtre de confirmation par-dessus la page. */
export default function ConfirmDialog({
  title,
  message,
  confirmLabel,
  onConfirm,
  cancelLabel = "Annuler",
  onCancel,
}: ConfirmDialogProps) {
  const canCancel = Boolean(onCancel);

  useEffect(() => {
    if (!onCancel) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-message"
    >
      <div className="w-full max-w-md p-6 bg-white rounded-lg shadow-xl dark:bg-gray-800">
        <h2
          id="confirm-dialog-title"
          className="mb-2 text-lg font-semibold text-gray-800 dark:text-white"
        >
          {title}
        </h2>
        <p
          id="confirm-dialog-message"
          className="mb-6 text-gray-600 dark:text-gray-300"
        >
          {message}
        </p>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          {canCancel && (
            <button type="button" onClick={onCancel} className="btn-secondary">
              {cancelLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onConfirm}
            autoFocus
            className="btn-primary"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
```

- [x] **Step 2: vérifier**

Run: `npm run lint` — Attendu : `✔ No ESLint warnings or errors`.

- [x] **Step 3: commit**

```bash
git add src/components/ConfirmDialog.tsx
git commit -m "feat: fenêtre de confirmation"
```

---

### Tâche 7 : la carte de question

**Files:**
- Replace: `src/components/QuestionCard.tsx`

Nouveautés :

- `onAnswer` facultatif : sans lui, ou avec `showResult`, la carte est en lecture seule (relecture d'un examen).
- `timer` facultatif : barre de temps restant, en rouge sous 5 secondes.
- Une réponse sélectionnée porte une pastille bleue à texte blanc (auparavant : texte blanc sur gris clair, illisible).
- `aria-pressed` signale l'état de chaque choix.

**Interfaces:**
- Produces: `QuestionCard({ question, userAnswer?, onAnswer?, showResult?, timer?: { timeLeft, timeTotal } })`.

- [x] **Step 1: remplacer `src/components/QuestionCard.tsx`**

```tsx file="src/components/QuestionCard.tsx"
import Image from "next/image";
import { Question } from "../types/Question";
import { getLetter } from "../utils/answers";

interface QuestionCardProps {
  question: Question;
  /** Réponses cochées par l'utilisateur. */
  userAnswer?: string[];
  /** Appelée à chaque clic sur un choix. Absente : carte en lecture seule. */
  onAnswer?: (answer: string[]) => void;
  /** Montre les bonnes réponses et les erreurs (le choix est alors verrouillé). */
  showResult?: boolean;
  /** Chronomètre de la question (mode examen). */
  timer?: { timeLeft: number; timeTotal: number };
}

/** Seuils d'affichage : le chronomètre passe en rouge. */
const URGENCY_SECONDS = 5;

export default function QuestionCard({
  question,
  userAnswer = [],
  onAnswer,
  showResult = false,
  timer,
}: QuestionCardProps) {
  const isInteractive = Boolean(onAnswer) && !showResult;
  const isUrgent = timer !== undefined && timer.timeLeft <= URGENCY_SECONDS;

  const handleChoiceClick = (letter: string) => {
    if (!onAnswer || showResult) return;

    onAnswer(
      userAnswer.includes(letter)
        ? userAnswer.filter((answer) => answer !== letter)
        : [...userAnswer, letter]
    );
  };

  return (
    <article className="card animate-fade-up">
      {timer && (
        <div className="mb-4">
          <div className="flex justify-between items-center mb-1 text-sm text-gray-600 dark:text-gray-300">
            <span>Temps restant</span>
            <span
              role="timer"
              aria-live="off"
              className={isUrgent ? "font-bold text-red-600 dark:text-red-400" : "font-semibold"}
            >
              {timer.timeLeft}s
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-gray-200 dark:bg-gray-700" aria-hidden="true">
            <div
              className={`h-full rounded-full transition-[width] duration-200 ease-linear ${
                isUrgent ? "bg-red-500" : "bg-blue-500"
              }`}
              style={{ width: `${(timer.timeLeft / timer.timeTotal) * 100}%` }}
            />
          </div>
        </div>
      )}

      {question.contextImages && question.contextImages.length > 0 && (
        <div className="mb-4 flex flex-wrap justify-center gap-3">
          {question.contextImages.map((image, index) => (
            <Image
              key={index}
              src={image}
              alt={`Illustration de la question ${question.id}`}
              width={250}
              height={250}
              className="h-auto max-h-64 w-auto max-w-full rounded-lg bg-white object-contain shadow-md"
            />
          ))}
        </div>
      )}

      <h2 className="mb-4 sm:mb-6 text-lg sm:text-xl font-semibold text-gray-800 dark:text-white">
        {question.question}
      </h2>

      <ul className="space-y-3 sm:space-y-4">
        {question.choices.map((choice, index) => {
          const letter = getLetter(index);
          const isSelected = userAnswer.includes(letter);
          const isCorrect = showResult && question.answer.includes(letter);
          const isMissed = showResult && isSelected && !isCorrect;

          const stateClass = isCorrect
            ? "border-green-500 bg-green-50 dark:border-green-400 dark:bg-green-900/40"
            : isMissed
              ? "border-red-500 bg-red-50 dark:border-red-400 dark:bg-red-900/40"
              : isSelected
                ? "border-blue-500 bg-blue-50 dark:border-blue-400 dark:bg-blue-900/40"
                : "border-transparent bg-gray-100 dark:bg-gray-700";

          const badgeClass = isCorrect
            ? "bg-green-500 text-white"
            : isMissed
              ? "bg-red-500 text-white"
              : isSelected
                ? "bg-blue-600 text-white"
                : "bg-gray-200 text-gray-800 dark:bg-gray-600 dark:text-white";

          return (
            <li key={index}>
              <button
                type="button"
                onClick={() => handleChoiceClick(letter)}
                disabled={!isInteractive}
                aria-pressed={isInteractive ? isSelected : undefined}
                className={`flex w-full items-center gap-3 rounded-lg border-2 p-3 text-left transition-colors sm:p-4 ${
                  isInteractive && !isSelected
                    ? "hover:bg-gray-200 dark:hover:bg-gray-600"
                    : ""
                } ${stateClass}`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${badgeClass}`}
                >
                  {letter.toUpperCase()}
                </span>
                {choice.type === "image" && choice.image ? (
                  <span className="flex flex-1 justify-center">
                    <Image
                      src={choice.image}
                      alt={`Illustration du choix ${letter.toUpperCase()}`}
                      width={300}
                      height={200}
                      className="h-auto max-h-32 w-auto max-w-full rounded-lg object-contain"
                    />
                  </span>
                ) : (
                  <span className="flex-1 text-sm sm:text-base">
                    {choice.content}
                  </span>
                )}
                {isCorrect && (
                  <span className="ml-auto shrink-0 text-xs font-semibold text-green-700 dark:text-green-300">
                    Bonne réponse
                  </span>
                )}
                {isMissed && (
                  <span className="ml-auto shrink-0 text-xs font-semibold text-red-700 dark:text-red-300">
                    Votre réponse
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </article>
  );
}
```

- [x] **Step 2: vérifier**

Run: `npm run lint` — Attendu : `✔ No ESLint warnings or errors`.

- [x] **Step 3: commit**

```bash
git add src/components/QuestionCard.tsx
git commit -m "feat: carte de question avec mode relecture et chronomètre"
```

---

### Tâche 8 : l'écran de configuration

**Files:**
- Replace: `src/components/ExamConfig.tsx`

Deux réglages : le nombre de questions (curseur et raccourcis 10 / 20 / 40) et le temps par question (15 s, 30 s, 60 s ou sans chrono).

**Interfaces:**
- Consumes: `ExamSettings`, `SECONDS_PER_QUESTION`, `TIMER_OPTIONS` (tâche 2).
- Produces: `ExamConfig({ onStart: (settings: ExamSettings) => void })`.

- [x] **Step 1: remplacer `src/components/ExamConfig.tsx`**

```tsx file="src/components/ExamConfig.tsx"
"use client";

import { useState } from "react";
import questions from "../../questions_reponses.json";
import {
  ExamSettings,
  SECONDS_PER_QUESTION,
  TIMER_OPTIONS,
} from "../utils/exam";

interface ExamConfigProps {
  onStart: (settings: ExamSettings) => void;
}

const MIN_QUESTIONS = 5;
const DEFAULT_QUESTIONS = 20;
const QUESTION_PRESETS = [10, 20, 40];

/** Choix de chrono proposés : les durées, puis « sans chrono ». */
const TIMER_CHOICES: { value: number | null; label: string }[] = [
  ...TIMER_OPTIONS.map((seconds) => ({ value: seconds, label: `${seconds} s` })),
  { value: null, label: "Sans chrono" },
];

export default function ExamConfig({ onStart }: ExamConfigProps) {
  const maxQuestions = questions.length;
  const [numberOfQuestions, setNumberOfQuestions] = useState(DEFAULT_QUESTIONS);
  const [secondsPerQuestion, setSecondsPerQuestion] = useState<number | null>(
    SECONDS_PER_QUESTION
  );

  return (
    <div className="card mx-auto max-w-md">
      <h2 className="mb-6 text-2xl font-bold text-gray-800 dark:text-white">
        Configuration de l&apos;examen
      </h2>

      <label
        htmlFor="exam-length"
        className="block mb-2 text-gray-700 dark:text-gray-200"
      >
        Nombre de questions :
      </label>
      <div className="flex items-center gap-4 mb-3">
        <input
          id="exam-length"
          type="range"
          min={MIN_QUESTIONS}
          max={maxQuestions}
          value={numberOfQuestions}
          onChange={(event) => setNumberOfQuestions(Number(event.target.value))}
          className="flex-1"
        />
        <output className="w-12 text-center text-gray-700 dark:text-gray-200">
          {numberOfQuestions}
        </output>
      </div>
      <div className="flex flex-wrap gap-2 mb-6">
        {QUESTION_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => setNumberOfQuestions(preset)}
            aria-pressed={numberOfQuestions === preset}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              numberOfQuestions === preset
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
            }`}
          >
            {preset} questions
          </button>
        ))}
      </div>

      <fieldset className="mb-6">
        <legend className="mb-2 text-gray-700 dark:text-gray-200">
          Temps par question :
        </legend>
        <div className="flex flex-wrap gap-2">
          {TIMER_CHOICES.map((choice) => (
            <label
              key={choice.label}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue-500 has-[:focus-visible]:ring-offset-2 ${
                secondsPerQuestion === choice.value
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
              }`}
            >
              <input
                type="radio"
                name="exam-timer"
                value={choice.value ?? "none"}
                checked={secondsPerQuestion === choice.value}
                onChange={() => setSecondsPerQuestion(choice.value)}
                className="sr-only"
              />
              {choice.label}
            </label>
          ))}
        </div>
      </fieldset>

      <p className="mb-6 text-gray-600 dark:text-gray-400">
        1 point par bonne réponse. Score final sur {numberOfQuestions} points.
        {secondsPerQuestion === null
          ? " Sans limite de temps."
          : ` ${secondsPerQuestion} secondes par question.`}
      </p>

      <button
        type="button"
        onClick={() => onStart({ numberOfQuestions, secondsPerQuestion })}
        className="btn-primary w-full py-3 text-base"
      >
        Commencer l&apos;examen
      </button>
    </div>
  );
}
```

- [x] **Step 2: commit**

```bash
git add src/components/ExamConfig.tsx
git commit -m "feat: durée par question réglable ou désactivable"
```

---

### Tâche 9 : le résumé de l'examen

**Files:**
- Replace: `src/components/ExamSummary.tsx`

**Interfaces:**
- Consumes: `QuestionCard` (tâche 7), `isExamPassed`, `formatTimerLabel` (tâche 2).
- Produces: `ExamSummary({ questions, userAnswers, score, secondsPerQuestion, onRetry, onHome })`.

- [x] **Step 1: remplacer `src/components/ExamSummary.tsx`**

```tsx file="src/components/ExamSummary.tsx"
import QuestionCard from "./QuestionCard";
import { Question } from "../types/Question";
import { formatTimerLabel, isExamPassed } from "../utils/exam";

interface ExamSummaryProps {
  questions: Question[];
  userAnswers: Record<number, string[]>;
  score: number;
  /** Durée par question en secondes, ou null si l'examen était sans chrono. */
  secondsPerQuestion: number | null;
  onRetry: () => void;
  onHome: () => void;
}

export default function ExamSummary({
  questions,
  userAnswers,
  score,
  secondsPerQuestion,
  onRetry,
  onHome,
}: ExamSummaryProps) {
  const percentage =
    questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;
  const isPassed = isExamPassed(score, questions.length);

  return (
    <div className="mx-auto max-w-3xl">
      <section className="card mb-8 text-center">
        <h2 className="mb-4 text-2xl font-bold text-gray-800 dark:text-white">
          Examen terminé !
        </h2>
        <p
          className={`mb-2 text-5xl font-bold ${
            isPassed
              ? "text-green-700 dark:text-green-400"
              : "text-red-700 dark:text-red-400"
          }`}
        >
          {score} / {questions.length}
        </p>
        <p className="mb-1 text-gray-600 dark:text-gray-400">
          {percentage}% — {isPassed ? "examen réussi" : "examen non réussi"}
        </p>
        <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
          {formatTimerLabel(secondsPerQuestion)}
        </p>
        <p className="mb-6 text-gray-600 dark:text-gray-400">
          {isPassed ? "Félicitations ! 🎉" : "Continuez vos efforts ! 💪"}
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onHome}
            className="btn-secondary flex-1"
          >
            Accueil
          </button>
          <button
            type="button"
            onClick={onRetry}
            className="btn-primary flex-1"
          >
            Nouvel examen
          </button>
        </div>
      </section>

      <p className="mb-4 text-gray-600 dark:text-gray-300">
        Relisez vos réponses ci-dessous.
      </p>

      <div className="space-y-6">
        {questions.map((question, index) => (
          <div key={question.id} className="flex flex-col items-start gap-3">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-gray-500 text-sm font-semibold text-white">
              {index + 1}
            </span>
            <QuestionCard
              question={question}
              userAnswer={userAnswers[question.id]}
              showResult
            />
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [x] **Step 2: commit**

```bash
git add src/components/ExamSummary.tsx
git commit -m "feat: résultats d'examen avec relecture des questions"
```

---

### Tâche 10 : la page d'examen

**Files:**
- Replace: `src/app/examen/page.tsx`

Points du fichier :

- `latest` (référence) garde le dernier état : le chronomètre appelle du code écrit plus tôt et doit lire l'état courant, pas celui d'origine.
- `goToNextQuestion` et `finishExam` sont des déclarations de fonction : le chronomètre peut les désigner avant leur écriture.
- L'examen se met en pause quand l'onglet passe en arrière-plan, et ne reprend qu'au clic sur « Reprendre l'examen ».
- « Quitter l'examen » demande confirmation ; rien n'est enregistré.
- `secondsPerQuestion` à `null` : pas de chronomètre, pas de passage automatique.

**Interfaces:**
- Consumes: `ExamConfig`, `ExamSummary`, `QuestionCard`, `ConfirmDialog`, `useExamTimer`, `pickRandomQuestions`, `isAnswerCorrect`, `saveExamResult`, `ExamSettings`, `SECONDS_PER_QUESTION`.

- [x] **Step 1: remplacer `src/app/examen/page.tsx`**

```tsx file="src/app/examen/page.tsx"
"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import questions from "../../../questions_reponses.json";
import ConfirmDialog from "../../components/ConfirmDialog";
import ExamConfig from "../../components/ExamConfig";
import ExamSummary from "../../components/ExamSummary";
import LoadingSpinner from "../../components/LoadingSpinner";
import QuestionCard from "../../components/QuestionCard";
import { useExamTimer } from "../../hooks/useExamTimer";
import { Question } from "../../types/Question";
import { isAnswerCorrect, pickRandomQuestions } from "../../utils/answers";
import { ExamSettings, SECONDS_PER_QUESTION } from "../../utils/exam";
import { saveExamResult } from "../../utils/storage";

const typedQuestions = questions as Question[];

export default function Exam() {
  const router = useRouter();
  const [isStarted, setIsStarted] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [wantsToQuit, setWantsToQuit] = useState(false);
  const [examQuestions, setExamQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, string[]>>({});
  const [score, setScore] = useState(0);
  // null : examen sans chrono.
  const [secondsPerQuestion, setSecondsPerQuestion] = useState<number | null>(
    SECONDS_PER_QUESTION
  );
  const hasTimer = secondsPerQuestion !== null;

  // Dernier état connu, lisible depuis le chronomètre (qui appelle du code
  // écrit à un moment précédent de la vie de la page).
  const latest = useRef({ examQuestions, currentQuestionIndex, userAnswers, secondsPerQuestion });
  latest.current = { examQuestions, currentQuestionIndex, userAnswers, secondsPerQuestion };

  const { timeLeft, timeTotal, start, pause, resume } =
    useExamTimer(goToNextQuestion);

  // L'examen se met en pause quand l'onglet passe en arrière-plan.
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && hasTimer) {
        pause();
        setIsPaused(true);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [hasTimer, pause]);

  function finishExam() {
    const { examQuestions: exam, userAnswers: answers } = latest.current;

    const finalScore = exam.reduce(
      (count, question) =>
        count +
        (isAnswerCorrect(answers[question.id] ?? [], question.answer) ? 1 : 0),
      0
    );

    pause();
    setScore(finalScore);
    setIsFinished(true);
    saveExamResult({
      id: Date.now(),
      date: new Date(),
      score: finalScore,
      totalQuestions: exam.length,
      secondsPerQuestion: latest.current.secondsPerQuestion,
      questionIds: exam.map((question) => question.id),
      userAnswers: answers,
    });
  }

  /** Question suivante, ou fin de l'examen s'il n'y en a plus. */
  function goToNextQuestion() {
    const { examQuestions: exam, currentQuestionIndex: index } = latest.current;

    if (index + 1 >= exam.length) {
      finishExam();
      return;
    }

    setCurrentQuestionIndex(index + 1);
    if (latest.current.secondsPerQuestion !== null) {
      start(latest.current.secondsPerQuestion);
    }
  }

  function startExam(settings: ExamSettings) {
    setExamQuestions(pickRandomQuestions(typedQuestions, settings.numberOfQuestions));
    setUserAnswers({});
    setCurrentQuestionIndex(0);
    setScore(0);
    setIsFinished(false);
    setIsStarted(true);
    setSecondsPerQuestion(settings.secondsPerQuestion);
    if (settings.secondsPerQuestion !== null) {
      start(settings.secondsPerQuestion);
    }
  }

  function handleAnswer(answer: string[]) {
    const questionId = examQuestions[currentQuestionIndex].id;
    setUserAnswers((previous) => ({ ...previous, [questionId]: answer }));
  }

  function resumeExam() {
    setIsPaused(false);
    // Le temps avait expiré au moment de la pause : on passe à la suite.
    if (timeLeft > 0) {
      resume();
    } else {
      goToNextQuestion();
    }
  }

  if (!isStarted) {
    return <ExamConfig onStart={startExam} />;
  }

  if (isFinished) {
    return (
      <ExamSummary
        questions={examQuestions}
        userAnswers={userAnswers}
        score={score}
        secondsPerQuestion={secondsPerQuestion}
        onRetry={() => setIsStarted(false)}
        onHome={() => router.push("/")}
      />
    );
  }

  const currentQuestion = examQuestions[currentQuestionIndex];
  if (!currentQuestion) {
    return <LoadingSpinner />;
  }

  const isLastQuestion = currentQuestionIndex === examQuestions.length - 1;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
          Mode Examen
        </h1>
        <div className="text-gray-600 dark:text-gray-300">
          Question {currentQuestionIndex + 1} / {examQuestions.length}
        </div>
      </div>

      <QuestionCard
        key={currentQuestion.id}
        question={currentQuestion}
        userAnswer={userAnswers[currentQuestion.id]}
        onAnswer={handleAnswer}
        timer={hasTimer ? { timeLeft, timeTotal } : undefined}
      />

      <div className="flex flex-col gap-3 mt-6 sm:flex-row sm:justify-between">
        <button
          type="button"
          onClick={() => {
            pause();
            setWantsToQuit(true);
          }}
          className="btn-secondary order-2 sm:order-1"
        >
          Quitter l&apos;examen
        </button>
        <button
          type="button"
          onClick={goToNextQuestion}
          className="btn-primary order-1 sm:order-2"
        >
          {isLastQuestion ? "Terminer l’examen" : "Question suivante"}
        </button>
      </div>

      {wantsToQuit && (
        <ConfirmDialog
          title="Quitter l’examen ?"
          message="Vos réponses à cet examen ne seront pas enregistrées."
          confirmLabel="Quitter"
          onConfirm={() => router.push("/")}
          onCancel={() => setWantsToQuit(false)}
        />
      )}

      {isPaused && (
        <ConfirmDialog
          title="Examen en pause"
          message="Le chronomètre est arrêté. Reprenez quand vous êtes prêt."
          confirmLabel="Reprendre l’examen"
          onConfirm={resumeExam}
        />
      )}
    </div>
  );
}
```

- [x] **Step 2: vérifier**

Run: `npm run lint` — Attendu : `✔ No ESLint warnings or errors` (l'avertissement sur l'ancien chronomètre a disparu).

- [x] **Step 3: commit**

```bash
git add src/app/examen/page.tsx
git commit -m "feat: examen avec chrono réglable, pause et abandon"
```

---

### Tâche 11 : l'historique

**Files:**
- Replace: `src/app/historique/page.tsx`

**Interfaces:**
- Consumes: `QuestionCard`, `ConfirmDialog`, `isExamPassed`, `formatTimerLabel`, `getExamHistory`, `deleteExamResult`, `clearExamHistory`.

- [x] **Step 1: remplacer `src/app/historique/page.tsx`**

```tsx file="src/app/historique/page.tsx"
"use client";

import { useEffect, useMemo, useState } from "react";
import questions from "../../../questions_reponses.json";
import ConfirmDialog from "../../components/ConfirmDialog";
import QuestionCard from "../../components/QuestionCard";
import { ExamResult } from "../../types/ExamResult";
import { Question } from "../../types/Question";
import { formatTimerLabel, isExamPassed } from "../../utils/exam";
import {
  clearExamHistory,
  deleteExamResult,
  getExamHistory,
} from "../../utils/storage";

const typedQuestions = questions as Question[];

export default function History() {
  const [examHistory, setExamHistory] = useState<ExamResult[]>([]);
  const [expandedExamId, setExpandedExamId] = useState<number | null>(null);
  const [wantsToClear, setWantsToClear] = useState(false);

  const questionById = useMemo(
    () => new Map(typedQuestions.map((question) => [question.id, question])),
    []
  );

  // Permet de relire les examens enregistrés par les anciennes versions,
  // qui ne conservaient que le texte des questions.
  const questionIdByText = useMemo(() => {
    const byText = new Map<string, number>();
    for (const question of typedQuestions) {
      if (!byText.has(question.question)) {
        byText.set(question.question, question.id);
      }
    }
    return byText;
  }, []);

  const loadHistory = () =>
    setExamHistory(getExamHistory((text) => questionIdByText.get(text)));

  useEffect(() => {
    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const removeExam = (examId: number) => {
    deleteExamResult(examId);
    setExpandedExamId((current) => (current === examId ? null : current));
    loadHistory();
  };

  const clearHistory = () => {
    clearExamHistory();
    setExpandedExamId(null);
    setWantsToClear(false);
    loadHistory();
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex justify-between items-start gap-4">
        <h1 className="page-title">Historique</h1>
        {examHistory.length > 0 && (
          <button
            type="button"
            onClick={() => setWantsToClear(true)}
            className="btn-secondary"
          >
            Tout effacer
          </button>
        )}
      </div>

      {examHistory.length === 0 ? (
        <div className="card text-center">
          <p className="text-gray-600 dark:text-gray-400">
            Aucun examen n&apos;a encore été effectué.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {examHistory.map((result) => {
            const isExpanded = expandedExamId === result.id;
            const percentage = Math.round(
              (result.score / result.totalQuestions) * 100
            );
            const isPassed = isExamPassed(result.score, result.totalQuestions);

            return (
              <section
                key={result.id}
                className="card overflow-hidden p-0"
                aria-labelledby={`exam-${result.id}`}
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedExamId(isExpanded ? null : result.id)
                  }
                  aria-expanded={isExpanded}
                  aria-controls={`exam-${result.id}-details`}
                  className="flex flex-col gap-4 justify-between items-start w-full p-4 text-left transition-colors sm:flex-row sm:items-center sm:p-6 hover:bg-gray-50 dark:hover:bg-gray-700/50"
                >
                  <div>
                    <h2
                      id={`exam-${result.id}`}
                      className="text-lg font-semibold text-gray-800 sm:text-xl dark:text-white"
                    >
                      Examen du {result.date.toLocaleDateString("fr-FR")} à{" "}
                      {result.date.toLocaleTimeString("fr-FR")}
                    </h2>
                    <p className="text-sm text-gray-600 sm:text-base dark:text-gray-400">
                      {result.totalQuestions} questions ·{" "}
                      {formatTimerLabel(result.secondsPerQuestion)}
                    </p>
                  </div>
                  <div className="flex gap-4 items-center">
                    <div className="text-right">
                      <p
                        className={`text-2xl font-bold sm:text-3xl ${
                          isPassed ? "text-green-700 dark:text-green-400" : "text-red-700 dark:text-red-400"
                        }`}
                      >
                        {result.score} / {result.totalQuestions}
                      </p>
                      <p className="text-sm text-gray-600 sm:text-base dark:text-gray-400">
                        {percentage}% — {isPassed ? "réussi" : "non réussi"}
                      </p>
                    </div>
                    <svg
                      className={`w-6 h-6 text-gray-400 transform transition-transform motion-reduce:transform-none ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </div>
                </button>

                {isExpanded && (
                  <div
                    id={`exam-${result.id}-details`}
                    className="p-4 border-t border-gray-200 space-y-4 sm:p-6 dark:border-gray-700"
                  >
                    {result.questionIds.map((questionId, index) => {
                      const question = questionById.get(questionId);
                      if (!question) return null;

                      return (
                        <div
                          key={questionId}
                          className="flex flex-col items-start gap-2"
                        >
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-gray-500 text-sm font-semibold text-white">
                            {index + 1}
                          </span>
                          <QuestionCard
                            question={question}
                            userAnswer={result.userAnswers[questionId]}
                            showResult
                          />
                        </div>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => removeExam(result.id)}
                      className="btn-secondary"
                    >
                      Supprimer cet examen
                    </button>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {wantsToClear && (
        <ConfirmDialog
          title="Effacer tout l’historique ?"
          message="Les résultats de tous vos examens seront supprimés de cet appareil."
          confirmLabel="Tout effacer"
          onConfirm={clearHistory}
          onCancel={() => setWantsToClear(false)}
        />
      )}
    </div>
  );
}
```

- [x] **Step 2: vérifier**

Run: `npm test` — Attendu : `Test Files 5 passed (5)`, `Tests 44 passed (44)`.

Run: `npm run lint` — Attendu : `✔ No ESLint warnings or errors`.

- [x] **Step 3: commit**

```bash
git add src/app/historique/page.tsx
git commit -m "feat: historique avec relecture complète et suppression"
```

---

### Vérification finale du plan

- [x] `npm run build` est toujours en échec sur `src/app/revision/page.tsx` (fonctions de stockage renommées, corrigées au plan 04). Les autres fichiers ne doivent plus remonter d'erreur de type.

Vérifications dans le navigateur, après `npm run dev` :

- [x] **Chrono par défaut** : Examen → « Commencer l'examen ». La barre affiche 15 s dès la première question. Sans répondre, la question suivante arrive au bout de 15 secondes, et une seule fois.
- [x] **60 s** : recommencer, choisir « 60 s ». Le décompte part de 60.
- [x] **Sans chrono** : recommencer, choisir « Sans chrono ». Aucune barre ; la question ne change pas d'elle-même.
- [x] **Pause** : pendant un examen chronométré, passer sur un autre onglet puis revenir : « Examen en pause » s'affiche ; le décompte reprend au temps restant.
- [x] **Abandon** : « Quitter l'examen » → confirmation → « Quitter » ramène à l'accueil ; « Annuler » reprend l'examen.
- [x] **Résumé** : terminer un examen (5 questions suffisent). Le score, le pourcentage, la mention réussi ou non, la durée par question, puis chaque question avec ses images et le libellé « Bonne réponse ».
- [x] **Historique** : la ligne de l'examen indique « 5 questions · 15 s par question » (ou « Sans chrono ») ; la déplier montre les questions complètes ; « Supprimer cet examen » et « Tout effacer » fonctionnent.
