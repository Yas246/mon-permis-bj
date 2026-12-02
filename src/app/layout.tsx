import type { Metadata, Viewport } from "next";
import ClientLayout from "../components/ClientLayout";
import "../styles/globals.css";

// Pose la classe du thème avant le premier affichage : sans ce script, la page
// s'affiche d'abord en clair, puis passe au sombre (flash) pour qui a choisi le thème sombre.
const themeScript = `(function(){try{var t=localStorage.getItem("theme");var d=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;

export const metadata: Metadata = {
  title: "PermiX",
  description:
    "Application d'apprentissage du code de la route au Bénin : révision, examens blancs et mode hors ligne.",
  applicationName: "PermiX",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "PermiX",
  },
  icons: {
    icon: "/icons/favicon.ico",
    shortcut: "/icons/favicon.ico",
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#111827" },
    { media: "(prefers-color-scheme: light)", color: "#3b82f6" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // Le script ci-dessus peut modifier la classe de <html> : la différence
    // avec le rendu serveur est normale.
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ClientLayout>{children}</ClientLayout>
      </body>
    </html>
  );
}
