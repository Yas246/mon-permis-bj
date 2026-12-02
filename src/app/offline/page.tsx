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
      <h1 className="mb-4 text-2xl font-bold text-gray-800 dark:text-white">
        Vous êtes hors ligne
      </h1>
      <p className="mb-6 max-w-md text-gray-600 dark:text-gray-400">
        Cette page n&apos;a pas encore été enregistrée sur votre appareil. Les
        questions déjà consultées restent disponibles.
      </p>
      <Link
        href="/"
        className="px-4 py-2 font-semibold text-white bg-blue-500 rounded-lg transition-colors hover:bg-blue-600"
      >
        Retour à l&apos;accueil
      </Link>
    </div>
  );
}
