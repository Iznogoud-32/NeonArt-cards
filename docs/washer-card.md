> Cette carte fait partie de **NeonArt Cards** : elle s’installe avec le fichier unique `neonart-cards.js`, sous le nom `neonart-…` (voir le [README](../README.md)). Les instructions d’installation séparée ci-dessous ne s’appliquent plus.

# Neon Washer Card

<p align="center"><img src="images/preview.svg" alt="Neon Washer Card" width="720"></p>

Carte Lovelace « Lave-linge » (charte néon, repliable, éditeur visuel, image du produit).

- État dans l’en-tête, badges, bloc « en cours » avec temps restant et progression.
- Alertes (erreurs, consommables, réservoirs) et commandes.
- Statistiques de consommation, masquées quand la carte est repliée.
- Détection automatique : aucune entité à saisir.

## Compatibilité (NeonArt 1.1)

hOn (Haier / Candy) est détecté automatiquement. Pour une autre intégration (Home Connect, SmartThings, Miele…), choisis l’appareil (`device`) : temps restant, état / phase, programme, porte, essorage, température et erreurs sont reconnus d’après leurs noms.

## Prérequis
- intégration **hOn** (Haier, Candy).

## Installation (HACS)
Dépôt personnalisé → type *Dashboard*.

## Configuration
Voir [`examples/washer.yaml`](../examples/washer.yaml) ; tout se règle dans l’éditeur visuel.

MIT
