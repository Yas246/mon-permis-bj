import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Vitest n'expose pas de hooks globaux : sans ce nettoyage, les composants d'un test
// resteraient montés (avec leurs chronomètres) pendant les tests suivants.
afterEach(() => {
  cleanup();
});
