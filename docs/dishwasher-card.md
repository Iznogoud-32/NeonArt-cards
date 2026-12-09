> Cette carte fait partie de **NeonArt Cards** : elle s’installe avec le fichier unique `neonart-cards.js`, sous le nom `neonart-…` (voir le [README](../README.md)). Les instructions d’installation séparée ci-dessous ne s’appliquent plus.

# Neon Dishwasher Card

<p align="center"><img src="images/preview.svg" alt="Neon Dishwasher Card" width="720"></p>

Carte Lovelace « Lave-vaisselle » (charte néon, repliable, éditeur visuel, image du produit).

- État dans l’en-tête, badges, bloc « en cours » avec temps restant et progression.
- Alertes (erreurs, consommables, réservoirs) et commandes.
- Statistiques de consommation, masquées quand la carte est repliée.
- Détection automatique : aucune entité à saisir.

## Compatibilité (NeonArt 1.1)

ConnectLife est détecté automatiquement. Pour une autre intégration (Home Connect, SmartThings, Miele…), choisis l’appareil (`device`) : état, temps restant (minutes, « h:mm » ou heure de fin), durée, programme, phase, porte, départ différé et boutons sont reconnus d’après leurs noms.

## Prérequis
- intégration **ConnectLife** (Gorenje, Hisense, ASKO).

## Installation (HACS)
Dépôt personnalisé → type *Dashboard*.

## Configuration
Voir [`examples/dishwasher.yaml`](../examples/dishwasher.yaml) ; tout se règle dans l’éditeur visuel.

MIT
