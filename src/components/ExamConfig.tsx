"use client";

import { useState } from "react";
import questions from "../../questions_reponses.json";
import {
  ExamSettings,
  SECONDS_PER_QUESTION,
  TIMER_OPTIONS,
} from "../utils/exam";

interface ExamConfigProps {
  onStart: (settings: ExamSettings) => void;
}

const MIN_QUESTIONS = 5;
const DEFAULT_QUESTIONS = 20;
const QUESTION_PRESETS = [10, 20, 40];

/** Choix de chrono proposés : les durées, puis « sans chrono ». */
const TIMER_CHOICES: { value: number | null; label: string }[] = [
  ...TIMER_OPTIONS.map((seconds) => ({ value: seconds, label: `${seconds} s` })),
  { value: null, label: "Sans chrono" },
];

export default function ExamConfig({ onStart }: ExamConfigProps) {
  const maxQuestions = questions.length;
  const [numberOfQuestions, setNumberOfQuestions] = useState(DEFAULT_QUESTIONS);
  const [secondsPerQuestion, setSecondsPerQuestion] = useState<number | null>(
    SECONDS_PER_QUESTION
  );

  return (
    <div className="card mx-auto max-w-md">
      <h2 className="mb-6 text-2xl font-bold text-[var(--ink)]">
        Configuration de l&apos;examen
      </h2>

      <label
        htmlFor="exam-length"
        className="block mb-2 text-[var(--ink)]"
      >
        Nombre de questions :
      </label>
      <div className="flex items-center gap-4 mb-3">
        <input
          id="exam-length"
          type="range"
          min={MIN_QUESTIONS}
          max={maxQuestions}
          value={numberOfQuestions}
          onChange={(event) => setNumberOfQuestions(Number(event.target.value))}
          className="slider flex-1"
          style={{ "--fill": `${((numberOfQuestions - MIN_QUESTIONS) / (maxQuestions - MIN_QUESTIONS)) * 100}%` } as React.CSSProperties}
        />
        <output className="w-12 text-center tabular text-lg font-bold" style={{ color: "var(--accent)" }}>
          {numberOfQuestions}
        </output>
      </div>
      <div className="flex flex-wrap gap-2 mb-6">
        {QUESTION_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => setNumberOfQuestions(preset)}
            aria-pressed={numberOfQuestions === preset}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              numberOfQuestions === preset
                ? "bg-[var(--accent)] text-white"
                : "bg-[color-mix(in_srgb,var(--ink)_7%,transparent)] text-[var(--ink)] hover:bg-[color-mix(in_srgb,var(--ink)_12%,transparent)]"
            }`}
          >
            {preset} questions
          </button>
        ))}
      </div>

      <fieldset className="mb-6">
        <legend className="mb-2 text-[var(--ink)]">
          Temps par question :
        </legend>
        <div className="flex flex-wrap gap-2">
          {TIMER_CHOICES.map((choice) => (
            <label
              key={choice.label}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--outremer)] has-[:focus-visible]:ring-offset-2 ${
                secondsPerQuestion === choice.value
                  ? "bg-[var(--accent)] text-white"
                  : "bg-[color-mix(in_srgb,var(--ink)_7%,transparent)] text-[var(--ink)] hover:bg-[color-mix(in_srgb,var(--ink)_12%,transparent)]"
              }`}
            >
              <input
                type="radio"
                name="exam-timer"
                value={choice.value ?? "none"}
                checked={secondsPerQuestion === choice.value}
                onChange={() => setSecondsPerQuestion(choice.value)}
                className="sr-only"
              />
              {choice.label}
            </label>
          ))}
        </div>
      </fieldset>

      <p className="mb-6 text-[var(--ink-soft)]">
        1 point par bonne réponse. Score final sur {numberOfQuestions} points.
        {secondsPerQuestion === null
          ? " Sans limite de temps."
          : ` ${secondsPerQuestion} secondes par question.`}
      </p>

      <button
        type="button"
        onClick={() => onStart({ numberOfQuestions, secondsPerQuestion })}
        className="btn-primary w-full py-3 text-base"
      >
        Commencer l&apos;examen
      </button>
    </div>
  );
}
