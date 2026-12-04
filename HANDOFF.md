# HANDOFF — PermiX (mon-permis-bj)

> Dernière mise à jour : 2026-12-04 (chantier 1 : mode Apprentissage — en attente de validation utilisateur)

## Objectif courant
**Chantier 1 fait localement** (`f44e2b4..f626ab1`, NON poussé) : mode
/apprentissage — 642 panneaux SVG (catalogue du zip client, 16 familles → 9
familles affichées), 181 fiches curatées (nom/description/attitude, vérifiées
visuellement + arrêté du 24-11-1967), familles réétiquetées d'après la
convention IISR réelle. **À faire : validation utilisateur (localhost:3000),
puis chantier 2** : matching perceptuel des images PNG des questions ↔ 642 SVG
et remplacement (fiabilité 100 % exigée, revue par l'utilisateur). Audio TTS
des fiches = extension future. À noter : dossier jetable `C:\temp-permix-svgpng`
(scripts d'agent) à supprimer à la main.

## État actuel
- **Plans 01 à 04 implémentés** (commits `a4be3f0` → `df8cf29`) : mode hors ligne corrigé, dépendances montées, 44 tests, lint propre, build bloquant sur question cassée, examens avec chrono réglable (15/30/60 s ou sans chrono), recherche dans le sommaire.
- **Migration Next 16 + React 19 + Serwist** faite et validée (commits `58a02f1`, `eb64954`, `212441d`) :
  - `next` 16.4.6, `react` 19.1.10, ESLint 10 (config flat), `sharp` 0.35.6 (monté pour 0 alerte Dependabot ; banc d'essai du 2026-12-02 : compresse ×2,2 moins bien que 0.33.5, écart limité aux futures images).
  - `next-pwa` remplacé par Serwist : le service worker est écrit à la main (`src/app/sw.ts`) — precache limité aux 294 fichiers utilisés (~5 Mo), NetworkFirst pour les pages, repli hors ligne : version enregistrée du même chemin puis page `/offline`.
  - La route de navigation essaie le réseau 3 s puis sert le repli ; hors ligne elle va directement au repli (le fetch d'une navigation hors ligne reste en suspens sinon).
  - Build et dev en `--webpack` explicite (Serwist n'est pas compatible Turbopack).
  - `npm audit` : **1 vulnérabilité** (sharp, dev, assumée) au lieu de 38 au départ.
  - Recette complète verte (294 entrées precache, images distinctes, navigations hors ligne servies, page hors ligne pour les pages non enregistrées).
- **Questions 259 et 518 validées par l'utilisateur** en local, ainsi que la question 123 (images).
- Le dépôt : `docs/` commité ; `HANDOFF.md` et fichiers de travail historiques untracked ; `.claude/settings.local.json` contient la désactivation temporaire du hook ecc `config-protection` (posée via `ECC_DISABLED_HOOKS`), à retirer pour réactiver la protection.

## Prochaines étapes
1. **Quand la génération finit** : `npm run generate:audios -- --check` (doit dire 0 manquant), puis committer `public/audios/` (~75 Mo).
2. **Pousser** (`git push origin master`) → Vercel redéploie.
3. Vérifier en production : bouton 🔊 en révision (questions 1, 123, 626), audio hors ligne après première écoute (mode avion).
4. Nettoyages optionnels : git-ignorer les fichiers de travail historiques ; retirer `ECC_DISABLED_HOOKS` de `.claude/settings.local.json` ; 412 images orphelines ; favicon.ico à 109 Ko.
5. Plus tard : passer Turbopack quand Serwist le supportera (le build reste en `--webpack`).

## Pièges connus (à ne pas retomber dessus)
- **Serveur obsolète** : `next start` sert le `.next` de son démarrage ; après un build, toujours relancer le serveur (sinon chunks en 500 et sw.js périmé).
- **Port 3000 occupé** par un serveur zombie : tuer tous les `next start` avant d'en lancer un (`Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match "next.*start" }`).
- Le service worker est désactivé en `npm run dev` : le tester uniquement sur `npm run build` + `npm start`.
- Playwright MCP peut se bloquer après un appel interrompu : tuer les Chrome et relancer, ou utiliser un script Playwright autonome.

## Fichiers clés
- `src/app/sw.ts` — service worker Serwist (stratégie complète documentée en tête).
- `next.config.mjs` — intégration Serwist, precache généré depuis le JSON (réserve : changer `CACHE_PREFIX` reste décrit dans le code).
- `src/utils/` + `src/hooks/` — logique testée (44 tests, `npm test`).
- `questions_reponses.json` — validé avant chaque build (`npm run validate`).
- `docs/audit/2026-12-02-audit-permix.md` + `docs/superpowers/plans/` — audit et plans cochés.

## Commandes
- `npm run dev -- --webpack` (le SW n'y est pas actif) / `npm run build` (lance la validation) / `npm start` / `npm test` / `npm run lint` (ESLint 10) / `npm run validate` / `npm run optimize:images` / `npm run generate-icons`.
