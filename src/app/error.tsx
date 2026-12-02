"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh]">
      <h1 className="text-4xl font-bold text-[var(--ink)] mb-4">
        Une erreur est survenue
      </h1>
      <p className="text-[var(--ink-soft)] mb-4">
        {error.message || "Quelque chose s'est mal passé."}
      </p>
      <button
        onClick={reset}
        className="btn-primary"
      >
        Réessayer
      </button>
    </div>
  );
}
