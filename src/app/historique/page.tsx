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
