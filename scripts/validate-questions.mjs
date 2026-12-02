// Vérifie l'intégrité de la liste de questions (questions_reponses.json).
// Lancé automatiquement avant chaque build (voir "prebuild" dans package.json) :
// un build ne peut pas partir en production avec une question cassée.
//
// Usage : npm run validate
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const QUESTION_FILE = path.join(ROOT, "questions_reponses.json");

/**
 * Vérifie une liste de questions.
 * Retourne { errors, warnings } : les erreurs bloquent le build, les avertissements sont
 * seulement affichés.
 */
export function validateQuestions(questions) {
  const errors = [];
  const warnings = [];

  if (!Array.isArray(questions) || questions.length === 0) {
    errors.push("La liste de questions est vide ou n'est pas un tableau.");
    return { errors, warnings };
  }

  const ids = new Set();
  const signatures = new Map();
  const images = new Set();

  questions.forEach((question, index) => {
    const label = `Question id ${question?.id ?? `index ${index}`}`;
    const choices = Array.isArray(question?.choices) ? question.choices : [];
    const answer = Array.isArray(question?.answer) ? question.answer : [];
    const lastLetter = String.fromCharCode(96 + choices.length);

    if (!Number.isInteger(question?.id)) {
      errors.push(`${label} : l'id doit être un nombre entier.`);
    } else if (ids.has(question.id)) {
      errors.push(`${label} : id en double.`);
    } else {
      ids.add(question.id);
    }

    if (typeof question?.question !== "string" || !question.question.trim()) {
      errors.push(`${label} : énoncé manquant.`);
    }

    if (choices.length < 2) {
      errors.push(
        `${label} : au moins 2 choix sont requis (${choices.length} trouvé(s)).`
      );
    }

    choices.forEach((choice, choiceIndex) => {
      const letter = String.fromCharCode(97 + choiceIndex);
      if (choice?.type === "image") {
        if (!choice.image) {
          errors.push(`${label} : le choix ${letter} est de type image sans image.`);
        } else {
          images.add(choice.image);
        }
      } else if (typeof choice?.content !== "string" || !choice.content.trim()) {
        errors.push(`${label} : le choix ${letter} est vide.`);
      }
    });

    if (answer.length === 0) {
      errors.push(`${label} : aucune bonne réponse.`);
    }
    answer.forEach((letter) => {
      const choiceIndex =
        typeof letter === "string" && letter.length === 1
          ? letter.charCodeAt(0) - 97
          : -1;
      if (choiceIndex < 0 || choiceIndex >= choices.length) {
        errors.push(
          `${label} : la bonne réponse « ${letter} » ne correspond à aucun choix (a à ${lastLetter}).`
        );
      }
    });
    if (new Set(answer).size !== answer.length) {
      errors.push(`${label} : bonne réponse en double.`);
    }

    for (const image of question?.contextImages ?? []) images.add(image);

    // Deux questions rigoureusement identiques (énoncé, choix, réponses).
    const signature = JSON.stringify([question?.question, choices, [...answer].sort()]);
    if (signatures.has(signature)) {
      warnings.push(`${label} : identique à la question id ${signatures.get(signature)}.`);
    } else {
      signatures.set(signature, question?.id);
    }
  });

  for (const image of images) {
    if (typeof image !== "string" || !image.startsWith("/")) {
      errors.push(`Image « ${image} » : le chemin doit commencer par /.`);
    } else if (!fs.existsSync(path.join(ROOT, "public", image))) {
      errors.push(`Image introuvable : public${image}`);
    }
  }

  return { errors, warnings };
}

/** Images des dossiers images_* présentes sur le disque mais jamais utilisées. */
function countOrphanImages(questions) {
  const used = new Set();
  for (const question of questions) {
    for (const image of question.contextImages ?? []) used.add(image);
    for (const choice of question.choices ?? []) {
      if (choice.image) used.add(choice.image);
    }
  }
  let orphans = 0;
  for (const dir of ["images_extraites", "images_spe"]) {
    const folder = path.join(ROOT, "public", dir);
    if (!fs.existsSync(folder)) continue;
    for (const file of fs.readdirSync(folder)) {
      if (!used.has(`/${dir}/${file}`)) orphans++;
    }
  }
  return orphans;
}

function main() {
  const questions = JSON.parse(fs.readFileSync(QUESTION_FILE, "utf8"));
  const { errors, warnings } = validateQuestions(questions);

  const orphans = countOrphanImages(questions);
  if (orphans > 0) {
    console.log(`  info : ${orphans} image(s) présentes sur le disque ne sont utilisées par aucune question.`);
  }
  warnings.forEach((warning) => console.warn(`  attention : ${warning}`));

  if (errors.length > 0) {
    errors.forEach((error) => console.error(`  erreur : ${error}`));
    console.error(`\n${errors.length} erreur(s) dans questions_reponses.json.`);
    process.exit(1);
  }

  console.log(`${questions.length} questions valides.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  main();
}
