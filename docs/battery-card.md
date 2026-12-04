> Cette carte fait partie de **NeonArt Cards** : elle s’installe avec le fichier unique `neonart-cards.js`, sous le nom `neonart-…` (voir le [README](../README.md)). Les instructions d’installation séparée ci-dessous ne s’appliquent plus.

# Neon Battery Card

<p align="center"><img src="images/preview.svg" alt="Neon Battery Card" width="720"></p>

Carte Lovelace de **suivi des piles** (charte néon, compacte, repliable, éditeur visuel).

- Niveaux triés du plus faible au plus fort, couleur selon deux seuils (faible / vigilance).
- Badges : nombre de capteurs, minimum, moyenne, capteurs sans valeur.
- Repliée : seules les piles faibles restent visibles.
- Historique du niveau au clic.
- Détection automatique par intégration, modèle ou nom d'appareil, ou liste explicite.

## Installation (HACS)
Dépôt personnalisé → type *Dashboard*.

## Configuration
Voir [`examples/battery.yaml`](../examples/battery.yaml) ; tout se règle aussi dans l'éditeur visuel.

| Option | Défaut | Rôle |
|---|---|---|
| `name`, `icon`, `subtitle`, `accent` | — | Apparence |
| `entities` | — | Capteurs de pile explicites (sinon filtres) |
| `platform` | — | Intégration(s) : `matter`, `mqtt`, `zha`… |
| `model`, `name_filter` | — | Expressions régulières sur le modèle / le nom de l'appareil |
| `strip` | — | Expression retirée des noms affichés |
| `exclude` | — | Entités à exclure |
| `low_threshold`, `warn_threshold` | 30 / 50 | Seuils (%) |
| `collapsible`, `default_state` | true / expanded | Repli |

MIT
