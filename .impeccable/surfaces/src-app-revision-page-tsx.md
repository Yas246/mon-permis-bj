---
version: 1
slug: "src-app-revision-page-tsx"
primary_target: "src/app/revision/page.tsx"
related_targets: ["src/app/examen/page.tsx","src/app/sommaire/page.tsx"]
---

# Surface brief — Révision (écran principal PermiX)

Scope : écran Révision + coquille partagée (nav, thème). Mode : Operate.
Audience : candidats au permis béninois, mobile une main ou posé à la maison.
Job : lire l'énoncé, écouter l'audio, choisir, corriger, enchaîner.
Contenu : 759 questions réelles (`questions_reponses.json`), audio q{id}.mp3.
Contraintes : hors ligne d'abord, thèmes clair/sombre natifs, appareils modestes,
contrôles web standard, jamais de paraphrase du contenu.

## Direction choisie

**Manuel à feuilles** (catalogId rw-manual-acetate-tab-board, palette « encres
profondes sur feuille » choisie par l'utilisateur). Moment mémorable : le rail
d'intercalaires aux couleurs franches dont l'onglet courant porte la feuille,
et l'état « Bonne réponse » qui se frappe sec comme un tampon.

## Direction contract

THESIS: la question vit sur une feuille posée au-dessus d'intercalaires de
couleur pleine, comme le manuel officiel dont l'app est issue ; refuse le
catalogue de cartes flottantes générique de la catégorie.

OWN-WORLD: feuille ivoire/anthracite selon thème, intercalaires en encres
profondes (bleu outremer, vert forêt, grenat, orange brûlé), un seul accent
vivant par écran ; type serif de manuel pour l'énoncé, sans de travail pour
l'UI ; tampon d'état sec, aucune ombre molle.

STORY: « je suis dans le manuel officiel, sur la bonne section » ; l'onglet
porteur dit où on en est, le tampon dit ce qu'on a réussi.

FIRST VIEWPORT: header PermiX + thème ; rail d'intercalaires horizontal
(section active prolongée) ; compteur Question N / 759 ; interrupteurs Mode
entraînement et Lecture auto ; feuille-question avec bouton audio rond ;
choix A/B/C en rangées avec état tamponné sur la bonne réponse ; nav basse
Révision/Examen/Sommaire (le sketch `.impeccable/mocks/decision/challenger-manuel.html`
fixe la composition 390x844).

FORM: challenger gagnant du tirage a39966d8f1643939e4488dd29c8e5a0b.
seed: bb864a11c8ccd5f2

FINISH: unreviewed and undocumented is unfinished; this build ends with the
finish review, the verdict, DESIGN.md, and every shipping raster carrying its
provenance.
