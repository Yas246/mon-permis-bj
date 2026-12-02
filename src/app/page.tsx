import Link from "next/link";

const FEATURES = [
  {
    href: "/revision",
    title: "Mode Révision",
    description: "Apprenez à votre rythme le code de la route",
    className:
      "bg-[color-mix(in_srgb,var(--outremer)_14%,transparent)] hover:bg-[color-mix(in_srgb,var(--outremer)_26%,transparent)] text-[var(--outremer)]",
  },
  {
    href: "/examen",
    title: "Mode Examen",
    description: "Testez vos connaissances dans des conditions réelles",
    className:
      "bg-[color-mix(in_srgb,var(--foret)_14%,transparent)] hover:bg-[color-mix(in_srgb,var(--foret)_26%,transparent)] text-[var(--foret)]",
  },
  {
    href: "/historique",
    title: "Historique",
    description: "Suivez votre progression au fil du temps",
    className:
      "bg-purple-100 hover:bg-purple-200 dark:bg-purple-900 dark:hover:bg-purple-800",
  },
  {
    href: "/sommaire",
    title: "Sommaire",
    description: "Accédez à toutes les questions du code de la route",
    className:
      "bg-orange-100 hover:bg-orange-200 dark:bg-orange-900 dark:hover:bg-orange-800",
  },
];

export default function Home() {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-8 text-3xl font-bold text-center text-gray-800 md:text-4xl lg:text-5xl dark:text-white">
        Bienvenue sur PermiX
      </h1>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-2">
        {FEATURES.map((feature, index) => (
          <Link
            key={feature.href}
            href={feature.href}
            // Apparition en cascade, animée par CSS (aucun script nécessaire).
            className={`animate-fade-up flex flex-col justify-center p-6 rounded-xl shadow-lg transition-transform duration-200 hover:scale-[1.02] motion-reduce:transform-none ${feature.className}`}
            style={{ animationDelay: `${index * 60}ms` }}
          >
            <h2 className="mb-3 text-lg font-semibold md:text-xl">
              {feature.title}
            </h2>
            <p className="text-sm md:text-base">{feature.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
