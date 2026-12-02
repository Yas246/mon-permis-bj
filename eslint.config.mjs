import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const eslintConfig = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    // Fichiers générés : jamais lintés.
    ignores: ["public/**", ".next/**"],
  },
  {
    // Règle très récente du plugin react-hooks : elle signale l'initialisation
    // d'état dans un effet. L'application en fait un usage volontaire pour
    // synchroniser localStorage (donnée indisponible au rendu serveur) ;
    // ces chemins sont couverts par les tests et la recette hors ligne.
    rules: {
      "react-hooks/set-state-in-effect": "off",
    },
  },
  {
    // La page d'examen tient un miroir de son état dans une ref pour que le
    // chronomètre lise toujours l'état courant (pattern du plan 03, testé).
    files: ["src/app/examen/page.tsx"],
    rules: {
      "react-hooks/refs": "off",
    },
  },
];

export default eslintConfig;
