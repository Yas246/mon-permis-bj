"use client";

import Image from "next/image";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import LoadingSpinner from "../../components/LoadingSpinner";
import { CATALOGUE } from "../../data/panneaux-catalogue";
import { FAMILLES, FICHES } from "../../data/panneaux-fiches";
import type { Fiche } from "../../data/panneaux-fiches";

function ApprentissageContent() {
  const searchParams = useSearchParams();
  const urlFamille = searchParams?.get("famille") ?? null;
  const [famille, setFamille] = useState<string | null>(urlFamille);

  // Changer de famille pousse une entrée d'historique : le bouton Retour du
  // téléphone remonte aux familles, puis à la page d'accueil.
  const selectFamille = (slug: string | null) => {
    setFamille(slug);
    const url = slug ? `/apprentissage?famille=${slug}` : "/apprentissage";
    window.history.pushState(window.history.state, "", url);
  };

  // Suit les retours navigateur (popstate) : l'état suit l'adresse.
  useEffect(() => {
    const onPop = () => {
      const params = new URLSearchParams(window.location.search);
      setFamille(params.get("famille"));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const familleActive = FAMILLES.find((f) => f.slug === famille);

  // Les fiches de la famille active, seules affichées (pas de « fiche à venir »).
  const fichesFamille = useMemo(() => {
    if (!familleActive) return [];
    const inFamily = new Set(
      CATALOGUE.filter((p) => p.famille === familleActive.nom).map((p) => p.code)
    );
    return FICHES.filter((fiche) => inFamily.has(fiche.code))
      .map((fiche) => ({ fiche, panneau: CATALOGUE.find((p) => p.code === fiche.code) }))
      .filter((item): item is { fiche: Fiche; panneau: (typeof CATALOGUE)[number] } => Boolean(item.panneau))
      .sort(
        (a, b) =>
          Number(b.fiche.statut === "documente") - Number(a.fiche.statut === "documente") ||
          a.fiche.code.localeCompare(b.fiche.code, "fr", { numeric: true })
      );
  }, [familleActive]);

  return (
    <div className="mx-auto max-w-4xl my-auto">

      {!famille ? (
        /* Les familles : une carte par famille, compteur de fiches rédigées. */
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {FAMILLES.map((family) => {
            const inFamily = new Set(
              CATALOGUE.filter((p) => p.famille === family.nom).map((p) => p.code)
            );
            const count = FICHES.filter((fiche) => inFamily.has(fiche.code)).length;
            return (
              <button
                key={family.slug}
                type="button"
                onClick={() => selectFamille(family.slug)}
                className="leaf flex flex-col items-start gap-1 p-5 text-left transition-transform duration-200 hover:scale-[1.01] motion-reduce:transform-none"
              >
                <span className="tab text-xs font-bold" style={{ background: `var(${family.ink})`, borderRadius: "6px" }}>
                  {count} fiche{count > 1 ? "s" : ""}
                </span>
                <span className="font-title text-lg font-bold mt-1" style={{ color: "var(--ink)" }}>
                  {family.nom}
                </span>
                <span className="text-sm" style={{ color: "var(--ink-soft)" }}>
                  {family.intro.split(".")[0]}.
                </span>
              </button>
            );
          })}
        </section>
      ) : (
        /* La famille sélectionnée : intro puis les fiches rédigées. */
        <section>
          <button type="button" onClick={() => selectFamille(null)} className="btn-secondary mb-4">
            ← Toutes les familles
          </button>

          {familleActive && (
            <>
              <h1 className="page-title font-title text-2xl sm:text-3xl mb-3" style={{ color: `var(${familleActive.ink})` }}>
                {familleActive.nom}
              </h1>
              <p className="leaf p-4 mb-6 text-sm sm:text-base leading-relaxed" style={{ color: "var(--ink)" }}>
                {familleActive.intro}
              </p>
              <div className="flex flex-col gap-4">
                {fichesFamille.map(({ fiche, panneau }) => {
                  return (
                    <article key={fiche.code} className="leaf p-4 sm:p-5">
                      <div className="flex gap-4 items-start">
                        <div className="shrink-0 rounded-md bg-white p-1" style={{ border: "1px solid var(--leaf-edge)" }}>
                          <Image
                            src={panneau.url}
                            alt={`Panneau ${fiche.code}`}
                            width={72}
                            height={72}
                            className="h-auto w-16 sm:w-20"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="tab text-[11px] font-bold" style={{ background: `var(${panneau.ink})`, borderRadius: "4px" }}>
                              {fiche.code}
                            </span>
                            <h2 className="font-title text-base sm:text-lg font-bold" style={{ color: "var(--ink)" }}>
                              {fiche.nom}
                            </h2>
                            {fiche.statut === "documente" && (
                              <span className="stamp" style={{ color: "var(--ink-soft)", boxShadow: "inset 0 0 0 1.5px var(--ink-soft)" }}>
                                Manuel Bénin
                              </span>
                            )}
                          </div>
                          <p className="mt-2 text-sm sm:text-base leading-relaxed" style={{ color: "var(--ink)" }}>
                            {fiche.description}
                          </p>
                          {fiche.attitude && (
                            <p className="mt-2 text-sm leading-relaxed">
                              <span className="font-bold" style={{ color: `var(${panneau.ink})` }}>
                                ATTITUDE DU CONDUCTEUR —{" "}
                              </span>
                              <span style={{ color: "var(--ink-soft)" }}>{fiche.attitude}</span>
                            </p>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}

export default function Apprentissage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <ApprentissageContent />
    </Suspense>
  );
}
