> Cette carte fait partie de **NeonArt Cards** : elle s’installe avec le fichier unique `neonart-cards.js`, sous le nom `neonart-…` (voir le [README](../README.md)). Les instructions d’installation séparée ci-dessous ne s’appliquent plus.

# Neon Room Card

<p align="center"><img src="images/preview.svg" alt="Neon Room Card" width="720"></p>

Carte « pièce » pour Home Assistant, au style néon : une photo de la pièce, la température,
l'humidité et la qualité de l'air en surimpression, puis l'éclairage, les volets, les ouvrants
et l'alarme. Entièrement configurable avec l'éditeur visuel, sans YAML.

- **Photo** : image de la pièce, qui passe en noir et blanc quand l'entité choisie est éteinte.
- **Ambiance** : température, humidité et niveau global de qualité de l'air (Bon / Moyen / Médiocre / Mauvais).
- **Éclairage** : tuiles avec la couleur réelle de la lumière, curseur de luminosité, appui long pour les détails.
- **Volets** : monter / stop / descendre et curseur de position.
- **Ouvrants** : fenêtres, portes, garage ; ambre quand c'est ouvert.
- **Alarme** : état du panneau (`alarm_control_panel`) et des capteurs, avec alerte clignotante.
- **Qualité de l'air** : PM2.5, PM10, COV, CO₂, HCHO avec seuils modifiables.
- **Repliable**, état mémorisé par navigateur.
- **Migration** depuis OneLine Room Card : les clés `controls` et `window_sensors` sont acceptées, et l'éditeur propose un bouton « Migrer ».

## Installation (HACS / Marketplace)

1. HACS (ou **Réglages → Marketplace** sur HA 2026.11) → menu ⋮ → **Dépôt personnalisé**.
2. Dépôt : l'URL GitHub de ce projet, catégorie **Dashboard** (plugin).
3. Installer **Neon Room Card**, puis recharger le navigateur (Ctrl+Maj+R).

La ressource `/local/community/neonart-room-card/neonart-room-card.js` est enregistrée automatiquement.

### Installation manuelle

Copier `dist/neonart-room-card.js` dans `/config/www/`, puis ajouter la ressource
`/local/neonart-room-card.js` (type **Module JavaScript**) dans *Réglages → Tableaux de bord → Ressources*.

## Utilisation

Ajouter une carte → **Neon Room Card**, puis tout se règle dans l'éditeur visuel :
champs principaux, puis une liste par catégorie (éclairage, volets, ouvrants, capteurs d'alarme)
avec ajout, suppression et réordonnancement. Voir [`examples/salon.yaml`](../examples/salon.yaml) pour le YAML complet.

### Options principales

| Option | Défaut | Description |
|---|---|---|
| `name`, `icon`, `subtitle` | — | Titre, icône ; le sous-titre est généré (« 2 lumières allumées · Volet 40 % ») si absent |
| `image` | — | URL de la photo (le sélecteur d'image de l'éditeur convient) |
| `image_entity` | — | Lumière / interrupteur : photo en N&B quand elle est éteinte |
| `image_height` | `150` | Hauteur de la photo en px |
| `image_position` | `50% 50%` | Point focal de la photo |
| `accent` | `cyan` | `cyan` `magenta` `green` `amber` `purple` `red` `blue` `grey`, ou une couleur CSS |
| `temp_sensor`, `humid_sensor` | — | Capteurs affichés sur la photo |
| `climate` | — | Thermostat / radiateur (`climate`) : section « Chauffage » avec température, humidité, consignes et boutons de préréglage (Confort, Éco, Hors-gel, Boost), Programme et Arrêt. Sa température et son humidité s'affichent sur la photo quand `temp_sensor` / `humid_sensor` sont absents |
| `lights` | — | Liste d'entités `light`, ou `{entity, name, icon}` |
| `covers` | — | Liste d'entités `cover`, ou `{entity, name}` |
| `openings` | — | Liste de `binary_sensor`, ou `{entity, name, icon, type}` (`window`, `door`, `garage_door`) |
| `alarm_panel` | — | Entité `alarm_control_panel` |
| `alarm_sensors` | — | Liste de `binary_sensor`, ou `{entity, name, icon}` |
| `air` | — | `pm25`, `pm10`, `voc`, `co2`, `hcho` : entité, ou `{entity, t: [a, b, c], max, name, unit}` |
| `collapsible`, `default_state` | `false`, `expanded` | Carte repliable et état initial (`expanded` / `collapsed`) |
| `quick_lights`, `quick_covers` | `false` | Carte repliée : affiche un bouton simple par lumière (allumer/éteindre) et par volet (ouvrir/fermer) |
| `quick_climate` | `false` | Carte repliée : bouton chauffage (état du préréglage, appui = fenêtre du thermostat) |
| `quick_style` | `chips` | `chips` (icône + nom) ou `bar` (barre pleine largeur, icônes seules) |
| `battery_low` | `20` | Seuil (%) en dessous duquel la pile d'un détecteur est signalée « faible » |

### Niveau de pile

Pour les ouvrants et capteurs d'alarme, la pile est **détectée automatiquement** : la carte cherche, sur le même appareil,
une entité de `device_class: battery` (numérique en % ou binaire). Une icône et le pourcentage s'affichent sur la pastille ;
rouge sous `battery_low`, orange sous 40 %, vert au-delà. Un badge « pile faible » apparaît aussi en haut de la carte.

```yaml
openings:
  - entity: binary_sensor.fenetre_salon
    battery: sensor.fenetre_salon_battery   # forcer une entité
  - entity: binary_sensor.porte_garage
    battery: false                          # désactiver l'indicateur
```

### Historique

Un clic sur les badges température, humidité ou qualité de l'air (ou sur une tuile d'air) ouvre un graphique historique
(6 h / 24 h / 7 j, onglets par capteur, survol pour les valeurs, min / moyenne / max / actuel). Les capteurs d'air sont
colorés selon les seuils.

### Seuils de qualité de l'air

Valeur ≤ premier seuil : **Bon** ; ≤ deuxième : **Moyen** ; ≤ troisième : **Médiocre** ; au-delà : **Mauvais**.

| Mesure | Seuils par défaut |
|---|---|
| PM2.5 (µg/m³) | 10 · 25 · 50 |
| PM10 (µg/m³) | 20 · 50 · 100 |
| COV (indice) | 100 · 200 · 300 |
| CO₂ (ppm) | 800 · 1000 · 1500 |
| HCHO (µg/m³) | 30 · 60 · 100 |

Ces valeurs sont des repères d'usage, pas des seuils réglementaires ; ajustez-les avec `t`.

### Style

La carte utilise `ha-card` et respecte les variables `--hx-radius-ctl` (rayon) et `--hx-panel-bg` (fond)
si votre thème les définit ; sinon, un fond sombre par défaut. `card-mod` fonctionne comme sur toute carte.

## Licence

MIT
