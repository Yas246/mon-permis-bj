"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { CATALOGUE } from "../../data/panneaux-catalogue";
import { FAMILLES, FICHES } from "../../data/panneaux-fiches";
import type { Fiche } from "../../data/panneaux-fiches";

export default function Apprentissage() {
  const [famille, setFamille] = useState<string | null>(null);

  // Les fiches rédigées, indexées par code pour retrouver vite une fiche.
  const fichesByCode = useMemo(() => {
    const map = new Map<string, Fiche>();
    for (const fiche of FICHES) map.set(fiche.code, fiche);
    return map;
  }, []);

  const catalogueFamille = useMemo(() => {
    if (!famille) return [];
    const family = FAMILLES.find((f) => f.slug === famille);
    if (!famille) return [];
    if (!family) return [];
    return CATALOGUE.filter((p) => p.famille === family.nom).sort((a, b) =>
      a.code.localeCompare(b.code, "fr", { numeric: true })
    );
  }, [famille]);

  const writtenCount = (nom: string) =>
    FICHES.filter((fiche) => {
      const catalogueEntry = CATALOGUE.find((p) => p.code === fiche.code);
      return catalogueEntry?.famille === nom;
    }).length;

  return (
    <div className="mx-auto max-w-4xl my-auto">

      {!famille ? (
        /* Les familles : une carte-onglet par famille de panneaux. */
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {FAMILLES.map((family) => {
            const total = CATALOGUE.filter((p) => p.famille === family.nom).length;
            return (
              <button
                key={family.slug}
                type="button"
                onClick={() => setFamille(family.slug)}
                className="leaf flex flex-col items-start gap-1 p-5 text-left transition-transform duration-200 hover:scale-[1.01] motion-reduce:transform-none"
              >
                <span className="tab text-xs font-bold" style={{ background: `var(${family.ink})`, borderRadius: "6px" }}>
                  {total} panneaux
                </span>
                <span className="font-title text-lg font-bold mt-1" style={{ color: "var(--ink)" }}>
                  {family.nom}
                </span>
                <span className="text-sm" style={{ color: "var(--ink-soft)" }}>
                  {writtenCount(family.nom)} fiche{writtenCount(family.nom) > 1 ? "s" : ""} rédigée{writtenCount(family.nom) > 1 ? "s" : ""}
                </span>
              </button>
            );
          })}
        </section>
      ) : (
        /* La famille sélectionnée : intro rédigée puis les fiches. */
        <section>
          <button
            type="button"
            onClick={() => setFamille(null)}
            className="btn-secondary mb-4"
          >
            ← Toutes les familles
          </button>

          {(() => {
            const family = FAMILLES.find((f) => f.slug === famille);
            if (!family) return null;
            return (
              <>
                <h1 className="page-title font-title text-2xl sm:text-3xl mb-3" style={{ color: `var(${family.ink})` }}>
                  {family.nom}
                </h1>
                <p className="leaf p-4 mb-6 text-sm sm:text-base leading-relaxed" style={{ color: "var(--ink)" }}>
                  {family.intro}
                </p>
                <div className="flex flex-col gap-4">
                  {catalogueFamille.map((panneau) => {
                    const fiche = fichesByCode.get(panneau.code);
                    return (
                      <article key={panneau.code} className="leaf p-4 sm:p-5">
                        <div className="flex gap-4 items-start">
                          <div className="shrink-0 rounded-md bg-white p-1" style={{ border: "1px solid var(--leaf-edge)" }}>
                            <Image
                              src={panneau.url}
                              alt={`Panneau ${panneau.code}`}
                              width={72}
                              height={72}
                              className="h-auto w-16 sm:w-20"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="tab text-[11px] font-bold" style={{ background: `var(${panneau.ink})`, borderRadius: "4px" }}>
                                {panneau.code}
                              </span>
                              {fiche?.nom && (
                                <h2 className="font-title text-base sm:text-lg font-bold" style={{ color: "var(--ink)" }}>
                                  {fiche.nom}
                                </h2>
                              )}
                            </div>
                            {fiche ? (
                              <div className="mt-2">
                                <p className="text-sm sm:text-base leading-relaxed" style={{ color: "var(--ink)" }}>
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
                            ) : (
                              <p className="mt-2 text-sm" style={{ color: "var(--ink-soft)" }}>
                                Fiche à venir.
                              </p>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </>
            );
          })()}
        </section>
      )}
    </div>
  );
}
