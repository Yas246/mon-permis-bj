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
