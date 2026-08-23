# Bloodbowl League Manager

SvelteKit 2 + Svelte 5 (runes) · TypeScript · Tailwind v4 · Drizzle ORM + PostgreSQL 18 (Docker) · Vitest + Playwright.
Gestion de ligues Blood Bowl : ligues/saisons/divisions, création et suivi d'équipes, feuilles de match, classements.

Branche de travail : `rebuild/league-manager`.

## Commandes

La DB doit tourner pour `dev`, `build` et tout ce qui touche `$lib/server/db` : `npm run db:start`.

| But | Commande |
|---|---|
| Types + Svelte | `npm run check 2>&1 \| tail -25` |
| Lint | `npm run lint 2>&1 \| tail -30` (`npx eslint . --fix` pour le style) |
| Tests unitaires | `npm run test:unit -- --run 2>&1 \| tail -20` |
| Coverage | `npm run test:coverage 2>&1 \| tail -20` |
| DB up / reset | `npm run db:start` · `npm run db:reset` |
| Migration | modifier `schema/` → `npm run db:generate` → `npm run db:migrate` |
| Seed (idempotent) | `npm run db:seed` |

`npm run test` inclut Playwright, mais **le dossier `e2e/` n'existe pas encore** — ne pas le lancer, préférer `test:unit`.

## Architecture

```
src/hooks.server.ts        résout la locale (cookie) + la session (cookie) → event.locals
src/lib/server/
  guards.ts                requireUser / leagueAccess / requireLeagueMember /
                           requireLeagueEntry / requireCommissioner / requireTeamOwner
  session.ts               sessions en DB, token SHA-256, renouvellement glissant 7 j
  rateLimit.ts             fenêtre en mémoire (login/register)
  rules/bb2025.ts          SOURCE UNIQUE des règles BB 2025 (coûts, SPP, TV, gains)
  rules/{fixtures,table}.ts calendrier + classement, purement fonctionnels, testés
  db/schema/               public.ts (user, session) · rules.ts · league.ts (pgSchema 'league')
  db/query/                une fonction par cas d'usage, retourne des DTO prêts pour la vue
  db/static/               données de règles pour le seed
src/lib/i18n/              en.json + fr.json, défaut fr
src/lib/components/ui/     design system (button, card, field, statTile, …)
src/routes/                routes SvelteKit, form actions + `enhance`
```

Flux type : `+page.server.ts` → guard → fonction de `db/query/` → DTO → `+page.svelte`.
**Aucune requête Drizzle dans les routes** : elle va dans `db/query/`. **Aucune constante de règle en dur** : elle va dans `rules/bb2025.ts`.

## Conventions

- **Style** : indentation 4 espaces, point-virgule obligatoire, guillemets simples. `@stylistic` le fait respecter — `npx eslint . --fix` avant de conclure.
- **Fonctions** : `export const f = (…): Type => …`, jamais `function`. Types de retour explicites côté serveur.
- **Imports** : valeurs d'abord, puis un bloc `import type` séparé (voir `my-team/+page.server.ts`).
- **Svelte 5 uniquement** : `$props()` avec une `interface Props`, `$derived`, `$derived.by`, `$state`. Pas de `export let`, pas de stores.
- **DB** : tables nommées `xxxTable`, colonnes en `snake_case`, PK `uid` (`uuid().defaultRandom()`), `check()` pour les bornes, `relations()` déclarées, types exportés via `$inferSelect` / `$inferInsert`.
- **Erreurs métier** : renvoyer une union discriminée (`{ hired: false, reason: 'too_poor' }`), la route la mappe vers une `TranslationKey` puis `fail(400, …)`. Pas de `throw` pour du métier.
- **i18n** : toute chaîne visible passe par `useI18n().t(key)` (client) ou `translate(locals.locale, key)` (serveur). **Une clé ajoutée dans `en.json` doit l'être dans `fr.json`** — `TranslationKey` dérive de `en.json`, donc un oubli côté `fr` ne casse pas le build mais affiche l'anglais.
- **Tailwind v4** : pas de `tailwind.config`, le thème est dans `@theme` de `src/routes/layout.css`. Réutiliser `src/lib/components/ui/` avant d'écrire du markup nouveau.

## Délégation propre au projet

- Tout travail sur `en.json` / `fr.json` passe par l'agent `i18n-sync` : les deux dictionnaires font ~28k de JSON.
- Gros fichiers, à lire par plages : `db/static/rules.ts` (891 l.), `db/query/match.ts` (553 l.), `db/query/team.ts` (478 l.), `schema/league.ts` (411 l.), `teams/new/+page.svelte` (471 l.).

## Pièges

- Les `.env` (`.env`, `.env.db`, `.env.pgadmin`) ne sont pas versionnés ; le README donne leur contenu attendu.
- `drizzle.config.ts` charge `.env` lui-même ; `db/index.ts` passe par `$env/dynamic/private`.
- Le seed n'est jamais automatique. Après un `db:reset`, penser à `db:seed`.
- Les tests de `rules/` sont purs (aucune DB). Garder cette propriété : la logique de règle testable sans Postgres.
- `.github/workflows/ci.yml` tourne sans Postgres : lint, `check` et les tests unitaires n'ouvrent aucune connexion. Le jour où un test touchera `db/query/`, il faudra ajouter un service container. L'upload Codecov exige le secret `CODECOV_TOKEN` sur le repo.
- `vite.config.ts` déclare deux projets Vitest. Le projet `server` tourne. Le projet `client` (navigateur, `vitest-browser-svelte`) ne contient encore aucun `*.svelte.spec.ts`, et Chromium n'est pas installé : `npx playwright install chromium` est un prérequis avant d'écrire le premier test de composant.
- `svelte/no-navigation-without-resolve` interdit `<a href={prop}>` dans un composant : le linter ne voit pas le `resolve()` du parent. Les `<a>` restent donc dans les pages et le style vient d'une fonction partagée (`buttonStyles.ts`, `chipStyles.ts`, `crumbClass` exporté par `breadcrumb.svelte`).
