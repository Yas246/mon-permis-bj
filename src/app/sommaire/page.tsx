"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import questions from "../../../questions_reponses.json";

export default function Sommaire() {
  const [search, setSearch] = useState("");
  const normalizedSearch = search.trim().toLowerCase();

  // Recherche dans l'énoncé et dans les choix, ou par numéro de question
  // (beaucoup de questions portent sur une image : seuls les choix sont parlants).
  const filteredQuestions = useMemo(() => {
    if (!normalizedSearch) return questions;

    return questions.filter(
      (question) =>
        question.question.toLowerCase().includes(normalizedSearch) ||
        String(question.id) === normalizedSearch ||
        question.choices.some((choice) =>
          (choice.content ?? "").toLowerCase().includes(normalizedSearch)
        )
    );
  }, [normalizedSearch]);

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="page-title text-center sm:text-3xl">Sommaire des questions</h1>

      <input
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Rechercher dans les questions et les réponses…"
        aria-label="Rechercher une question"
        className="mb-4 w-full px-4 py-3 text-base text-gray-800 placeholder-gray-500 bg-white rounded-lg shadow-md outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-white dark:placeholder-gray-400"
      />

      <p
        className="mb-4 text-sm text-gray-600 dark:text-gray-300"
        aria-live="polite"
      >
        {filteredQuestions.length} question{filteredQuestions.length > 1 ? "s" : ""}{" "}
        sur {questions.length}
      </p>

      {filteredQuestions.length === 0 ? (
        <p className="text-gray-600 dark:text-gray-400">
          Aucune question ne correspond à « {search.trim()} ».
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredQuestions.map((question) => (
            <Link
              key={question.id}
              href={`/revision?question=${question.id}`}
              prefetch={false}
              className="card flex items-start gap-3 transition-shadow duration-200 hover:shadow-xl group"
            >
              <span className="inline-flex justify-center items-center w-6 h-6 text-sm font-semibold text-blue-800 bg-blue-100 rounded-full shrink-0 dark:bg-blue-900 dark:text-blue-100">
                {question.id}
              </span>
              <p className="text-sm text-gray-800 transition-colors sm:text-base group-hover:text-blue-600 dark:text-gray-200 dark:group-hover:text-blue-400">
                {question.question}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
