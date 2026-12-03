"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import questions from "../../../questions_reponses.json";
import LoadingSpinner from "../../components/LoadingSpinner";
import QuestionCard from "../../components/QuestionCard";
import { Question } from "../../types/Question";
import { isAnswerCorrect } from "../../utils/answers";
import {
  getAutoPlay,
  getRevisionAnswers,
  getRevisionQuestionId,
  saveAutoPlay,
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
  // Selon la résolution des types de Next, le hook est typé « peut être null ».
  const urlQuestionParam = searchParams?.get("question") ?? null;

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
  const [autoPlay, setAutoPlay] = useState(getAutoPlay);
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

  const handleAutoPlayChange = (enabled: boolean) => {
    setAutoPlay(enabled);
    saveAutoPlay(enabled);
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
    <div className="mx-auto my-auto max-w-3xl">
      <header className="relative z-10 flex flex-col gap-3 justify-between items-start mb-6 sm:flex-row sm:items-center">
        <div className="flex flex-col gap-3 items-start sm:flex-row sm:items-center sm:gap-6">
          <h1 className="page-title mb-0">Mode Révision</h1>

          <div className="flex flex-row flex-wrap gap-x-4 gap-y-2 items-center">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <span
                id="training-mode-label"
                className="text-sm font-medium whitespace-nowrap"
                style={{ color: "var(--ink)" }}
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
                className="switch-track relative w-11 h-6 rounded-full transition-colors"
              >
                <i
                  className="absolute top-0.5 left-0.5 block h-5 w-5 rounded-full bg-[var(--accent-ink)] transition-transform"
                  style={{ boxShadow: "0 1px 2px color-mix(in srgb, var(--ink) 30%, transparent)" }}
                />
              </span>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer">
              <span
                id="autoplay-label"
                className="text-sm font-medium whitespace-nowrap"
                style={{ color: "var(--ink)" }}
              >
                Lecture auto
              </span>
              <input
                type="checkbox"
                role="switch"
                aria-labelledby="autoplay-label"
                checked={autoPlay}
                onChange={(event) => handleAutoPlayChange(event.target.checked)}
                className="peer sr-only"
                title="Lit chaque question à voix haute automatiquement"
              />
              <span
                aria-hidden="true"
                className="switch-track relative w-11 h-6 rounded-full transition-colors"
              >
                <i
                  className="absolute top-0.5 left-0.5 block h-5 w-5 rounded-full bg-[var(--accent-ink)] transition-transform"
                  style={{ boxShadow: "0 1px 2px color-mix(in srgb, var(--ink) 30%, transparent)" }}
                />
              </span>
            </label>
            {showTooltip && (
              <p
                role="status"
                className="absolute left-0 top-full z-20 mt-2 px-3 py-2 text-sm text-white whitespace-nowrap rounded-lg shadow-lg animate-fade-in"
                style={{ background: "var(--outremer)" }}
              >
                Masquez les réponses pour vous entraîner !
              </p>
            )}
          </div>
        </div>

        <p
          className="text-sm text-[var(--ink-soft)] sm:text-base"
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
              ? "text-[var(--ok)]"
              : "text-[var(--ko)]"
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
        audioSrc={`/audios/q${currentQuestion.id}.mp3`}
        autoPlay={autoPlay}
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
