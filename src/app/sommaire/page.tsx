"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import questions from "../../../questions_reponses.json";
import { categoryOf, CATEGORIES } from "../../utils/categories";
import { Question } from "../../types/Question";

const typedQuestions = questions as Question[];

export default function Sommaire() {
  const [search, setSearch] = useState("");
  const [categoryIndex, setCategoryIndex] = useState<number | null>(null);

  const counts = useMemo(() => {
    const result = new Map<string, number>();
    for (const question of typedQuestions) {
      const category = categoryOf(question);
      result.set(category.name, (result.get(category.name) ?? 0) + 1);
    }
    return result;
  }, []);

  const filtered = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    return typedQuestions.filter((question) => {
      if (categoryIndex !== null && categoryOf(question).name !== CATEGORIES[categoryIndex].name) {
        return false;
      }
      if (!normalized) return true;
      return (
        question.question.toLowerCase().includes(normalized) ||
        String(question.id) === normalized ||
        question.choices.some((choice) =>
          (choice.content ?? "").toLowerCase().includes(normalized)
        )
      );
    });
  }, [search, categoryIndex]);

  return (
    <div className="mx-auto my-auto max-w-4xl">
      <h1 className="page-title">Sommaire des questions</h1>

      {/* La table des matières : un intercalaire par catégorie de questions. */}
      <div className="mb-5 flex flex-wrap gap-1.5" role="tablist" aria-label="Catégories de questions">
        <button
          type="button"
          role="tab"
          aria-selected={categoryIndex === null}
          onClick={() => setCategoryIndex(null)}
          className="tab"
          style={{
            background: categoryIndex === null ? "var(--outremer)" : "transparent",
            color: categoryIndex === null ? "#ffffff" : "var(--ink-soft)",
            boxShadow: categoryIndex === null ? "none" : "inset 0 0 0 1px var(--leaf-edge)",
            borderRadius: "6px",
          }}
        >
          Tout
        </button>
        {CATEGORIES.filter((category) => category.name !== "Divers").map((category) => (
          <button
            key={category.name}
            type="button"
            role="tab"
            aria-selected={categoryIndex === CATEGORIES.indexOf(category)}
            onClick={() => setCategoryIndex(CATEGORIES.indexOf(category))}
            className="tab"
            style={{
              background: categoryIndex === CATEGORIES.indexOf(category) ? `var(${category.ink})` : "transparent",
              color: categoryIndex === CATEGORIES.indexOf(category) ? "#ffffff" : "var(--ink-soft)",
              boxShadow: categoryIndex === CATEGORIES.indexOf(category) ? "none" : "inset 0 0 0 1px var(--leaf-edge)",
              borderRadius: "6px",
            }}
          >
            {category.short} ({counts.get(category.name) ?? 0})
          </button>
        ))}
      </div>

      {/* La recherche : une ligne du registre, posée sur une feuille. */}
      <input
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Rechercher dans les questions et les réponses…"
        aria-label="Rechercher une question"
        className="mb-3 w-full px-4 py-3 text-base rounded-md outline-none"
        style={{
          background: "var(--leaf)",
          border: "1px solid var(--leaf-edge)",
          color: "var(--ink)",
        }}
      />

      <p className="mb-4 text-sm" style={{ color: "var(--ink-soft)" }} aria-live="polite">
        {filtered.length} question{filtered.length > 1 ? "s" : ""} sur {typedQuestions.length}
      </p>

      {filtered.length === 0 ? (
        <p style={{ color: "var(--ink-soft)" }}>
          Aucune question ne correspond à « {search.trim()} ».
        </p>
      ) : (
        <ol className="leaf px-4 sm:px-6 py-4 flex flex-col">
          {filtered.map((question, index) => (
            <li key={question.id}>
              <Link
                href={`/revision?question=${question.id}`}
                prefetch={false}
                className="group flex items-baseline gap-2 py-2.5"
                style={{
                  borderBottom: index < filtered.length - 1 ? "1px solid var(--leaf-edge)" : "none",
                }}
              >
                <span className="tabular text-sm font-bold shrink-0" style={{ color: `var(${categoryOf(question).ink})` }}>
                  {question.id}.
                </span>
                <span className="flex-1 min-w-0 text-sm sm:text-base leading-snug" style={{ color: "var(--ink)" }}>
                  {question.question}
                </span>
                <span
                  className="shrink-0 self-center stamp"
                  style={{ color: `var(${categoryOf(question).ink})`, boxShadow: `inset 0 0 0 1.5px var(${categoryOf(question).ink})` }}
                >
                  {categoryOf(question).short}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
