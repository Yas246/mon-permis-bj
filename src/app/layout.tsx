import type { Metadata, Viewport } from "next";
import { Archivo, Bricolage_Grotesque } from "next/font/google";
import ClientLayout from "../components/ClientLayout";
import "../styles/globals.css";

// Fontes auto-hébergées à la build par next/font : disponibles hors ligne,
// aucune requête vers fonts.googleapis.com à l'exécution.
const uiFont = Archivo({ subsets: ["latin"], variable: "--font-ui" });
const titleFont = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-title" });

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
    { media: "(prefers-color-scheme: dark)", color: "#0e0f12" },
    { media: "(prefers-color-scheme: light)", color: "#f1f2f5" },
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
    <html lang="fr" suppressHydrationWarning className={`${uiFont.variable} ${titleFont.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ClientLayout>{children}</ClientLayout>
      </body>
    </html>
  );
}
