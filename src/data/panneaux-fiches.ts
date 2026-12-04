/**
 * Mode apprentissage : fiches des panneaux. Le socle rédactionnel est curaté
 * (fiches complètes) ; les panneaux du catalogue sans fiche rédigée restent
 * visibles avec leur code seul.
 */
import fichesJson from "./fiches.json";

export interface Fiche {
  /** Le code du panneau dans le catalogue (liaison avec le SVG). */
  code: string;
  /** Le nom officiel du panneau. */
  nom: string;
  /** Ce que le panneau annonce. */
  description: string;
  /** Ce que le conducteur doit faire en le rencontrant. */
  attitude?: string;
  /** « documente » : le code figure dans le manuel béninois (manuel2.pdf). */
  statut?: string;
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
    nom: "Priorité, obligations et fins",
    intro:
      "STOP octogonal et cédez le passage inversé : céder aux usagers de l'autre route. Les panneaux circulaires bleus imposent une direction, un passage ou une voie ; les panneaux barrés d'obliques noires marquent la fin d'une interdiction ou d'une obligation.",
    ink: "--outremer",
  },
  {
    slug: "interdiction",
    nom: "Interdictions et indications",
    intro:
      "Listel rouge = interdiction de faire ce que montre le dessin ; fond bleu = indication ou conseil (vitesse conseillée, sens unique, impasse). Les panneaux carrés à fond bleu clair signalent les services : poste de secours, carburant, camping.",
    ink: "--grenat",
  },
  {
    slug: "obligation",
    nom: "Direction et guidage",
    intro:
      "Signaux rectangulaires et cartouches de guidage : présignalisation, confirmation d'itinéraire, sorties et jalonnement. Ils guident le conducteur, ils n'interdisent rien.",
    ink: "--outremer",
  },
  {
    slug: "indication",
    nom: "Localisation",
    intro:
      "Ils situent un point du réseau : lieu-dit, cours d'eau, ouvrage d'art, repère kilométrique, entrée et sortie d'agglomération.",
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
export const FICHES: Fiche[] = fichesJson;