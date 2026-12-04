# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Candidats au permis de conduire au Bénin révisant les questions officielles du
code de la route. Aujourd'hui : l'utilisateur du projet, ses proches et son
entourage proche — simplicité et efficacité avant crédibilité institutionnelle.
Deux contextes égaux : sessions courtes sur téléphone (trajet, file d'attente,
une main) et sessions longues posées (maison, écran plus grand).

## Product Purpose

PermiX fait réviser les 759 questions du code de la route béninois : révision
question par question avec correction, mode entraînement (réponses masquées),
mode examen chronométré (15/30/60 s par question ou sans chrono), sommaire
recherchable. Chaque question peut se faire lire à voix haute (audio TTS
français, voix Vivienne). Succès : l'utilisateur réussit son examen du permis.

## Positioning

Le contenu officiel exact (759 questions validées contre le manuel, PDF du
client), complet et gratuit, avec révision audio mains libres — là où les
applications concurrentes n'ont que des extraits ou des données approximatives.

## Operating Context

- PWA installable, **utilisée hors ligne** : connexion mobile faible ou
  absente au Bénin est la norme ; tout doit marcher en avion après premier
  chargement (précache des images des questions, cache des audios au fil des
  écoutes).
- Téléphones Android modestes courants ; les performances sont une contrainte
  réelle (bundle léger, images optimisées).
- Français uniquement. Le contenu (`questions_reponses.json` à la racine) est
  la vérité validée par le client ; on ne l'invente jamais.

## Capabilities and Constraints

- Révision (bouton 🔊 par question, lecture automatique avec interrupteur
  global — l'examen n'a jamais d'audio), entraînement, examen, sommaire,
  historique d'examen, progression par question (localStorage), thème
  clair/sombre.
- Service worker écrit à la main (Serwist, `src/app/sw.ts`) : build en
  `--webpack`, precache limité aux fichiers réellement utilisés.
- Les questions à choix en images (10) affichent des dessins : l'audio lit
  l'énoncé seul.
- Contrainte technique forte : ne jamais casser le mode hors ligne ni le
  precache (recette locale build + start + mode avion avant chaque déploiement).

## Brand Commitments

- Le nom **PermiX** fait foi (visible dans l'app, le manifest et le README).
- Couleurs et icône : libres — le redesign peut les changer (décision
  utilisateur du 2026-12-02).

## Evidence on Hand

- `questions_reponses.json` (759 questions validées, images + audio q{id}.mp3)
  — contenu réel, rien à fabriaquer.
- Le manuel PDF du client (manuel2.pdf) a servi de référence de validation.

## Product Principles

1. **Offline d'abord** : chaque écran doit rester utilisable en avion ; le
   réseau est un bonus, jamais une dépendance.
2. **La question est l'écran** : tout le reste (chrome, navigation, réglages)
   s'efface devant l'énoncé et ses choix.
3. **Une main sur un petit téléphone** : cibles tactiles généreuses, actions
   principales joignables au pouce.
4. **Perf sur appareils modestes** : pas de fonte lourde ni d'animation coûteuse
   ; chaque Ko de bundle se justifie.
5. **Le contenu est sacré** : jamais de paraphrase des questions ; les chiffres
   (759 questions, score) s'affichent exactement.
