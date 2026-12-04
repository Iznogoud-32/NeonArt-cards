# Changelog

## 1.0.0 — 2026-12-04
- Regroupement des 22 dépôts `neon-*-card` sous le nom **NeonArt** en un seul dépôt et un seul fichier `neonart-cards.js` (47 cartes).
- Socle commun : les fonctions et styles identiques d'une carte à l'autre ne sont plus chargés qu'une fois (871 Ko de sources → 595 Ko).
- Chaque groupe de cartes s'exécute dans sa propre portée : une erreur dans l'un n'empêche pas les autres de se charger.
- Les historiques des anciens dépôts sont conservés dans l'historique Git.
- `neonart-clock` : éditeur visuel (titre, sous-titre, étiquette, couleur, horloge, cadre, échelle, police).
