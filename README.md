# puissance5

Solveur de Puissance 5 : grille de 9 colonnes × 7 lignes, il faut aligner 5 jetons (horizontal, vertical ou diagonale).

## Utilisation

Ouvre `index.html` dans un navigateur (ou via GitHub Pages). Touche une colonne pour jouer le coup suivant ; le solveur analyse en continu (jusqu'à 45 s, ou jusqu'à ce que le résultat soit prouvé) le meilleur coup pour le joueur dont c'est le tour et l'indique par une flèche.

- **Victoire forcée (prouvée)** : toutes les réponses de l'adversaire ont été vérifiées, le coup gagne à coup sûr.
- **Défaite forcée (prouvée)** : contre un jeu parfait la partie est perdue ; le coup proposé résiste le plus longtemps.
- **Meilleur coup estimé** : pas de gain forcé trouvé dans la profondeur calculée ; meilleur coup selon l'évaluation, sans certitude.

Le Puissance 5 sur 9 × 7 n'est pas résolu : depuis une grille vide, aucun calcul ne peut prouver le coup parfait en quelques secondes. Plus la partie avance, plus le résultat devient exact.

## Fichiers

- `index.html` : la page complète (le moteur y est intégré et tourne dans un Web Worker).
- `engine.js` : le moteur seul (recherche PVS alpha-bêta avec approfondissement itératif, table de transposition, coups killer et historique, extension des coups forcés, évaluation incrémentale avec parité des menaces), utilisable aussi avec Node.
