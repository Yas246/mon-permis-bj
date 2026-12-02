import Image from "next/image";
import type { CSSProperties } from "react";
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
  /** Lecture automatique de l'audio à l'affichage de la question. */
  autoPlay?: boolean;
}

/** Seuil d'affichage : le chronomètre passe en alerte. */
const URGENCY_SECONDS = 5;

/** Teinte de fond d'un choix : la feuille teintée par l'encre de l'état. */
function tint(ink: string): CSSProperties {
  return {
    borderColor: `var(${ink})`,
    background: `color-mix(in srgb, var(${ink}) 10%, var(--leaf))`,
  };
}

/** Les encres des intercalaires, dans l'ordre du cycle par tranche de pages. */
const TAB_INKS = ["--outremer", "--foret", "--grenat", "--brule"];

export default function QuestionCard({
  question,
  userAnswer = [],
  onAnswer,
  showResult = false,
  timer,
  audioSrc,
  autoPlay = false,
}: QuestionCardProps) {
  const isInteractive = Boolean(onAnswer) && !showResult;
  const isUrgent = timer !== undefined && timer.timeLeft <= URGENCY_SECONDS;
  // L'encre de l'intercalaire : cyclée par tranche de 10 pages du manuel.
  const pageIndex = Math.floor(((question.page ?? 1) - 1) / 10) % 4;
  const tabInk = TAB_INKS[pageIndex];
  const tabInkStyle: CSSProperties = { background: `var(${tabInk})` };

  const handleChoiceClick = (letter: string) => {
    if (!onAnswer || showResult) return;
    onAnswer(
      userAnswer.includes(letter)
        ? userAnswer.filter((answer) => answer !== letter)
        : [...userAnswer, letter]
    );
  };

  return (
    <article className="leaf animate-fade-up relative pt-8 sm:pt-9">
      {/* L'intercalaire : la vraie page du manuel officiel. */}
      <span
        aria-hidden="true"
        className="absolute top-0 right-5 sm:right-7 h-7 px-3 flex items-center text-[11px] font-bold tracking-wide text-white rounded-b-md"
        style={tabInkStyle}
      >
        Manuel · p. {question.page}
      </span>
      {timer && (
        <div className="mb-4 px-4 sm:px-6">
          <div className="flex justify-between items-center mb-1 text-sm">
            <span style={{ color: "var(--ink-soft)" }}>Temps restant</span>
            <span
              role="timer"
              aria-live="off"
              className="tabular"
              style={{ fontWeight: 700, color: isUrgent ? "var(--ko)" : "var(--ink)" }}
            >
              {timer.timeLeft}s
            </span>
          </div>
          <div className="h-1.5 rounded-full" style={{ background: "var(--leaf-edge)" }} aria-hidden="true">
            <div
              className="h-full rounded-full transition-[width] duration-200 ease-linear"
              style={{ width: `${(timer.timeLeft / timer.timeTotal) * 100}%`, background: isUrgent ? "var(--ko)" : "var(--outremer)" }}
            />
          </div>
      </div>
      )}

      {question.contextImages && question.contextImages.length > 0 && (
        <div className="mb-4 px-4 sm:px-6 flex flex-wrap justify-center gap-3">
          {question.contextImages.map((image, index) => (
            <Image
              key={index}
              src={image}
              alt={`Illustration de la question ${question.id}`}
              width={250}
              height={250}
              className="h-auto max-h-64 w-auto max-w-full rounded bg-white object-contain shadow-sm"
            />
          ))}
        </div>
      )}

      <div className="mb-4 flex items-start justify-between gap-3 px-4 sm:px-6 sm:mb-6">
        <h2 className="font-manuel text-lg sm:text-xl font-semibold leading-snug" style={{ color: "var(--ink)" }}>
          {question.question}
        </h2>
        {audioSrc && <AudioPlayer src={audioSrc} autoPlay={autoPlay} />}
      </div>

      <ul className="px-4 sm:px-6 pb-4 sm:pb-6 flex flex-col gap-2.5 sm:gap-3">
        {question.choices.map((choice, index) => {
          const letter = getLetter(index);
          const isSelected = userAnswer.includes(letter);
          const isCorrect = showResult && question.answer.includes(letter);
          const isMissed = showResult && isSelected && !isCorrect;

          const stateStyle: CSSProperties = isCorrect
            ? tint("--foret")
            : isMissed
              ? tint("--grenat")
              : isSelected
                ? tint("--outremer")
                : {};

          const badgeStyle: CSSProperties = isCorrect
            ? { background: "var(--foret)", color: "#ffffff", borderColor: "var(--foret)" }
            : isMissed
              ? { background: "var(--grenat)", color: "#ffffff", borderColor: "var(--grenat)" }
              : isSelected
                ? { background: "var(--outremer)", color: "#ffffff", borderColor: "var(--outremer)" }
                : { color: "var(--ink-soft)" };

          return (
            <li key={index}>
              <button
                type="button"
                onClick={() => handleChoiceClick(letter)}
                disabled={!isInteractive}
                aria-pressed={isInteractive ? isSelected : undefined}
                className="flex w-full items-center gap-3 rounded-md border p-3 text-left transition-colors sm:p-4"
                style={{
                  borderColor: "var(--leaf-edge)",
                  background: "transparent",
                  ...stateStyle,
                }}
              >
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm border text-sm font-bold"
                  style={badgeStyle}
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
                      className="h-auto max-h-32 w-auto max-w-full rounded object-contain"
                    />
                  </span>
                ) : (
                  <span className="flex-1 text-sm sm:text-base" style={{ color: "var(--ink)" }}>
                    {choice.content}
                  </span>
                )}
                {isCorrect && (
                  <span className="stamp stamp-ok animate-stamp ml-auto shrink-0">Bonne réponse</span>
                )}
                {isMissed && (
                  <span className="stamp stamp-ko animate-stamp ml-auto shrink-0">Votre réponse</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </article>
  );
}
