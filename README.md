# Hestia Neon Cards

Cartes Lovelace au style néon pour Home Assistant, conçues pour le tableau de bord **Hestia**. 47 cartes, un seul fichier : `hestia-neon-cards.js`.

Chaque carte a un éditeur visuel en français, une palette néon commune (cyan, magenta, vert, ambre, violet, rouge, bleu, gris), un mode replié, une photo d'appareil facultative et des historiques au clic.

## Installation

**HACS** : *HACS → ⋮ → Dépôts personnalisés*, ajouter `https://github.com/Iznogoud-32/hestia-neon-cards` avec le type *Dashboard*, puis installer **Hestia Neon Cards**. La ressource est ajoutée automatiquement.

**Manuelle** : copier `dist/hestia-neon-cards.js` dans `/config/www/`, puis ajouter la ressource `/local/hestia-neon-cards.js` (type *module*) dans *Paramètres → Tableaux de bord → Ressources*.

## Cartes

| Domaine | Cartes | Documentation |
|---|---|---|
| Accueil | `neon-home-hero-card` (salutation, horloge, météo) · `neon-family-card` (présence) · `neon-home-summary-card` (état de la maison) · `neon-notifications-card` (notifications) | [home-cards](docs/home-cards.md) |
| Pièces | `neon-room-card` : photo, lumières, volets, ouvrants, alarme, température, humidité, air | [room-card](docs/room-card.md) |
| Sécurité | `neon-alarm-card` · `neon-openings-card` · `neon-camera-card` · `neon-hazard-card` · `neon-security-log-card` | [security-cards](docs/security-cards.md) |
| Climat | `neon-weather-card` · `neon-air-quality-card` · `neon-pollen-card` · `neon-indoor-air-card` · `neon-rooms-climate-card` · `neon-ac-card` | [climate-cards](docs/climate-cards.md) |
| Énergie | `neon-linky-card` (compteur) · `neon-energy-cost-card` (consommation et coût HP/HC) · `neon-power-rank-card` (consommateurs) | [linky-energy-cards](docs/linky-energy-cards.md) |
| Piscine | `neon-pool-filtration-card` · `neon-pool-water-card` · `neon-energy-card` (consommation d'un appareil) · `neon-valve-card` (robinet d'irrigation) | [filtration](docs/pool-filtration-card.md) · [eau](docs/pool-water-card.md) · [conso](docs/energy-card.md) · [robinet](docs/valve-card.md) |
| Entretien | `neon-dishwasher-card` · `neon-washer-card` · `neon-vacuum-card` | [lave-vaisselle](docs/dishwasher-card.md) · [lave-linge](docs/washer-card.md) · [aspirateur](docs/vacuum-card.md) |
| Infrastructure | `neon-router-card` · `neon-switch-card` · `neon-wifi-mesh-card` · `neon-homelab-card` · `neon-nas-card` · `neon-adguard-card` · `neon-printer-card` | [routeur](docs/router-card.md) · [switch](docs/switch-card.md) · [mesh](docs/wifi-mesh-card.md) · [Proxmox](docs/homelab-card.md) · [NAS](docs/nas-card.md) · [AdGuard](docs/adguard-card.md) · [imprimante](docs/printer-card.md) |
| Domotique | `neon-slzb-card` (passerelle SMLIGHT) · `neon-battery-card` (piles) · `neon-unavailable-card` (appareils indisponibles) | [SLZB](docs/slzb-card.md) · [piles](docs/battery-card.md) · [indisponibles](docs/unavailable-card.md) |
| Éléments | `neon-clock` (bandeau titre + horloge) et éléments simples : `neon-header`, `neon-tile`, `neon-gauge`, `neon-graph`, `neon-bar`, `neon-row`, `neon-service`, `neon-stat`, `neon-stat-chart`, `neon-split` | — |

Des exemples de configuration sont dans [`examples/`](examples/).

## Développement

Les sources sont dans `src/` : un fichier par groupe de cartes, chacun écrit comme un module autonome `(() => { … })();`.

```sh
npm install
npm run build        # génère dist/hestia-neon-cards.js
npm run build:test   # génère dist/hestia-neon-cards-test.js (éléments renommés neonx-…)
npm run check        # construit puis vérifie que toutes les cartes se déclarent
```

`build.js` met en commun les déclarations identiques (texte et dépendances) présentes dans plusieurs modules : elles ne sont écrites qu'une fois dans un socle commun. Ce qui diffère reste dans la portée de chaque module, donc aucune carte ne change de comportement. La version de test renomme les éléments `neon-xxx` en `neonx-xxx` : on peut la charger à côté de la version en service pour la comparer sur un tableau de bord séparé.

Ne pas modifier `dist/` à la main : la CI vérifie que le fichier correspond aux sources.

## Licence

MIT
