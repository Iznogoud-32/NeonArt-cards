> Cette carte fait partie de **NeonArt Cards** : elle s’installe avec le fichier unique `neonart-cards.js`, sous le nom `neonart-…` (voir le [README](../README.md)). Les instructions d’installation séparée ci-dessous ne s’appliquent plus.

# Neon Switch Card

<p align="center"><img src="images/preview.svg" alt="Neon Switch Card" width="720"></p>

Carte Lovelace de monitoring d'un switch réseau (testée avec un Netgear XS716E et l'intégration `netgear_plus`),
avec éditeur visuel complet.

- **Image** du switch (chemin, URL ou envoi depuis l'éditeur) et pastilles : ports actifs, débit cumulé ↓ / ↑.
- **Façade** : une prise par port, avec LED colorée selon la vitesse :
  **bleu** 10G, **violet** 5G, **jaune** 2,5G, **vert** 1G, **ambre** ≤ 100M ; la LED **clignote**, plus vite quand le trafic augmente. Port éteint : LED grise.
- **Liste des ports** : nom, vitesse de lien, débit descendant ↓ et montant ↑ avec barre proportionnelle à la capacité du lien.
- **Historique** : un clic sur un port ouvre le graphique ↓ / ↑ (1 h, 6 h, 24 h).

## Compatibilité (NeonArt 1.1)

Deux façons de trouver les ports :
- `prefix` (ou `entity` d’un port) : entités nommées `<préfixe>_port_N_status / _link_speed / _receiving / _sending` (Netgear Plus) ;
- `device` : n’importe quel switch ; les ports sont les entités de l’appareil dont l’identifiant contient `port N`, `eth N`, `lan N`, `ge N`… (état : binary_sensor ; vitesse ; débits rx / tx).

## Installation

HACS / Marketplace : dépôt personnalisé, catégorie *Dashboard* (plugin). Manuelle : copier `dist/neonart-switch-card.js`
dans `/config/www/` et l'ajouter en ressource `module` (`/local/neonart-switch-card.js`).

## Configuration

Les entités sont déduites d'un capteur de port : `binary_sensor.<préfixe>_port_<n>_status`,
`sensor.<préfixe>_port_<n>_link_speed`, `_receiving` et `_sending`.

| Option | Défaut | Description |
|---|---|---|
| `entity` | — | N'importe quelle entité d'un port (détecte le préfixe) |
| `prefix` | — | Préfixe explicite, à la place de `entity` |
| `ports` | auto | Nombre de ports |
| `layout` | `dual` | `dual` (impairs en haut) ou `single` |
| `product_image` | – | Image du switch : chemin `/local/…`, URL ou `media-source://…` (fond clair, ex. photo sur fond blanc). `image` est accepté comme alias |
| `show_firmware` | `true` | Pastille « FW » : firmware du switch (capteur `sensor.<préfixe>_switch_firmware`, auto) |
| `firmware_entity` | auto | Capteur de firmware personnalisé |
| `uptime_entity` | – | Capteur d'uptime : date de démarrage (`timestamp`), durée numérique (s, min, h, d) ou texte. Pastille « Uptime » |
| `product_height` | `140` | Hauteur de l'image (px) |
| `collapsible` | `false` | Carte repliable : un clic sur l'en-tête masque la liste des ports |
| `default_state` | `expanded` | `expanded` ou `collapsed` (l'état choisi est mémorisé par navigateur) |
| `blink` | `always` | `always`, `activity` ou `off` |
| `rate_unit` | `mbit` | `mbit` (kbit/s, Mbit/s, Gbit/s) ou `mbyte` (kB/s, MB/s, GB/s) |
| `swap_updown` | `false` | Inverse ↓ / ↑ |
| `show_list` / `hide_down` | `true` / `false` | Liste des ports / masquer les ports non connectés |
| `labels` | — | Noms des ports : `{1: NAS, 2: Proxmox}` |
| `name`, `subtitle`, `icon`, `accent` | | Apparence |

## Licence

MIT
