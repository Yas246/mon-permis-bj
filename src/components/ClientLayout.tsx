"use client";

import { ThemeProvider } from "../context/ThemeContext";
import Navbar from "./Navbar";
import ServiceWorkerRegistration from "./ServiceWorkerRegistration";

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider>
      <div className="min-h-screen bg-white dark:bg-gray-900">
        <Navbar />
        {/* Les marges sont définies ici une seule fois ; chaque page ne choisit que sa largeur. */}
        <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
        <ServiceWorkerRegistration />
      </div>
    </ThemeProvider>
  );
}
