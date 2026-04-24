# Picture Management — Prototype

Prototype d'un système de gestion d'images dynamique pour les cards match
d'une app de pari. Au lieu d'un slot d'image unique édité manuellement, on
tient une **base d'images taggées** et un **moteur de résolution** choisit en
live la meilleure image selon le contexte (équipes, cotes, pays utilisateur,
titulaires, qui mène).

## Architecture

- **Next.js 14** en mode **static export** → déployable sur GitHub Pages.
- **Aucun backend serveur**. Tout tourne dans le navigateur.
- **Git-as-database** : l'app écrit via l'API GitHub dans `public/data/state.json` et `public/data/images/`. Le workflow GitHub Actions redéploie Pages à chaque commit.
- Au premier usage, l'app te demande un **Personal Access Token (PAT)** GitHub pour pouvoir commiter — stocké uniquement dans localStorage.

## Écrans

- `/` Dashboard : simulateur match + preview card + scoring debug + override.
- `/library` Galerie + upload (drag-drop) + filtres par tag.
- `/library/edit?id=...` Édition d'une image (alt, tags attachés, weights, delete).
- `/tags` CRUD du référentiel de tags.
- `/overrides` Liste des overrides actifs, retrait en un clic.

Toutes les actions (upload, edit tag, toggle override, delete) **commit
automatiquement** dans le repo et se propagent via GitHub Actions.

## Setup local

```bash
npm install
npm run dev
# http://localhost:3000
```

En dev la lecture se fait depuis `public/data/state.json` committé.
Pour tester les écritures en local il faut aussi coller un PAT dans le modal
d'accueil (les commits se feront sur le repo GitHub réel, pas en local).

## Setup Personal Access Token

1. Aller sur https://github.com/settings/personal-access-tokens/new
2. **Fine-grained token** ciblant ce repo, avec permission "Contents: Read and write".
3. Copier le token, le coller dans le modal au premier lancement.
4. Il est stocké dans `localStorage` de ton navigateur. Tu peux te déconnecter via le bouton dans le header.

## Déploiement GitHub Pages

1. Activer Pages dans **Settings → Pages → Source: GitHub Actions**.
2. Push sur `main` → le workflow `.github/workflows/pages.yml` builde et publie.
3. URL publique : `https://<owner>.github.io/Maxime_PictureManagement/`.

Chaque action dans l'app (upload, edit) commit et redéclenche le workflow.
Ton navigateur voit la modif immédiatement (optimistic), et le déploiement
s'actualise ~1min plus tard pour les autres visiteurs.

## Tests

```bash
npm test
```

Vitest couvre les scénarios clés du resolver (préférence nationale,
titulaires, override, leader).

## Trade-offs assumés

- **1 commit par action** : upload = 2 commits (binaire + state), edit = 1. Rate-limit GitHub à 5000 reqs/h, largement suffisant.
- **Latence ~1-2s** par mutation (aller-retour API GitHub).
- **Historique Git = journal de mutations** : avantage bonus côté audit.
- Les images binaires gonflent le repo ; pour le proto (qq dizaines d'images) c'est OK.
- Le token GitHub est en localStorage → ne le génère jamais avec plus de droits que ce repo.

## Structure

```
app/
  page.tsx                 Dashboard
  library/page.tsx         Galerie
  library/edit/page.tsx    Édition via ?id=...
  tags/page.tsx            CRUD tags
  overrides/page.tsx       Liste overrides
components/
  AppBootstrap.tsx         Charge l'état au démarrage
  TokenGate.tsx            Modal PAT
  SyncStatus.tsx           Indicateur sync dans le header
  MatchSimulator.tsx       Formulaire contexte
  MatchCard.tsx            Preview
  ResolutionDebug.tsx      Scoring + override buttons
  ImageUploader.tsx        Upload drag-drop
  ImageEditor.tsx          Édition d'image
  TagPicker.tsx            Autocomplete de tags
lib/
  config.ts                REPO_*, BASE_PATH, assetUrl
  types.ts                 Types partagés
  gitSync.ts               GitHub API : read/commit state, upload/delete binaires
  store.ts                 Store client + selectors
  clientRepo.ts            Mutations (appellent gitSync + mettent à jour store)
  resolver.ts              Moteur de scoring (pur)
public/data/
  state.json               La "DB"
  images/seed-*.svg        Seed de démo
```
