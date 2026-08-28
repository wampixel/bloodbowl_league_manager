# Bloodbowl League Manager

[![CI](https://github.com/wampixel/bloodbowl_league_manager/actions/workflows/ci.yml/badge.svg?branch=rebuild/league-manager)](https://github.com/wampixel/bloodbowl_league_manager/actions/workflows/ci.yml)
[![codecov](https://codecov.io/gh/wampixel/bloodbowl_league_manager/branch/rebuild/league-manager/graph/badge.svg)](https://codecov.io/gh/wampixel/bloodbowl_league_manager)

Application web de gestion de ligues Blood Bowl : ligues, saisons et divisions, création et suivi
des équipes, feuilles de match, classements.

> Le livre de règles reste obligatoire : l'application ne reprend pas toutes les informations.

## Stack

SvelteKit 2 + Svelte 5 (runes), TypeScript, Tailwind v4, Drizzle ORM sur PostgreSQL 18, Vitest et
Playwright. Node 24 et Docker sont requis.

## Configuration

Trois fichiers d'environnement à créer à la racine, aucun n'est versionné. Les `CHANGE_ME` sont des
placeholders : choisir ses propres valeurs.

`.env` — la webapp, `drizzle-kit` et le seed :

```sh
DATABASE_URL="postgres://postgres:CHANGE_ME@localhost:5432/bb_manager"
```

`.env.db` — le conteneur Postgres :

```sh
POSTGRES_USER="postgres"
POSTGRES_PASSWORD="CHANGE_ME"
POSTGRES_DB="bb_manager"
```

`.env.pgadmin` — le conteneur pgAdmin :

```sh
PGADMIN_DEFAULT_EMAIL="admin@localhost.com"
PGADMIN_DEFAULT_PASSWORD="CHANGE_ME"
PGADMIN_DISABLE_POSTFIX="true"
```

Le mot de passe de `.env.db` et celui de la `DATABASE_URL` doivent être identiques.

## Démarrage

```sh
npm ci
npm run db:setup   # démarre les conteneurs, applique les migrations, charge le seed
npm run dev
```

`db:setup` enchaîne `db:start`, `db:migrate` et `db:seed`. Le seed est idempotent et n'est jamais
lancé automatiquement par les autres commandes : après un `db:reset`, il faut le relancer.

pgAdmin écoute sur `http://127.0.0.1:15432`, Postgres sur `127.0.0.1:5432`.

## Base de données

- `db:start` / `db:stop` / `db:down` — cycle de vie des conteneurs.
- `db:reset` — **détruit les volumes**, puis rejoue `db:setup`.
- `db:generate` — génère un fichier de migration après modification de `src/lib/server/db/schema/`.
- `db:migrate` — applique les migrations versionnées. C'est la seule voie : le schéma vit dans
  `drizzle/`, on ne le pousse pas directement.
- `db:seed` — charge les données de règles (compétences, rosters, joueurs).
- `db:studio` — ouvre Drizzle Studio.

La base doit tourner pour `dev`, `build` et tout ce qui touche `src/lib/server/db`.

## Qualité

```sh
npm run lint            # eslint
npm run check           # svelte-check + typecheck
npm run test            # tests unitaires (vitest)
npm run test:coverage   # tests + couverture, seuil déclaré dans vite.config.ts
npm run test:e2e        # playwright, le dossier e2e/ est encore vide
```

La CI (`.github/workflows/ci.yml`) rejoue lint, check et couverture, puis publie le rapport sur
Codecov. Elle tourne sans Postgres : les tests actuels sont purs.

## Build

```sh
npm run build     # build de production
npm run preview   # prévisualisation du build
```

Le déploiement demandera un [adaptateur](https://svelte.dev/docs/kit/adapters) adapté à la cible.

## Documentation

- [`CLAUDE.md`](CLAUDE.md) — architecture, conventions et pièges du projet.
- [`docs/acces-ligue.md`](docs/acces-ligue.md) — découverte des ligues, lien d'invitation, adhésions.
- [`docs/journeymen.md`](docs/journeymen.md) — complétion d'un effectif incomplet et limites actuelles.
- [`docs/match-result.md`](docs/match-result.md) — saisie du résultat, validation, séquence d'après-match.
