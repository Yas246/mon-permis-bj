import { describe, expect, it } from "vitest";
import { validateQuestions } from "./validate-questions.mjs";

const question = (overrides = {}) => ({
  id: 1,
  question: "Énoncé de la question ?",
  choices: [
    { type: "text", content: "Premier choix", image: null },
    { type: "text", content: "Deuxième choix", image: null },
  ],
  answer: ["a"],
  contextImages: [],
  ...overrides,
});

describe("validateQuestions", () => {
  it("accepte une question bien formée", () => {
    expect(validateQuestions([question()])).toEqual({ errors: [], warnings: [] });
  });

  it("signale une bonne réponse qui ne correspond à aucun choix", () => {
    const { errors } = validateQuestions([question({ answer: ["e"] })]);
    expect(errors[0]).toContain("ne correspond à aucun choix (a à b)");
  });

  it("signale un choix vide", () => {
    const { errors } = validateQuestions([
      question({ choices: [{ type: "text", content: "  ", image: null }, { type: "text", content: "b", image: null }] }),
    ]);
    expect(errors[0]).toContain("le choix a est vide");
  });

  it("signale un id en double", () => {
    const { errors } = validateQuestions([question(), question()]);
    expect(errors[0]).toContain("id en double");
  });

  it("signale une image introuvable", () => {
    const { errors } = validateQuestions([
      question({ contextImages: ["/images_extraites/introuvable.png"] }),
    ]);
    expect(errors[0]).toContain("Image introuvable : public/images_extraites/introuvable.png");
  });

  it("signale comme avertissement deux questions identiques", () => {
    const { errors, warnings } = validateQuestions([question(), question({ id: 2 })]);
    expect(errors).toEqual([]);
    expect(warnings[0]).toContain("Question id 2 : identique à la question id 1.");
  });
});
