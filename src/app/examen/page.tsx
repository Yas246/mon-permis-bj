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
import { getAutoPlay, saveExamResult } from "../../utils/storage";

const typedQuestions = questions as Question[];

export default function Exam() {
  const router = useRouter();
  const [isStarted, setIsStarted] = useState(false);
  // L'interrupteur « Lecture auto » de la révision pilote aussi l'examen.
  const [autoPlay] = useState(getAutoPlay);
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
    <div className="mx-auto my-auto max-w-3xl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-[var(--ink)]">
          Mode Examen
        </h1>
        <div className="text-[var(--ink-soft)]">
          Question {currentQuestionIndex + 1} / {examQuestions.length}
        </div>
      </div>

      <QuestionCard
        key={currentQuestion.id}
        question={currentQuestion}
        userAnswer={userAnswers[currentQuestion.id]}
        onAnswer={handleAnswer}
        timer={hasTimer ? { timeLeft, timeTotal } : undefined}
        audioSrc={`/audios/q${currentQuestion.id}.mp3`}
        autoPlay={autoPlay}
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
