"use client";

import { createContext, ReactNode, useEffect, useState, useContext } from "react";

const STORAGE_KEY = "theme";

type ThemePreference = "light" | "dark";

function getSavedTheme(): ThemePreference | null {
  if (typeof window === "undefined") return null;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === "light" || saved === "dark" ? saved : null;
  } catch {
    return null;
  }
}

function prefersDark(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );
}

interface ThemeContextType {
  isDarkMode: boolean;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  isDarkMode: false,
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Thème choisi par l'utilisateur, sinon celui du système.
  const [isDarkMode, setIsDarkMode] = useState(
    () => getSavedTheme() === "dark" || (getSavedTheme() === null && prefersDark())
  );

  useEffect(() => {
    // Applique la classe, au cas où le script de la page n'a pas pu le faire.
    document.documentElement.classList.toggle("dark", isDarkMode);
  }, [isDarkMode]);

  useEffect(() => {
    // Tant que l'utilisateur n'a pas choisi, le thème suit le système.
    if (getSavedTheme() !== null) return;

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (event: MediaQueryListEvent) =>
      setIsDarkMode(event.matches);

    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

  const toggleTheme = () => {
    const nextTheme: ThemePreference = isDarkMode ? "light" : "dark";
    setIsDarkMode(nextTheme === "dark");
    try {
      window.localStorage.setItem(STORAGE_KEY, nextTheme);
    } catch {
      // Stockage bloqué : le choix ne sera pas mémorisé.
    }
  };

  return (
    <ThemeContext.Provider value={{ isDarkMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
