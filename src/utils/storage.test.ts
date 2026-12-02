import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import questions from "../../questions_reponses.json";
import { ExamResult } from "../types/ExamResult";
import {
  clearExamHistory,
  deleteExamResult,
  getExamHistory,
  getRevisionAnswers,
  getRevisionQuestionId,
  MAX_EXAM_HISTORY,
  saveExamResult,
  saveRevisionAnswers,
  saveRevisionQuestionId,
  takeLegacyRevisionIndex,
} from "./storage";

// Chaque test repart d'un stockage vide.
beforeEach(() => {
  window.localStorage.clear();
});

const exam = (id: number, questionIds = [1, 2]): ExamResult => ({
  id,
  date: new Date(`2026-01-0${(id % 9) + 1}T12:00:00Z`),
  score: 1,
  totalQuestions: questionIds.length,
  secondsPerQuestion: 15,
  questionIds,
  userAnswers: { [questionIds[0]]: ["a"], [questionIds[1]]: ["b"] },
});

describe("progression de la révision", () => {
  it("enregistre et retrouve l'identifiant de la question courante", () => {
    expect(saveRevisionQuestionId(432)).toBe(true);
    expect(getRevisionQuestionId()).toBe(432);
  });

  it("renvoie null sans préférence enregistrée", () => {
    expect(getRevisionQuestionId()).toBeNull();
  });

  it("ignore une valeur illisible", () => {
    window.localStorage.setItem("revision_question_id", "{cps");
    expect(getRevisionQuestionId()).toBeNull();
  });

  it("lit une seule fois l'ancienne progression puis la supprime", () => {
    window.localStorage.setItem("revision_progress", "17");

    expect(takeLegacyRevisionIndex()).toBe(17);
    expect(takeLegacyRevisionIndex()).toBeNull();
    expect(window.localStorage.getItem("revision_progress")).toBeNull();
  });

  it("enregistre et retrouve les réponses données", () => {
    expect(saveRevisionAnswers({ 12: ["a", "c"], 18: ["b"] })).toBe(true);
    expect(getRevisionAnswers()).toEqual({ 12: ["a", "c"], 18: ["b"] });
  });

  it("écarte les réponses mal formées", () => {
    window.localStorage.setItem(
      "revision_answers",
      JSON.stringify({ 12: ["a"], 18: "b", 25: [1, null] })
    );
    expect(getRevisionAnswers()).toEqual({ 12: ["a"] });
  });
});

describe("historique des examens", () => {
  const dateOf20260101 = new Date("2026-01-01T12:00:00Z");

  it("place le plus récent examen en premier", () => {
    saveExamResult(exam(1));
    saveExamResult(exam(2));

    expect(getExamHistory().map((result) => result.id)).toEqual([2, 1]);
  });

  it("conserve de vraies dates", () => {
    saveExamResult(exam(9)); // date 2026-01-01

    expect(getExamHistory()[0].date).toEqual(dateOf20260101);
  });

  it("limite la taille de l'historique", () => {
    for (let id = 1; id <= MAX_EXAM_HISTORY + 10; id++) {
      saveExamResult(exam(id));
    }

    const history = getExamHistory();
    expect(history).toHaveLength(MAX_EXAM_HISTORY);
    expect(history[0].id).toBe(MAX_EXAM_HISTORY + 10);
  });

  it("supprime un examen", () => {
    saveExamResult(exam(1));
    saveExamResult(exam(2));

    expect(deleteExamResult(1)).toBe(true);
    expect(getExamHistory().map((result) => result.id)).toEqual([2]);

    expect(deleteExamResult(2)).toBe(true);
    expect(getExamHistory()).toEqual([]);
  });

  it("efface tout l'historique", () => {
    saveExamResult(exam(1));
    expect(clearExamHistory()).toBe(true);
    expect(getExamHistory()).toEqual([]);
  });

  it("ignore les éléments illisibles", () => {
    window.localStorage.setItem(
      "exam_history",
      JSON.stringify([{ score: "beaucoup" }, null, exam(3)])
    );
    expect(getExamHistory().map((result) => result.id)).toEqual([3]);
  });

  it("relit les examens enregistrés par l'ancienne version (textes au lieu d'identifiants)", () => {
    const [first, second] = questions;
    window.localStorage.setItem(
      "exam_history",
      JSON.stringify([
        {
          date: "2026-01-01T12:00:00Z",
          score: 1,
          totalQuestions: 2,
          questions: [
            { question: first.question, userAnswer: ["a"], correctAnswer: first.answer, isCorrect: false },
            { question: second.question, userAnswer: second.answer, correctAnswer: second.answer, isCorrect: true },
          ],
        },
      ])
    );
    const byText = new Map(questions.map((question) => [question.question, question.id]));

    const history = getExamHistory((text) => byText.get(text));

    expect(history).toHaveLength(1);
    expect(history[0].questionIds).toEqual([first.id, second.id]);
    expect(history[0].secondsPerQuestion).toBe(15);
    expect(history[0].userAnswers).toEqual({ [first.id]: ["a"], [second.id]: second.answer });
  });

  it("n'échoue pas quand le stockage refuse d'écrire", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });

    expect(saveExamResult(exam(1))).toBe(false);

    setItem.mockRestore();
  });
});
