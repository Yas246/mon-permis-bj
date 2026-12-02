import { describe, expect, it } from "vitest";
import { formatTimerLabel, isExamPassed, SECONDS_PER_QUESTION } from "./exam";

describe("isExamPassed", () => {
  it("réussit à partir de 70 % de bonnes réponses", () => {
    expect(isExamPassed(14, 20)).toBe(true);
    expect(isExamPassed(13, 20)).toBe(false);
  });

  it("réussit à exactement 70 %, quelle que soit la taille de l’examen", () => {
    expect(isExamPassed(28, 40)).toBe(true);
    expect(isExamPassed(27, 40)).toBe(false);
    expect(isExamPassed(49, 70)).toBe(true);
  });

  it("échoue sans question", () => {
    expect(isExamPassed(0, 0)).toBe(false);
  });
});

describe("SECONDS_PER_QUESTION", () => {
  it("est de 15 secondes pour toute question, la première comprise", () => {
    expect(SECONDS_PER_QUESTION).toBe(15);
  });
});

describe("formatTimerLabel", () => {
  it("décrit la durée choisie", () => {
    expect(formatTimerLabel(30)).toBe("30 s par question");
  });

  it("signale un examen sans chrono", () => {
    expect(formatTimerLabel(null)).toBe("Sans chrono");
  });
});
