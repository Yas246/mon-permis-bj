import { describe, expect, it } from "vitest";
import { getLetter, isAnswerCorrect, pickRandomQuestions, shuffle } from "./answers";
import { Question } from "../types/Question";

const question = (id: number): Question => ({
  id,
  question: `Énoncé de la question ${id} ?`,
  choices: [],
  answer: ["a"],
});

describe("isAnswerCorrect", () => {
  it("accepte les bonnes réponses dans n'importe quel ordre", () => {
    expect(isAnswerCorrect(["d", "b"], ["b", "d"])).toBe(true);
  });

  it("refuse une réponse incomplète", () => {
    expect(isAnswerCorrect(["b"], ["b", "d"])).toBe(false);
  });

  it("refuse une réponse en trop", () => {
    expect(isAnswerCorrect(["b", "c", "d"], ["b", "d"])).toBe(false);
  });

  it("refuse une mauvaise réponse", () => {
    expect(isAnswerCorrect(["a"], ["b"])).toBe(false);
  });

  it("refuse une absence de réponse", () => {
    expect(isAnswerCorrect([], ["a"])).toBe(false);
  });

  it("ne modifie pas les tableaux reçus", () => {
    const userAnswer = ["b", "a"];
    const correctAnswer = ["b", "a"];

    isAnswerCorrect(userAnswer, correctAnswer);

    expect(userAnswer).toEqual(["b", "a"]);
    expect(correctAnswer).toEqual(["b", "a"]);
  });
});

describe("shuffle", () => {
  it("conserve tous les éléments, sans modifier la liste d'origine", () => {
    const items = [1, 2, 3, 4, 5];

    const shuffled = shuffle(items);

    expect([...shuffled].sort((a, b) => a - b)).toEqual(items);
    expect(items).toEqual([1, 2, 3, 4, 5]);
  });

  it("donne le même résultat pour une même suite de tirages", () => {
    const items = [1, 2, 3, 4, 5, 6];
    const draws = [0.1, 0.9, 0.5, 0.3, 0.7];
    let callCount = 0;
    const random = () => draws[callCount++ % draws.length];

    const first = shuffle(items, random);
    callCount = 0;

    expect(shuffle(items, random)).toEqual(first);
  });
});

describe("pickRandomQuestions", () => {
  const questions = Array.from({ length: 10 }, (_, index) => question(index + 1));

  it("tire le nombre demandé de questions distinctes", () => {
    const picked = pickRandomQuestions(questions, 4);

    expect(picked).toHaveLength(4);
    expect(new Set(picked.map((item) => item.id)).size).toBe(4);
  });

  it("tire au plus autant de questions qu'il y en a", () => {
    expect(pickRandomQuestions(questions, 50)).toHaveLength(10);
  });
});

describe("getLetter", () => {
  it("convertit un numéro de choix en lettre", () => {
    expect(getLetter(0)).toBe("a");
    expect(getLetter(4)).toBe("e");
  });
});
