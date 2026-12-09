> Cette carte fait partie de **NeonArt Cards** : elle s’installe avec le fichier unique `neonart-cards.js`, sous le nom `neonart-…` (voir le [README](../README.md)). Les instructions d’installation séparée ci-dessous ne s’appliquent plus.

# Neon Security Cards

Cinq cartes Lovelace au style néon pour une page « Sécurité » :

| Carte | Rôle |
|---|---|
| `custom:neonart-alarm-card` | Alarme : état, armement (absent, présence, partiel…) et désarmement avec clavier si un code est requis, avertissement si une ouverture est restée ouverte, sirène, SOS, réglages des sirènes |
| `custom:neonart-openings-card` | Portes et fenêtres : ouvertes en premier, depuis quand, synthèse portes / fenêtres (détection automatique) |
| `custom:neonart-camera-card` | Caméra : aperçu rafraîchi, mode privé, détection, sirène, dernier mouvement, sonnette, batterie (entités voisines détectées automatiquement) |
| `custom:neonart-hazard-card` | Risques : fumée, CO, chaleur, gaz, fuite d'eau (sans `items`, tous les capteurs de ces classes sont repris automatiquement), pile (`battery_entity`) et date de remplacement (`replace_entity`) du détecteur |
| `custom:neonart-security-log-card` | Journal : alarme, sonnette, présences et ouvertures des dernières heures |

Installation : HACS (dépôt personnalisé, type *Dashboard*) ou `dist/neon-security-cards.js` en ressource *module*. Voir `examples/`.
