import { Question } from "../types/Question";

/** Lettre d'un choix : 0 -> "a", 1 -> "b"... */
export function getLetter(choiceIndex: number): string {
  return String.fromCharCode(97 + choiceIndex);
}

/** Vrai si l'utilisateur a coché exactement les bonnes réponses, l'ordre près. */
export function isAnswerCorrect(
  userAnswer: readonly string[],
  correctAnswer: readonly string[]
): boolean {
  if (userAnswer.length !== correctAnswer.length) return false;

  const sortedUser = [...userAnswer].sort();
  const sortedCorrect = [...correctAnswer].sort();
  return sortedUser.every((letter, index) => letter === sortedCorrect[index]);
}

/** Mélange de Fisher–Yates : toutes les permutations ont la même probabilité. */
export function shuffle<T>(
  items: readonly T[],
  random: () => number = Math.random
): T[] {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/** Tire au sort `count` questions distinctes. */
export function pickRandomQuestions(
  questions: readonly Question[],
  count: number,
  random: () => number = Math.random
): Question[] {
  return shuffle(questions, random).slice(0, count);
}
