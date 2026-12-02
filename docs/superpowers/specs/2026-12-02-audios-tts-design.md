# Spécification — Audios TTS des questions (PermiX)

Date : 2026-12-02 · Statut : validé par l'utilisateur (dialogue du 2026-12-02)

## Objectif

L'app lit chaque question à voix haute (révision audio, mains libres) :
un MP3 par question, généré hors ligne à partir de `questions_reponses.json`,
commité et servi statiquement (Vercel + cache PWA).

## Décisions validées

- **Voix** : `fr-FR-VivienneMultilingualNeural` (edge-tts ≥ 7.4.2 ; la 7.2.8 reçoit un 403 — Microsoft a durci l'endpoint gratuit).
- **Contenu audio** : « Question. … Réponse A : … Réponse B : … » — la bonne réponse n'est **pas** révélée.
- **Exercices visuels** (10 questions aux choix en images : 123, 165, 341–348) : l'audio lit **l'énoncé seul**, sans annoncer les choix (choix validé par l'utilisateur après écoute).
- **Périmètre app** : bouton 🔊 en **révision uniquement** (pas en examen).
- **Hors ligne PWA** : route runtime `/audios/` en **CacheFirst** (cache « audios », 800 entrées, 1 an) — **pas de précache** (≈ 75 Mo) ; l'audio devient hors ligne après la première écoute.
- **Stockage** : `public/audios/q{id}.mp3`, committés (~759 fichiers ≈ 75 Mo) pour être servis en production. Régénération seulement si le JSON change.
- **Implémentation directe** par Claude dans cette session (choix de l'utilisateur), commits après chaque tâche.

## Outil de génération — `scripts/generate-audios.py` (approche A : script Python asyncio)

- Lit le JSON, construit le texte par question, synthèse via la bibliothèque `edge-tts`.
- **Reprise après interruption** (exigence forte de l'utilisateur) :
  - fichier existant ≥ 1 Ko → sauté ;
  - 2 retries par clip (backoff) ; échec final → listé dans le résumé et le script sort en erreur ;
  - `--check` : liste les IDs manquants sans générer (sortie 1 si manques) ;
  - `--ids=1,42` : sous-ensemble ; `--voice`, `--rate`, `--concurrency` paramétrables.
- Concurrence 3 par défaut (politesse envers l'endpoint gratuit).
- `npm run generate:audios [-- --ids=…]` / `npm run generate:audios -- --check`.

## Intégration app

- Composant `AudioPlayer` (client) : lecture/pause de `/audios/q{id}.mp3`, silencieux si le fichier manque (erreur de chargement → bouton masqué).
- `src/app/revision/page.tsx` : bouton à côté de la question ; stop + rechargement à chaque changement de question.
- `src/app/sw.ts` : route runtime CacheFirst pour `/audios/`.

## Plan de tâches (commit après chaque tâche ; arrêt + compte-rendu si écart)

1. Script + npm script + lot de test (IDs 1, 123, 229, 349, 626) → validation à l'écoute par l'utilisateur.
2. Génération complète (fond, reprise activée) + `--check` vert + commit des MP3.
3. Route `/audios/` dans `sw.ts` + build/lint verts.
4. `AudioPlayer` + intégration révision + tests verts.
5. Docs (README, HANDOFF) + push.

## Risques connus

- « Dessin a », unités (« km/h »), chiffres : vérifiés sur le lot de test avant la génération complète.
- L'endpoint gratuit de Microsoft peut re-durcir : le paquet `edge-tts` devra alors être monté de version (le script échoue visiblement, il ne corrompt rien).
- Les 10 questions à images restent visuelles : l'audio lit leur énoncé seul.
