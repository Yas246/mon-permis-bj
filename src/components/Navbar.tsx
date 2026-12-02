"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import ThemeToggle from "./ThemeToggle";

const NAV_LINKS = [
  { href: "/sommaire", label: "Sommaire" },
  { href: "/revision", label: "Révision" },
  { href: "/examen", label: "Examen" },
  { href: "/historique", label: "Historique" },
];

const NAV_LINK_CLASS =
  "text-gray-600 hover:text-gray-800 transition-colors dark:text-gray-300 dark:hover:text-white";
const ACTIVE_LINK_CLASS = "font-semibold text-blue-600 dark:text-blue-400";

export default function Navbar() {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Le menu se referme après un changement de page.
  useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  const getLinkClasses = (href: string) =>
    pathname === href
      ? `${NAV_LINK_CLASS} ${ACTIVE_LINK_CLASS}`
      : NAV_LINK_CLASS;

  return (
    <nav className="sticky top-0 z-50 bg-white shadow-md dark:bg-gray-900">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6">
        <div className="flex justify-between items-center h-16">
          <Link
            href="/"
            className="text-xl font-bold text-gray-800 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
          >
            PermiX
          </Link>

          {/* Navigation sur grand écran */}
          <div className="hidden items-center gap-4 md:flex">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={getLinkClasses(link.href)}
              >
                {link.label}
              </Link>
            ))}
            <ThemeToggle />
          </div>

          {/* Bouton du menu sur petit écran */}
          <button
            type="button"
            onClick={() => setIsMenuOpen((open) => !open)}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
            aria-label={isMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
            className="p-2 rounded-lg hover:bg-gray-100 md:hidden dark:hover:bg-gray-700"
          >
            <svg
              className="w-6 h-6 text-gray-600 dark:text-gray-300"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              {isMenuOpen ? (
                <path d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {/* Menu sur petit écran : assez haut pour tous ses éléments */}
        <div
          id="mobile-menu"
          className={`transition-all duration-300 ease-in-out md:hidden ${
            isMenuOpen
              ? "max-h-[calc(100vh-4rem)] overflow-y-auto py-2 border-t border-gray-200 dark:border-gray-700"
              : "max-h-0 overflow-hidden opacity-0"
          }`}
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`block px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 ${getLinkClasses(link.href)}`}
              >
                {link.label}
              </Link>
            ))}
            <ThemeToggle showLabel />
          </div>
        </div>
      </div>
    </nav>
  );
}
