# Fin de match

Un coach saisit le résultat, le commissaire le valide, et la validation déclenche la séquence
d'après-match. Tant qu'elle n'a pas eu lieu, rien n'est appliqué aux équipes.

## Le cycle d'un match

`match.status` passe par trois états.

- `scheduled` — la rencontre est au calendrier, les compositions se déclarent.
- `reported` — un des deux coachs a saisi le résultat. Une approbation de type `result` attend dans
  la file du commissaire. Le coach peut encore corriger : une nouvelle saisie remplace la
  précédente, approbation comprise.
- `played` — le commissaire a validé. La séquence d'après-match est appliquée, le classement bouge.

Un refus renvoie le match en `scheduled` sans effacer la saisie, pour que le coach la corrige.

## La saisie

`/leagues/[league]/matches/[match]/result`, ouverte aux deux propriétaires d'équipe uniquement.

On y arrive par le calendrier : chaque rencontre non jouée d'un coach porte le bouton
« Résultat » dans sa ligne, à la place de l'heure de coup d'envoi. Il ne devient cliquable
qu'une fois les deux feuilles de match envoyées — tant qu'il en manque une, le bouton reste
inerte : sans composition, il n'y a pas de joueur à créditer.

La page traite les deux équipes dans une seule feuille. Un onglet par équipe affiche son nom et
son total de touchdowns ; l'envoi porte toujours sur les deux.

Par équipe : l'affluence, le D6 des fans dévoués, le MVP, et la case « sans temporisation » qui
vaut un bonus de gains. Par joueur aligné : touchdowns, passes, déviations, interceptions, sorties
infligées, et le résultat de la table de gravité s'il en a subi un.

**Les compteurs ne se tapent pas.** Un panneau par statistique liste l'effectif ; on incrémente le
joueur concerné d'un `+`, on corrige d'un `−`. Le panneau replié résume qui a marqué, qui a passé,
qui a sorti. Le tableau des joueurs n'affiche que le résultat, plus les deux listes de gravité.

**Le brouillon reste sur l'appareil.** Chaque saisie est écrite dans le `localStorage` sous la clé
du match, et rechargée à l'ouverture : on saisit au fil du match, rien ne part avant l'envoi. Le
brouillon est effacé à l'envoi accepté et quand le match passe en `played`.

**L'envoi est bloqué tant que la feuille est incomplète.** Le pied de page liste ce qui manque —
D6 des fans, MVP, séquelle sans caractéristique ou l'inverse — et le bouton reste désactivé.

**Le score n'est pas saisi.** Il se déduit des touchdowns, comme les sorties de l'équipe se déduisent
des lignes de joueurs — deux chiffres ne peuvent pas se contredire s'il n'y en a qu'un.

**Les jets.** La table de gravité se résout à la table, pendant le match : le formulaire prend donc
le résultat, pas le dé. Le D6 des fans dévoués, lui, est un jet d'après-match, et il se saisit tel
quel.

Refus de saisie : joueur hors de la feuille, compteur négatif ou non entier, dé hors de 1-6, plus
d'un MVP par équipe, séquelle sans caractéristique ou caractéristique sans séquelle.

## La séquence d'après-match

`applyMatchResult` s'exécute dans la transaction qui approuve, et dans cet ordre.

1. Toutes les indisponibilités des deux équipes sont levées — le match manqué vient d'être joué.
2. Les SPP calculés à la saisie sont crédités, en courant et en total.
3. Les blessures sont appliquées d'après `casualtyEffect` : indisponibilité, séquelle persistante,
   réduction de caractéristique, mort.
4. Les gains sont versés, les fans dévoués mis à jour avec le D6 saisi.
5. Les journeymen des deux équipes sont supprimés.
6. Le match passe en `played`.

La réduction de caractéristique n'est appliquée que si la valeur peut encore empirer — `canWorsen`
tient le plancher de chaque caractéristique. MA, ST et AV descendent, AG et PA montent : c'est la
même règle, deux sens de lecture.

## Ce qui n'est pas fait

- **Les erreurs coûteuses** n'existent pas. Un trésor au-dessus de cent mille pièces ne risque rien.
- **Les jets d'amélioration** ne sont pas dépensables. Les SPP s'accumulent enfin, la liste des
  montées de niveau de la feuille de match devient exacte, mais aucune action ne la consomme.
- **Le recrutement entre deux matchs** — personnel, relances au tarif double, embauche définitive
  d'un journeyman — n'existe pas.
- **Les journeymen supprimés emportent leurs lignes** de composition et de performance, par cascade.
  Le score et le classement n'en dépendent pas, l'historique individuel d'un partant, si.
- **`home_confirmed` et `away_confirmed`** restent inutilisés : la validation passe par le
  commissaire, pas par l'adversaire.
- **`matchResultSide.svelte` n'a pas de test de composant.** Le projet Vitest `client` est vide et
  Chromium n'est pas installé ; monter ce niveau de test est un chantier à part.
