import Image from "next/image";
import AudioPlayer from "./AudioPlayer";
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
  /** Audio de la question (révision) : bouton lecture affiché s'il est fourni. */
  audioSrc?: string;
}

/** Seuils d'affichage : le chronomètre passe en rouge. */
const URGENCY_SECONDS = 5;

export default function QuestionCard({
  question,
  userAnswer = [],
  onAnswer,
  showResult = false,
  timer,
  audioSrc,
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

      <div className="mb-4 flex items-start justify-between gap-3 sm:mb-6">
        <h2 className="text-lg sm:text-xl font-semibold text-gray-800 dark:text-white">
          {question.question}
        </h2>
        {audioSrc && <AudioPlayer src={audioSrc} />}
      </div>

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
