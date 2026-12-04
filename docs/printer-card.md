> Cette carte fait partie de **NeonArt Cards** : elle s’installe avec le fichier unique `neonart-cards.js`, sous le nom `neonart-…` (voir le [README](../README.md)). Les instructions d’installation séparée ci-dessous ne s’appliquent plus.

# Neon Printer Card

<p align="center"><img src="images/preview.svg" alt="Neon Printer Card" width="720"></p>

Carte Lovelace pour une **imprimante IPP** (charte néon, compacte, repliable, éditeur visuel).

- État de l'imprimante dans l'en-tête : prête, impression, arrêtée, encre faible, hors ligne.
- Niveaux d'encre par cartouche, avec alerte « Encre faible » sous un seuil réglable.
- Historique du niveau d'encre au clic.
- Repliée : état et niveaux d'encre restent visibles.
- Détection automatique : aucune entité à saisir.

## Prérequis
- Intégration **Internet Printing Protocol (IPP)** de Home Assistant.

## Installation (HACS)
Dépôt personnalisé → type *Dashboard*.

## Configuration
Voir [`examples/printer.yaml`](../examples/printer.yaml) ; tout se règle aussi dans l'éditeur visuel.

| Option | Défaut | Rôle |
|---|---|---|
| `name`, `icon`, `subtitle`, `accent` | — | Apparence |
| `entity` | auto | Une entité de l'imprimante (si plusieurs) |
| `low_threshold` | 15 | Seuil d'encre faible (%) |
| `product_image`, `product_height`, `photo_bg` | — / 120 / dark | Photo |
| `collapsible`, `default_state`, `show_image_collapsed` | true / expanded / false | Repli |

MIT
