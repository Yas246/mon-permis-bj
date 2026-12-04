import Link from "next/link";

/** Les entrées du sommaire, chacune à son encre d'intercalaire. */
const FEATURES = [
  { href: "/revision", title: "Mode Révision", description: "Apprenez à votre rythme le code de la route", ink: "--outremer" },
  { href: "/examen", title: "Mode Examen", description: "Testez vos connaissances dans des conditions réelles", ink: "--foret" },
  { href: "/apprentissage", title: "Apprentissage", description: "Découvre la signification des panneaux et les réflexes à avoir", ink: "--grenat" },
  { href: "/historique", title: "Historique", description: "Suivez votre progression au fil du temps", ink: "--brule" },
  { href: "/sommaire", title: "Sommaire", description: "Accédez à toutes les questions du code de la route", ink: "--ink-soft" },
];

export default function Home() {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="page-title font-title text-3xl md:text-4xl lg:text-5xl text-center">
        Bienvenue sur PermiX
      </h1>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-2">
        {FEATURES.map((feature, index) => (
          <Link
            key={feature.href}
            href={feature.href}
            // Apparition en cascade, animée par CSS (aucun script nécessaire).
            className="leaf animate-fade-up flex flex-col justify-center p-6 transition-transform duration-200 hover:scale-[1.02] motion-reduce:transform-none"
            style={{ animationDelay: `${index * 60}ms` }}
          >
            <h2
              className="mb-3 text-lg font-bold md:text-xl"
              style={{ color: `var(${feature.ink})` }}
            >
              {feature.title}
            </h2>
            <p className="text-sm md:text-base" style={{ color: "var(--ink)" }}>
              {feature.description}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
