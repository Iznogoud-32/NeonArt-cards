> Cette carte fait partie de **NeonArt Cards** : elle s’installe avec le fichier unique `neonart-cards.js`, sous le nom `neonart-…` (voir le [README](../README.md)). Les instructions d’installation séparée ci-dessous ne s’appliquent plus.

# Neon Climate Cards

Six cartes Lovelace au style néon pour une page « Climat » :

| Carte | Rôle |
|---|---|
| `custom:neonart-weather-card` | Météo : conditions de la station locale, ressenti, min/max, vent, pression, UV, pluie, soleil, vigilance Météo-France, pluie dans l'heure, courbe 24 h, prévisions sur plusieurs jours |
| `custom:neonart-air-quality-card` | Qualité de l'air extérieur (Atmo France) : indice du jour et du lendemain, niveau de chaque polluant |
| `custom:neonart-pollen-card` | Pollens (Atmo France) : niveau global, niveau et concentration par taxon, lendemain |
| `custom:neonart-indoor-air-card` | Air intérieur : jauges PM2.5 / COV / CO₂, température et humidité, conseils |
| `custom:neonart-rooms-climate-card` | Pièces : température et humidité, moyenne, écart avec l'extérieur, courbe et extrêmes sur 24 h |
| `custom:neonart-ac-card` | Climatisation : consigne, modes, ventilation, volets |

Installation : HACS (dépôt personnalisé, type *Dashboard*) ou `dist/neon-climate-cards.js` en ressource *module*. Voir `examples/`.
