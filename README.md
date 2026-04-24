# Picture Management — Prototype

Prototype d'un système de gestion d'images dynamique pour illustrer les cards match
d'une app de pari. L'idée : au lieu d'un slot d'image unique édité manuellement
par match, on tient une **base d'images taggées** et un **moteur de résolution**
choisit en live la meilleure image selon le contexte (équipes, cotes, pays
utilisateur, titulaires, qui mène).

## Ce que ça démontre

- **Bibliothèque d'images** avec upload, galerie filtrable, édition de tags et poids.
- **Référentiel de tags** (`team` / `player` / `country` / `competition` / `sport` / `mood` / `generic`).
- **Simulateur de match** pour régler le contexte à la volée.
- **Moteur de résolution** expliquant son choix (scoring par signal).
- **Override manuel** : forcer une image pour un match précis, le retirer d'un clic.
- Pas de SQL à taper : tout est pilotable via l'UI.

## Stack

- Next.js 14 (App Router) + TypeScript + Tailwind
- SQLite via `better-sqlite3` (fichier `data/app.db`, créé au premier boot)
- Stockage des binaires dans `public/uploads/` (servi directement par Next)

Zéro compte externe, zéro quota, tout tourne en local.

## Démarrage

```bash
npm install
npm run dev
```

Ouvrir <http://localhost:3000>.

Au premier boot :
- `data/app.db` est créé et la migration `db/migrations/0001_init.sql` est appliquée.
- Aller sur **/library** → cliquer **"Charger le seed de démo"** pour remplir la base avec quelques images et tags prêts pour la démo foot (France/Portugal).

## Démo guidée

1. **/library** → charger le seed.
2. **/** (Dashboard) : contexte par défaut = France vs Portugal, `user_country=FR`.
   La card affiche l'image Mbappé (signal "pays utilisateur" + "joueur vedette" + "équipe user").
3. Passer `user_country` à `PT` → la card bascule sur Ronaldo.
4. Cliquer **"Qui mène : Extérieur"** avec `user_country=FR` → on voit les candidates PT remonter.
5. Décocher `titulaire` pour Mbappé → il disparaît des candidates et Griezmann/FR flag prennent le relai.
6. Dans le panneau de droite, cliquer **"Forcer cette image"** sur une autre candidate → la card est en mode `OVERRIDE`.
7. **/overrides** pour voir les overrides actifs et les retirer.
8. **/tags** pour créer/éditer/supprimer des tags du référentiel.
9. **/library/[id]** pour éditer l'alt, ajouter/retirer des tags, ajuster le poids.

## Tests

```bash
npm test
```

Le test `tests/resolver.test.ts` couvre les scénarios clés :
préférence nationale (FR/PT), filtre titulaires, override, boost leader.

## Migration future

- Couche DB isolée dans `lib/db.ts` + `lib/repo/*` → pour basculer vers Postgres/Supabase/Neon,
  réécrire ces fichiers, les composants UI et le resolver n'ont pas à bouger.
- Couche storage isolée dans `lib/storage.ts` → pour basculer vers S3/R2/Supabase Storage,
  idem.

## Hors scope du proto

- Auth et permissions.
- Détection automatique des titulaires (compo en dur dans le simulateur).
- Multi-sport (structure prête, seed football seulement).
- Intégration avec le vrai backend d'événements de l'app de pari.
- Tagging assisté par IA / imports de masse.
