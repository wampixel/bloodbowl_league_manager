# Bloodbowl League Manager

SvelteKit 2 + Svelte 5 (runes) · TypeScript · Tailwind v4 · Drizzle ORM + PostgreSQL 18 (Docker) · Vitest + Playwright.
Gestion de ligues Blood Bowl : ligues/saisons/divisions, création et suivi d'équipes, feuilles de match, classements.

## Commandes

La DB doit tourner pour `dev`, `build` et tout ce qui touche `$lib/server/db` : `npm run db:start`.

| But | Commande |
|---|---|
| Types + Svelte | `npm run check 2>&1 \| tail -25` |
| Lint | `npm run lint 2>&1 \| tail -30` (`npx eslint . --fix` pour le style) |
| Tests unitaires | `npm run test:unit -- --run 2>&1 \| tail -20` (~4 s, 48 tests) |
| DB up / reset | `npm run db:start` · `npm run db:reset` |
| Migration | modifier `schema/` → `npm run db:generate` → `npm run db:migrate` |
| Seed (idempotent) | `npm run db:seed` |

**Toujours piper `check` / `lint` / `build` / `vitest` dans `tail` ou `grep`.** Sorties complètes = plusieurs milliers de tokens qui restent en contexte pour tout le reste de la session. Voir « Contexte » plus bas.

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
- **Commits** : préfixes `[ADD]` / `[FIX]`. Les commandes `git add/commit/push` sont refusées par les settings globaux — proposer le message, laisser l'humain committer.
- Branche de travail : `rebuild/league-manager`.

## Contexte — à respecter

Ce projet a produit une session de 28 h à 286k de contexte moyen : chaque appel relit tout l'historique accumulé. Concrètement :

1. **Filtrer les sorties d'outils** (cf. tableau ci-dessus). Une sortie de `npm run check` en échec fait facilement 15k tokens et se repaie à chaque tour suivant.
2. **Déléguer la vérification** : après une série d'édits, appeler l'agent `verify` plutôt que de lancer check/lint/tests en direct — il tourne sur Sonnet et ne renvoie que les échecs.
3. **Déléguer les chores i18n** à l'agent `i18n-sync` : `en.json` + `fr.json` font ~28k de JSON, les charger en contexte principal pour ajouter trois clés est du gaspillage pur.
4. **Ne pas relire un fichier déjà lu** dans la session, et lire par plages (`offset`/`limit`) pour les gros : `db/static/rules.ts` (891 l.), `db/query/match.ts` (553 l.), `db/query/team.ts` (478 l.), `schema/league.ts` (411 l.), `teams/new/+page.svelte` (471 l.).
5. **Suggérer `/clear`** en fin de tâche cohérente, et systématiquement avant une longue pause : au-delà d'une heure d'inactivité le cache expire et tout le contexte est réécrit au tarif plein à la reprise.

## Pièges

- Les `.env` (`.env`, `.env.db`, `.env.pgadmin`) ne sont pas versionnés ; le README donne leur contenu attendu.
- `drizzle.config.ts` charge `.env` lui-même ; `db/index.ts` passe par `$env/dynamic/private`.
- Le seed n'est jamais automatique. Après un `db:reset`, penser à `db:seed`.
- Les tests de `rules/` sont purs (aucune DB). Garder cette propriété : la logique de règle testable sans Postgres.
- `svelte/no-navigation-without-resolve` interdit `<a href={prop}>` dans un composant : le linter ne voit pas le `resolve()` du parent. Les `<a>` restent donc dans les pages et le style vient d'une fonction partagée (`buttonStyles.ts`, `chipStyles.ts`, `crumbClass` exporté par `breadcrumb.svelte`).
