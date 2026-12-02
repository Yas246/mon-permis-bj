import { Question } from "../types/Question";

/**
 * Classification thématique des questions (demande utilisateur du 2026-12-02 :
 * un tag de catégorie à la place de « Manuel · p. N »). Les règles de mots-clés
 * ont été calibrées sur les 759 questions réelles : moins de 5 % de questions
 * finissent en « Divers », faute d'indice fiable dans le texte.
 */

export interface Category {
  /** Nom complet (liste, tests). */
  name: string;
  /** Étiquette courte affichée sur l'intercalaire de la question. */
  short: string;
  /** L'encre de l'intercalaire (variable CSS, sans le préfixe --). */
  ink: string;
  /** Les mots-clés qui rangent une question ici (première règle gagnante). */
  pattern: RegExp;
}

export const CATEGORIES: Category[] = [
  {
    name: "Signalisation",
    short: "Signalisation",
    ink: "--outremer",
    pattern: /signalis|panneau|feux? (tricolore|rouge|vert|orange|bicolore)|bicolore|agent|marquage|balise|hachur|zébra|zebra|ligne|flèche|stop/i,
  },
  {
    name: "Priorités et croisements",
    short: "Priorités",
    ink: "--foret",
    pattern: /priorité|prioritaire|croisement|croiser|intersection|carrefour|céder|ceder|dépassement|dépasser|insér|s'engage|passage à (droite|gauche)|tourner|manœuvre|manoeuvre|infraction|ordre de passage/i,
  },
  {
    name: "Stationnement",
    short: "Stationnement",
    ink: "--brule",
    pattern: /stationnement|stationner|garer|gare\b|parking|bataille|créneau/i,
  },
  {
    name: "Vitesse",
    short: "Vitesse",
    ink: "--grenat",
    pattern: /vitesse|km\/h|ralentir|accélér/i,
  },
  {
    name: "Sécurité",
    short: "Sécurité",
    ink: "--foret",
    pattern: /ceinture|casque|sécurité|accident|prudence|vigilan|alcool|stupéfiant|téléphone|fatigue|sommeil|secours|réaction|urgence|panne/i,
  },
  {
    name: "Véhicule et équipements",
    short: "Véhicule",
    ink: "--brule",
    pattern: /pneu|frein|phares?|éclairage|clignotant|avertisseur|document|contrôle technique|assurance|carte grise|moteur|batterie|essence|carburant|volant|rétroviseur|vidange|châssis/i,
  },
  {
    name: "Conduite et chaussée",
    short: "Conduite",
    ink: "--outremer",
    pattern: /virage|chaussée|route|autoroute|voie|circul|condui|piéton|cycliste|usager|tunnel|passage à niveau|pluie|brouillard|verglas|neige|délestage|vent|marche arrière/i,
  },
  {
    name: "Divers",
    short: "Divers",
    ink: "--grenat",
    pattern: /.*/,
  },
];

/** Cache par objet question : la classification ne change jamais. */
const cache = new WeakMap<Question, Category>();

/** La catégorie thématique d'une question (première règle qui correspond). */
export function categoryOf(question: Question): Category {
  const cached = cache.get(question);
  if (cached) return cached;
  const text =
    question.question +
    " " +
    (question.choices ?? []).map((choice) => choice.content ?? "").join(" ");
  const found = CATEGORIES.find((category) => category.pattern.test(text));
  const category = found ?? CATEGORIES[CATEGORIES.length - 1];
  cache.set(question, category);
  return category;
}