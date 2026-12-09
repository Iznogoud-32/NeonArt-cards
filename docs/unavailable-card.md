> Cette carte fait partie de **NeonArt Cards** : elle s’installe avec le fichier unique `neonart-cards.js`, sous le nom `neonart-…` (voir le [README](../README.md)). Les instructions d’installation séparée ci-dessous ne s’appliquent plus.

# Neon Unavailable Card

<p align="center"><img src="images/preview.svg" alt="Neon Unavailable Card" width="720"></p>

Carte Lovelace listant les **appareils domotiques indisponibles** (charte néon, repliable, éditeur visuel).

- Regroupement par appareil : hors ligne (toutes ses entités) ou partiel (n / total).
- Durée d'indisponibilité, intégration et modèle.
- Badges : appareils surveillés, hors ligne, partiels, entités concernées.
- Clic : ouvre la page de l'appareil dans Home Assistant.
- Intégrations surveillées et exclusions réglables.

## Installation (HACS)
Dépôt personnalisé → type *Dashboard*.

## Configuration
Voir [`examples/unavailable.yaml`](../examples/unavailable.yaml).

| Option | Défaut | Rôle |
|---|---|---|
| `name`, `icon`, `subtitle`, `accent` | — | Apparence |
| `platforms` | matter, mqtt, sonoff, shelly, meross_lan, tuya_local, nest_protect, nest_legacy, smlight | Intégrations surveillées |
| `exclude` | — | Expressions régulières (entité ou appareil) à ignorer |
| `include_diagnostic` | true | Compter les entités de diagnostic / configuration |
| `collapsible`, `default_state` | true / expanded | Repli |

MIT
