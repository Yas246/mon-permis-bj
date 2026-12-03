"use client";

import { useTheme } from "../context/ThemeContext";

/**
 * Bouton de changement de thème.
 * L'icône et le libellé suivent la classe `dark` de la page (posée avant le
 * premier affichage) : aucun décalage n'est possible pendant le chargement.
 */
export default function ThemeToggle({ showLabel = false }: { showLabel?: boolean }) {
  const { toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Changer de thème clair ou sombre"
      className="flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-[color-mix(in_srgb,var(--ink)_8%,transparent)] md:px-2"
    >
      {/* Lune : proposée en thème clair pour passer au sombre. */}
      <svg
        className="w-5 h-5 text-[var(--ink-soft)] dark:hidden"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"
        />
      </svg>
      {/* Soleil : proposé en thème sombre pour passer au clair. */}
      <svg
        className="w-5 h-5 text-[var(--brule)] hidden dark:block"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
      </svg>
      {showLabel && (
        <span className="text-[var(--ink)]">
          <span className="dark:hidden">Mode sombre</span>
          <span className="hidden dark:inline">Mode clair</span>
        </span>
      )}
    </button>
  );
}
