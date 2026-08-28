# Bloodbowl League Manager

SvelteKit 2 + Svelte 5 (runes) · TypeScript · Tailwind v4 · Drizzle ORM + PostgreSQL 18 (Docker) · Vitest + Playwright.
Gestion de ligues Blood Bowl : ligues/saisons/divisions, création et suivi d'équipes, feuilles de match, classements.

Branche de travail : `rebuild/league-manager`.

## Commandes

Les scripts npm usuels (`check`, `lint`, `test:unit`, `test:coverage`) sont dans `package.json`.
Ce qui ne s'y devine pas :

- La DB doit tourner pour `dev`, `build` et tout ce qui touche `$lib/server/db` : `npm run db:start`.
- Migration : modifier `db/schema/` → `npm run db:generate` → `npm run db:migrate`.
- Après `db:reset`, le seed n'est jamais automatique : `npm run db:seed` (idempotent).
- `npm run test` ne lance que les tests unitaires. `test:e2e` existe mais `e2e/` n'a pas encore de test.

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

## Conventions propres au projet

- **DB** : tables `xxxTable`, colonnes en `snake_case`, PK `uid` (`uuid().defaultRandom()`), `check()` pour les bornes, `relations()` déclarées, types exportés via `$inferSelect` / `$inferInsert`.
- **Erreurs métier** : la route mappe l'union discriminée renvoyée par la query vers une `TranslationKey`, puis `fail(400, …)`.
- **i18n** : toute chaîne visible passe par `useI18n().t(key)` (client) ou `translate(locals.locale, key)` (serveur). Une clé ajoutée dans `en.json` doit l'être dans `fr.json` — `TranslationKey` dérive de `en.json`, donc un oubli côté `fr` affiche l'anglais sans casser le build. Tout travail sur ces deux dictionnaires (~28k de JSON) passe par l'agent `i18n-sync`. Une valeur peut être une chaîne ou un objet de formes pluriel (`{ zero?, one, other }`, `other` obligatoire) choisi par `Intl.PluralRules` sur le paramètre `count` ; on ne convertit que les clés dont le texte varie réellement.
- **Tailwind v4** : pas de `tailwind.config`, le thème est dans `@theme` de `src/routes/layout.css`.

## Pièges

- Les `.env` (`.env`, `.env.db`, `.env.pgadmin`) ne sont pas versionnés ; le README donne leur contenu attendu.
- `drizzle.config.ts` charge `.env` lui-même ; `db/index.ts` passe par `$env/dynamic/private`.
- Les tests de `rules/` sont purs (aucune DB). Garder cette propriété.
- `.github/workflows/ci.yml` tourne sans Postgres. Le jour où un test touchera `db/query/`, il faudra un service container. L'upload Codecov exige le secret `CODECOV_TOKEN`.
- `vite.config.ts` déclare deux projets Vitest. Le projet `client` (navigateur, `vitest-browser-svelte`) est vide et Chromium n'est pas installé : `npx playwright install chromium` avant le premier test de composant.
- `svelte/no-navigation-without-resolve` interdit `<a href={prop}>` dans un composant : le linter ne voit pas le `resolve()` du parent. Les `<a>` restent dans les pages, le style vient d'une fonction partagée (`buttonStyles.ts`, `chipStyles.ts`, `crumbClass`).
