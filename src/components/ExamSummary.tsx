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
