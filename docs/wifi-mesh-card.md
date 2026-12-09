> Cette carte fait partie de **NeonArt Cards** : elle s’installe avec le fichier unique `neonart-cards.js`, sous le nom `neonart-…` (voir le [README](../README.md)). Les instructions d’installation séparée ci-dessous ne s’appliquent plus.

# Neon Wi-Fi Mesh Card

<p align="center"><img src="images/preview.svg" alt="Neon Wi-Fi Mesh Card" width="720"></p>

Carte Lovelace de monitoring d'un **Wi-Fi mesh TP-Link Deco** (charte néon, compacte, repliable, éditeur visuel).

- Clients connectés, débits descendant/montant, Decos en ligne — un clic ouvre l'historique.
- Liste des Decos (principal/relais, clients, débits, modèle, IP, type de liaison).
- Répartition par bande et clients les plus actifs (clic = fiche de l'appareil).
- Réseaux invités / IoT, boutons Actualiser et Interrogation auto.
- Détection automatique via l'intégration `tplink_deco` : aucune entité à saisir.

## Compatibilité (NeonArt 1.1)

Sans réglage, les bornes **TP-Link Deco** sont détectées. Pour un autre système maillé, liste les bornes dans `nodes` (appareils) : la première est la principale ; état, clients, débits et IP sont devinés d’après leurs entités.

## Installation (HACS)
Dépôt personnalisé → type *Dashboard*.

## Configuration
Voir [`examples/wifi-mesh.yaml`](../examples/wifi-mesh.yaml) ; tout se règle aussi dans l'éditeur visuel.

| Option | Défaut | Rôle |
|---|---|---|
| `name`, `icon`, `subtitle`, `accent` | — | Apparence |
| `product_image`, `product_height`, `photo_bg` | — / 120 / dark | Photo |
| `collapsible`, `default_state`, `show_image_collapsed` | true / expanded / false | Repli |
| `show_decos`, `show_bands`, `show_networks`, `show_actions` | true | Blocs affichés |
| `clients_count` | 5 | Clients les plus actifs (0 = masqué) |

MIT
