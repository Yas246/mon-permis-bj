/**
 * Mode apprentissage : fiches des panneaux. Le socle rédactionnel est curaté
 * (fiches complètes) ; les panneaux du catalogue sans fiche rédigée restent
 * visibles avec leur code seul.
 */

export interface Fiche {
  /** Le code du panneau dans le catalogue (liaison avec le SVG). */
  code: string;
  /** Le nom officiel du panneau. */
  nom: string;
  /** Ce que le panneau annonce. */
  description: string;
  /** Ce que le conducteur doit faire en le rencontrant. */
  attitude?: string;
}

/** L'introduction rédigée de chaque famille (forme, couleur, règle générale). */
export const FAMILLES: { slug: string; nom: string; intro: string; ink: string }[] = [
  {
    slug: "danger",
    nom: "Panneaux de danger",
    intro:
      "Forme triangulaire, listel rouge. Signalisations avancées : 50 m en agglomération, 150 m en rase campagne. Ralentir et serrer sa droite.",
    ink: "--grenat",
  },
  {
    slug: "danger-ab",
    nom: "Intersections (danger)",
    intro:
      "Les panneaux AB signalent la configuration d'une intersection : le trait épais marque la route sur laquelle on se trouve ; on ne doit pas s'y engager sans précaution.",
    ink: "--grenat",
  },
  {
    slug: "priorite",
    nom: "Priorité et arrêt",
    intro:
      "Panneaux de prescription de priorité : STOP octogonal, cédez le passage inversé. On s'arrête ou on cède la passage aux usagers de l'autre route.",
    ink: "--outremer",
  },
  {
    slug: "interdiction",
    nom: "Panneaux d'interdiction",
    intro:
      "Forme circulaire, listel rouge : une interdiction commence ici. Les panneaux de fin d'interdiction (B3x/B4x) sont barrés d'obliques noires.",
    ink: "--grenat",
  },
  {
    slug: "obligation",
    nom: "Panneaux d'obligation",
    intro:
      "Forme circulaire bleue : une obligation commence ici —Direction obligatoire, passage obligatoire, vitesse minimale.",
    ink: "--outremer",
  },
  {
    slug: "indication",
    nom: "Panneaux d'indication",
    intro:
      "Forme carrée ou rectangulaire bleue : ils indiquent un service, une installation ou une suggestion utile, sans imposer quoi que ce soit.",
    ink: "--foret",
  },
  {
    slug: "ideogrammes",
    nom: "Idéogrammes",
    intro:
      "Les idéogrammes ID précisent la nature d'une route ou d'un lieu : autoroute, tunnel, passage pour piétons, itinéraire bus…",
    ink: "--brule",
  },
  {
    slug: "balises",
    nom: "Balises J",
    intro:
      "Les balises J repèrent les obstacles le long de la chaussée : rouge et blanc du côté à éviter, blanc et rouge de l'autre côté.",
    ink: "--foret",
  },
];

/** Fiches rédigées, liées au catalogue par leur code. */
export const FICHES: Fiche[] = [
  {
    code: "A13a",
    nom: "Endroit fréquenté par les enfants",
    description:
      "Signale un endroit fréquenté par des enfants (école, aire de jeux, groupe scolaire) à proximité immédiate de la chaussée. Il invite le conducteur à redoubler de vigilance.",
    attitude:
      "Réduire la vitesse et adapter son allure. Anticiper les comportements imprévisibles des enfants, respecter les passages pour piétons, éviter toute manœuvre brusque ou dépassement dangereux à proximité.",
  },
];