# NeonArt Cards

Cartes Lovelace au style néon pour Home Assistant, conçues pour le tableau de bord **Hestia**. 38 cartes et un bandeau horloge, un seul fichier : `neonart-cards.js`.

<p>
<img src="https://raw.githubusercontent.com/Iznogoud-32/NeonArt-cards/main/images/room-card.svg" width="49%" alt="room-card">
<img src="https://raw.githubusercontent.com/Iznogoud-32/NeonArt-cards/main/images/switch-card.svg" width="49%" alt="switch-card">
<img src="https://raw.githubusercontent.com/Iznogoud-32/NeonArt-cards/main/images/homelab-card.svg" width="49%" alt="homelab-card">
<img src="https://raw.githubusercontent.com/Iznogoud-32/NeonArt-cards/main/images/router-card.svg" width="49%" alt="router-card">
</p>

Toutes les cartes sont préfixées `neonart-` (par exemple `type: custom:neonart-room-card`).

Chaque carte a un éditeur visuel en français, une palette néon commune (cyan, magenta, vert, ambre, violet, rouge, bleu, gris), un mode replié, une photo d'appareil facultative et des historiques au clic.

## Installation

**HACS** : *HACS → ⋮ → Dépôts personnalisés*, ajouter `https://github.com/Iznogoud-32/NeonArt-cards` avec le type *Dashboard*, puis installer **NeonArt Cards**. La ressource est ajoutée automatiquement.

**Manuelle** : copier `dist/neonart-cards.js` dans `/config/www/`, puis ajouter la ressource `/local/neonart-cards.js` (type *module*) dans *Paramètres → Tableaux de bord → Ressources*.

## Cartes

| Domaine | Cartes | Documentation |
|---|---|---|
| Accueil | `neonart-home-hero-card` (salutation, horloge, météo) · `neonart-family-card` (présence) · `neonart-home-summary-card` (état de la maison) · `neonart-notifications-card` (notifications) | [home-cards](docs/home-cards.md) |
| Pièces | `neonart-room-card` : photo, lumières, volets, ouvrants, alarme, température, humidité, air | [room-card](docs/room-card.md) |
| Sécurité | `neonart-alarm-card` · `neonart-openings-card` · `neonart-camera-card` · `neonart-hazard-card` · `neonart-security-log-card` | [security-cards](docs/security-cards.md) |
| Climat | `neonart-weather-card` · `neonart-air-quality-card` · `neonart-pollen-card` · `neonart-indoor-air-card` · `neonart-rooms-climate-card` · `neonart-ac-card` | [climate-cards](docs/climate-cards.md) |
| Énergie | `neonart-linky-card` (compteur) · `neonart-energy-cost-card` (consommation et coût HP/HC) · `neonart-power-rank-card` (consommateurs) | [linky-energy-cards](docs/linky-energy-cards.md) |
| Piscine | `neonart-pool-filtration-card` · `neonart-pool-water-card` · `neonart-energy-card` (consommation d'un appareil) · `neonart-valve-card` (robinet d'irrigation) | [filtration](docs/pool-filtration-card.md) · [eau](docs/pool-water-card.md) · [conso](docs/energy-card.md) · [robinet](docs/valve-card.md) |
| Entretien | `neonart-dishwasher-card` · `neonart-washer-card` · `neonart-vacuum-card` | [lave-vaisselle](docs/dishwasher-card.md) · [lave-linge](docs/washer-card.md) · [aspirateur](docs/vacuum-card.md) |
| Infrastructure | `neonart-router-card` · `neonart-switch-card` · `neonart-wifi-mesh-card` · `neonart-homelab-card` · `neonart-nas-card` · `neonart-adguard-card` · `neonart-printer-card` | [routeur](docs/router-card.md) · [switch](docs/switch-card.md) · [mesh](docs/wifi-mesh-card.md) · [Proxmox](docs/homelab-card.md) · [NAS](docs/nas-card.md) · [AdGuard](docs/adguard-card.md) · [imprimante](docs/printer-card.md) |
| École | `neonart-timetable-card` (emploi du temps Pronote) · `neonart-grades-card` (notes et vie scolaire) | [school-cards](docs/school-cards.md) |
| Domotique | `neonart-slzb-card` (passerelle SMLIGHT) · `neonart-battery-card` (piles) · `neonart-unavailable-card` (appareils indisponibles) | [SLZB](docs/slzb-card.md) · [piles](docs/battery-card.md) · [indisponibles](docs/unavailable-card.md) |
| Éléments | `neonart-clock` (bandeau titre + horloge) | — |

Des exemples de configuration sont dans [`examples/`](examples/).

## Développement

Les sources sont dans `src/` : un fichier par groupe de cartes, chacun écrit comme un module autonome `(() => { … })();`. La base des cartes et de leurs éditeurs est dans `src/core/app-base.js`, insérée dans chaque module par la ligne `/* @include core/app-base.js */`.

```sh
npm install
npm run build   # génère dist/neonart-cards.js
npm run check   # construit puis vérifie que toutes les cartes se déclarent
```

`build.js` met en commun les déclarations identiques (texte et dépendances) présentes dans plusieurs modules : elles ne sont écrites qu'une fois dans un socle commun. Ce qui diffère reste dans la portée de chaque module, donc aucune carte ne change de comportement.

Ne pas modifier `dist/` à la main : la CI vérifie que le fichier correspond aux sources.

## Licence

MIT
