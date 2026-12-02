import Link from "next/link";

export const metadata = {
  title: "Hors ligne",
};

/**
 * Page servie par le service worker lorsque l'on est hors ligne et que
 * la page demandée n'a pas encore été enregistrée sur l'appareil.
 */
export default function OfflinePage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
      <h1 className="mb-4 text-2xl font-bold text-[var(--ink)]">
        Vous êtes hors ligne
      </h1>
      <p className="mb-6 max-w-md text-[var(--ink-soft)]">
        Cette page n&apos;a pas encore été enregistrée sur votre appareil. Les
        questions déjà consultées restent disponibles.
      </p>
      <Link
        href="/"
        className="btn-primary"
      >
        Retour à l&apos;accueil
      </Link>
    </div>
  );
}
