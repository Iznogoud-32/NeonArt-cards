> Cette carte fait partie de **Hestia Neon Cards** : elle s’installe avec le fichier unique `hestia-neon-cards.js` (voir le [README](../README.md)). Les instructions d’installation séparée ci-dessous ne s’appliquent plus.

# Neon Security Cards

Cinq cartes Lovelace au style néon pour une page « Sécurité » :

| Carte | Rôle |
|---|---|
| `custom:neon-alarm-card` | Alarme : état, armement (absent, présence, partiel…) et désarmement avec clavier si un code est requis, avertissement si une ouverture est restée ouverte, sirène, SOS, réglages des sirènes |
| `custom:neon-openings-card` | Portes et fenêtres : ouvertes en premier, depuis quand, synthèse portes / fenêtres (détection automatique) |
| `custom:neon-camera-card` | Caméra : aperçu rafraîchi, mode privé, détection, sirène, dernier mouvement, sonnette, batterie (entités voisines détectées automatiquement) |
| `custom:neon-hazard-card` | Risques : fumée, CO, chaleur, fuite d'eau, pile et date de remplacement du détecteur |
| `custom:neon-security-log-card` | Journal : alarme, sonnette, présences et ouvertures des dernières heures |

Installation : HACS (dépôt personnalisé, type *Dashboard*) ou `dist/neon-security-cards.js` en ressource *module*. Voir `examples/`.
