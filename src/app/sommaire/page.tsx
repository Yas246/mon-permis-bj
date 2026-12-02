"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import questions from "../../../questions_reponses.json";

/** Nombre de pages du manuel regroupées derrière un même intercalaire. */
const PAGES_PER_TAB = 10;

/** Les encres des intercalaires, dans l'ordre du cycle. */
const INKS = ["--outremer", "--foret", "--grenat", "--brule"];

interface PageRange {
  label: string;
  from: number;
  to: number;
}

export default function Sommaire() {
  const [search, setSearch] = useState("");
  const [rangeIndex, setRangeIndex] = useState<number | null>(null);

  // Les tranches de pages existent réellement dans les données (question.page).
  const ranges: PageRange[] = useMemo(() => {
    const pages = questions.map((q) => q.page ?? 0);
    const maxPage = Math.max(...pages, 1);
    const tabs: PageRange[] = [];
    for (let from = 1; from <= maxPage; from += PAGES_PER_TAB) {
      const to = Math.min(from + PAGES_PER_TAB - 1, maxPage);
      const count = pages.filter((p) => p >= from && p <= to).length;
      if (count > 0) tabs.push({ label: `p. ${from}–${to}`, from, to });
    }
    return tabs;
  }, []);

  const filtered = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    return questions.filter((question) => {
      if (rangeIndex !== null) {
        const range = ranges[rangeIndex];
        if ((question.page ?? 0) < range.from || (question.page ?? 0) > range.to) return false;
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
  }, [search, rangeIndex, ranges]);

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="page-title">Sommaire des questions</h1>

      {/* La table des matières : un intercalaire par tranche de pages du manuel. */}
      <div className="mb-5 flex flex-wrap gap-1.5" role="tablist" aria-label="Sections du manuel">
        <button
          type="button"
          role="tab"
          aria-selected={rangeIndex === null}
          onClick={() => setRangeIndex(null)}
          className="tab"
          style={{
            background: rangeIndex === null ? "var(--outremer)" : "transparent",
            color: rangeIndex === null ? "#ffffff" : "var(--ink-soft)",
            boxShadow: rangeIndex === null ? "none" : "inset 0 0 0 1px var(--leaf-edge)",
            borderRadius: "6px",
          }}
        >
          Tout
        </button>
        {ranges.map((range, index) => (
          <button
            key={range.label}
            type="button"
            role="tab"
            aria-selected={rangeIndex === index}
            onClick={() => setRangeIndex(index)}
            className="tab"
            style={{
              background: rangeIndex === index ? `var(${INKS[index % 4]})` : "transparent",
              color: rangeIndex === index ? "#ffffff" : "var(--ink-soft)",
              boxShadow: rangeIndex === index ? "none" : "inset 0 0 0 1px var(--leaf-edge)",
              borderRadius: "6px",
            }}
          >
            {range.label}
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
        {filtered.length} question{filtered.length > 1 ? "s" : ""} sur {questions.length}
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
                <span className="tabular text-sm font-bold shrink-0" style={{ color: "var(--outremer)" }}>
                  {question.id}.
                </span>
                <span className="flex-1 min-w-0 text-sm sm:text-base leading-snug" style={{ color: "var(--ink)" }}>
                  {question.question}
                </span>
                <span className="tabular text-xs shrink-0 self-center" style={{ color: "var(--ink-soft)" }}>
                  p. {question.page}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
