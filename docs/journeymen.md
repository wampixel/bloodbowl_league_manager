# Journeymen

Un effectif sous la barre des onze joueurs disponibles se complète gratuitement avec des journeymen.
La feuille de match les propose, le coach les recrute en un clic.

## La règle

- Le seuil est `MIN_PLAYERS` (11), le plafond `MAX_PLAYERS` (16), tous deux dans `rules/bb2025.ts`.
- Un joueur est *disponible* s'il n'est ni mort ni absent au prochain match — c'est `canBeFielded`.
- Le nombre de journeymen est `journeymenNeeded(disponibles, taille de l'effectif)` : de quoi remonter
  à onze disponibles, sans jamais dépasser seize joueurs au total.
- Les journeymen sortent des postes dont la limite de roster est de douze ou plus, soit les
  trois-quarts : `isJourneymanPosition(quantity)`. Ils sont gratuits et reçoivent Solitaire (4+).

Un seul roster propose deux postes éligibles : les Morts-Vivants Titubants, squelette et zombie, tous
deux en 0-16. Partout ailleurs le profil est imposé et le coach n'a rien à choisir.

## Ce que fait l'application

`/leagues/[league]/my-team` affiche un encart dès que `sheet.journeymen.needed` est supérieur à zéro.
Le texte annonce le nombre de journeymen dus, un sélecteur apparaît quand plusieurs profils existent,
et l'action `journeymen` les crée.

`takeOnJourneymen` recalcule le besoin dans sa transaction — l'encart est une vue, pas une autorité —
puis insère les joueurs avec `journeyman: true`, un numéro libre, et une ligne Solitaire (4+) dans
`team_player_skill` avec `source: 'journeyman'`. Le drapeau remonte dans `SquadPlayer.journeyman` et
la liste des joueurs l'affiche à côté du poste.

## Limites connues

- **Ils partent à la validation du résultat.** La séquence d'après-match les supprime des deux
  équipes, et la cascade emporte leurs lignes de composition et de performance. Voir
  [`match-result.md`](match-result.md). Leur recrutement définitif contre leur coût n'existe pas :
  un journeyman qu'on voulait garder est perdu.
- **Ils comptent dans la valeur d'équipe** tant qu'ils sont là, à leur coût de poste. C'est le
  comportement de la CTV, celle qui sert aux coups de pouce ; l'application n'a pas encore de valeur
  d'équipe distincte.
- **Seize joueurs maximum.** La numérotation est bornée à seize en base, donc un effectif déjà plein
  de joueurs indisponibles ne recevra pas de journeyman au-delà de cette limite.
