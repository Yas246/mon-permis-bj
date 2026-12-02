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
      {/* Le fond (le bureau du manuel) est porté par les variables du thème. */}
      <div className="min-h-screen">
        <Navbar />
        {/* Les marges sont définies ici une seule fois ; chaque page ne choisit que sa largeur.
            Le pied généreux laisse la place à la barre de navigation mobile. */}
        <main className="mx-auto w-full max-w-4xl px-4 pt-6 pb-24 sm:px-6 sm:pt-8 md:pb-10">
          {children}
        </main>
        <ServiceWorkerRegistration />
      </div>
    </ThemeProvider>
  );
}
