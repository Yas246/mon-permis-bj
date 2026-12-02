import { ExamResult } from "../types/ExamResult";
import { SECONDS_PER_QUESTION } from "./exam";

const REVISION_QUESTION_KEY = "revision_question_id";
const REVISION_ANSWERS_KEY = "revision_answers";
/** Interrupteur global de la lecture automatique des questions. */
const AUTOPLAY_KEY = "audio_autoplay";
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

/** Lecture automatique des questions : activée par défaut. */
export function getAutoPlay(): boolean {
  const value = readJSON<boolean>(AUTOPLAY_KEY);
  return value === null ? true : value === true;
}

export function saveAutoPlay(enabled: boolean): boolean {
  return writeJSON(AUTOPLAY_KEY, enabled);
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
