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
